"""Tests for the home server (server/server.py), standard library only.

    python3 -m unittest discover -s tests -p "test_*.py"

Each test class starts a real server on a free port with a fresh data folder, then talks to it over HTTP, as a
tablet does. The weather relay is given a stand-in, so nothing here goes to the internet.
"""
import json
import sys
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "server"))
import server  # noqa: E402

TOKEN = "test-token"


class FakeWeather:
    def get(self, lat, lon):
        return json.dumps({"current": {"temperature_2m": 12}}).encode()


class ServerTest(unittest.TestCase):
    # every test gets its own server and an empty data folder, so no test depends on another
    def setUp(self):
        server.os.environ["STAR_GARDEN_QUIET"] = "1"
        self.tmp = tempfile.TemporaryDirectory()
        self.store = server.Store(str(Path(self.tmp.name) / "star-garden.db"))
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.make_handler(self.store, TOKEN, FakeWeather()))
        self.url = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.store.db.close()
        self.tmp.cleanup()

    # ---- helpers ----
    def get(self, path):
        try:
            with urllib.request.urlopen(self.url + path) as r:
                return r.status, r.read(), dict(r.headers)
        except urllib.error.HTTPError as e:
            return e.code, e.read(), dict(e.headers)

    def post(self, body, raw=None):
        data = raw if raw is not None else json.dumps(body).encode()
        req = urllib.request.Request(self.url + "/api", data=data, method="POST")
        try:
            with urllib.request.urlopen(req) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read() or b"{}")

    def save(self, updated, base, **extra):
        return self.post({"op": "save", "token": TOKEN, "state": {"v": 3, "updated": updated, "kids": [], **extra}, "base": base})

    # ---- the page and its files ----
    def test_page_is_served_with_its_token(self):
        if not server.PAGE.exists():
            self.skipTest("run python3 build.py first")
        code, body, headers = self.get("/")
        self.assertEqual(code, 200)
        self.assertIn("text/html", headers["Content-Type"])
        self.assertIn(TOKEN, body.decode())

    def test_the_page_build_changes_when_the_page_does(self):
        # an open screen compares the build its page came with to the one each load reports, and reloads when
        # the server was updated; here the page is a stand-in, so dist/ is left alone
        real = server.PAGE
        server.PAGE = Path(self.tmp.name) / "index.html"
        try:
            server.PAGE.write_text("<script>window.STAR_GARDEN_CONFIG = {/*CONFIG*/};</script>one")
            _, body, _ = self.get("/")
            first = json.loads(body.decode().split("STAR_GARDEN_CONFIG = ", 1)[1].split(";</script>", 1)[0])["build"]
            self.assertRegex(first, r"^[0-9a-f]{12}$")
            self.assertEqual(self.post({"op": "load", "token": TOKEN})[1]["build"], first)
            server.PAGE.write_text("<script>window.STAR_GARDEN_CONFIG = {/*CONFIG*/};</script>two, a new version")
            second = self.post({"op": "load", "token": TOKEN})[1]["build"]
            self.assertNotEqual(second, first)
            self.assertIn(f'"build": "{second}"', self.get("/")[1].decode())
        finally:
            server.PAGE = real

    def test_offline_helper_manifest_and_version_are_served(self):
        if not server.PAGE.exists():
            self.skipTest("run python3 build.py first")
        for path in ("/sw.js", "/manifest.webmanifest", "/version.json"):
            code, _, _ = self.get(path)
            self.assertEqual(code, 200, path)
        _, body, _ = self.get("/version.json")
        info = json.loads(body)
        self.assertRegex(info["version"], r"^\d+\.\d+\.\d+$")
        self.assertIsInstance(info["notes"], list)

    def test_unknown_files_are_not_served(self):
        for path in ("/server.py", "/../server/server.py", "/icons/../build.py", "/data/token.txt"):
            code, _, _ = self.get(path)
            self.assertEqual(code, 404, path)

    def test_health(self):
        code, body, _ = self.get("/health")
        self.assertEqual((code, json.loads(body)), (200, {"ok": True}))

    # ---- saving and loading ----
    def test_token_is_required(self):
        code, body = self.post({"op": "load", "token": "wrong"})
        self.assertEqual((code, body["error"]), (403, "bad_token"))
        code, _, _ = self.get("/days.csv?token=wrong")
        self.assertEqual(code, 403)

    def test_bad_requests(self):
        self.assertEqual(self.post(None, raw=b"not json")[0], 400)
        self.assertEqual(self.post({"op": "nope", "token": TOKEN})[1]["error"], "unknown_op")

    def test_save_then_load(self):
        code, body = self.save(1000, 0, settings={"sound": True})
        self.assertEqual((code, body["ok"]), (200, True))
        code, body = self.post({"op": "load", "token": TOKEN})
        self.assertEqual(body["state"]["updated"], 1000)
        self.assertEqual(body["state"]["settings"], {"sound": True})

    def test_an_older_base_gets_the_newer_copy_back(self):
        # two screens: A saves first; B, which started from an older copy, gets A's copy back to merge
        self.save(2000, 0, who="A")
        code, body = self.save(2001, 1500, who="B")
        self.assertEqual((code, body["error"]), (409, "conflict"))
        self.assertEqual(body["state"]["who"], "A")
        code, body = self.post({"op": "load", "token": TOKEN})
        self.assertEqual(body["state"]["who"], "A", "nothing was written")

    def test_a_page_without_a_base_is_asked_to_reload(self):
        code, body = self.post({"op": "save", "token": TOKEN, "state": {"updated": 5}})
        self.assertEqual((code, body["error"]), (409, "reload"))

    def test_a_restored_backup_replaces_whatever_is_there(self):
        self.save(3000, 0, who="before")
        code, _ = self.post({"op": "save", "token": TOKEN, "force": True, "state": {"updated": 10, "who": "backup"}})
        self.assertEqual(code, 200)
        self.assertEqual(self.post({"op": "load", "token": TOKEN})[1]["state"]["who"], "backup")

    def test_unknown_fields_are_kept(self):
        # a newer page may add fields; the server stores the state as it is given
        self.save(4000, 0, futureThing={"on": True})
        self.assertEqual(self.post({"op": "load", "token": TOKEN})[1]["state"]["futureThing"], {"on": True})

    def test_too_large_is_refused(self):
        req = urllib.request.Request(self.url + "/api", data=b"x", method="POST")
        req.add_header("Content-Length", str(server.MAX_BODY + 1))
        with self.assertRaises(urllib.error.HTTPError) as e:
            urllib.request.urlopen(req)
        self.assertEqual(e.exception.code, 413)

    # ---- the history as CSV ----
    def test_log_and_days_csv(self):
        log = [{"at": "2026-12-01T08:00:00Z", "child": "Maya", "date": "2026-12-01", "part": "morning",
                "type": "job", "item": "Brush teeth", "action": "done", "stars": 1}]
        summary = [["2026-12-01", "Maya", 4, 5, 6, "🌷", "happy", 10, "🦖"]]
        self.post({"op": "save", "token": TOKEN, "state": {"updated": 1, "kids": []}, "log": log, "summary": summary, "base": 0})
        code, body, _ = self.get(f"/log.csv?token={TOKEN}")
        self.assertEqual(code, 200)
        self.assertIn("Brush teeth", body.decode("utf-8-sig"))
        code, body, _ = self.get(f"/days.csv?token={TOKEN}")
        self.assertIn("Maya", body.decode("utf-8-sig"))
        self.assertTrue((Path(self.tmp.name) / "days.csv").exists(), "a CSV copy sits next to the database")

    # ---- weather and cross-site use ----
    def test_weather_relay_checks_the_place(self):
        self.assertEqual(self.get("/weather?latitude=51.4&longitude=-2.6")[0], 200)
        self.assertEqual(self.get("/weather?latitude=200&longitude=0")[0], 400)
        self.assertEqual(self.get("/weather?latitude=x")[0], 400)

    def test_api_answers_a_copy_hosted_elsewhere(self):
        req = urllib.request.Request(self.url + "/api", method="OPTIONS")
        with urllib.request.urlopen(req) as r:
            self.assertEqual(r.status, 204)
            self.assertEqual(r.headers["Access-Control-Allow-Origin"], "*")


if __name__ == "__main__":
    unittest.main()
