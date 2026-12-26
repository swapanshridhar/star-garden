# Star Garden: notes for Claude

A routine screen for children aged 2 to 7. One page, no framework, no bundler, no packages. A grown-up
may ask you to change it for their family; `CUSTOMIZING.md` lists the kind of thing they ask. Keep every change
in the same shape as what is here.

## Where things are

- `src/app.html` is the whole app: CSS, markup and one `<script>`. **Edit only this** for anything on screen.
- `python3 build.py` turns it into `dist/index.html`, `apps-script/Index.html` and `docs/app/` (the copy anyone
  can open and install, served by GitHub Pages at https://swapanshridhar.github.io/star-garden/app/). Run it
  after every edit, and commit `docs/app/` with the change. Never edit those by hand; the next build overwrites them.
- `src/sw.js` is the offline helper copied next to each page: network first, the last copy kept for offline.
  It never caches POSTs, `/api`, `/weather` or the CSVs. Bump its `CACHE` name only if a cached file must go.
- `server/server.py` is the home server, standard-library Python 3.9+ only (no pip). It serves `dist/` and
  keeps the data in SQLite under `./data`.
- `apps-script/Code.gs` keeps the data in a Google Sheet instead: `sg_load`/`sg_save` when the Sheet serves
  the page, and `doPost` with the same `load` and `save` requests as the server when the page is hosted
  elsewhere (the usual way: the Pages copy). Its **Star Garden → Connect a screen** menu makes a `#connect=` link
  to the Pages copy (`APP`) holding the web app address and token. `@OnlyCurrentDoc` keeps Google's permission
  request to that one Sheet. Like the server, it refuses a save whose `base` is older than what it holds and
  sends back the newer copy.
- `README.md` is the front page for new families; `docs/install.md` has every install option in detail;
  `docs/screenshots/` are taken from a made-up demo family, never real data. Keep them in step with what the app
  does: if a change alters a feature, a count (jobs, pictures, rewards) or a screen, update them too. Before every
  push and every release, check the README's screenshots and captions against what changed, and retake any that
  now look different (same demo family, 1180×820 at 2×, saved 1400 wide).
- Before every release, check everything a family sees about the app against what changed, and update it first;
  only then release: the README's words, its screenshots, the two videos (the 1-minute set-up and the 3-minute
  demo) with their cover pictures (`docs/screenshots/*-video.png`), and `docs/install.md`. A change
  to the videos or the README alone needs no release: pushing it updates the GitHub page.
- Keep the repository small to download. The videos and their captions live in a separate repository,
  `star-garden-media`, served at https://swapanshridhar.github.io/star-garden-media/ (the front page plays them from
  there); it keeps only the newest copy, so its history is replaced when they're re-recorded. Never commit a video
  here (`docs/demo/*.mp4` is ignored). Retake only the screenshots that changed. Reels, launch images and posting
  drafts go in `marketing/`, which git ignores: they are never part of the public repository.

## Versions and updates

- `VERSION` near the top of `src/app.html` is the version people see (Grown-up corner → About Star Garden). Bump it
  for every change people should get (1.1.0 → 1.1.1 for a fix, 1.2.0 for something new) and add it to
  `CHANGELOG.md` as `## X.Y.Z (date)` and `- ` lines in plain, parent-friendly words. Write them as short bullets, one
  point each, never one long paragraph: the first names the change in bold, the rest say what it means. Keep them
  top-level (no indented sub-bullets: `build.py` would join them into the line above). `build.py` puts every section
  into `version.json` beside the page, and the corner shows the ones newer than a screen's own version before it
  updates (`notesHtml()`); "Check for updates" compares with that,
  and with the public copy's (`LATEST`) for a home server, only when a grown-up taps it. On its own a screen
  checks its own site once a day (`checkHere`); nothing ever asks GitHub automatically from a home server.
- A home server puts its page's build (a hash of `dist/index.html`, `page_build()`) in the page's config and in
  every `load`. A screen whose page came from that server and is now older reloads itself (`noteBuild`,
  `reloadForBuild`) once nobody has tapped for 30 s and nothing is open, so a deploy reaches every open screen
  within a minute or two, with or without a version bump.
- Once a version's commit is pushed (and its tests pass), publish it as a GitHub Release: an annotated tag
  `vX.Y.Z` on that commit (`git tag -a vX.Y.Z <sha> -m "Star Garden X.Y.Z (date)"`, push the tag), then
  `gh release create vX.Y.Z --verify-tag --title "Star Garden X.Y.Z" --notes-file <notes>`, the notes being that
  version's CHANGELOG bullets, each joined onto one line (GitHub keeps line breaks inside release notes, so a
  wrapped bullet breaks mid-sentence there), and a last line pointing to CHANGELOG.md for how each copy updates.
  The newest is marked Latest. Every version from 1.0.0 has one (github.com/swapanshridhar/star-garden/releases).
- A changed `apps-script/Code.gs` that pages rely on bumps `SCRIPT_VERSION` there and `SHEET_SCRIPT` in the app.
- A screen may skip versions and may run beside older ones on a shared Sheet: `normalize()` carries fields it
  doesn't know (`...sNew`, `...rNew`, `...k`), so an older screen never drops a newer one's data.

## The data (don't break it)

Everyone's data is one JSON object, `state`, shared by every screen in the house. A family's real history is
in it, so:

- **Old data must always load.** `normalize()` and `normKid()` fill in defaults and upgrade older shapes.
  A new field needs a default there. Never rename or remove a field, and never change what an existing value
  means. Add a new field instead.
- **Lists of things need an `id`.** Children, jobs and rewards are merged between screens item by item by
  `id` (`merge3`). A new list of objects without ids would lose changes when two screens edit at once.
- **Change data, then `save()`, then redraw:** `render()` for the child's screen, and `renderParent()` for the
  Grown-up corner (it also redraws the set-up guide when that's open). `save()` stamps `state.updated`, keeps
  a copy on the device and sends it on.
- Keep it small. Photos are about 5 to 15 KB each; the Google Sheet splits the JSON across cells and the home
  server refuses bodies over 8 MB.

Shape, as `normalize()` produces it:

```
state = { v: 3, updated, settings, kids: [kid] }
settings = { sound, rate, learn: { on, pick }, wall: { on, sleep, wake, who? }, times: { day, evening },
             school: [weekday 0-6], team: { on, icon, label, cost, base, used, photo? },
             weather: { on, place: { name, lat, lon } | null, unit }, setup,
             holidays: { "YYYY-MM-DD": 6 | 0 }, holidayPlan: 6 | 0, jar: { on, remind }, takeback: { on },
             calm (dimmer, quieter evenings; on unless turned off),
             choose (the child picks which of the next two jobs comes first; on unless turned off) }
kid = { id, name, nick?, sayAs?: how the voice says the name, avatar, photo?, color?: PALETTE id,
        code?: secret-picture emoji, jar?: { count, at } (stars in the real jar, and when it last matched),
        birthday? (kept only if it makes the child 2 to 7: `bdayOk()`; `bdayNote()` says why not),
        age: "tiny" | "little" | "growing" | "big",
        parts: { morning: [job], day: [job], evening: [job] },
        rewards: [{ id, icon, label, cost, photo? }], goal: rewardId, money: { symbol, perStar },
        days: { "YYYY-MM-DD": { done: { jobId: true | { at, s } }, mood, got: { part: sticker }, read, extra, learn, weather,
                                minus?: [{ id, at, why }] (stars taken back, each with its reason),
                                pick?: { part: jobId } (the job the child chose to do first),
                                use?: { screenId: seconds } (about how long on the screen, per screen) } },
        stickers, badges: { badgeId: "YYYY-MM-DD" }, lvl, lvlAt?: { level: "YYYY-MM-DD" }, claims, redeemed, archived }
job = { id, icon, label, photo?, time?: "HH:MM", timer?: minutes, stars?: 2, days?: "school" | "home" | [0-6], off?,
        learned?: "YYYY-MM-DD" (a habit now: still on the list and counted for the day, but no stars) }
```

Days older than 120 days are folded into `archived` by `prune()`.

## How the app is organised

Search `src/app.html` for these:

- `AGES`: the four stages and what each turns on (`numbers`, `times`, `clock`, `list`, `reading`,
  `money`, `reward`, `goal`). `stageFor()` maps an age in years to a stage. `bdayRange()` and `bdayOk()` hold
  the 2-to-7 birthday limit, so a stage for another age needs them widened too.
- `SETS`: the starting jobs for each stage. `LIB`: the job ideas in "Choose from the list". `SHOP`: reward
  ideas, priced for age 4 and scaled by `priceFor()`. `TEAM_IDEAS`, `LEVELS`, `BADGES`, `POOL` (stickers),
  `LETTERS`.
- `PICS`: the picture picker's emoji, in groups, each with search words. Only use emoji from 2020 or earlier
  (Emoji 13), so older tablets draw them. `searchPics()` and `bestPic()` match a job's name to a picture.
- `picOf(x)`: always draw a job's or reward's picture with this. It shows the photo if there is one, else the
  emoji. Every job and reward keeps an `icon` emoji even when it has a photo.
- `render*()` functions draw the child's screen; `renderParent()` draws the Grown-up corner;
  `renderWelcome()` draws the first-run set-up guide (shown when `isFresh()` and `!settings.setup`).
- Buttons use `data-act` and are handled in the one `click` listener; inputs use `data-f` and are handled in
  the `input` listener (and the `change` listener, for a birthday or a finished job name). Follow that pattern
  rather than adding listeners per element.
- Whose turn: `colorOf(kid)` gives a child's pastel (chosen, or by their place in the family); `render()` tints
  the page with it. `askWho()` is the "Who's here?" screen (wall tablet, two or more children, a minute idle,
  from `wallTick()`). `needCode()`/`askCode()` ask for a child's secret picture before a tick.
- Spoken lines use `spokenName(kid)` (the "Say it like" spelling, else the first name); the screen uses
  `firstName(kid)`. Never put `firstName()` in text passed to `say()`.
- Which jobs a date has: `tasksFor()` uses `planDay(k)`, the date's weekday, or for a holiday the weekend day it
  follows (`holidayOf(k)`: 6 Saturday, 0 Sunday). Use `planDay`, never `wdOf`, when deciding a date's jobs.
- The Jobs editor's `jobDay` (null, or a weekday 0-6) shows one weekday's jobs; ✕/+ for that day edits the job's
  `days`, and jobs made while a day is shown get `days: [that day]`.
- The real star jar: `jarDiff(kid)` is the screen's stars minus what's in the jar; `jarCardHtml()` puts the jar
  job first in the evening's jobs (not a stored job, it gives no stars and isn't counted for the day).
- Printing: `printDoc(html, landscape)` draws into `#printArea`, which only shows on paper, and opens the print
  screen. `chartHtml()`, `ticketHtml()` and `certHtml()` (a badge or level certificate to colour in) make the pages; their CSS (`PRINT_CSS`) uses its own class names
  (`p…`) so app styles don't leak in.
- Stars for a job come from `jobStars(t)`: 0 once it's `learned`, else 1 or 2. `habitReady(kid)` finds jobs done on
  nearly every day they were due for three weeks, for the weekly review to suggest. A done record keeps the stars
  it gave (`s`, which may be 0), so read it with `starsOf()`.
- Stickers come in the book's order (`nextSticker()`), and the garden counts flowers this week, never days in a
  row. Both are on purpose (see "Why it's built this way" in the README): don't add streaks, random rewards,
  or anything that pulls a child back to the screen.
- `noteUse()`/`flushUse()` count about how long a child spends on the screen (taps close together, never the
  Grown-up corner), into `day.use` per screen so screens don't overwrite each other; `useOf(day)` adds them up for
  the weekly review. `renderNext()` shows "Which one first?" at the start of a part when `settings.choose` is on.
- Full screen on a wall screen is per screen (`fullOn()`, kept on the device, not in `state`): browsers only allow
  it after a tap, so `goFull()` runs on each tap while it's on.
- Anything on the child's screen that only a grown-up can do (it opens the sum, or needs the Grown-up corner) says
  so with `askGU()`, the dark "🔒 Ask a grown-up" pill that matches the Grown-ups button.
- `say()` reads text aloud. Anything a child needs to understand should be said as well as shown. Speech needs no
  permission. An iPhone mutes a page's speech in Silent mode, so the first tap asks for playback audio (`audioAsked`:
  `navigator.audioSession.type = "playback"` and a moment of silence played), as a video gets; "Hear it" still says
  what to check if speech hasn't started (`spokeAt`). Don't
  call `speechSynthesis.cancel()` unless something is speaking: Safari can drop the next utterance.
- iPhone date wheels send `change` on every turn: never redraw the sheet holding a focused date input (the
  set-up guide waits for `blur`), or the picker closes mid-choice.
- Saving: `store.kind` is `gas` (served by the Google Sheet's web app), `sheet` (the home server, or a Sheet
  or home server reached by address and token) or `device`. A save names the version it started from
  (`base`); if another screen saved first, the home server (409) or the Sheet (`error: "conflict"`) sends back
  its copy and the page merges (`merge3`).
  `connectSheet()` connects and checks; `joinLink()` is the link shown as a QR code (`qrSVG()`) for adding
  another screen; a `#connect=` link always asks before connecting (`renderJoin()`). Its value is URL-safe
  base64 of `{u, t}`; `readJoinLink()` reads it by hand (URLSearchParams would turn `+` into a space). `qrSVG()`
  is a small built-in QR encoder (byte mode, level M), checked against a reference library. Keep it; don't load one.
- Installing: `installRow()`/`installHint()` offer the browser's install prompt (`beforeinstallprompt`) or say how
  (Share → Add to Home Screen on Apple devices). `keepData()` asks the browser to keep this screen's data.
  `installFirst()` heads the set-up guide's Welcome step until it's installed: on Apple devices the Home Screen copy
  keeps its own data apart from Safari's, so the icon must come before set-up. `docs/start/` is the three-step
  page to send someone for one tablet or phone; keep its steps in step with `installHint()`.
  `appleAdd()`/`androidAdd()` word the home-screen steps for the browser in use (Safari, Chrome, Samsung Internet, others),
  as the start page does.
- Install options are offered easiest first everywhere (README, docs/install.md, the set-up guide, Saving and
  backup): just this screen, then a Google Sheet, then a home server. Keep that order.
- `smooth(fn)` runs a screen change inside a View Transition (a short cross-fade) where the browser has one, and
  plainly elsewhere or with reduced motion: used for the set-up guide's steps and closing. Keep `say()` outside it
  (the callback runs after an iPhone's tap permission has passed), and don't use it for a child's taps.
- The day view (`openDay`, tapping a day in the garden) lets a grown-up, after the sum (`openGate({ fix })`), tick
  missed jobs on the last `fixDays()` days (`tickPast`; `state.settings.fixDays`, one of `FIX_CHOICES`: 7, 14, 21
  or 31, picked in Grown-up corner → Today and missed days; anything else reads as 7): stars and stickers count for that day; a sticker the fixing
  gave goes back if undone (`lateGot`). Older days stay read-only.
- The garden bar shows one whole week, Monday to Sunday. ◀ ▶ (`week-back`, `week-fwd`) move `gardenBack` up to
  `gardenWeeks()` weeks back (`GARDEN_WEEKS`, 4, or more so the oldest fixable day shows), with the week's dates in the heading (shown on a phone too while looking back);
  `wallTick()` brings it back to this week after a minute without a tap. Fixing stays `fixDays()`.
- Backups for a screen saving on its own: `backupNudge()` at the top of the Grown-up corner when `backupDue()`
  (14 days, or 7 with the per-screen *weekly* tick, `LS-autobk`; the date is `LS-backup-at`). `saveBackup()` uses the
  share sheet on touch screens, else a download. **Restore from a backup file** fills the box and asks first.
  On an empty screen the set-up guide's first page offers **Restore from a backup** (`wzRestore()`): nothing to replace, so it doesn't ask.
- `startOverHtml()` (Saving and backup) erases one screen saving on its own and reopens the set-up guide, like
  "Start fresh" for an empty server. On a shared Sheet or home server it only explains, since it would erase every screen.
- `homeFirst()`: on an iPad or iPhone not yet on the Home Screen, the guide's first screen is the adding itself
  (`appleSteps()`), with `privateNote()`; "Set it up here instead" sets `wz.here`.
- `laterNote()` heads the guide's Jobs and Rewards steps: nothing there is final, change it later in the Grown-up corner.
- The set-up guide's steps come from `wzSteps()`: "Saving" only appears when nothing is syncing yet.
  Children, Jobs and Rewards are per child (`wzKidTabs()`); `wz.fresh` holds the children whose jobs are
  still the suggestions, so changing their age stage swaps them.
- Data stays with the family: there is no cloud account option, on purpose. Don't add one.

## Rules for changes

- **Children first.** Under 5, nothing should need reading or numbers: pictures, the voice and one job at a
  time. Check `mode()` flags rather than the stage name. Words on the child's screen are short, kind and
  concrete ("Brush teeth", not "Complete dental hygiene").
- **Grown-up text** is plain English: say what something does and what happens next. No jargon.
- **No new outside services, trackers or analytics.** The page talks only to its own store, the place it was
  opened from (the daily update check) and Open-Meteo (if the weather is on). The fonts are inside the page
  (`src/fonts`, put in by `build.py`); don't link to Google Fonts or any CDN. No external scripts. No new
  Python packages. A new request of any kind must also go in `privacyHtml()` and the README's privacy section.
- Keep it one file. Don't split `app.html` or add a bundler.
- Comments say why, not what. Match the style around them.
- It must work at three sizes: a landscape tablet (1180×820), a portrait tablet (820×1180) and a phone
  (375×812), with no sideways scrolling, and with fingers (buttons 44px or bigger for children).

## Checking a change

**Run every test after every change, and keep them in step with it:**

```bash
sh tests/run.sh
```

It builds, then runs `tests/test_server.py` (the home server, Python unittest), `tests/apps_script.test.js`
(`Code.gs` in a pretend Google Sheet) and `tests/e2e.test.js` (the built app in headless Chrome, as a family uses
it: first run on a tablet, an iPhone and Android, ticking, Learn with me, missed days, backups, start over,
updates, data from older and newer versions, two screens on a home server, the /start page, and the three
screen sizes). GitHub runs the same on every push (`.github/workflows/tests.yml`) and fails if `docs/app` wasn't
rebuilt.

- A new feature gets a test in the same change; a changed behaviour changes its test. Name tests by what a family
  sees ("a grown-up can tick a missed job on yesterday…"), and check what's on screen and what's said aloud
  (`__said`), not only the data.
- A server change gets a test in `tests/test_server.py`; a `Code.gs` change one in `tests/apps_script.test.js`.
- A test that fails is a finding: fix the app, not the test, unless the behaviour was meant to change.

Then try the change yourself at the three sizes:

```bash
python3 build.py
python3 server/server.py --port 8790 --data /tmp/sg-test
```

Open `http://localhost:8790` and try the change at the three sizes above. Use a **new port** (a new address)
for a clean test: the browser keeps each address's data, and a page with saved data copies it into an empty
server. To check that old data still loads, paste a backup (Grown-up corner → Saving and backup) into the test
copy, or point `--data` at a copy of a real `data` folder, never the real one.

For the first-run guide, use a new port with an empty `--data` folder. A screen joining a family that's
already set up must never see it.

## Licence

AGPL-3.0. Keep the licence and copyright lines as they are. A change someone runs as a service for other
people has to be offered to those people as source code.
