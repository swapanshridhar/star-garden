/** @OnlyCurrentDoc */
// (the line above: Google asks for this one Sheet only, not for all of your Drive)

/**
 * Star Garden: keeps the data in this Google Sheet.
 *
 * Paste this file into Extensions → Apps Script of a new Google Sheet (and Index.html too, only if this
 * Sheet should serve the page itself), run "setup" once, then deploy as a web app. See docs/install.md.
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
// this script's version: the page shows "an older script" when a Sheet runs one older than it expects
const SCRIPT_VERSION = 2;
// the copy anyone can open and install; "Connect a screen" makes a link to it that connects to this Sheet
const APP = "https://swapanshridhar.github.io/star-garden/app/";
const HEADERS = {
  [LOG]: ["Time", "Child", "Date", "Part", "What", "Item", "Action", "Stars"],
  [DAYS]: ["Date", "Child", "Jobs done", "Jobs", "Stars", "Garden", "Mood", "Reading (min)", "Stickers"],
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Star Garden")
    .addItem("Set up this Sheet", "setup")
    .addItem("Connect a screen", "connectScreen")
    .addItem("Change the web app address", "changeAppUrl")
    .addItem("Show connection token", "showToken")
    .addToUi();
}

function setup() {
  [STATE, LOG, DAYS].forEach(sheet_);
  token_();
  const ui = SpreadsheetApp.getUi();
  ui.alert("Star Garden is set up",
    "Next: Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone. Copy the Web app URL it shows.\n\n" +
    "Then choose Star Garden → Connect a screen, paste that address, and open its link on the tablet.", ui.ButtonSet.OK);
}

function showToken() {
  const ui = SpreadsheetApp.getUi();
  ui.alert("Star Garden token",
    "You only need this if the page is hosted somewhere other than this Sheet's own web app " +
    "(GitHub Pages, a home server). Paste it into Grown-up corner → Saving and backup.\n\n" + token_(),
    ui.ButtonSet.OK);
}

/* The web app's address comes from the person who deployed it, asked once and kept. Google's own answer
   (ScriptApp.getService().getUrl()) can name a deployment that doesn't open, which made links that never
   connected; checking it from here would need one more permission (reaching outside services). */
const WEBAPP = /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+\/|macros\/)s\/[\w-]+\/exec$/;
function appUrl_() {
  return PropertiesService.getScriptProperties().getProperty("APP_URL") || "";
}
function askAppUrl_(ui, title) {
  const r = ui.prompt(title,
    "In Apps Script, choose Deploy → Manage deployments, pick the web app, and press Copy under Web app URL. " +
    "Paste it here: it starts with https://script.google.com/ and ends with /exec.\n\n" +
    "No web app yet? Deploy → New deployment → Web app. Execute as: Me. Who has access: Anyone.", ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return "";
  const url = r.getResponseText().trim();
  if (!WEBAPP.test(url)) {
    ui.alert("That isn't the web app's address",
      "It starts with https://script.google.com/ and ends with /exec. Copy it from Deploy → Manage deployments " +
      "(not the Sheet's own address), then choose Star Garden → Connect a screen again.", ui.ButtonSet.OK);
    return "";
  }
  PropertiesService.getScriptProperties().setProperty("APP_URL", url);
  return url;
}
function changeAppUrl() {
  if (askAppUrl_(SpreadsheetApp.getUi(), "Change the web app address")) connectScreen();
}

/* A link that opens Star Garden and connects it to this Sheet: the web app address and the token, packed the
   way the app's own "Add another screen" QR code packs them. The app always asks before connecting. */
function connectScreen() {
  const ui = SpreadsheetApp.getUi(), url = appUrl_() || askAppUrl_(ui, "Paste the web app address");
  if (!url) return;
  const packed = Utilities.base64EncodeWebSafe(JSON.stringify({ u: url, t: token_() })).replace(/=+$/, "");
  const link = APP + "#connect=" + packed, safe = link.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const html = '<div style="font:15px/1.45 sans-serif;color:#26314A">' +
    '<p><a href="' + safe + '" target="_blank" style="display:inline-block;background:#26314A;color:#fff;' +
    'padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:bold">Open Star Garden, connected to this Sheet</a></p>' +
    '<p>On the tablet or a phone, open this link (send it to yourself, or copy it):</p>' +
    '<textarea readonly style="width:100%;height:70px" onclick="this.select()">' + safe + '</textarea>' +
    '<p style="color:#5E6A86">Star Garden asks before it connects. Once one screen is connected, the others can scan ' +
    'its QR code in Grown-up corner → Saving and backup. The link holds the key to your data: only share it with your family.</p>' +
    '<p style="color:#5E6A86">Star Garden says it couldn\'t reach the address? Choose Star Garden → Change the web app address.</p></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(480).setHeight(380), "Connect a screen");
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
  let page;
  try {
    page = HtmlService.createHtmlOutputFromFile("Index");
  } catch (err) { // only Code.gs was pasted: this Sheet saves for the copy hosted elsewhere
    page = HtmlService.createHtmlOutput('<p style="font:16px sans-serif">This Sheet keeps Star Garden\'s data. ' +
      'In the Sheet, choose <b>Star Garden → Connect a screen</b> to open Star Garden connected to it.</p>');
  }
  return page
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
  return appUrl_() || ScriptApp.getService().getUrl();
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
  if (req.op === "load") return json_({ ok: true, state: readState_(), url: SpreadsheetApp.getActive().getUrl(), script: SCRIPT_VERSION });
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
      // a new tab has 26 columns; the Sheet's cell limit counts empty ones too, so keep only the ones used
      if (sh.getMaxColumns() > h.length) sh.deleteColumns(h.length + 1, sh.getMaxColumns() - h.length);
    } else if (sh.getMaxColumns() > 2) sh.deleteColumns(3, sh.getMaxColumns() - 2);
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
