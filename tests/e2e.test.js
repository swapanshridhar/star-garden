// End-to-end tests: the real app (docs/app, as built by build.py) in headless Chrome, used the way a family uses
// it. Each test opens a fresh tablet or phone (empty storage). Run with tests/run.sh, or:
//   python3 build.py && node --test tests/
// Needs Google Chrome or Chromium (CHROME_BIN can point at it); without one these tests are skipped.
const nodeTest = require("node:test");
// a test that hangs fails after 90 seconds instead of holding the run open (each test, not the whole file)
const test = Object.assign((name, opts, fn) => nodeTest(name, { timeout: 90000, ...opts }, fn), { before: nodeTest.before, after: nodeTest.after });
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const { launch, serveFolder, findChrome, sleep } = require("./lib/browser");

const ROOT = path.join(__dirname, "..");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const FIREFOX_ANDROID = "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0";
const SIZES = { tablet: { width: 1180, height: 820 }, portrait: { width: 820, height: 1180 }, phone: { width: 375, height: 812, mobile: true } };

const skip = !findChrome() ? "no Chrome or Chromium found (set CHROME_BIN)" : !fs.existsSync(path.join(ROOT, "docs/app/index.html")) ? "run python3 build.py first" : false;
let browser, site;
test.before(async () => { if (skip) return; browser = await launch(); site = await serveFolder(path.join(ROOT, "docs")); });
test.after(async () => { if (browser) await browser.close(); if (site) await site.close(); });

// a family that's already set up: one child, so the set-up guide stays closed
const SET_UP = `closeAll(); state.kids[0].name = "Maya"; state.settings.setup = true; state.settings.sound = true; save(); render(); return 1`;
async function freshApp(opts = {}, url = "/app/") {
  const page = await browser.newPage(opts);
  await page.goto(site.url + url);
  return page;
}
const gateIn = (page) => page.eval(`$("#gateIn").value = String(gateAns); $("#gateForm").requestSubmit(); await new Promise((r) => setTimeout(r, 200)); return 1`);

// ---------- first run ----------

test("first run: the set-up guide greets a new family, says the data stays on the device, and walks every step", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  assert.ok(await page.exists("#welcome"), "the guide opens by itself");
  assert.match(await page.text("#wzBody"), /Private by design/);
  const steps = await page.eval(`return wzSteps()`);
  assert.deepEqual(steps, ["Welcome", "Saving", "Privacy", "Children", "Jobs", "Rewards", "Your week", "Ready"]);
  for (const name of ["Jobs", "Rewards"]) {
    await page.eval(`wzGo(${JSON.stringify(name)}); return 1`);
    assert.match(await page.text("#wzBody"), /Nothing here is final/, `${name} says it can change later`);
  }
  await page.eval(`wzGo("Ready"); return 1`);
  await page.click('#wzBody [data-act="wz-done"]');
  await page.waitFor(`state.settings.setup === true && $("#welcome").hidden`);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("first run on an iPhone: add it to the Home Screen first, with the steps for Safari", { skip }, async () => {
  const page = await freshApp({ ...SIZES.phone, userAgent: IPHONE });
  const text = await page.text("#wzBody");
  assert.match(text, /First, add Star Garden to your Home Screen/);
  assert.match(text, /View More/);
  assert.match(text, /stay on this iPhone/);
  assert.equal(await page.exists('#wzBody [data-act="wz-quick"]'), false, "no Quick start until it's added, or the grown-up chooses to stay");
  await page.click('[data-act="wz-here"]');
  assert.match(await page.text("#wzBody"), /Setting it up in the browser/);
  assert.ok(await page.exists('#wzBody [data-act="wz-quick"]'));
  assert.ok(await page.exists('#wzBody [data-act="wz-steps"]'));
  // the buttons at the foot fit one row on a phone, so the page above them has room to show Restore from a backup
  const foot = await page.eval(`const nav = $("#wzBody .wznav"), tops = [...nav.children].map((b) => { const r = b.getBoundingClientRect(); return Math.round((r.top + r.bottom) / 2); });
    return { buttons: nav.children.length, rows: new Set(tops).size, wide: document.documentElement.scrollWidth > innerWidth,
      fits: [...nav.children].every((b) => b.scrollWidth <= b.clientWidth + 1) && nav.scrollWidth <= nav.clientWidth + 1 }`);
  assert.deepEqual(foot, { buttons: 2, rows: 1, wide: false, fits: true }, "Skip for now and Quick start, side by side, each on one line");
  await page.close();
});

test("in the evening the children's screen dims, but the set-up guide and Grown-up corner stay bright", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  const r = await page.eval(`document.body.classList.add("eveningcalm");
    const dim = Number(getComputedStyle(document.body, "::after").zIndex), sheet = Number(getComputedStyle($("#welcome")).zIndex);
    return { dim, sheet, shown: !$("#welcome").hidden }`);
  assert.equal(r.shown, true);
  assert.ok(r.dim > 0 && r.dim < r.sheet, `the dimming (${r.dim}) sits under the guide (${r.sheet}), over the page`);
  await page.close();
});

test("first run on Android: no Home Screen screen first; the welcome says how to install", { skip }, async () => {
  const page = await freshApp({ ...SIZES.phone, userAgent: ANDROID });
  const text = await page.text("#wzBody");
  assert.doesNotMatch(text, /First, add Star Garden/);
  assert.match(text, /Welcome to Star Garden/);
  assert.match(text, /home screen/i);
  await page.close();
});

test("first run in Firefox on Android: the welcome says where Firefox keeps Add to Home screen", { skip }, async () => {
  const page = await freshApp({ ...SIZES.phone, userAgent: FIREFOX_ANDROID });
  assert.match(await page.text("#wzBody"), /Tap ⋮, then More, then Add to Home screen/);
  await page.close();
});

test("on Android, after the parent accepts Chrome's install, the welcome says it's installed, not how to install", { skip }, async () => {
  const page = await freshApp({ ...SIZES.phone, userAgent: ANDROID });
  // Chrome's install offer, as the browser sends it; the parent says yes
  await page.eval(`const e = new Event("beforeinstallprompt", { cancelable: true }); e.prompt = () => {}; e.userChoice = Promise.resolve({ outcome: "accepted" }); dispatchEvent(e); return 1`);
  assert.match(await page.text("#wzBody"), /Install Star Garden on this screen/);
  await page.eval(`$('#wzBody [data-act=install]').click(); await new Promise((r) => setTimeout(r, 200)); return 1`);
  const text = await page.text("#wzBody");
  assert.match(text, /Installed/);
  assert.match(text, /same copy/);
  assert.doesNotMatch(text, /Put it on your home screen|Install Star Garden on this screen|⋮/, "no second way to install");
  await page.close();
});

test("the birthday picker isn't closed while it's being turned (iPhone date wheels)", { skip }, async () => {
  const page = await freshApp({ ...SIZES.phone, userAgent: IPHONE });
  const r = await page.eval(`wz.here = true; wzGo("Children"); const el = $("#pBday"); el.focus();
    el.value = "2021-03-02"; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
    const kept = $("#pBday") === el;
    el.dispatchEvent(new FocusEvent("blur")); await new Promise((r) => setTimeout(r, 100));
    return { kept, stage: [...document.querySelectorAll("#wzBody p.small")].map((p) => p.textContent).join(" ") }`);
  assert.equal(r.kept, true, "no redraw while the picker is open");
  assert.match(r.stage, /years old/, "the age stage updates once it closes");
  await page.close();
});

test("a birthday outside ages 2 to 7 isn't kept: it says which dates fit", { skip }, async () => {
  const page = await freshApp({ ...SIZES.phone, userAgent: IPHONE });
  // the set-up guide: a slip of the year (a 12-year-old) is refused, and the dates that fit are named
  const r = await page.eval(`wz.here = true; wzGo("Children"); const el = $("#pBday"), rg = bdayRange();
    const y = new Date().getFullYear() - 12;
    el.value = y + "-03-02"; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    const note = document.querySelector("#wzBody .warnnote");
    return { min: $("#pBday").min, max: $("#pBday").max, rg, kept: K().birthday || "", field: $("#pBday").value, note: note ? note.textContent : "", stage: K().age }`);
  assert.equal(r.min, r.rg.min);
  assert.equal(r.max, r.rg.max);
  assert.equal(r.kept, "", "not saved");
  assert.equal(r.field, "", "the field goes back to what was there");
  assert.match(r.note, /12 years old/);
  assert.match(r.note, /made for ages 2 to 7/);
  assert.match(r.note, new RegExp(String(new Date().getFullYear() - 8)), "names the earliest year");
  assert.match(r.note, /leave the birthday empty/);
  // a date that fits is kept, the note goes and the stage follows
  const ok = await page.eval(`const el = $("#pBday"), v = (new Date().getFullYear() - 5) + "-01-15";
    el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    return { kept: K().birthday === v, note: !!document.querySelector("#wzBody .warnnote"), stage: K().age }`);
  assert.deepEqual(ok, { kept: true, note: false, stage: "growing" });
  // the edges: 2 today is fine, a day short of 2 isn't; 7 is fine, 8 isn't
  const edges = await page.eval(`const { min, max } = bdayRange(), d = (k, n) => { const x = new Date(k + "T12:00:00"); x.setDate(x.getDate() + n); return keyOf(x); };
    return [bdayOk(max), bdayOk(d(max, 1)), bdayOk(min), bdayOk(d(min, -1))]`);
  assert.deepEqual(edges, [true, false, true, false]);
  // the Grown-up corner: a date in the future is refused there too, and the kept birthday stays
  const g = await page.eval(`closeAll(); state.settings.setup = true; pOpen.add("about"); renderParent(); open("parent");
    const el = $("#pBday"); el.value = keyOf(new Date(Date.now() + 864e5 * 3)); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    const note = document.querySelector("#parent .warnnote");
    return { kept: K().birthday, note: note ? note.textContent : "" }`);
  assert.equal(g.kept, (new Date().getFullYear() - 5) + "-01-15");
  assert.match(g.note, /hasn't come yet/);
  assert.match(g.note, /in Age and learning/);
  await page.close();
});

// ---------- a child's day ----------

test("the garden bar goes back a week at a time, up to four; last Sunday can be fixed from Monday; it comes back by itself", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`const sun = shiftKey(mondayOf(todayKey()), -1), k = K();
    // last Sunday: every job done, so its bed has a sunflower
    k.days[sun] = { done: {}, mood: null, got: {}, read: 0 }; for (const p of PARTS) for (const t of tasks(p.id, sun)) k.days[sun].done[t.id] = { at: Date.now(), s: 1 };
    render();
    const now = { title: $("#garden h3").textContent, fwd: $('#garden [data-act="week-fwd"]').disabled, keys: [...document.querySelectorAll("#garden [data-k]")].map((b) => b.dataset.k) };
    $('#garden [data-act="week-back"]').click(); await new Promise((r) => setTimeout(r, 100));
    const last = { title: $("#garden h3").textContent, back: $("#garden").parentElement.classList.contains("back"), fwd: $('#garden [data-act="week-fwd"]').disabled,
      sun: !!document.querySelector('#garden [data-k="' + sun + '"]'), plant: document.querySelector('#garden [data-k="' + sun + '"] .pl').textContent, note: $("#garden .streak").textContent,
      future: document.querySelectorAll("#garden .bed.future").length };
    document.querySelector('#garden [data-k="' + sun + '"]').click(); await new Promise((r) => setTimeout(r, 100));
    const fix = !!document.querySelector('#dvBody [data-act="dv-fix"]'); closeAll();
    for (let i = 0; i < 6; i++) $('#garden [data-act="week-back"]').click();
    const far = { title: $("#garden h3").textContent, back: $('#garden [data-act="week-back"]').disabled, first: document.querySelector("#garden [data-k]").dataset.k };
    lastTouch = Date.now() - 61000; wallTick();
    return { now, last, fix, far, sun, said: __said.slice(-1)[0], home: $("#garden h3").textContent, monday4: shiftKey(mondayOf(todayKey()), -28) }`);
  assert.equal(r.now.title, "My garden this week");
  assert.equal(r.now.fwd, true, "no ▶ on this week");
  assert.equal(r.now.keys[0], await page.eval(`return mondayOf(todayKey())`));
  assert.match(r.last.title, /^My garden last week .+ to .+/);
  assert.ok(r.last.back && !r.last.fwd && r.last.sun, "last week's days, with a way back");
  assert.equal(r.last.plant, "🌻");
  assert.match(r.last.note, /that week|🌷/, "the week's flowers, in words or pictures for the age");
  assert.equal(r.last.future, 0, "every day of a past week opens");
  assert.ok(r.fix, "last Sunday can still be fixed");
  assert.match(r.far.title, /^My garden 4 weeks ago/);
  assert.equal(r.far.back, true, "four weeks back at most");
  assert.equal(r.far.first, r.monday4);
  assert.equal(r.home, "My garden this week", "back to this week after a minute without a tap");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("how far back missed jobs can be ticked: 1, 2 or 3 weeks, or a month, set in the Grown-up corner; the garden bar reaches it", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`const pick = (d) => { pOpen.add("today"); renderParent(); open("parent"); const el = document.querySelector('[data-f="fix-days"]');
      el.value = String(d); el.dispatchEvent(new Event("input", { bubbles: true })); closeAll(); };
    const at = (n) => canFix(shiftKey(todayKey(), -n));
    pOpen.add("today"); renderParent(); open("parent");
    const opts = [...document.querySelectorAll('[data-f="fix-days"] option')].map((o) => o.textContent); closeAll();
    const week = { d7: at(7), d8: at(8), stored: state.settings.fixDays };
    pick(31);
    const month = { d30: at(30), d31: at(31), d32: at(32), stored: state.settings.fixDays, label: fixLabel() };
    for (let i = 0; i < 8; i++) $('#garden [data-act="week-back"]').click();
    const oldest = shiftKey(todayKey(), -31), first = document.querySelector("#garden [data-k]").dataset.k;
    openDay(oldest, true); const fix = !!document.querySelector('#dvBody [data-act="dv-fix"]'), words = $("#dvBody").textContent; closeAll();
    gardenBack = 0; pick(14);
    const two = { d14: at(14), d15: at(15) };
    // a value no screen offers (from an edited backup) falls back to a week
    const odd = normalize({ ...state, settings: { ...state.settings, fixDays: 400 } }).settings.fixDays;
    return { opts, week, month, first, oldest, fix, words, two, odd }`);
  assert.deepEqual(r.opts, ["1 week back", "2 weeks back", "3 weeks back", "1 month back"]);
  assert.deepEqual(r.week, { d7: true, d8: false, stored: 7 }, "a week, until a grown-up changes it");
  assert.deepEqual(r.month, { d30: true, d31: true, d32: false, stored: 31, label: "1 month" });
  assert.ok(r.first <= r.oldest, `the garden bar reaches back to ${r.oldest} (its first day: ${r.first})`);
  assert.ok(r.fix, "a day a month ago can be fixed");
  assert.match(r.words, /up to 1 month back/);
  assert.deepEqual(r.two, { d14: true, d15: false });
  assert.equal(r.odd, 7);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the Grown-ups button: its lock and word sit in the middle, at every size", { skip }, async () => {
  for (const size of [SIZES.tablet, SIZES.portrait, SIZES.phone, { width: 1920, height: 1080 }]) {
    const page = await freshApp(size);
    await page.eval(SET_UP);
    const r = await page.eval(`const btn = document.querySelector(".top-actions .lock"), R = btn.getBoundingClientRect(), bw = parseFloat(getComputedStyle(btn).borderTopWidth);
      const i = btn.querySelector(".lki").getBoundingClientRect(), t = btn.querySelector(".lkw").getBoundingClientRect();
      return { above: i.top - R.top - bw, below: R.bottom - bw - t.bottom }`);
    assert.ok(Math.abs(r.above - r.below) <= 1.5, `${size.width}×${size.height}: ${r.above.toFixed(1)} above, ${r.below.toFixed(1)} below`);
    await page.close();
  }
});

test("ticking a job gives its star, cheers it aloud, and finishing a part finds a sticker", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const before = await page.eval(`return bank()`);
  await page.eval(`part = "morning"; render(); return 1`);
  // "Which one first?" comes first at the start of a part: the child picks, then ticks
  if (await page.exists('#next [data-act="pick-first"]')) await page.click('#next [data-act="pick-first"]');
  await page.click('#next [data-act="toggle"]');
  assert.equal(await page.eval(`return bank()`), before + 1);
  await page.waitFor(`__said.some((x) => /Maya/.test(x))`, 3000); // the praise follows the chime, half a second later
  const r = await page.eval(`for (const t of tasks("morning")) if (!dayRec().done[t.id]) toggle(t.id); await new Promise((r) => setTimeout(r, 600));
    return { sticker: dayRec().got.morning || null, done: partDone("morning") }`);
  assert.ok(r.sticker, "the morning's sticker was found");
  assert.equal(r.done.done, r.done.total);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the main screen fits a landscape tablet, a portrait tablet and a phone, with no sideways scrolling", { skip }, async () => {
  for (const [name, size] of Object.entries(SIZES)) {
    const page = await freshApp(size);
    await page.eval(SET_UP);
    const w = await page.eval(`return [document.documentElement.scrollWidth, innerWidth]`);
    assert.ok(w[0] <= w[1] + 1, `${name}: page is ${w[0]}px wide in a ${w[1]}px screen`);
    await page.eval(`renderParent(); open("parent"); return 1`);
    const g = await page.eval(`return [document.documentElement.scrollWidth, innerWidth]`);
    assert.ok(g[0] <= g[1] + 1, `${name}: Grown-up corner is ${g[0]}px wide`);
    await page.close();
  }
});

// ---------- learn with me ----------

test("Learn with me: each tile says only its own thing", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  await page.eval(`__said.length = 0; return 1`);
  const N = await page.eval(`return nowLearn().N`);
  await page.click('#learn [data-act="number"]');
  await page.click('#learn [data-act="wx"]');
  await page.click('#learn [data-act="days"]');
  const said = await page.eval(`return __said`);
  assert.equal(said[0], Array.from({ length: N }, (_, i) => i + 1).join(", "), "counts up and stops");
  const wx = await page.eval(`return WEATHER[0]`);
  assert.equal(said[1], wx[2], "a weather picture says its own sentence");
  assert.doesNotMatch(said[1], /today|yesterday|tomorrow|day\b|\d/i, "and never the date or the day");
  assert.match(said[2], /^Today is \w+\. Yesterday was \w+\. Tomorrow will be \w+\.$/);
  // the 🔊 under the letter plays its sound twice, then says two words with it
  await page.click('#learn [data-act="lsound"]');
  await page.waitFor(`__said.length === 4`);
  assert.deepEqual(await page.eval(`return [__clips, __said[3]]`), [["a", "a"], "ant. apple."]);
  await page.close();
});

test("Learn with me levels: after Z come the letter sounds, words blend, and a grown-up picks the level", { skip }, async () => {
  const page = await freshApp(SIZES.phone);
  await page.eval(SET_UP);
  // every letter, word and blend has its recorded sounds
  const missing = await page.eval(`const need = new Set();
    for (const lv of LEARN_LEVELS) { for (const g of lv.letters || []) need.add(CLIP_OF[g] || g); for (const it of lv.words || []) for (const w of it.us ? [it.us, it.uk] : [it]) { w.parts.forEach((q) => q.s && need.add(q.s)); focusClips(w.focus).forEach((c) => need.add(c)); } }
    return ["us", "uk"].flatMap((a) => [...need].filter((c) => !PHONICS_AUDIO[a][c]).map((c) => a + ":" + c))`);
  assert.deepEqual(missing, []);
  // after Z, the next part of the day starts Letter sounds, in the US school order: a, m, s…
  const step = () => page.eval(`state.settings.learn.at = todayKey() + " earlier"; renderLearn(); const n = nowLearn(); return [n.lv.id, n.big || n.w.w]`);
  await page.eval(`K().learn.i = 25; renderLearn(); return 1`);
  assert.deepEqual(await step(), ["sounds", "A"]);
  assert.deepEqual(await step(), ["sounds", "M"]);
  // a grown-up moves this child to three-letter words
  await page.eval(`renderParent(); open("parent"); const el = document.querySelector('[data-f="learn-level"]'); el.value = "cvc"; el.dispatchEvent(new Event("input", { bubbles: true })); closeAll(); render(); return 1`);
  assert.deepEqual(await page.eval(`return [...document.querySelectorAll("#learn .wlet")].map((x) => x.textContent)`), ["c", "a", "t"]);
  const fits = await page.eval(`return document.documentElement.scrollWidth <= innerWidth + 1`);
  assert.ok(fits, "the word fits a phone");
  // the picture blends it: each sound, lit in turn, then the word
  await page.eval(`__clips.length = 0; __said.length = 0; return 1`);
  await page.click('#learn [data-act="wblend"]');
  await page.waitFor(`__said.length === 1`);
  assert.deepEqual(await page.eval(`return [__clips, __said[0]]`), [["c", "a", "t"], "cat!"]);
  // silent e: cake's e plays nothing and says why; the a says its name
  await page.eval(`K().learn.level = "silent"; K().learn.i = 0; render(); __clips.length = 0; __said.length = 0; return 1`);
  await page.click('#learn .wlet[data-j="3"]');
  assert.match(await page.eval(`return __said[0]`), /silent/);
  await page.click('#learn [data-act="wblend"]');
  await page.waitFor(`__said.length === 2`);
  assert.deepEqual(await page.eval(`return __clips`), ["c", "a_e", "k"]);
  // ➜ goes on to the next word, and says it
  await page.eval(`K().learn.level = "cvc"; K().learn.i = 0; render(); __said.length = 0; return 1`);
  await page.click('#learn [data-act="lnext"]');
  assert.deepEqual(await page.eval(`return [nowLearn().w.w, __said[0]]`), ["hat", "hat."]);
  // American or British: by the weather town's country until a grown-up chooses
  const uk = await page.eval(`state.settings.weather.place = { name: "Leeds", lat: 53.8, lon: -1.55, cc: "GB" };
    K().learn.level = "sounds"; K().learn.i = 0; const a = [accent(), nowLearn().big];
    K().learn.level = "digraph"; K().learn.i = 11; a.push(nowLearn().w.w);
    state.settings.learn.accent = "us"; a.push(accent(), nowLearn().w.w);
    state.settings.weather.place = { name: "Austin", lat: 30.27, lon: -97.74, cc: "US" }; state.settings.learn.accent = null; a.push(accent());
    state.settings.weather.place = { name: "This device's location", lat: 51.5, lon: -0.12 }; a.push(accent()); return a`);
  assert.deepEqual(uk, ["uk", "S", "chips", "us", "chess", "us", "uk"]);
  // the set-up guide asks too, under the town, with the town's pick pressed and a line saying where it came from
  const guide = await page.eval(`state.settings.weather.place = { name: "Leeds", lat: 53.8, lon: -1.55, cc: "GB" }; startWelcome("Privacy", false);
    const box = document.querySelector("#welcome .accents"), pressed = box.querySelector('[aria-pressed="true"]').dataset.v, line = box.nextElementSibling.textContent;
    box.querySelector('[data-v="us"]').click(); await new Promise((r) => setTimeout(r, 100));
    const chosen = [accent(), document.querySelector("#welcome .accents + p").textContent];
    document.querySelector('#welcome [data-act="accent-set"][data-v="auto"]').click(); await new Promise((r) => setTimeout(r, 100));
    return [pressed, line, ...chosen, accent()]`);
  assert.deepEqual(guide.slice(0, 3), ["uk", "Picked for you from your town: British English. Tap another to change it.", "us"]);
  assert.match(guide[3], /You chose American English/);
  assert.equal(guide[4], "uk", "and back to the town's pick");
  await page.eval(`state.settings.learn.accent = null; closeAll(); render(); return 1`);
  // the number can be hidden
  await page.eval(`K().learn.num = false; render(); return 1`);
  assert.equal(await page.exists('#learn [data-act="number"]'), false);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the Grown-up corner's Done stays on screen while the settings scroll", { skip }, async () => {
  for (const size of [SIZES.tablet, SIZES.phone]) {
    const page = await freshApp(size);
    await page.eval(SET_UP);
    const r = await page.eval(`renderParent(); open("parent"); const sh = document.querySelector("#parent .sheet"); sh.scrollTop = sh.scrollHeight; await new Promise((r) => setTimeout(r, 100));
      const d = document.querySelector('#parent .phead [data-act="close"]').getBoundingClientRect();
      return [sh.scrollTop > 500, document.elementFromPoint(d.left + d.width / 2, d.top + d.height / 2).textContent]`);
    assert.deepEqual(r, [true, "Done"]);
    await page.close();
  }
});

test("the Grown-up corner's sections fold: a name and a line each, and they stay open while it redraws", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  // the everyday sections come first; the rest wait under More settings
  const g = await page.eval(`renderParent(); open("parent");
    const vis = [...document.querySelectorAll("#pBody section.psec[data-fold]")].filter((e) => !e.closest("[hidden]")).map((e) => e.dataset.fold);
    return { vis, more: !!$("#pBody .pmore"), hidden: $("#pBody .pmorebox").hidden }`);
  assert.deepEqual(g.vis, ["holiday", "children", "jobs", "shop", "bonus", "review", "today"]);
  assert.deepEqual([g.more, g.hidden], [true, true]);
  const r = await page.eval(`$("#pBody .pmore").click(); await new Promise((r) => setTimeout(r, 100));
    const secs = [...document.querySelectorAll("#pBody section.psec[data-fold]")], shut = (k) => document.querySelector('#pBody [data-fold="' + k + '"]').classList.contains("shut");
    const before = [secs.length > 10, secs.filter((x) => !x.classList.contains("shut")).map((x) => x.dataset.fold), !!document.querySelector('#pBody [data-fold="age"] .pft small').textContent];
    document.querySelector('#pBody [data-fold="age"] .pfold').click();
    const opened = !shut("age") && document.querySelector('[data-f="learn-level"]').offsetParent !== null;
    renderParent(); // any change redraws the corner; the open ones stay open
    const kept = !shut("age");
    document.querySelector('#pBody [data-fold="age"] .pfold').click();
    return [...before, opened, kept, shut("age")]`);
  assert.deepEqual(r, [true, ["children"], true, true, true, true]);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the letter hunt: each find shows and says a different thing for the letter", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  // three different things for every letter, at both letter levels, American and British
  const short = await page.eval(`const bad = [];
    for (const acc of ["us", "uk"]) { state.settings.learn.accent = acc;
      for (const lv of ["abc", "sounds"]) for (let i = 0; i < itemsOf(learnLevel(lv)).length; i++) {
        K().learn = { level: lv, i, n: 0, num: true }; const th = huntThings(nowLearn());
        if (th.length !== HUNT || new Set(th.map((x) => x.word)).size !== HUNT) bad.push(acc + ":" + lv + ":" + nowLearn().g);
      } }
    state.settings.learn.accent = null; return bad`);
  assert.deepEqual(short, []);
  await page.eval(`K().learn = { level: "abc", i: 0, n: 0, num: true }; K().hunt = null; render(); __said.length = 0; return 1`);
  for (let i = 0; i < 3; i++) await page.click("#learn .hslot");
  const r = await page.eval(`return [[...document.querySelectorAll("#learn .hslot")].map((x) => x.textContent), __said.slice(0, 3)]`);
  assert.deepEqual(r[0], ["🍎", "🐜", "🐊"]);
  assert.deepEqual(r[1].map((x) => x.split("!")[0]), ["A is for apple", "A is for ant", "A is for alligator"]);
  // on to B and back to A: A's hunt starts again, so it can be done again
  await page.click('#learn [data-act="lnext"]'); await page.click('#learn [data-act="lprev"]');
  assert.deepEqual(await page.eval(`return [nowLearn().big, [...document.querySelectorAll("#learn .hslot")].map((x) => x.textContent)]`), ["A", ["?", "?", "?"]]);
  // X is at the end of its words
  await page.eval(`K().learn = { level: "abc", i: 23, n: 0, num: true }; K().hunt = null; render(); __said.length = 0; return 1`);
  await page.click("#learn .hslot"); await page.click("#learn .hslot");
  assert.deepEqual(await page.eval(`return __said.map((x) => x.split("!")[0])`), ["box ends in X", "fox ends in X"]);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("Age and learning: the age buttons say what Learn with me gives, and a new age offers its usual start", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`K().age = "little"; K().learn = { level: "abc", i: 4, n: 3, num: true }; pOpen.add("age"); renderParent(); open("parent");
    const lines = [...document.querySelectorAll('#pBody [data-act="age"] .al')].map((x) => x.textContent);
    document.querySelector('#pBody [data-act="age"][data-v="growing"]').click();
    const box = document.querySelector("#pBody .confirm").innerText, offers = [...document.querySelectorAll("#pBody .confirm button")].map((x) => x.dataset.act);
    document.querySelector('#pBody [data-act="ageset-learn"]').click();
    const after = [nowLearn().lv.id, nowLearn().big, nowLearn().N, [...document.querySelectorAll("#pBody .confirm button")].map((x) => x.dataset.act)];
    return [lines, /Age 5/.test(box) && /counts 11 to 20/.test(box), offers, after, !!document.querySelector('#pBody [data-fold="learn"]')]`);
  assert.deepEqual(r[0], ["📚 Learn with me: not yet. It starts at age 4.", "📚 Learn with me: letters A to Z, and counting 1 to 20.",
    "📚 Learn with me: starts at letter sounds, and counting 11 to 20.", "📚 Learn with me: starts at three-letter words, and counting 11 to 20."]);
  assert.deepEqual(r.slice(1), [true, ["ageset-yes", "ageset-learn", "cancel"], ["sounds", "A", 14, ["ageset-yes", "cancel"]], false]);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("Also practise a word: under a letter, made only of the letters met so far", { skip }, async () => {
  const page = await freshApp(SIZES.phone);
  await page.eval(SET_UP);
  // off by default; turned on at a, m, s (too few letters for a word), a word with the s in it; "map" from p, in
  // the US order. On Letters A to Z at B, a word with b in it
  const r = await page.eval(`K().learn = { level: "sounds", i: 2, n: 0, num: true }; render();
    const before = document.querySelectorAll("#learn .wordt").length;
    pOpen.add("age"); renderParent(); open("parent"); const el = document.querySelector('[data-f="learn-word"]'); el.checked = true; el.dispatchEvent(new Event("input", { bubbles: true })); closeAll(); render();
    const wd = () => [...document.querySelectorAll("#learn .wordt .wlet")].map((x) => x.textContent).join("");
    const early = wd();
    K().learn.level = "abc"; K().learn.i = 1; render(); const abc = wd();
    K().learn.level = "sounds"; K().learn.i = 4; render();
    return [before, early, abc, wd(), document.documentElement.scrollWidth <= innerWidth + 1]`);
  assert.deepEqual(r, [0, "six", "bat", "map", true]);
  await page.eval(`__clips.length = 0; __said.length = 0; return 1`);
  await page.click('#learn .wordt [data-act="wblend"]');
  await page.waitFor(`__said.length === 1`);
  assert.deepEqual(await page.eval(`return [__clips, __said[0], nowLearn().big]`), [["m", "a", "p"], "map!", "P"]);
  // ⬅ ➜ go through more words to read, saying each, and round again
  const wd = `[...document.querySelectorAll("#learn .wordt .wlet")].map((x) => x.textContent).join("")`;
  await page.eval(`__said.length = 0; return 1`);
  await page.click('#learn .lsec.l2 [data-act="pwnext"]');
  const next = await page.eval(`return [${wd}, __said.at(-1), practiceList(K(), nowLearn()).length]`);
  assert.equal(next[0], "pan"); assert.equal(next[1], "pan."); assert.ok(next[2] >= 3, "more than a couple to go through");
  await page.click('#learn .lsec.l2 [data-act="pwprev"]');
  await page.click('#learn .lsec.l2 [data-act="pwprev"]');
  assert.equal(await page.eval(`return ${wd} === practiceList(K(), nowLearn()).at(-1).w && nowLearn().big === "P"`), true, "back from the first goes round to the last, and the letter stays");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the Learn card's blocks: letter and number apart, and nothing spills out on a small phone", { skip }, async () => {
  for (const width of [320, 375]) {
    const page = await freshApp({ width, height: 800, mobile: true });
    await page.eval(SET_UP);
    const r = await page.eval(`K().age = "growing"; K().learn = { ...K().learn, level: "abc", i: 0, word: true }; render();
      const heads = [...document.querySelectorAll("#learn .lsec h4")].map((x) => x.textContent), out = [];
      for (const lv of ["abc", "sounds", "cvc", "sight", "sentence", "rctrl"]) { K().learn.level = lv; K().learn.i = 1; render();
        for (const sec of document.querySelectorAll("#learn .lsec")) { const b = sec.getBoundingClientRect();
          for (const x of sec.querySelectorAll("button")) { const r = x.getBoundingClientRect(); if (r.right > b.right + 1 || r.left < b.left - 1) out.push(lv + ": " + (x.getAttribute("aria-label") || x.textContent)); } } }
      return [heads, document.querySelectorAll("#learn .lsec.l1 .lcol").length, out]`);
    assert.deepEqual(r, [["Letter and number", "Read a word", "Today"], 2, []], `at ${width}px`);
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});

test("more levels: vowel teams and bossy r after silent e, sight words and sentences read along", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  // the order, and the last silent-e word goes on to vowel teams, the last vowel team to bossy r
  const order = await page.eval(`return LEARN_LEVELS.map((l) => l.id)`);
  assert.deepEqual(order, ["abc", "sounds", "cvc", "sight", "sentence", "digraph", "blend", "silent", "team", "rctrl"]);
  const steps = await page.eval(`const k = K(), seen = [];
    k.learn = { ...k.learn, level: "silent", i: itemsOf(learnLevel("silent")).length - 1 }; nextItem(k); seen.push(k.learn.level, nowLearn().w.w);
    k.learn.i = itemsOf(learnLevel("team")).length - 1; nextItem(k); seen.push(k.learn.level, nowLearn().w.w);
    k.learn.i = itemsOf(learnLevel("rctrl")).length - 1; nextItem(k); seen.push(k.learn.level);
    return seen`);
  assert.deepEqual(steps, ["team", "rain", "rctrl", "car", "abc"], "the last level goes round to the first");
  // a vowel team says its long vowel, bossy r its own sound
  await page.eval(`K().learn = { ...K().learn, level: "team", i: 0 }; render(); __clips.length = 0; return 1`);
  await page.click('#learn .wordt [data-act="wblend"]');
  await page.waitFor(`__said.length > 0`);
  assert.deepEqual(await page.eval(`return __clips`), ["r", "a_e", "n"]);
  await page.eval(`K().learn.level = "rctrl"; K().learn.i = 0; render(); __clips.length = 0; return 1`);
  await page.click('#learn .wordt [data-act="wblend"]');
  await page.waitFor(`__clips.length === 2`);
  assert.deepEqual(await page.eval(`return __clips`), ["c", "ar"]);
  // a sight word: the word, then its phrase; 🔤 spells it
  await page.eval(`K().learn.level = "sight"; K().learn.i = 0; render(); __said.length = 0; return 1`);
  assert.equal(await page.text("#learn .ltile.sightw .big"), "the");
  await page.click('#learn .ltile.sightw');
  await page.click('#learn [data-act="spell"]');
  assert.deepEqual(await page.eval(`return __said`), ["the. the sun.", "t, h, e. the."]);
  // a sentence: each word lit as it's said, then the whole sentence
  await page.eval(`K().learn.level = "sentence"; K().learn.i = 0; render(); __said.length = 0; window.__lit = [];
    speechSynthesis.speak = (u) => { __said.push(u.text); setTimeout(() => { u.onstart && u.onstart(); __lit.push([...document.querySelectorAll("#learn .sword")].findIndex((x) => x.classList.contains("lit"))); }, 0); }; return 1`);
  assert.equal(await page.eval(`return [...document.querySelectorAll("#learn .sword")].map((x) => x.textContent).join(" ")`), "The cat is big.");
  await page.click('#learn [data-act="sread"]');
  await page.waitFor(`__said.length === 5`);
  assert.deepEqual(await page.eval(`return [__said, __lit.slice(0, 4)]`), [["The", "cat", "is", "big", "The cat is big."], [0, 1, 2, 3]]);
  // the big screen shows them too
  await page.eval(`open("learnbig"); renderLearnBig(); return 1`);
  assert.equal(await page.eval(`return document.querySelectorAll("#lbBody .lbsent .sword").length`), 4);
  await page.eval(`K().learn.level = "sight"; renderLearnBig(); return 1`);
  assert.equal(await page.text("#lbBody .lbl .big"), "the");
  assert.equal(await page.eval(`return document.documentElement.scrollWidth <= innerWidth + 1`), true);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("in the mix: untick a level that's done, the child goes round the rest, tick it to bring it back", { skip }, async () => {
  const page = await freshApp(SIZES.phone);
  await page.eval(SET_UP);
  const tick = (id, on) => `{ const el = document.querySelector('#pBody [data-f="learn-mix"][data-v="${id}"]'); el.checked = ${on}; el.dispatchEvent(new Event("input", { bubbles: true })); }`;
  const r = await page.eval(`K().learn = { ...K().learn, level: "abc", i: 3 }; pOpen.add("age"); open("parent"); renderParent();
    const all = document.querySelectorAll('#pBody [data-f="learn-mix"]:checked').length, here = document.querySelector("#pBody .mixl .now").closest("label").querySelector("b").textContent;
    ${tick("abc", false)} const moved = [K().learn.level, K().learn.i];
    ${tick("sounds", false)} ${tick("digraph", false)} ${tick("blend", false)} ${tick("silent", false)} ${tick("team", false)} ${tick("rctrl", false)}
    const k = K(); k.learn.level = "sentence"; k.learn.i = itemsOf(learnLevel("sentence")).length - 1; nextItem(k); const round = k.learn.level;
    ${tick("abc", true)} const back = K().learn.mix;
    return [all, here, moved, round, back, document.querySelectorAll('#pBody [data-f="learn-word"]').length]`);
  assert.deepEqual(r, [10, "Letters A to Z", ["sounds", 0], "cvc", ["abc", "cvc", "sight", "sentence"], 0]);
  // the last one can't be unticked; picking a level that's out of the mix ticks it
  const r2 = await page.eval(`K().learn.mix = ["cvc"]; K().learn.level = "cvc"; renderParent(); ${tick("cvc", false)}
    const kept = [K().learn.mix, notice];
    const sel = document.querySelector('#pBody [data-f="learn-level"]'); sel.value = "team"; sel.dispatchEvent(new Event("input", { bubbles: true }));
    return [kept, K().learn.level, K().learn.mix]`);
  assert.deepEqual(r2, [[["cvc"], "Keep at least one level ticked."], "team", ["cvc", "team"]]);
  assert.equal(await page.eval(`return document.documentElement.scrollWidth <= innerWidth + 1 && document.querySelector("#parent .sheet").scrollWidth <= document.querySelector("#parent .sheet").clientWidth + 1`), true);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("the big Learn screen shows the whole card: the hunt, the word to read and today, and fits a tablet", { skip }, async () => {
  for (const size of [SIZES.tablet, SIZES.portrait]) {
    const page = await freshApp(size);
    await page.eval(SET_UP);
    await page.eval(`K().age = "growing"; K().learn = { ...K().learn, level: "abc", i: 0, word: true }; render(); return 1`);
    await page.click('#learn [data-act="learn-big"]');
    const r = await page.eval(`const b = document.querySelector("#lbBody"), sh = document.querySelector("#learnbig .sheet");
      return [[...b.querySelectorAll(".lsec h4")].map((x) => x.textContent), b.querySelectorAll(".hslot").length, !!b.querySelector('[data-act="pwnext"]'),
        b.querySelectorAll('.wxb [data-act="wx"]').length, !!b.querySelector('[data-act="days"]'), sh.scrollHeight <= sh.clientHeight + 1]`);
    assert.deepEqual(r, [["Letter and number", "Read a word", "Today"], 3, true, 6, true, true], `${size.width}×${size.height}: all three blocks, on one screen`);
    // what's tapped there works and shows there: a find, the next word, the weather
    await page.click('#lbBody [data-act="hunt"]');
    await page.click('#lbBody [data-act="pwnext"]');
    await page.click('#lbBody [data-act="wx"]');
    const after = await page.eval(`return [document.querySelectorAll("#lbBody .hslot.on").length, [...document.querySelectorAll("#lbBody .wordt .wlet")].map((x) => x.textContent).join(""), document.querySelectorAll('#lbBody .wxb [aria-pressed="true"]').length, !document.querySelector("#learnbig").hidden]`);
    assert.deepEqual(after, [1, "hat", 1, true]);
    assert.deepEqual(page.errors, []);
    await page.close();
  }
});

test("the big Learn screen: ⤢ opens it, it works like the card, and a grown-up can turn it off", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  await page.click('#learn [data-act="learn-big"]');
  assert.ok(await page.exists("#learnbig"), "it opens");
  assert.equal(await page.text("#lbBody .lbl .big"), "Aa");
  // big enough to fill the screen, and nothing hangs off it
  const size = await page.eval(`const r = document.querySelector("#learnbig .sheet").getBoundingClientRect(); return [r.width > innerWidth * 0.8, r.bottom <= innerHeight + 1]`);
  assert.deepEqual(size, [true, true]);
  // ➜ goes on, on both the big screen and the card
  await page.click('#lbBody [data-act="lnext"]');
  assert.equal(await page.text("#lbBody .lbl .big"), "Bb");
  assert.match(await page.text("#learn .ltile .big"), /^B/);
  // ⬅ goes back one, and is greyed out at the first letter of the level
  await page.click('#lbBody [data-act="lprev"]');
  assert.deepEqual(await page.eval(`return [nowLearn().big, __said.at(-1), document.querySelector('#lbBody [data-act="lprev"]').disabled, document.querySelector('#learn [data-act="lprev"]').disabled]`), ["A", "A. A is for Apple.", true, true]);
  await page.click('#lbBody [data-act="lnext"]');
  // the number counts with its own dots, one number at a time: each dot lights as its number is said
  await page.eval(`K().learn.n = 2; renderLearn(); __said.length = 0; window.__litAt = [];
    speechSynthesis.speak = (u) => { __said.push(u.text); setTimeout(() => { u.onstart && u.onstart(); __litAt.push(document.querySelectorAll("#lbBody .frame i.lit").length); }, 0); }; return 1`);
  await page.click('#lbBody [data-act="number"]');
  await page.waitFor(`__litAt.length === 3`);
  assert.deepEqual(await page.eval(`return [__said, __litAt]`), [["1", "2", "3"], [1, 2, 3]]);
  // ⬅ under the number goes back one; at 1 it's greyed out
  await page.click('#lbBody [data-act="lprev-num"]'); await page.click('#lbBody [data-act="lprev-num"]');
  assert.deepEqual(await page.eval(`return [nowLearn().N, __said.at(-1), document.querySelector('#lbBody [data-act="lprev-num"]').disabled]`), [1, "1", true]);
  // a word: tap the picture and its big letters light up as they're sounded
  await page.eval(`K().learn.level = "cvc"; K().learn.i = 0; renderLearn(); __clips.length = 0; __said.length = 0; return 1`);
  assert.deepEqual(await page.eval(`return [...document.querySelectorAll("#lbBody .wlet")].map((x) => x.textContent)`), ["c", "a", "t"]);
  await page.click('#lbBody [data-act="wblend"]');
  await page.waitFor(`__said.length === 1`);
  assert.deepEqual(await page.eval(`return [__clips, __said[0]]`), [["c", "a", "t"], "cat!"]);
  // ✕ closes it
  await page.click('#learnbig [data-act="close"]');
  assert.equal(await page.exists("#learnbig"), false);
  // turned off in the Grown-up corner: no ⤢
  await page.eval(`renderParent(); open("parent"); const el = document.querySelector('[data-f="learn-bigview"]'); el.checked = false; el.dispatchEvent(new Event("input", { bubbles: true })); closeAll(); render(); return 1`);
  assert.deepEqual(await page.eval(`return [state.settings.learn.big, !!document.querySelector('#learn [data-act="learn-big"]')]`), [false, false]);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("Count: a grown-up picks a start of 1 or 11, the number goes on past 10 up to 20, and the age's learning goes back to the age's start", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`K().age = "growing"; K().learn.n = 4; render();
    const before = [numBase(), nowLearn().N];
    const pick = (v) => { pOpen.add("age"); renderParent(); open("parent"); const el = document.querySelector('#pBody [data-f="learn-from"]'); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
    pick("1"); const one = [numBase(), nowLearn().N, document.querySelector('#pBody [data-f="learn-number"]').options[0].textContent,
      document.querySelector('#pBody [data-f="learn-from"]').value];
    closeAll(); render(); const kept = [K().learn.from, nowLearn().N];
    const nx = () => { document.querySelector('#learn [data-act="lnext-num"]').click(); return nowLearn().N; };
    K().learn.n = 9; render(); const past = [nowLearn().N, nx(), nx()];
    K().learn.n = 19; render(); const round = [nowLearn().N, nx()];
    learnNext(K()); const auto = nowLearn().N;
    pick("11"); const eleven = [numBase(), nowLearn().N];
    pick("1"); document.querySelector('#pBody [data-act="age"][data-v="little"]').click(); document.querySelector('#pBody [data-act="age"][data-v="growing"]').click();
    const btn = document.querySelector('#pBody [data-act="ageset-learn"]'); if (btn) btn.click(); else { K().learn.level = startLevel(K().age); delete K().learn.from; }
    return [before, one, kept, past, round, auto, eleven, document.querySelectorAll('#pBody [data-f="learn-number"] option').length, numBase(), K().learn.from]`);
  assert.deepEqual(r, [[11, 15], [1, 1, "1", "1"], [1, 1], [10, 11, 12], [20, 1], 2, [11, 11], 10, 11, null]);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("Learn with me starts at A and 1 and moves on one at each new part of the day", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const base = await page.eval(`return numBase()`);
  const now = () => page.eval(`renderLearn(); const { big, N } = nowLearn(); return [big, N, $("#learn .ltile .big").firstChild.textContent]`);
  assert.deepEqual(await now(), ["A", base, "A"], "a new family starts at A and the first number");
  assert.deepEqual(await now(), ["A", base, "A"], "and stays there for the rest of this part of the day");
  // the clock moves on to another part of the day (the screen saw the last one in the morning)
  await page.eval(`state.settings.learn.at = todayKey() + " earlier"; return 1`);
  assert.deepEqual(await now(), ["B", base + 1, "B"], "the next part of the day has the next letter and number");
  await page.eval(`state.settings.learn.at = shiftKey(todayKey(), -3) + " evening"; return 1`);
  assert.deepEqual(await now(), ["C", base + 2, "C"], "days nobody opened are skipped, not counted");
  // a part of the day with no jobs today doesn't move it on
  const kept = await page.eval(`const p = partForHour(), k = K(), saved = k.parts[p]; k.parts[p] = [];
    state.settings.learn.at = todayKey() + " earlier"; renderLearn(); const r = nowLearn().big; k.parts[p] = saved; return r`);
  assert.equal(kept, "C", "a part with no jobs is skipped");
  // data from 1.2.6, with a grown-up's weekly pick, starts again at A
  const old = await page.eval(`const r = clone(state); r.settings.learn = { on: true, pick: { week: mondayKey(), letter: 22, number: 3 } }; delete r.kids[0].learn;
    state = normalize(r); renderLearn(); const { big, N } = nowLearn(); return [big, N]`);
  assert.deepEqual(old, ["A", base]);
  await page.close();
});

// ---------- missed days ----------

test("a grown-up can tick a missed job on yesterday, with its stars and sticker, and undo it", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`const yk = shiftKey(todayKey(), -1), k = K(), list = tasks("evening", yk);
    k.days[yk] = { done: {}, mood: null, got: {}, read: 0 };
    for (const t of list.slice(0, -1)) k.days[yk].done[t.id] = { at: Date.now(), s: jobStars(t) };
    save(); window.__yk = yk; window.__last = list[list.length - 1].id; window.__b0 = bank(); openDay(yk, true);
    return { canFix: !!document.querySelector('#dvBody [data-act="dv-fix"]') }`);
  assert.equal(r.canFix, true);
  await page.click('#dvBody [data-act="dv-fix"]');
  assert.equal(await page.text("#gateTitle"), "A grown-up fixes this day");
  await gateIn(page);
  await page.click(`#dvBody [data-act="dv-tick"][data-id="${await page.eval(`return __last`)}"]`);
  const after = await page.eval(`return { up: bank() - __b0, sticker: K().days[__yk].got.evening || null, late: K().days[__yk].done[__last].late }`);
  assert.ok(after.up >= 1 && after.sticker && after.late, JSON.stringify(after));
  await page.click(`#dvBody [data-act="dv-tick"][data-id="${await page.eval(`return __last`)}"]`);
  const undone = await page.eval(`return { up: bank() - __b0, sticker: K().days[__yk].got.evening || null }`);
  assert.deepEqual(undone, { up: 0, sticker: null }, "undo takes back the tick and the sticker it gave");
  await page.close();
});

test("at night, a grown-up can open the sleeping screen for 30 minutes behind the sum", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  // wall mode with a sleep time that started an hour ago, so it's night now
  await page.eval(`const hm = (d) => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    Object.assign(state.settings.wall, { on: true, sleep: hm(new Date(Date.now() - 3600e3)), wake: hm(new Date(Date.now() + 3600e3)) });
    save(); wallTick(); return 1`);
  assert.equal(await page.exists("#sleep"), true, "the sleep screen shows at night");
  await page.click('#sleep [data-act="wake"]');
  assert.equal(await page.text("#gateTitle"), "A grown-up opens the screen");
  await page.eval(`$("#gateIn").value = "0"; $("#gateForm").requestSubmit(); await new Promise((r) => setTimeout(r, 200)); wallTick(); return 1`);
  assert.equal(await page.exists("#gate"), true, "a wrong answer keeps it asleep");
  const box = await page.eval(`const el = $("#gateIn"); return { boxes: document.querySelectorAll("#gateIn").length, value: el.value, focused: document.activeElement === el, red: el.classList.contains("wrong"), selected: el.selectionStart === 0 && el.selectionEnd === el.value.length }`);
  assert.deepEqual(box, { boxes: 1, value: "0", focused: true, red: true, selected: true }, "after a wrong answer it stays in the box, red and selected, ready for the next try");
  const typed = await page.eval(`const el = $("#gateIn"); el.setRangeText("2", 0, el.value.length, "end"); el.dispatchEvent(new InputEvent("input", { bubbles: true, data: "2", inputType: "insertText" }));
    const a = { value: el.value, red: el.classList.contains("wrong") };
    el.value = "0"; el.classList.add("wrong"); el.setSelectionRange(1, 1); el.setRangeText("5", 1, 1, "end"); el.dispatchEvent(new InputEvent("input", { bubbles: true, data: "5", inputType: "insertText" }));
    return [a, el.value]`);
  assert.deepEqual(typed, [{ value: "2", red: false }, "5"], "the next digit typed replaces the wrong answer, even with the caret beside it");
  await gateIn(page);
  await page.eval(`wallTick(); return 1`);
  assert.equal(await page.exists("#sleep"), false, "the right answer opens the children's screen");
  assert.equal(await page.exists('#jobs [data-act="toggle"]'), true, "and the jobs can be ticked");
  const left = await page.eval(`return Math.round((wakeUntil - Date.now()) / 60e3)`);
  assert.equal(left, 30);
  // half an hour later, while someone is still tapping, it waits; once nobody has tapped for a minute, it sleeps
  await page.eval(`wakeUntil = Date.now() - 1000; lastTouch = Date.now(); wallTick(); return 1`);
  assert.equal(await page.exists("#sleep"), false, "not in the middle of a tap");
  await page.eval(`lastTouch = Date.now() - 61e3; wallTick(); return 1`);
  assert.equal(await page.exists("#sleep"), true, "back to sleep after the half hour");
  await page.close();
});

test("privacy: the fonts are inside the page, nothing is fetched from anywhere else, and the corner says what's sent", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`await document.fonts.ready; await document.fonts.load("700 20px Fredoka"); await document.fonts.load("800 14px Nunito");
    const outside = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => new URL(u).origin !== location.origin && !u.startsWith("data:"));
    renderParent(); open("parent");
    const sec = document.querySelector('#pBody [data-fold="privacy"]');
    return { fonts: [document.fonts.check("700 20px Fredoka"), document.fonts.check("800 14px Nunito")], outside, text: sec.textContent }`);
  assert.deepEqual(r.fonts, [true, true], "both typefaces load from inside the page");
  assert.deepEqual(r.outside, [], "no request leaves for another site");
  assert.match(r.text, /Stays on this screen/);
  assert.match(r.text, /Weather\. Off, so nothing is sent/);
  assert.match(r.text, /asks 127\.0\.0\.1:\d+, where it came from, whether there's a newer version/);
  await page.eval(`state.settings.weather.place = { name: "Springfield", lat: 40.1, lon: -89.6 }; save(); renderParent(); return 1`);
  assert.match(await page.eval(`return document.querySelector('#pBody [data-fold="privacy"]').textContent`), /Open-Meteo.*rounded to about 1 km/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

// a computer's browser with one voice of its own and one that runs online (like Chrome's "Google US English")
const TWO_VOICES = `speechSynthesis.getVoices = () => [{ name: "Samantha", lang: "en-US", localService: true }, { name: "Google US English", lang: "en-US", localService: false }]; voicePick = undefined;
  window.SpeechSynthesisUtterance = function (t) { this.text = t; };`; // made-up voices can't go on a real utterance

test("privacy levels: the top of the Grown-up corner says how private this screen is, from Closed to the online voice", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const lv = (n) => `$('#pBody .pcard [data-act="plevel"][data-v="${n}"]').click(); await new Promise((r) => setTimeout(r, 100));`;
  const now = `({ head: $("#pBody .pcard h3").textContent, warn: $("#pBody .pcard").classList.contains("warn"), level: privLevel(), on: state.settings.weather.on, tile: $("#wxNow").hidden,
    voice: bestVoice() && bestVoice().name, card: $("#pBody .pcard").textContent, pressed: $('#pBody .pcard [aria-pressed="true"]').dataset.v, choices: document.querySelectorAll('#pBody .pcard [data-act="plevel"]').length })`;
  const r = await page.eval(`${TWO_VOICES} state.settings.weather.place = { name: "Springfield", lat: 40.1, lon: -89.6 }; save(); renderParent(); open("parent");
    const short = { one: $("#pBody .pcard").classList.contains("short"), pick: !!$('#pBody .pcard [data-act="plevel"]'), head: $("#pBody .pcard h3").textContent };
    $('#pBody .pcard [data-act="priv-open"]').click(); await new Promise((r) => setTimeout(r, 100));
    const first = $("#pBody").firstElementChild.firstElementChild.classList.contains("pintro");
    const two = ${now}; say("Well done Maya"); const said = window.__said.length;
    ${lv(3)} const three = ${now};
    ${lv(1)} const one = ${now};
    ${lv(2)} const back = ${now};
    return { short, first, two, said, three, one, back, detail: $('#pBody [data-fold="privacy"]').textContent }`);
  assert.deepEqual([r.short.one, r.short.pick], [true, false], "day to day, the card is one line; the picker is a tap away");
  assert.match(r.short.head, /Weather only/);
  assert.equal(r.first, true, "a line about Star Garden comes first");
  assert.equal(r.two.level, 2);
  assert.match(r.two.head, /Weather only: just your town's position is sent/);
  assert.equal(r.two.voice, "Samantha", "the voice on the device, though the online one ranks well");
  assert.equal(r.two.choices, 3, "three levels where the browser has an online voice");
  assert.equal(r.said, 1);
  assert.deepEqual([r.three.level, r.three.voice, r.three.warn, r.three.pressed], [3, "Google US English", true, "3"]);
  assert.match(r.three.head, /Weather and online voice: the words it reads go to Google/);
  assert.deepEqual([r.one.level, r.one.on, r.one.tile, r.one.voice, r.one.warn], [1, false, true, "Samantha", false], "Closed: no weather (its tile goes too) and the device's voice");
  assert.match(r.one.head, /Closed: nothing is sent/);
  assert.match(r.one.card, /Off: nothing is sent/);
  assert.deepEqual([r.back.level, r.back.on], [2, true]);
  // a device with only its own voices has two levels; one with only an online voice says nothing until a grown-up allows it
  const r2 = await page.eval(`speechSynthesis.getVoices = () => [{ name: "Samantha", lang: "en-US", localService: true }]; voicePick = undefined; renderParent();
    const local = document.querySelectorAll('#pBody .pcard [data-act="plevel"]').length;
    speechSynthesis.getVoices = () => [{ name: "Google US English", lang: "en-US", localService: false }]; voicePick = undefined;
    window.__said = []; say("Well done Maya"); renderParent(); return { local, said: window.__said.length, pick: bestVoice(), card: $("#pBody .pcard").textContent }`);
  assert.equal(r2.local, 2);
  assert.equal(r2.said, 0);
  assert.equal(r2.pick, false);
  assert.match(r2.card, /No voice of its own/);
  // another screen chose the online voice, and this browser has none: it says so, and the level is what's true here
  const r3 = await page.eval(`state.settings.voice = "online"; speechSynthesis.getVoices = () => [{ name: "Samantha", lang: "en-US", localService: true }]; voicePick = undefined; renderParent();
    return { level: privLevel(), card: $("#pBody .pcard").textContent }`);
  assert.equal(r3.level, 2);
  assert.match(r3.card, /Another screen chose the online voice/);
  // weather on with no town: nothing is sent yet, and the card offers the way to the town
  await page.eval(`state.settings.voice = "device"; state.settings.weather.place = null; save(); renderParent(); return 1`);
  assert.match(await page.text("#pBody .pcard h3"), /nothing is sent until you choose a town/);
  await page.click('#pBody .pcard [data-act="wx-open"]');
  assert.equal(await page.eval(`return !!$('#pBody [data-fold="weather"] #pWxQ') && !$("#pBody .pmorebox").hidden`), true, "opens More settings at the Weather section");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("set-up guide: a privacy step with the three levels, and the town only when the weather is on", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  const r = await page.eval(`${TWO_VOICES} wzGo("Privacy");
    const body = $("#wzBody").textContent, town = !!$("#wzBody #pWxQ"), pressed = $('#wzBody [data-act="plevel"][aria-pressed="true"]').dataset.v;
    $('#wzBody [data-act="plevel"][data-v="1"]').click(); await new Promise((r) => setTimeout(r, 100));
    const off = { on: state.settings.weather.on, town: !!$("#wzBody #pWxQ"), english: !!$("#wzBody .accents [aria-pressed=true]") && /from this device/.test($("#wzBody .accents + p").textContent) };
    wzGo("Your week"); const week = $("#wzBody").textContent;
    return { body, town, pressed, off, weekWeather: /Town or city/.test(week) }`);
  assert.match(r.body, /How private should this screen be/);
  assert.match(r.body, /Closed/);
  assert.match(r.body, /Weather only/);
  assert.match(r.body, /Weather and online voice/);
  assert.equal(r.pressed, "2", "Weather only to start with, and nothing is sent before a town is chosen");
  assert.equal(r.town, true);
  assert.deepEqual(r.off, { on: false, town: false, english: true }, "Closed: no town, and the English picked from the device, shown and changeable");
  assert.equal(r.weekWeather, false, "no town to choose on Your week");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("Indian English: a town in India picks British spelling and sounds with an Indian voice", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`state.settings.weather.place = { name: "Pune", lat: 18.5, lon: 73.9, cc: "IN" }; state.settings.learn.accent = null;
    speechSynthesis.getVoices = () => [{ name: "Samantha", lang: "en-US", localService: true }, { name: "Daniel", lang: "en-GB", localService: true }, { name: "Rishi", lang: "en-IN", localService: true }]; voicePick = undefined;
    const india = [accent(), spelling(), bestVoice().name, itemsOf(learnLevel("sounds")).slice(0, 4).join("")];
    speechSynthesis.getVoices = () => [{ name: "Samantha", lang: "en-US", localService: true }, { name: "Daniel", lang: "en-GB", localService: true }]; voicePick = undefined;
    const noIndianVoice = bestVoice().name;
    state.settings.weather.place = { name: "Austin", lat: 30.3, lon: -97.7, cc: "US" }; voicePick = undefined;
    const us = [accent(), spelling(), bestVoice().name];
    renderParent(); open("parent"); const opts = [...document.querySelectorAll('#pBody .accents [data-act="accent-set"]')].map((o) => o.dataset.v);
    return { india, noIndianVoice, us, opts }`);
  assert.deepEqual(r.india, ["in", "uk", "Rishi", "satp"]);
  assert.equal(r.noIndianVoice, "Daniel", "a British voice when there's no Indian one");
  assert.deepEqual(r.us, ["us", "us", "Samantha"]);
  assert.deepEqual(r.opts, ["us", "uk", "in"]);
  // no town (the weather off): a phone left on US English in India goes by its time zone; a British phone by its language
  const r2 = await page.eval(`state.settings.weather.place = null; const R = Intl.DateTimeFormat.prototype.resolvedOptions;
    const tzOf = (tz) => { Intl.DateTimeFormat.prototype.resolvedOptions = function () { return { ...R.call(this), timeZone: tz }; }; };
    const lang = (l) => Object.defineProperty(navigator, "language", { get: () => l, configurable: true });
    lang("en-US"); tzOf("Asia/Kolkata"); const kolkata = [accent(), deviceRegion().from];
    tzOf("America/Chicago"); const chicago = accent();
    lang("en-GB"); tzOf("Asia/Kolkata"); const gb = accent();
    renderParent(); const label = document.querySelector("#pBody .accents + p").textContent;
    Intl.DateTimeFormat.prototype.resolvedOptions = R; return { kolkata, chicago, gb, label }`);
  assert.deepEqual(r2.kolkata, ["in", "this device's time zone"]);
  assert.equal(r2.chicago, "us");
  assert.equal(r2.gb, "uk", "a language set to a country other than the US is taken as it is");
  assert.match(r2.label, /Picked for you from this device's language: British English/);
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("set-up guide: Quick start asks only privacy and the children, then it's ready with the suggestions", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.click('#wzBody [data-act="wz-quick"]');
  const r = await page.eval(`return { steps: wzSteps(), now: wzSteps()[wz.step], town: !!$("#wzBody #pWxQ") }`);
  assert.deepEqual(r.steps, ["Welcome", "Privacy", "Children", "Ready"]);
  assert.equal(r.now, "Privacy");
  assert.equal(r.town, true, "the town is chosen with the weather");
  await page.click('#wzBody [data-act="wz-next"]');
  await page.eval(`$("#pName").value = "Maya"; $("#pName").dispatchEvent(new Event("input", { bubbles: true })); return 1`);
  await page.click('#wzBody [data-act="wz-next"]');
  assert.match(await page.text("#wzBody"), /Ready-made for each age/);
  assert.match(await page.text("#wzBody"), /Try it as it is for a week/, "no need to get it perfect on the first evening");
  await page.click('#wzBody [data-act="wz-done"]');
  await page.waitFor(`state.settings.setup === true && $("#welcome").hidden`);
  const k = await page.eval(`return { name: K().name, jobs: allTasksFor(K()).length, rewards: K().rewards.length }`);
  assert.equal(k.name, "Maya");
  assert.ok(k.jobs > 3 && k.rewards > 2, "the age's suggested jobs and rewards are in place");
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("printouts: the week's chart and a reward ticket carry the child's name, picture and colour, and the goal", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const chart = await page.eval(`window.print = () => {}; printCharts([K()], false);
    const sec = $("#printArea .pchart"), k = K();
    return { title: sec.querySelector("h1").textContent, pic: sec.querySelector(".pav").textContent, deep: sec.style.getPropertyValue("--deep"),
      goal: sec.querySelector(".pgoal b").textContent, want: [k.avatar, colorOf(k)[4], goalReward(k).label] }`);
  assert.equal(chart.title, "Maya's week", "the chart is the child's, by name");
  assert.deepEqual([chart.pic, chart.deep, chart.goal], chart.want, "with their picture, a strong version of their colour, and the reward they're saving for");
  const ticket = await page.eval(`const k = K(); k.color = "lavender"; printDoc(PRINT_CSS + ticketHtml(k, goalReward(k), Date.now()));
    const t = $("#printArea .pticket");
    return { title: t.querySelector(".kind").textContent.trim(), pic: t.querySelector(".pav").textContent, deep: getComputedStyle(t).getPropertyValue("--deep").trim() }`);
  assert.deepEqual(ticket, { title: "🎟️ Maya's reward ticket", pic: await page.eval(`return K().avatar`), deep: "#7A58C2" }, "the ticket is the child's own, in the colour picked for them");
  await page.close();
});

test("days more than a week ago stay read-only", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  await page.eval(`openDay(shiftKey(todayKey(), -8), true); return 1`);
  assert.equal(await page.exists('#dvBody [data-act="dv-fix"]'), false);
  assert.match(await page.text("#dvBody"), /can't be changed/);
  await page.close();
});

// ---------- backups and starting over ----------

test("settling in: a job skipped on the days the others were done is offered to keep or remove", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  // a week of mornings: every job ticked but two; a job added yesterday and a quiet daytime don't count
  const r = await page.eval(`const k = K(), all = k.parts.morning.filter((t) => !daysOf(t));
    for (const p of PARTS) for (const t of k.parts[p.id]) delete t.since;
    const [a, b] = all.slice(-2), fresh = { id: "tnew", icon: "🧦", label: "Socks on", since: shiftKey(todayKey(), -1) };
    k.parts.morning.push(fresh);
    for (let n = 1; n <= 7; n++) { const dk = shiftKey(todayKey(), -n); k.days[dk] = { done: {}, mood: null, got: {}, read: 0 };
      for (const t of tasks("morning", dk)) if (![a.id, b.id, fresh.id].includes(t.id)) k.days[dk].done[t.id] = { at: Date.now(), s: 1 }; }
    save(); renderParent(); open("parent"); window.__a = a.id; window.__b = b.id;
    return { list: untickedJobs(k).map((x) => x.t.id).sort(), want: [a.id, b.id].sort() }`);
  assert.deepEqual(r.list, r.want, "only the two skipped jobs, not the new one");
  const card = await page.text("#pBody .settle");
  assert.match(card, /A quick check on the jobs/);
  assert.match(card, /skipped on \d days/);
  assert.match(card, /photo of Maya's own things/, "while no job has a photo, the tip says photos can come later");
  await page.click(`#pBody [data-act="settle-keep"][data-id="${await page.eval(`return __a`)}"]`);
  await page.click(`#pBody [data-act="settle-rm"][data-id="${await page.eval(`return __b`)}"]`);
  const after = await page.eval(`const k = K(); return { kept: !!findTask(__a)?.t.kept, gone: !findTask(__b), card: !!$("#pBody .settle"), left: untickedJobs(k).length }`);
  assert.deepEqual(after, { kept: true, gone: true, card: false, left: 0 });
  assert.deepEqual(page.errors, []);
  await page.close();
});

test("badges: a new one says ask a grown-up to print a certificate; the review says when and what for, and prints it", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`const k = K(); k.badges = {}; k.lvl = 0; k.lvlAt = {};
    k.days[todayKey()] = { done: {}, mood: null, got: {}, read: 0, extra: 30 };
    for (let n = 0; n < 20; n++) { const dk = shiftKey(todayKey(), -n); k.days[dk] ||= { done: {}, mood: null, got: {}, read: 0 }; const t = k.parts.morning.find((x) => /teeth/i.test(x.label)); k.days[dk].done[t.id] = { at: Date.now(), s: 1 }; }
    const pr = checkProgress(); celebrateProgress(pr);
    const cel = !$("#celAsk").hidden && /Ask a grown-up to print a certificate/.test($("#celAsk").textContent);
    closeAll(); openBadges(); const bd = $("#bdAsk").textContent;
    closeAll(); renderParent(); open("parent"); pOpen.add("review"); pMore = true; renderParent();
    const note = [...document.querySelectorAll("#pBody .revnotes li")].map((li) => li.textContent).find((t) => /New this week/.test(t)) || "";
    let printed = ""; window.print = () => {}; const was = printDoc; printDoc = (h) => { printed = h; };
    document.querySelector('#pBody .revnotes [data-act="print-cert"][data-v="b:teeth"]').click(); await new Promise((r) => setTimeout(r, 50));
    const fromList = [...document.querySelectorAll('#pBody .libitems [data-act="print-cert"]')].map((b) => b.dataset.v);
    printDoc = was;
    return { levelDate: k.lvlAt[1] === todayKey(), teeth: k.badges.teeth, cel, bd, note, printed, fromList }`);
  assert.equal(r.teeth, (await page.eval(`return todayKey()`)), "the badge keeps its date");
  assert.ok(r.levelDate, "and so does the garden level");
  assert.ok(r.cel, "the celebration says to ask a grown-up for a certificate");
  assert.match(r.bd, /Ask a grown-up to print a certificate/);
  assert.match(r.note, /New this week: .*grew into a Sprout.*Sparkly teeth, for brushing teeth 20 times/);
  assert.match(r.printed, /class="pcert"/); assert.match(r.printed, /Sparkly teeth/); assert.match(r.printed, /for brushing teeth 20 times/); assert.match(r.printed, /Colour me in/);
  assert.ok(r.fromList.includes("l:1") && r.fromList.includes("b:teeth") && r.fromList.includes("b:first"), "the Print section lists each level and badge earned");
  await page.close();
});

test("ask a grown-up: each thing a child can't do alone says so on screen", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  const r = await page.eval(`const k = K(); const ask = (el) => !!el && /Ask a grown-up/.test(el.textContent);
    k.days[todayKey()] = { done: {}, mood: null, got: {}, read: 0, extra: 999 }; render();
    const card = ask($("#reward")); openShop(); const shop = document.querySelectorAll("#shopGrid .askgu").length === document.querySelectorAll('#shopGrid [data-act="getit"]').length;
    closeAll(); openDay(shiftKey(todayKey(), -1)); const day = ask($("#dvBody"));
    closeAll(); k.code = CODES[0]; askCode(() => {}); const code = ask($("#codeBody"));
    closeAll(); const sleep = ask(document.querySelector("#sleep .wake"));
    const keep = k.rewards; k.rewards = []; render(); const empty = ask($("#reward")); openShop(); const emptyShop = ask($("#shopGrid")); k.rewards = keep; closeAll();
    return { card, shop, day, code, sleep, empty, emptyShop }`);
  assert.deepEqual(r, { card: true, shop: true, day: true, code: true, sleep: true, empty: true, emptyShop: true });
  await page.close();
});

test("backups: a reminder after two weeks, one tap saves, and a file restores", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  await page.eval(`for (let n = 1; n <= 4; n++) K().days[shiftKey(todayKey(), -n)] = { done: {}, got: {} }; save(); render(); return 1`);
  assert.equal(await page.eval(`return backupDue()`), true);
  assert.equal(await page.eval(`return document.querySelector(".icon-btn.lock").classList.contains("attn")`), true, "a dot on the lock");
  await page.eval(`renderParent(); open("parent"); return 1`);
  assert.match(await page.text("#pBody .bknudge"), /Time for a backup/);
  await page.click('#pBody .bknudge [data-act="bk-download"]');
  assert.equal(await page.eval(`return backupDue()`), false, "saving records the date");
  // restore: change the name, then load the backup file back
  const r = await page.eval(`const backup = JSON.stringify(state); state.kids[0].name = "Changed"; save(); renderParent();
    const input = $("#bkFile"), dt = new DataTransfer(); dt.items.add(new File([backup], "b.json")); input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 300));
    $('#pBody [data-act="bk-restore-yes"]').click(); await new Promise((r) => setTimeout(r, 200));
    return state.kids[0].name`);
  assert.equal(r, "Maya");
  await page.close();
});

test("a new phone brings the family back from a backup on the set-up guide's first page", { skip }, async () => {
  const old = await freshApp(SIZES.tablet);
  await old.eval(SET_UP);
  const backup = await old.eval(`K().days[shiftKey(todayKey(), -1)] = { done: { [allTasks()[0].id]: true }, got: {} }; save(); return JSON.stringify(state)`);
  await old.close();
  const page = await freshApp(SIZES.phone);
  assert.ok(await page.exists("#welcome"), "the guide opens by itself");
  assert.match(await page.text("#wzBody .wzrestore"), /Used Star Garden before\?/);
  const pick = (text, name) => page.eval(`const input = $("#wzBkFile"), dt = new DataTransfer();
    dt.items.add(new File([${JSON.stringify(text)}], ${JSON.stringify(name)})); input.files = dt.files;
    input.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 400)); return 1`);
  // the wrong file says so, and changes nothing
  await pick("just some notes", "notes.txt");
  assert.match(await page.text("#wzBody .warnnote"), /isn't a Star Garden backup/);
  assert.equal(await page.eval(`return state.kids[0].name`), "Little Star");
  await page.eval(`__said.length = 0; return 1`);
  await pick(backup, "star-garden-backup-2026-12-10.json");
  await page.waitFor(`$("#welcome").hidden`);
  const r = await page.eval(`return { name: state.kids[0].name, days: Object.keys(K().days).length, setup: state.settings.setup }`);
  assert.equal(r.name, "Maya");
  assert.ok(r.days >= 1, "the history comes back");
  assert.equal(r.setup, true, "the guide doesn't open again");
  assert.match(await page.text("body"), /Maya/);
  assert.ok((await page.eval(`return __said`)).some((x) => /Welcome back, Maya/.test(x)), "it says who's back");
  await page.close();
});

test("a wall tablet with no reading-aloud voice says so, and Hear it says where to add one on Android", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  // Chrome's "Desktop site" on an Android tablet: it calls itself Linux, lists no voice, and the speech fails
  const r = await page.eval(`Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" });
    Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5 });
    window.__lang = []; speechSynthesis.getVoices = () => []; voicePick = undefined;
    speechSynthesis.speak = (u) => { __said.push(u.text); __lang.push(u.lang); setTimeout(() => u.onerror && u.onerror({ error: "language-unavailable" }), 0); };
    renderParent(); open("parent");
    $('#pBody .pcard [data-act="priv-open"]').click(); await new Promise((r) => setTimeout(r, 100));
    const card = $("#pBody .pcard").textContent, detail = $('#pBody [data-fold="privacy"]').textContent;
    $('#pBody [data-act="say-name"]').click(); await new Promise((r) => setTimeout(r, 2800));
    return { card, detail, hint: $("#pBody .sayhint") && $("#pBody .sayhint").textContent, lang: __lang[0], said: __said.slice(-1)[0] }`);
  assert.doesNotMatch(r.card, /Made on this device/, "no claim about a voice it can't see");
  assert.match(r.card, /hasn't said which/);
  assert.match(r.detail, /hasn't listed its voices/);
  assert.match(r.said, /Hi Maya/, "it still tries");
  assert.equal(r.lang, "en-US", "with no voice listed, it asks the device for English by name");
  assert.match(r.hint, /voice didn't answer/);
  assert.match(r.hint, /swipe both away/, "a fresh start first: what brings back a voice lost in a speech-app update");
  assert.match(r.hint, /Text-to-speech output/, "the Android steps, though the browser says it's Linux");
  assert.match(r.hint, /Install voice data/);
  await page.close();
});

test("start over erases this screen and opens the set-up guide again", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  await page.eval(`renderParent(); open("parent"); return 1`);
  await page.click('#pBody [data-act="startover"]');
  assert.match(await page.text("#pBody .confirm"), /can't be undone/);
  await page.click('#pBody [data-act="startover-yes"]');
  await page.waitFor(`!$("#welcome").hidden`);
  assert.equal(await page.eval(`return state.kids[0].name`), "Little Star");
  await page.close();
});

// ---------- updates ----------

test("updates: a newer version shows a dot, the count, the release notes, and Update now", { skip }, async () => {
  const real = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/app/version.json"), "utf8"));
  const [a, b, c] = real.version.split(".").map(Number);
  const next = `${a}.${b}.${c + 1}`, after = `${a}.${b}.${c + 2}`;
  const newer = { version: after, notes: [
    { version: after, date: "Test", items: ["Second new thing."] }, { version: next, date: "Test", items: ["First new thing."] }, ...real.notes] };
  site.overrides["/app/version.json"] = JSON.stringify(newer);
  try {
    const page = await freshApp(SIZES.tablet);
    await page.eval(SET_UP);
    await page.eval(`await checkHere(); render(); return 1`);
    assert.equal(await page.eval(`return document.querySelector(".icon-btn.lock").classList.contains("attn")`), true);
    await page.eval(`renderParent(); open("parent"); return 1`);
    const text = await page.text("#pBody");
    assert.match(text, new RegExp(`2 updates since your version ${real.version.replace(/\./g, "\\.")} \\(newest ${after.replace(/\./g, "\\.")}\\)`));
    assert.match(text, /Second new thing[\s\S]*First new thing/, "newest first");
    assert.doesNotMatch(text, new RegExp(`${real.version.replace(/\./g, "\\.")} ·`), "only versions it doesn't have");
    assert.match(await page.text("#pVer"), /2 updates ready/);
    assert.ok(await page.exists('#pBody [data-act="update-now"]'));
    await page.close();
  } finally { delete site.overrides["/app/version.json"]; }
});

test("updates: with the newest version, Check for updates says so", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  await page.eval(SET_UP);
  await page.eval(`upd.latest = { version: VERSION, notes: [] }; upd.checked = Date.now(); pOpen.add("aboutsg"); renderParent(); open("parent"); return 1`);
  assert.match(await page.text("#pBody"), /You have the newest version/);
  assert.equal(await page.text("#pVer"), "v" + (await page.eval(`return VERSION`)));
  await page.close();
});

// ---------- the data ----------

test("data from a newer version is kept, and old single-child data still loads", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  const r = await page.eval(`const raw = JSON.parse(JSON.stringify(state));
    raw.settings.futureThing = { on: true }; raw.newTop = [1]; raw.v = 9; raw.kids[0].futureKid = "x";
    const n = normalize(raw), old = normalize({ settings: { name: "Old", age: "little", parts: { morning: [] } }, days: {} });
    return { s: n.settings.futureThing, top: n.newTop, v: n.v, kid: n.kids[0].futureKid, oldName: old.kids[0].name, leaked: "name" in old.settings }`);
  assert.deepEqual(r, { s: { on: true }, top: [1], v: 9, kid: "x", oldName: "Old", leaked: false });
  await page.close();
});

test("a new screen that never had the saved copy doesn't add its starter jobs to the family's child", { skip }, async () => {
  const page = await freshApp(SIZES.tablet);
  const r = await page.eval(`closeAll(); setBase(null);
    // the family's saved copy: child k1, their own morning jobs, an empty day list, ticks yesterday
    const saved = JSON.parse(JSON.stringify(state)), kid = saved.kids[0];
    kid.name = "Maya"; kid.parts.morning = [{ id: "tmine01", icon: "🛏️", label: "Make my bed" }, { id: "tmine02", icon: "🧼", label: "Wash my face" }];
    kid.parts.day = []; kid.days["2026-12-01"] = { done: { tmine01: 1 }, mood: null, got: {}, read: 0 }; saved.settings.setup = true; saved.updated = Date.now() + 5000;
    // this screen: still the starter child, with a few seconds of taps counted (that's what made it save first)
    K().days[todayKey()] = { done: {}, mood: null, got: {}, read: 0, use: { here: 4 } };
    const fresh = isFresh();
    mergeIn(saved);
    const k = state.kids[0];
    // a screen with real ticks and no saved copy still merges, keeping what it has
    setBase(null); ensureDay().done = { tmine02: 1 }; const other = JSON.parse(JSON.stringify(saved)); other.updated = Date.now() + 9000;
    mergeIn(other);
    return { fresh, name: k.name, morning: k.parts.morning.map((t) => t.id), day: k.parts.day.length, kept: Object.keys(dayRec().done) }`);
  assert.deepEqual(r, { fresh: true, name: "Maya", morning: ["tmine01", "tmine02"], day: 0, kept: ["tmine02"] });
  await page.close();
});

test("two screens ticking at the same time both keep their ticks (home server)", { skip }, async () => {
  const tmp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "sg-data-"));
  const port = 20000 + Math.floor(Math.random() * 20000);
  const srv = spawn("python3", [path.join(ROOT, "server/server.py"), "--host", "127.0.0.1", "--port", String(port), "--data", tmp], { env: { ...process.env, STAR_GARDEN_QUIET: "1" }, stdio: "ignore" });
  try {
    const url = `http://127.0.0.1:${port}/`;
    for (let i = 0; i < 50; i++) { try { if ((await fetch(url + "health")).ok) break; } catch {} await sleep(200); }
    const a = await browser.newPage(SIZES.tablet), b = await browser.newPage(SIZES.phone);
    await a.goto(url); await a.eval(SET_UP);
    // a screen sends its changes 1.5 s after the last one (quick taps go together), so wait for the server to have them
    const token = fs.readFileSync(path.join(tmp, "token.txt"), "utf8").trim();
    let saved = null;
    for (let i = 0; i < 50 && !(saved && saved.kids[0].name === "Maya"); i++) {
      await sleep(200); saved = (await (await fetch(url + "api", { method: "POST", body: JSON.stringify({ op: "load", token }) })).json()).state;
    }
    assert.equal(saved && saved.kids[0].name, "Maya", "the first screen's set-up reached the server");
    await b.goto(url); await b.eval(`await pull(); return 1`); await b.waitFor(`state.kids[0].name === "Maya"`, 10000);
    const [j1, j2] = await a.eval(`part = "morning"; return tasks("morning").slice(0, 2).map((t) => t.id)`);
    await a.eval(`toggle(${JSON.stringify(j1)}); return 1`);
    await b.eval(`part = "morning"; toggle(${JSON.stringify(j2)}); return 1`);
    await sleep(2500);
    await a.eval(`await pull(); return 1`); await b.eval(`await pull(); return 1`);
    for (const p of [a, b]) {
      const done = await p.eval(`return Object.keys(dayRec().done)`);
      assert.ok(done.includes(j1) && done.includes(j2), `both ticks kept: ${done}`);
    }
    await a.close(); await b.close();
  } finally { srv.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("after a home server is updated, an open screen reloads itself once nobody's using it", { skip }, async () => {
  const tmp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "sg-data-"));
  const port = 20000 + Math.floor(Math.random() * 20000);
  const srv = spawn("python3", [path.join(ROOT, "server/server.py"), "--host", "127.0.0.1", "--port", String(port), "--data", tmp], { env: { ...process.env, STAR_GARDEN_QUIET: "1" }, stdio: "ignore" });
  try {
    const url = `http://127.0.0.1:${port}/`;
    for (let i = 0; i < 50; i++) { try { if ((await fetch(url + "health")).ok) break; } catch {} await sleep(200); }
    const page = await browser.newPage(SIZES.tablet);
    await page.goto(url); await page.eval(SET_UP);
    await page.waitFor(`!dirty && !pendingLog.length`, 8000); // a screen with unsent changes doesn't pull
    const build = await page.eval(`return STAR_GARDEN_CONFIG.build`);
    assert.match(build, /^[0-9a-f]{12}$/, "the server says which page it handed out");
    // the same page: nothing happens
    await page.eval(`window.__before = 1; lastTouch = 0; await pull(); reloadForBuild(); return 1`);
    await sleep(800);
    assert.equal(await page.eval(`return window.__before === 1 && !newBuild`), true, "no reload while the page is the server's own");
    // the server now hands out a newer page (as after a deploy): while a grown-up has the corner open, it waits
    await page.eval(`STAR_GARDEN_CONFIG.build = "000000000000"; openGate(); lastTouch = 0; await pull(); reloadForBuild(); return 1`);
    await sleep(800);
    assert.equal(await page.eval(`return window.__before === 1 && newBuild`), true, "it waits while the sum is open");
    // a tap a moment ago: it still waits
    await page.eval(`closeAll(); lastTouch = Date.now(); reloadForBuild(); return 1`);
    await sleep(800);
    assert.equal(await page.eval(`return window.__before === 1`), true, "it waits while someone's tapping");
    // nobody's touched it for a while and nothing's open: it reloads, and everything is kept
    await page.eval(`lastTouch = 0; reloadForBuild(); return 1`);
    await page.waitFor(`typeof state === "object" && window.__before === undefined`, 8000);
    assert.equal(await page.eval(`return state.kids[0].name + " " + (STAR_GARDEN_CONFIG.build === ${JSON.stringify(build)})`), "Maya true");
    await page.close();
  } finally { srv.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
});

// ---------- the start page ----------

test("the /start page shows the steps for the visitor's device", { skip }, async () => {
  for (const [ua, os, words] of [[IPHONE, "apple", /View More/], [ANDROID, "android", /Install/], [FIREFOX_ANDROID, "android", /In Firefox:.*More.*Add to Home screen/], [null, "computer", /Install/]]) {
    const page = await browser.newPage(ua ? { ...SIZES.phone, userAgent: ua } : SIZES.tablet);
    await page.goto(site.url + "/start/", "true");
    const shown = await page.eval(`return [...document.querySelectorAll("ol[data-os]")].filter((o) => !o.hidden).map((o) => o.dataset.os)`);
    assert.deepEqual(shown, [os]);
    assert.match(await page.text(`ol[data-os="${os}"]`), words);
    assert.match(await page.text("main"), /Private by design/);
    await page.close();
  }
});
