// A small headless-Chrome driver for the end-to-end tests, over the DevTools protocol. No packages: Node 22+ has
// WebSocket and fetch built in. Each page opens in its own browser context, so every test starts with empty
// storage, like a brand-new tablet.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const tries = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  return tries.find((p) => p && fs.existsSync(p)) || null;
}

// serves a folder over HTTP, with optional replacements for some paths (a newer version.json, for the update tests)
function serveFolder(root, overrides = {}) {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml",
    ".png": "image/png", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg", ".mp4": "video/mp4" };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    let p = decodeURIComponent(url.pathname);
    if (overrides[p] !== undefined) { res.writeHead(200, { "Content-Type": types[path.extname(p)] || "text/plain", "Cache-Control": "no-store" }); return res.end(overrides[p]); }
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(root, p);
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((r) => server.close(r)), overrides })));
}

// Starts Chrome and waits for its DevTools address (printed on stderr once it's listening). A Chrome that
// doesn't start in time is stopped, so it can't keep the test run open, and tried once more: a busy CI
// machine sometimes stalls on the first start.
function start(bin, ms) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sg-chrome-"));
  const proc = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "--no-first-run",
    "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "--lang=en-US", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  return new Promise((ok, no) => {
    let buf = "";
    const fail = (why) => { clearTimeout(t); proc.kill("SIGKILL"); proc.stderr.destroy(); fs.rmSync(dir, { recursive: true, force: true }); no(new Error(why)); };
    const t = setTimeout(() => fail(`Chrome didn't start in ${ms / 1000}s`), ms);
    proc.on("exit", (code) => fail(`Chrome stopped while starting (exit ${code})`));
    proc.stderr.on("data", (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); proc.removeAllListeners("exit"); ok({ proc, dir, wsUrl: m[1] }); } });
  });
}

async function launch() {
  const bin = findChrome();
  if (!bin) return null;
  let started;
  try { started = await start(bin, 30000); } catch { started = await start(bin, 45000); }
  const { proc, dir, wsUrl } = started;
  const ws = new WebSocket(wsUrl);
  await new Promise((ok) => (ws.onopen = ok));
  let seq = 0; const wait = new Map(), handlers = new Set();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && wait.has(d.id)) { const w = wait.get(d.id); wait.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); }
    else for (const h of handlers) h(d);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++seq; wait.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  async function newPage({ width = 1180, height = 820, mobile = false, userAgent } = {}) {
    const { browserContextId } = await send("Target.createBrowserContext");
    const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId);
    await s("Page.enable"); await s("Runtime.enable");
    await s("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    if (userAgent) await s("Emulation.setUserAgentOverride", { userAgent });
    // speech is collected instead of spoken, so tests can check what a child would hear
    await s("Page.addScriptToEvaluateOnNewDocument", { source: `window.__said = []; window.__clips = [];
      // the same voices on every machine: none listed, so the browser's default speaks (tests that need voices set their own)
      if (window.speechSynthesis) { speechSynthesis.getVoices = () => []; speechSynthesis.speak = (u) => { window.__said.push(u.text); setTimeout(() => u.onstart && u.onstart(), 0); }; }` });
    const errors = [];
    handlers.add((d) => { if (d.sessionId === sessionId && d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); });
    const page = {
      errors,
      // runs an expression in the page and returns its value; the page's own functions (render, state…) are in scope
      async eval(expr) {
        const r = await Promise.race([s("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true }), sleep(10000).then(() => { throw new Error("timed out: " + expr.slice(0, 80)); })]);
        if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
        return r.result.value;
      },
      // ready: what must be true once the page is up (the app's state by default; a plain page passes "true")
      async goto(url, ready = 'typeof state === "object"') {
        await s("Page.navigate", { url });
        for (let i = 0; i < 100; i++) { await sleep(100); try { if (await page.eval(`return document.readyState === "complete" && (${ready})`)) break; } catch {} }
        await sleep(300);
      },
      async waitFor(expr, ms = 5000) {
        const end = Date.now() + ms;
        while (Date.now() < end) { try { if (await page.eval(`return !!(${expr})`)) return true; } catch {} await sleep(100); }
        throw new Error("never true: " + expr);
      },
      click: (sel) => page.eval(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el) throw new Error("not found: ${sel.replace(/"/g, "'")}"); el.click(); await new Promise((r) => setTimeout(r, 120)); return 1`),
      text: (sel) => page.eval(`const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.innerText : null`),
      exists: (sel) => page.eval(`const el = document.querySelector(${JSON.stringify(sel)}); return !!el && !el.closest("[hidden]")`),
      close: () => send("Target.disposeBrowserContext", { browserContextId }),
    };
    return page;
  }
  return { newPage, close: async () => { try { ws.close(); } catch {} proc.kill(); await sleep(200); fs.rmSync(dir, { recursive: true, force: true }); } };
}

module.exports = { launch, serveFolder, findChrome, sleep };
