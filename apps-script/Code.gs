/**
 * Star Garden: keeps the data in this Google Sheet.
 *
 * Paste this file and Index.html into Extensions → Apps Script of a new Google Sheet,
 * run "setup" once, then deploy as a web app. See docs/install.md for both ways to deploy.
 *
 * Several screens share this one copy. A save names the version it started from (base); if another
 * screen saved after that, nothing is written and the newer copy goes back for the page to merge,
 * so two screens changing things at the same moment don't undo each other.
 *
 * Tabs it keeps:
 *   State  the app's data as JSON, split across rows (don't edit by hand)
 *   Log    one row per tick, mood, reading and reward, newest at the bottom
 *   Days   one row per child per day, rewritten on every save
 */
const STATE = "State", LOG = "Log", DAYS = "Days", CHUNK = 45000;
const HEADERS = {
  [LOG]: ["Time", "Child", "Date", "Part", "What", "Item", "Action", "Stars"],
  [DAYS]: ["Date", "Child", "Jobs done", "Jobs", "Stars", "Garden", "Mood", "Reading (min)", "Stickers"],
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Star Garden")
    .addItem("Set up this Sheet", "setup")
    .addItem("Show connection token", "showToken")
    .addToUi();
}

function setup() {
  [STATE, LOG, DAYS].forEach(sheet_);
  token_();
  showToken();
}

function showToken() {
  const ui = SpreadsheetApp.getUi();
  ui.alert("Star Garden token",
    "You only need this if the page is hosted somewhere other than this Sheet's own web app " +
    "(GitHub Pages, a home server). Paste it into Grown-up corner → Saving and backup.\n\n" + token_(),
    ui.ButtonSet.OK);
}

function token_() {
  const props = PropertiesService.getScriptProperties();
  let t = props.getProperty("TOKEN");
  if (!t) {
    t = Utilities.getUuid().replace(/-/g, "");
    props.setProperty("TOKEN", t);
  }
  return t;
}

/* Way 1: this script serves the page.
   Deploy → Web app, Execute as: Me, Who has access: Only myself.
   The page saves through google.script.run, so no token is needed. */
function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("Star Garden")
    .addMetaTag("viewport", "width=device-width, initial-scale=1, viewport-fit=cover");
}

function sg_load() {
  ownerOnly_();
  return JSON.stringify(readState_());
}

function sg_url() {
  ownerOnly_();
  return SpreadsheetApp.getActive().getUrl();
}

// this web app's own address, shown as a QR code so a phone can open it too
function sg_appUrl() {
  ownerOnly_();
  return ScriptApp.getService().getUrl();
}

// answers as JSON text: {ok, updated} or {ok: false, error: "conflict", state}
function sg_save(stateJson, logJson, summaryJson, base, force) {
  ownerOnly_();
  return JSON.stringify(save_(JSON.parse(stateJson), JSON.parse(logJson || "[]"), JSON.parse(summaryJson || "[]"), force === true ? null : base));
}

function ownerOnly_() {
  // if this deployment is ever opened to "Anyone", strangers still can't read or change the data
  const owner = Session.getEffectiveUser().getEmail(), viewer = Session.getActiveUser().getEmail();
  if (!viewer || viewer !== owner) throw new Error("Only the owner of this Sheet can use Star Garden here.");
}

/* Way 2: the page is hosted elsewhere and posts here with the token.
   Deploy → Web app, Execute as: Me, Who has access: Anyone. */
function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: "bad_request" });
  }
  if (!req.token || req.token !== token_()) return json_({ ok: false, error: "bad_token" });
  if (req.op === "load") return json_({ ok: true, state: readState_(), url: SpreadsheetApp.getActive().getUrl() });
  if (req.op === "save") return json_(save_(req.state, req.log || [], req.summary || [], req.force === true ? null : req.base));
  return json_({ ok: false, error: "unknown_op" });
}

function readState_() {
  const sh = sheet_(STATE), n = sh.getLastRow();
  if (n < 2) return null;
  const s = sh.getRange(2, 1, n - 1, 1).getValues().map((r) => String(r[0]).replace(/^~/, "")).join("");
  try {
    return s ? JSON.parse(s) : null;
  } catch (err) {
    return null;
  }
}

// base: the version the page started from. Not a number (a restored backup, or a page from before
// saves were merged) means no check.
function save_(state, log, summary, base) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (typeof base === "number") {
      const stored = readState_();
      if (stored && (stored.updated || 0) > base) return { ok: false, error: "conflict", state: stored };
    }
    return { ok: true, updated: writeAll_(state, log, summary) };
  } finally {
    lock.releaseLock();
  }
}

// called with the script lock held
function writeAll_(state, log, summary) {
  // a cell holds 50,000 characters, so the JSON is split across rows;
  // the "~" in front stops Sheets reading a chunk that starts with = or + as a formula
  const s = JSON.stringify(state), rows = [];
  for (let i = 0; i < s.length; i += CHUNK) rows.push(["~" + s.slice(i, i + CHUNK)]);
  const st = sheet_(STATE);
  st.getRange(1, 1, 1, 2).setValues([["Star Garden data. Don't edit; read the Log and Days tabs instead.", new Date()]]);
  if (st.getLastRow() > 1) st.getRange(2, 1, st.getLastRow() - 1, 1).clearContent();
  st.getRange(2, 1, rows.length, 1).setValues(rows);

  if (log.length) {
    const lg = sheet_(LOG);
    lg.getRange(lg.getLastRow() + 1, 1, log.length, 8).setValues(log.map((x) => [
      new Date(x.at), x.child || "", x.date || "", x.part || "", x.type || "", x.item || "", x.action || "", x.stars || "",
    ]));
  }

  const dy = sheet_(DAYS);
  if (dy.getLastRow() > 1) dy.getRange(2, 1, dy.getLastRow() - 1, 9).clearContent();
  if (summary.length) dy.getRange(2, 1, summary.length, 9).setValues(summary);
  return state.updated || Date.now();
}

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    const h = HEADERS[name];
    if (h) {
      sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight("bold");
      sh.setFrozenRows(1);
    }
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
