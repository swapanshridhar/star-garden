# What's new

Star Garden's version is shown in the Grown-up corner, under **About Star Garden**, with **Check for updates**.
Every update only adds to what's saved; it never renames or removes anything. So a screen can skip versions
(1.0 straight to 1.3), old backups always restore, and a screen not yet updated keeps working beside newer ones.

Each version is also a [GitHub Release](https://github.com/swapanshridhar/star-garden/releases), with the same
notes. On GitHub, **Watch → Custom → Releases** tells you when a new one comes out.

Before an update, the Grown-up corner shows these notes for every version newer than yours, so skipping a few
misses nothing.

**How each copy gets a new version**

- **The copy at swapanshridhar.github.io** (just this screen, or with a Google Sheet): by itself, the next time
  it's opened online. A screen left open, like a wall tablet, checks once a day, offers **Update now** in the
  Grown-up corner, and takes it on its own while it's asleep.
- **A home server:** on the computer that runs it, `git pull`, then `docker compose up -d --build` (or restart
  `server/server.py`). The data folder is kept. Screens open on it reload into the new version by themselves within a
  minute or two, once nobody's tapping.
- **A Google Sheet's script** only needs updating when the Grown-up corner says it's an older one: paste the new
  `apps-script/Code.gs` and deploy a new version.

## 1.3.15 (25 December 2026)

- **Tick missed jobs up to a month back.** Grown-up corner → **Today and missed days** now chooses how far back
  **Forgot to tick something?** reaches: 1 week (as before), 2 weeks, 3 weeks or 1 month.
- With 1 month, **◀** beside the garden goes back far enough to reach that day.
- A week stays the starting choice, and every screen of the family follows the one picked.

## 1.3.14 (12 December 2026)

- **Restore a backup on a new phone or tablet, straight from the start.** The set-up guide's first page now has
  **Restore from a backup**: pick the file you saved, and the children, stars and settings all come back.
- No need to set it up again first and then find the backup in the Grown-up corner.
- A file that isn't a Star Garden backup is turned away, and nothing changes.
- **A clearer answer when nothing is read aloud.** When an Android tablet's speech app updates itself, the browser
  can lose its voice until it's closed fully. "Hear it" now says so, and how to add a voice if there's none.
- Android tablets showing websites as on a computer get the Android steps too.
- When the device doesn't say which voice it has, Star Garden now asks it for English by name, and the privacy notes
  no longer claim a voice they can't see.
- **Calm evenings dim only the children's screen.** The set-up guide and the Grown-up corner stay bright, so they no
  longer look switched off after dark.
- On a phone, the set-up guide's first page has two buttons at the bottom instead of three, leaving room to see
  **Restore from a backup**.
- **Installing on Android says it's done.** After you accept the browser's install, the welcome page says it's
  installed, instead of still showing how to install it.
- In Firefox on Android, the welcome page and the start page say where Firefox keeps it: ⋮, then **More**, then
  **Add to Home screen**.
- Samsung Internet's steps name the menu it has now, ⋮ at the bottom right (☰ on older versions).
- **The Google Sheet's Connect a screen link works.** Google could give the Sheet's script an address that
  doesn't open, so the link never connected. Now **Connect a screen** asks once for the web app address (the one
  Google shows with a Copy button when you deploy) and uses that.
- A Sheet set up before keeps working as it is. Only a new Sheet needs the newer `Code.gs`.
- If a link can't reach its Sheet, Star Garden now says to use **Star Garden → Change the web app address**.
- The install guide's permission step now says to tick both boxes, as Google asks today.

## 1.3.13 (7 December 2026)

- The Grown-ups button's lock and word sit in the middle of the button. They were pushed up to the top, with
  the empty space below.

## 1.3.12 (7 December 2026)

- **🌷 Look back at earlier weeks in the garden.** ◀ beside the garden at the bottom of the screen shows last
  week, and up to four weeks back. ▶ comes back.
- The garden's heading says which week it is, with its dates and its flowers.
- On a Monday, last Saturday and Sunday are a tap away: tap the day, then **Forgot to tick something?** (behind
  the grown-up sum).
- Fixing is still for the last 7 days, so last weekend can always be fixed. Older days are for looking at.
- A child can look back too.
- After a minute without a tap, the garden goes back to this week by itself, so a wall tablet never stays on an
  old week.

## 1.3.11 (5 December 2026)

- **🎂 A birthday has to fit ages 2 to 7.** The birthday picker, in the set-up guide and in the Grown-up corner,
  offers only dates that make a child 2 to 7.
- A date outside that, such as a slip of the year, isn't kept. A note says how old that date would make the
  child, and which dates fit.
- The dates move on with each day: on 5 December 2026 they were 6 December 2018 to 5 December 2024.
- For a child a little younger or older, leave the birthday empty and pick the nearest stage.
- A child already in Star Garden who turns 8 carries on as before.

## 1.3.10 (5 December 2026)

- **🌱 A quick check on the jobs.** No need to get the jobs right on the first evening. After a few days of real
  use, the top of the Grown-up corner shows any job that hasn't been ticked in the last two weeks on days when
  that part's other jobs were done, with **Keep** or **Remove** for each. Days nobody used Star Garden, and jobs
  added since, don't count. A kept job isn't asked about again. While no job has a photo, it also suggests
  adding photos of the child's own things as they come up.
- **How private: three levels.** One choice in place of two, in the set-up guide and at the top of the Grown-up
  corner: **🔒 Closed** (no weather; nothing is sent), **🌤️ Weather only** (your town's position, for the
  weather) or, where the browser has online voices, **🗣️ Weather and online voice** (the words it reads go to
  Google or Microsoft too). The level shown is worked out from what the screen really does. Day to day, the top
  of the Grown-up corner is just that one line; **Change it, or see what's sent** opens the levels and the details.
- **Which English, as three buttons**: American, British or Indian, with the one in use pressed and a line saying
  where the pick came from. In the set-up guide it's on the privacy step (so Quick start asks it too); later, in
  Age and learning, now shown even with Learn with me off, since it sets the voice.
- **Indian English with no town.** With the weather off, a phone left on US English goes by its time zone, read
  on the device: in India, it picks Indian English. A phone set to another country's English goes by that.
- **🏅 Certificates to colour in.** For each badge or garden level a child earns: their name in outline letters,
  the badge in a big star, what they did ("for brushing teeth 20 times"), the date and a line to sign. Black
  lines on white, so it uses little ink. Print one from Grown-up corner → Print, or from the weekly review.
- **The weekly review says what's new:** each badge earned that week with the day and what it was for, and the
  garden level reached, so you can praise what they actually did.
- **🔒 Ask a grown-up, on the screen.** Anything a child can't do alone now says so, in the same dark colour as
  the Grown-ups button: Get it! in the reward shop, a ready reward or team goal, fixing a missed day, waking the
  screen at night, a forgotten secret picture, an empty shop, and a certificate for a new badge.
- **The set-up's last screen** now says to try it as it is for a week, and that photos can wait. It also says a
  phone is optional: one screen the children see every day is all Star Garden needs.

## 1.3.9 (4 December 2026)

- **Nothing from Google Fonts any more.** The two typefaces are now inside the app, so opening it asks no other
  site for anything, and the lettering is right even with no internet.
- **How private is this screen?** The top of the Grown-up corner now says what Star Garden is, then how
  private this screen is in one line (such as "Fully private: nothing about your family leaves this screen"),
  with each thing that could connect out: your data, the weather (with its switch), the voice and the update
  check. **🔒 Privacy, in detail**, further down, explains each one.
- **The voice stays on the device unless you choose otherwise.** Some browsers (Chrome and Edge on a computer)
  offer online voices that send the words they read, names included, to Google or Microsoft. Star Garden now
  uses only the device's own voices, unless a grown-up picks an online one at the top of the Grown-up corner.
- **A new set-up step, "What this screen connects to":** weather or no weather (and the town, if it's on), and,
  where there's a choice, a voice on the device or online. With no weather, nothing asks for a town.
- **⚡ Quick start:** the set-up guide now offers a one-minute way in: the two privacy choices and the children's
  names and birthdays. Jobs, rewards and times start from the suggestions for each age. **Step by step** is
  still there, as before.
- **A calmer Grown-up corner:** the sections used most days come first (children, jobs, the reward shop, bonus
  stars, how the week went, today), and everything else is under **⚙️ More settings**. Nothing was removed.
- **Indian English:** a third choice beside American and British: British sounds, spelling and words, as most
  Indian schools teach, read by an Indian English voice where the device has one. A town in India (or a device
  set to India) picks it on its own.

## 1.3.8 (4 December 2026)

- Printouts in strong colour: the chart and reward tickets use a deeper shade of the colour picked for each child,
  so they show on paper (the screen's soft colours printed almost white). Each chart has the child's name, photo
  and the reward they're saving up for; each ticket is the child's own, with their photo.
- A reward ticket no longer prints a cream background on the rest of the page.

## 1.3.7 (4 December 2026)

- The grown-ups' sum: the right answer works on the first tap of **Open**. On a full-screen tablet, that tap used
  to go into putting the screen back to full screen, so nothing seemed to happen until a second try.
- A wrong answer now stays in the box, in red and selected, so the next number you type replaces it.

## 1.3.6 (4 December 2026)

- The Grown-up corner's button is easier to find: a dark blue button with a white lock and the word "Grown-ups" under it, as tall as the buttons beside it. The sum still keeps children out.
- On a home server, screens left open (like a wall tablet) reload into the new version by themselves after the server is updated, within a minute or two. They wait until nobody has tapped for 30 seconds and nothing is open (the Grown-up corner, the sum, set-up, a timer), save anything not yet sent first, and keep everything. A screen that's asleep reloads straight away. This starts working from the update after this one.

## 1.3.5 (4 December 2026)

- The grown-up's sum: after a wrong answer the box is empty again, so the next try isn't added to the last one (22, then 24, read as 2224).
- On a tablet or phone, the sum's box and Open move up above the on-screen keyboard instead of hiding behind it.
- The 1-minute set-up video and the 3-minute demo on the Star Garden page show the new top of the screen.

## 1.3.4 (4 December 2026)

- The top of the screen is bigger for a child to read: the picture for morning, daytime, evening or night is about three times bigger, beside the word, and the M T W T F S S of the week are bigger too (on a phone they keep their size, to fit).
- The weather shows everything it says to wear, each with its picture (raincoat, umbrella, long pants and rain boots for rain; a warm coat, warm hat, mittens, scarf, long pants and boots for snow), in two columns of three at most. Before, it showed only the first two. Snow with rain later leaves the umbrella off the list, but the child in the picture holds it and the sentence still says "Take an umbrella".
- On a landscape tablet (1180 wide or more), the whole top is on one line: the child's name and the kind of day go under the photo, and the date, clock and weather sit beside them. Up to 1420 wide, the stars go above the other buttons. On narrower screens the date, clock and weather have a row of their own under the name.

## 1.3.3 (4 December 2026)

- With a child's photo, the leaf (level) badge sits just outside the photo instead of over the face.

## 1.3.2 (4 December 2026)

- A new screen (a new phone, or a browser that was cleared) joining a home server or a Google Sheet no longer
  adds its starter jobs to a child's lists. Before, if it was tapped before it had loaded the family's copy,
  jobs like Brush teeth could show twice, and a day list that had been emptied came back. If you see that, the
  extra copies are the ones with no ticks: delete them in the Grown-up corner.
- A home server's update now shows these notes too ("what's new" was empty there).

## 1.3.1 (3 December 2026)

- Learn with me: the number keeps going up to 20 instead of going back after 10, so a child who starts at 1
  goes on to 11, 12 and up to 20, then starts again at 1.
- A grown-up can choose where each child's number starts, 1 or 11 (Grown-up corner → Age and learning → Count).
  Until then it follows the age, as before; choosing the age's learning again goes back to the age's start.

## 1.3.0 (3 December 2026)

- Learn with me teaches reading the way US schools do (phonics), in ten levels: **Letters A to Z**, **Letter
  sounds** (in the US school order: a, m, s, t…), **Three-letter words**, **Two letters, one sound** (sh, ch,
  th…), **Blends** and **Silent e**, then **Vowel teams** (rain, bee, boat, light) and **Bossy r** (car, fork,
  bird). Between three-letter words and two letters, one sound: **Sight words** (the, said, was…, each in a
  short phrase, with 🔤 to spell it) and **Short sentences**, read along with each word lighting up as it's
  said. Each child has their own level, set in the Grown-up corner, and moves on by themselves after a level's
  last one.
- **In the mix**: each level has a tick in Age and learning. A child goes round the ticked levels, starting
  again from the first after the last, so learning never runs out. Untick a level a child has got, and tick it
  again later to bring it back for practice.
- A 🔊 under each letter plays its sound, then two words with it. In the word levels, tap a letter to hear its
  sound, or the picture to hear the sounds blended into the word: "c, a, t… cat!"
- A ➜ under the letter, word or number goes on to the next one straight away, for a child who wants more, and
  a ⬅ goes back one (within the level).
- Counting is in step: each dot lights as its number is said, on the number tile and the star jar alike.
- The Grown-up corner's title and **Done** stay at the top while you scroll, so Done is always one tap away.
- The Grown-up corner's sections fold: each shows its name and a line on what's inside (Age and learning says
  which level the child is on), and opens with a tap. Only Children starts open. While you scroll through an open
  section, its name stays at the top until the section ends.
- The letter hunt: each of the three finds shows and says a different thing for the letter, "A is for apple", then
  ant, then alligator, starting with the tile's own word. Before, all three showed the same picture.
  Going on to another letter and back starts the hunt again, so it can be done again.
- **Age and learning**: the age stage and Learn with me are now one section of the Grown-up corner. Each age says
  what Learn with me gives at that age (Age 5: starts at letter sounds, counting 11 to 20), and changing the age
  offers that age's jobs and its usual Learn with me start, each as a separate choice.
- **Also practise a three-letter word**, a switch in Age and learning: under the letter, a word made only of the
  letters the child has met so far, to sound out and blend (in the US order, "map" once a, m, s, t, p are done).
  Until there are enough of those letters, it's a word with the letter of the day in it, so a word shows from
  the first day. ⬅ ➜ under its picture go through more words, saying each one, and round again after the last.
- The Learn with me card is in three softly coloured blocks, each with a small heading: the letter (or word)
  and number with the letter hunt, the word to read, and today (the days and the weather). Inside the first, the
  letter and the number each sit on their own panel with their own arrows, so the two sets of arrows don't run
  together. On the smallest phones the letter and number stack, and nothing spills out of the card.
- ⤢ opens the whole of Learn with me full screen, big enough to practise on: the letter or word with its sounds
  and the number, the letter hunt, the word to read and today's days and weather, in the same three blocks as
  the card. On a tablet it all fits on one screen. It can be turned off in the Grown-up corner.
- On a wide tablet, the hunt for things that start with the letter has its own row, so it no longer spills past
  the edge of the Learn with me card.
- American or British English, in the Grown-up corner: the order of the sounds, a few words (math or maths), the
  recorded sounds and the voice. Until you choose, it follows your weather town's country, or else the device.
  The set-up guide shows it under the town.
- Learn with me now shows from age 4 up, ages 6–7 included. The number can be turned off for a child.

## 1.2.8 (3 December 2026)

- Learn with me skips a part of the day with no jobs (often the daytime on a school day), so on those days the
  letter and number move on twice, morning and evening.

## 1.2.7 (3 December 2026)

- Learn with me moves on at every part of the day, not once a week: A and 1 in the morning, B and 2 in the
  daytime, C and 3 in the evening, and so on (11 to 20 for the 5–6 stage). A part nobody opens is skipped, so a
  child carries on from where they left off. It starts again at A and 1 with this update. A grown-up can still
  choose the letter or number in the Grown-up corner, and the steps carry on from there.

## 1.2.6 (3 December 2026)

- At night, a grown-up can open the children's screen: tap **Open for 30 minutes** on the sleep screen and answer
  the sum. It goes back to sleep after half an hour.

## 1.2.5 (2 December 2026)

- A weather picture in Learn with me says a short, friendly sentence about that weather ("Sunny! The sun is
  shining."), and never the date.

## 1.2.4 (1 December 2026)

- Updating fades smoothly into the new version, with no white flash.

## 1.2.3 (1 December 2026)

- A screen left open checks for a new version once a day, not every few hours.
- A home server never checks GitHub by itself; only when you tap "Check for updates".

## 1.2.2 (1 December 2026)

- The release notes panel has a shorter title ("Release notes for this update").

## 1.2.1 (1 December 2026)

- Tapping a weather picture says just that weather ("This is sunny.").
- The date and the days of the week keep their own tiles.
- The number of the week counts up and stops: "1, 2, 3".

## 1.2.0 (1 December 2026)

- Forgot to tick something? Tap a day in "My garden this week", then "Forgot to tick something?".
- A grown-up answers the sum, then taps the jobs that were done. Works for the last 7 days.
- Stars, stickers and the garden count for that day, as if ticked on time.
- Tapped by mistake? Tap the job again to undo.

## 1.1.3 (1 December 2026)

- Before an update, the Grown-up corner says how many updates you're behind ("2 updates since your version
  1.1.1, newest 1.1.3"), lists the release notes for each, and links to the notes for earlier versions.

## 1.1.2 (1 December 2026)

- Release notes before you update: the Grown-up corner shows what's new in every version since yours (all of
  them, if you skipped a few), with a link to these notes.

## 1.1.1 (1 December 2026)

- The version is shown small at the top of the Grown-up corner, with an "update ready" tag to tap when a newer
  one is waiting.

## 1.1.0 (1 December 2026)

- The set-up guide on an iPhone or iPad starts with adding Star Garden to the Home Screen, and says up front
  that the children's data stays on the device.
- "Nothing here is final" on the Jobs and Rewards steps: everything can be changed later.
- Speech works with an iPhone on silent.
- Backups: a reminder in the Grown-up corner, an optional weekly backup, and Restore from a backup file.
- Start over on this screen, for a clean slate.
- The version and Check for updates, in the Grown-up corner.
- A small dot on the 🔒 when something needs a grown-up (a backup due, or an update ready).
- iPhone fixes: the birthday picker stays open, Hear it, a clear photo button.

## 1.0.0 (November 2026)

The first public version: picture jobs, stars, stickers, the garden, rewards, the star jar, printouts, calm
evenings, the wall tablet, and saving on the screen, in a Google Sheet or on a home server.
