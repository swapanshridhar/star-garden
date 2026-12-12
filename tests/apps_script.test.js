// Tests for apps-script/Code.gs, the Google Sheet way of saving. Node 20 or newer, no packages:
//   node --test tests/
// Code.gs runs inside a small pretend Google Sheet (the services it uses: SpreadsheetApp, LockService and so on),
// so these check its own logic: splitting the data across cells, refusing an older copy, the token, the tabs.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const SRC = fs.readFileSync(path.join(__dirname, "..", "apps-script", "Code.gs"), "utf8");

// a pretend Sheet: each tab is an array of rows; enough of each Google service for Code.gs
function fakeGoogle() {
  const sheets = {}, props = {}, deletedColumns = [];
  // the Sheet's menus and windows: answers queued for each prompt, and what was shown
  const ui = { answers: [], prompts: [], alerts: [], dialogs: [] };
  const tab = (name) => {
    const rows = sheets[name];
    const range = (r, c, nr, nc) => ({
      setValues(v) { for (let i = 0; i < nr; i++) { rows[r - 1 + i] ||= []; for (let j = 0; j < nc; j++) rows[r - 1 + i][c - 1 + j] = v[i][j]; } return this; },
      getValues() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (rows[r - 1 + i] || [])[c - 1 + j] ?? "")); },
      clearContent() { for (let i = 0; i < nr; i++) if (rows[r - 1 + i]) for (let j = 0; j < nc; j++) rows[r - 1 + i][c - 1 + j] = ""; return this; },
      setFontWeight() { return this; },
    });
    return {
      getRange: range,
      getLastRow: () => { let n = rows.length; while (n && !(rows[n - 1] || []).some((x) => x !== "" && x != null)) n--; return n; },
      getMaxColumns: () => 26, deleteColumns: (at, n) => deletedColumns.push([name, at, n]), setFrozenRows() {},
    };
  };
  const services = {
    SpreadsheetApp: { getUi: () => ({
      ButtonSet: { OK: "ok", OK_CANCEL: "ok_cancel" }, Button: { OK: "OK", CANCEL: "CANCEL" },
      prompt: (title, text) => { ui.prompts.push(title + ": " + text); const a = ui.answers.shift(); return { getSelectedButton: () => (a == null ? "CANCEL" : "OK"), getResponseText: () => a || "" }; },
      alert: (title, text) => ui.alerts.push(title + ": " + text),
      showModalDialog: (html, title) => ui.dialogs.push(html.html),
    }), getActive: () => ({ getSheetByName: (n) => (sheets[n] ? tab(n) : null), insertSheet: (n) => { sheets[n] = []; return tab(n); }, getUrl: () => "https://docs.google.com/spreadsheets/d/demo" }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => (props[k] = v) }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => "owner@example.com" }), getActiveUser: () => ({ getEmail: () => "owner@example.com" }) },
    Utilities: { getUuid: () => "1234-5678-9abc", base64EncodeWebSafe: (t) => Buffer.from(t).toString("base64").replace(/\+/g, "-").replace(/\//g, "_") },
    HtmlService: { createHtmlOutput: (html) => ({ html, setWidth() { return this; }, setHeight() { return this; } }) },
    ContentService: { createTextOutput: (t) => ({ setMimeType() { return t; } }), MimeType: { JSON: "json" } },
    ScriptApp: { getService: () => ({ getUrl: () => "https://script.google.com/macros/s/demo/exec" }) },
  };
  const code = new Function(...Object.keys(services), SRC + "; return { sg_load, sg_save, doPost, token_, connectScreen, changeAppUrl, sg_appUrl, SCRIPT_VERSION };")(...Object.values(services));
  return { code, sheets, deletedColumns, ui, props };
}
const post = (code, body) => JSON.parse(code.doPost({ postData: { contents: JSON.stringify(body) } }));

test("a large state is split across cells and read back whole", () => {
  const { code, sheets } = fakeGoogle();
  const big = { updated: 100, kids: [{ id: "k1", name: "x".repeat(120000) }] }; // a cell holds 50,000 characters
  assert.equal(JSON.parse(code.sg_save(JSON.stringify(big), "[]", "[]", 0, false)).ok, true);
  assert.ok(sheets.State.length >= 4, "three cells of data, after the note in row 1");
  assert.equal(JSON.parse(code.sg_load()).kids[0].name.length, 120000);
});

test("a chunk starting with = or + is never read as a formula", () => {
  const { code, sheets } = fakeGoogle();
  code.sg_save(JSON.stringify({ updated: 1, note: "=SUM(A1)" }), "[]", "[]", 0, false);
  for (const [cell] of sheets.State.slice(1)) if (cell) assert.equal(cell[0], "~");
  assert.equal(JSON.parse(code.sg_load()).note, "=SUM(A1)");
});

test("a save from an older copy gets the newer one back, and writes nothing", () => {
  const { code } = fakeGoogle();
  code.sg_save(JSON.stringify({ updated: 100, who: "tablet" }), "[]", "[]", 0, false);
  const r = JSON.parse(code.sg_save(JSON.stringify({ updated: 90, who: "phone" }), "[]", "[]", 50, false));
  assert.deepEqual([r.ok, r.error, r.state.who], [false, "conflict", "tablet"]);
  assert.equal(JSON.parse(code.sg_load()).who, "tablet");
});

test("a restored backup (force) replaces what's there", () => {
  const { code } = fakeGoogle();
  code.sg_save(JSON.stringify({ updated: 200 }), "[]", "[]", 0, false);
  assert.equal(JSON.parse(code.sg_save(JSON.stringify({ updated: 10, who: "backup" }), "[]", "[]", 1, true)).ok, true);
  assert.equal(JSON.parse(code.sg_load()).who, "backup");
});

test("the web app needs the Sheet's token", () => {
  const { code } = fakeGoogle();
  assert.equal(post(code, { op: "load", token: "wrong" }).error, "bad_token");
  assert.equal(post(code, { op: "save", token: "wrong", state: {} }).error, "bad_token");
  assert.equal(post(code, { op: "load", token: code.token_() }).ok, true);
});

test("the web app's load says the Sheet's address and its script version", () => {
  const { code } = fakeGoogle();
  const r = post(code, { op: "load", token: code.token_() });
  assert.match(r.url, /^https:\/\/docs\.google\.com\//);
  assert.equal(r.script, code.SCRIPT_VERSION);
});

test("the web app refuses an older copy and accepts the current one", () => {
  const { code } = fakeGoogle(), tok = code.token_();
  assert.equal(post(code, { op: "save", token: tok, state: { updated: 100 }, base: 0 }).ok, true);
  assert.equal(post(code, { op: "save", token: tok, state: { updated: 110 }, base: 5 }).error, "conflict");
  assert.equal(post(code, { op: "save", token: tok, state: { updated: 120 }, base: 100 }).ok, true);
  assert.equal(post(code, { op: "load", token: tok }).state.updated, 120);
});

test("ticks go to the Log tab, and Days is rewritten on every save", () => {
  const { code, sheets } = fakeGoogle();
  const log = [{ at: Date.UTC(2026, 11, 1, 8), child: "Maya", date: "2026-12-01", part: "morning", type: "job", item: "Brush teeth", action: "done", stars: 1 }];
  code.sg_save(JSON.stringify({ updated: 1 }), JSON.stringify(log), JSON.stringify([["2026-12-01", "Maya", 1, 5, 1, "", "", 0, ""]]), 0, false);
  code.sg_save(JSON.stringify({ updated: 2 }), JSON.stringify(log), JSON.stringify([["2026-12-02", "Maya", 2, 5, 2, "", "", 0, ""]]), 1, false);
  assert.equal(sheets.Log.filter((r) => r[5] === "Brush teeth").length, 2, "the Log only grows");
  assert.deepEqual(sheets.Days.filter((r) => r[1] === "Maya").map((r) => r[0]), ["2026-12-02"], "Days holds only the newest summary");
});

test("new tabs keep only the columns they use (the cell limit counts empty ones)", () => {
  const { code, deletedColumns } = fakeGoogle();
  const log = [{ at: 0, child: "Maya", item: "Brush teeth", action: "done", stars: 1 }]; // the Log tab appears with its first row
  code.sg_save(JSON.stringify({ updated: 1 }), JSON.stringify(log), "[]", 0, false);
  const kept = Object.fromEntries(deletedColumns.map(([name, at]) => [name, at - 1]));
  assert.deepEqual(kept, { State: 2, Log: 8, Days: 9 });
});

// the address inside the link Connect a screen shows
const linkTo = (html) => JSON.parse(Buffer.from(html.match(/#connect=([\w-]+)/)[1], "base64url").toString()).u;
const WEB_APP = "https://script.google.com/macros/s/AKfyc-the-real-one_123/exec";

test("Connect a screen asks once for the web app's address and links to it, not to Google's own guess", () => {
  const { code, ui } = fakeGoogle();
  ui.answers.push("  " + WEB_APP + " ");
  code.connectScreen();
  assert.match(ui.prompts[0], /Deploy → Manage deployments/);
  assert.equal(linkTo(ui.dialogs[0]), WEB_APP, "the pasted address, not ScriptApp's demo one");
  assert.match(ui.dialogs[0], /Change the web app address/, "says what to do if the link doesn't connect");
  code.connectScreen();
  assert.equal(ui.prompts.length, 1, "asked only the first time");
  assert.equal(linkTo(ui.dialogs[1]), WEB_APP);
  assert.equal(code.sg_appUrl(), WEB_APP, "the QR code on the Sheet's own page uses it too");
});

test("Connect a screen turns away the Sheet's own address, and Cancel shows nothing", () => {
  const { code, ui, props } = fakeGoogle();
  ui.answers.push("https://docs.google.com/spreadsheets/d/demo/edit");
  code.connectScreen();
  assert.match(ui.alerts[0], /isn't the web app's address/);
  assert.equal(ui.dialogs.length, 0); assert.equal(props.APP_URL, undefined);
  code.connectScreen(); // Cancel
  assert.equal(ui.dialogs.length, 0);
  ui.answers.push("https://script.google.com/a/macros/school.org/s/AKfyc_x/exec"); // a Workspace account's form
  code.connectScreen();
  assert.equal(ui.dialogs.length, 1);
});

test("Change the web app address replaces the kept one and shows a new link", () => {
  const { code, ui } = fakeGoogle();
  ui.answers.push(WEB_APP); code.connectScreen();
  const next = WEB_APP.replace("the-real-one", "redeployed");
  ui.answers.push(next); code.changeAppUrl();
  assert.equal(linkTo(ui.dialogs[1]), next);
  assert.equal(code.sg_appUrl(), next);
});
