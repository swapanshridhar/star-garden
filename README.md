# 🌻 Star Garden

**A picture routine chart for children aged 2 to 7, made for a tablet on the wall and the phones in your
pocket.**

Children tap a picture when they finish a job, hear it cheered aloud, earn stars and stickers, and grow a flower
for every good day. You choose the jobs and the rewards. It's free, it runs on your own computer or your own
Google Sheet, and it has no accounts, adverts or tracking.

[![Watch the demo: install, set up two children, and a school morning](docs/screenshots/demo-video.png)](https://swapanshridhar.github.io/star-garden/)

**[▶ Watch the demo](https://swapanshridhar.github.io/star-garden/)** (about 3 minutes, with sound and captions): installing it, setting up two
children with their own colours, a school morning, printouts and the real star jar.

[Features](#features) · [Screenshots](#screenshots) · [Install](#install) · [First run](#first-run) ·
[Your own jobs](#your-own-jobs-and-pictures) · [Off the screen](#off-the-screen-a-real-star-jar-and-printouts) ·
[Taking a star back](#taking-a-star-back-rarely-and-with-care) ·
[Customise](#customise-it-with-claude-code) · [Privacy](#privacy-and-safety)

## Why Star Garden

- **Pictures first, words as they learn.** Under 5: big pictures, a read-aloud voice, one job at a time. From
  about 5, words appear under the pictures; at 6 and 7 it becomes a checklist they read for themselves.
- **Grows with them.** Four age stages from 2 to 7 change how much reading, counting and clock-telling it asks for.
- **For the whole family.** Any number of children, any number of screens, all in sync.
- **Yours.** Your data stays on your computer or in your Google Drive. Nothing to sign up for.
- **Ready in 3 minutes.** A built-in guide sets up each child, their jobs and their rewards.

## Features

**For children**
- The day in three parts (morning, daytime, evening), each with a few picture jobs and a big "Next up" card.
- Every job and cheer read aloud, with a slow, clear voice.
- A star for every job, a star jar, and a reward shop where they pick what to save for.
- 40 stickers to collect, 15 badges, 8 garden levels, and a flower for each good day.
- Countdown timers, such as two minutes of tooth-brushing.
- "How do you feel?", reading minutes, and *Learn with me*: a letter and a number each week, a letter hunt and
  the days of the week.
- Today's date, a real clock face, and the weather with what to wear.

**For grown-ups**
- A step-by-step set-up guide on first run, and again any time.
- **56 ready-made jobs** in 9 groups (getting ready, food, tidying, learning, play, kindness, school days,
  weekends, bedtime), plus your own.
- **390 pictures** in 12 groups, searchable. A new job gets a picture from its name, or use a photo of your
  child's own things.
- Jobs for school days, weekends or single days, and a view of one weekday at a time to add or take off jobs for
  just that day; clock times; timers; 2-star "try it" jobs; hide a job for the holidays.
- **Off the screen, if you like:** a real star jar that the app keeps in step, a printable weekly chart for the
  fridge, and a printed ticket for every reward. [More below](#off-the-screen-a-real-star-jar-and-printouts).
- **Holidays:** a "No school today" switch at the top of the Grown-up corner, and days off added ahead. A
  holiday follows Saturday's or Sunday's jobs (your choice), so school-day jobs disappear for the day.
- **Names said right:** type how a name sounds ("Ah-haan") and the voice says it that way; the screen still shows
  the name as written.
- **14 reward ideas** priced for each age, your own rewards, a shared family goal, and pocket money from age 6.
- Bonus stars, a weekly review, the history as a spreadsheet, and backups.
- **Taking a star back, if you choose** (off unless you turn it on; ages 5 and up only): every take-back needs a
  reason, there are at most two a day, nothing is shown or said on the shared screen, and "Tried again" gives a
  star back. Praise for what goes right usually works better at this age, which is why it starts off.
  [Use it rarely](#taking-a-star-back-rarely-and-with-care).
- A wall-tablet mode that keeps the screen awake by day and shows a sleep screen at night.
- Behind a quick sum, so children can't change things.

**For families**
- **Several children:** each has their own jobs, stars, stickers, rewards and history. Tap a face to switch.
- **Whose turn is it?** Each child has a soft colour that tints the whole screen, with their photo and name.
  On a wall tablet, a minute without a tap brings up "Who's here?" with each child's face.
- **No ticking a sibling's jobs:** a child can have a secret picture (optional, from about age 5) to tap,
  out of four, before ticking a job.
- **Several screens:** the tablet and every phone show the same thing. Add a phone by scanning a QR code.
- Changes made on two screens at the same moment are merged, not lost.

**Age stages**

| Stage | For | What changes |
|---|---|---|
| Tiny steps | 2–3 | Three huge pictures per part, done with a grown-up. Instant cheers, no stars to save. |
| Little explorer | 4 | Pictures and a voice, one job at a time, stars as pictures instead of numbers. |
| Growing up | 5 | Words under pictures, clock times, star counts, 2-star "try it" jobs, reading minutes. |
| Big kid | 6–7 | A checklist with clock faces, reading alone, stars that turn into pocket money. |

A child's birthday picks the stage; you can always choose another.

## Screenshots

![Star Garden on a tablet: today's jobs as big pictures, a star jar, the weather and a week of flowers](docs/screenshots/tablet-home.png)

| | |
|---|---|
| ![Picture picker: suggestions for "Put my shoes away", groups, search, or a photo](docs/screenshots/picture-picker.png) | ![Reward shop with four rewards and the star cost of each](docs/screenshots/reward-shop.png) |
| **Picture picker:** suggestions from the job's name, 12 groups, search, or your own photo. | **Reward shop:** children choose what to save for. |
| ![Grown-up corner: Saturday's jobs, with one that isn't on Saturdays greyed](docs/screenshots/grown-up-corner.png) | ![Who's here? Each child's face in their own colour](docs/screenshots/whos-here.png) |
| **Grown-up corner:** times, timers and stars for every job, and each weekday's jobs on their own. | **Who's here?** Each child taps their own face, in their own colour. |

<p>
  <img src="docs/screenshots/phone-home.png" width="260" alt="Star Garden on a phone for a 3-year-old: one big picture job with I did it and Hear it buttons">
  <img src="docs/screenshots/phone-welcome.png" width="260" alt="The welcome screen on a phone">
</p>

## Install

| Option | Best for | Data lives in | Sync between screens |
|---|---|---|---|
| **Docker** (recommended) | A home with an always-on computer: NAS, mini PC, Raspberry Pi | SQLite, on that computer | Yes, on home Wi-Fi |
| **Python** | The same, without Docker | SQLite, on that computer | Yes, on home Wi-Fi |
| **Google Sheet** | No computer to keep on | Your Google Drive | Yes, from anywhere |
| **One device** | Trying it out | That browser | No |

**Docker**

```bash
git clone https://github.com/swapanshridhar/star-garden.git
cd star-garden
docker compose up -d --build
```

Then open `http://<that computer's IP address>:8080` on the tablet. The set-up guide starts by itself.

**Python** (3.9 or newer, nothing else to install)

```bash
python3 build.py
python3 server/server.py
```

**Google Sheet:** paste two files into the Sheet's Apps Script and deploy it as a web app, about 10 minutes.

**[Full install guide →](docs/install.md)**: every option step by step, a wall tablet, updating, moving your
data, and backups.

## First run

A new Star Garden explains itself, then walks you through:

1. **Where it's saved.** Shown only when nothing is syncing yet. Keep it on this device, or connect a Google
   Sheet or a home server (checked before you go on).
2. **Your children.** Name, birthday and a photo or an animal for each. **+ Add a child** for brothers and
   sisters.
3. **Jobs.** Suggestions for each child's age, to keep, remove or add to.
4. **Rewards.** What the stars buy and what each costs, and a family team goal if you like.
5. **Your week.** School days, when morning and evening start, your town for the weather, and whether it's a
   wall tablet.

The last screen shows a QR code so phones can open the same Star Garden.

| | |
|---|---|
| ![Set-up guide: welcome](docs/screenshots/setup-welcome.png) | ![Set-up guide: children](docs/screenshots/setup-children.png) |
| **Welcome:** what Star Garden is and how setup goes. | **Children:** a tab for each child, with + Add a child. |
| ![Set-up guide: jobs for each child](docs/screenshots/setup-jobs.png) | ![Set-up guide: rewards and their star prices](docs/screenshots/setup-rewards.png) |
| **Jobs:** suggestions for each child's age. | **Rewards:** prices, days to reach each, and the first goal. |
| ![Set-up guide: school days, times, weather and wall tablet](docs/screenshots/setup-week.png) | ![Set-up guide: all set, with a QR code for phones](docs/screenshots/setup-ready.png) |
| **Your week:** school days, times, weather, wall tablet. | **All set:** a summary, and a QR code for phones. |

Everything can be changed later in the **Grown-up corner**: tap the 🔒 lock and answer the sum.

## Your own jobs and pictures

- **Pick from the list:** Grown-up corner → Jobs → **Choose from the list** has 56 ready-made jobs.
- **Make your own:** **+ Make my own job** and type a name, such as "Put my shoes away". It gets a matching
  picture (👟) by itself.
- **Change any picture:** tap it to see suggestions for that job, browse 390 pictures in 12 groups (getting
  ready, food, home and tidy, school, play and sport, outdoors, animals, kindness, bedtime, treats and outings,
  people, things), search by word, or type any emoji.
- **Use a photo:** tap **Use a photo instead** and take a picture of your child's own toothbrush, bag or bike.
  Before they can read, their own things are the easiest to recognise. Photos are made small and every screen
  shows them.
- Rewards work the same way: pick from the ideas, or make your own with any picture and price.

## Several children, several screens

Each child has their own jobs, stars, stickers, badges, rewards and history. With two or more, the main screen
shows each child's face; tapping one switches to that child. Each screen remembers who used it last, so the
tablet can stay on one child and a phone on another.

So children don't tick each other's jobs:

- **A colour each.** Pick a soft pastel for every child (in the set-up guide or Grown-up corner → About). The
  whole screen takes that colour when it's their turn, so even a 2-year-old can tell it's theirs.
- **"Who's here?"** On a wall tablet, after a minute without a tap, big faces appear and the tablet asks.
  Each child starts by tapping their own. (Grown-up corner → Screen and sound turns it off.)
- **Their name, said aloud:** "Great job, Ahaan!" with every tick.
- **A secret picture** (optional, from about age 5): Grown-up corner → About. Before ticking a job, the child
  taps their picture out of four. Once right, that screen stays theirs for five minutes after their last tick.

With a home server or a Google Sheet, every screen shows the same thing. To add a phone: Grown-up corner →
Saving and backup → **Add another screen**, then scan the QR code with the phone's camera.

## Taking a star back: rarely, and with care

> **Use it rarely, if at all.** For children this young, praise for what goes right works far better than losing
> stars: a jar that can shrink starts to feel unsafe, and a child may simply stop caring about it. That's why
> it's **off** unless a grown-up turns it on. Keep it for the rare day that really needs it.

![Grown-up corner: bonus stars and take-backs, with a reason picked, one star taken back today, and Tried again](docs/screenshots/takeback.png)

If you do turn it on (Grown-up corner → **Bonus stars** → *Allow taking a star back*):

- **Ages 5 and up only.** Younger children can't link a lost star to what happened, so it isn't offered for them.
- **Always with a reason:** pick one (Not listening, Unkind words, Hurting someone, Not sharing, Not staying in
  bed, Breaking a rule) or type your own. No reason, no take-back.
- **At most two a day**, and never below zero.
- **Never on the shared screen.** It's not shown or said there; it appears in that child's day view and in your
  weekly review, so it can be talked about calmly, one to one.
- **A way back the same day:** *+1 ⭐ Tried again* gives the star back for putting it right.
- **With the real jar on,** that evening's jar job takes the star out too, so the jar still matches.

## Off the screen: a real star jar and printouts

![Two children's star jars, labelled Maya and Ahaan in their colours, filled with pom-poms and play gold coins](docs/screenshots/star-jar.png)

Optional, and worth it. Young children understand what they can hold: a jar that fills up with real stars feels
far more real than a number on a screen, counting them in is good number practice, and handing back a ticket
for a reward makes the trade clear. A chart on the fridge also keeps the routine going in the car, at
grandparents', or on days the tablet is off.

**What you need**

- A clear jar for each child, labelled with their name (a jam jar is perfect).
- Something to count that isn't money: pom-poms, play gold coins (toy pirate coins), wooden stars or counters.
  About 100 to 200 per child to start. Keep real coins out of it: stars are earned, not bought, and small
  coins aren't safe for the youngest.
- A printer, or nothing: every printout can be saved as a PDF and printed elsewhere.
- Crayons or stickers for the chart.

**How the jar stays in step with the screen**

1. Grown-up corner → **A real star jar** → turn on **We keep a real star jar too**. Each jar starts out
   matching the screen's count; if yours already has a different number in it, type it under **In the jar now**.
2. **Every evening** a jar job appears first in the evening's jobs: *🫙 Put 7 stars in my jar.* 🔈 reads it out
   and counts along with the child ("one, two, three…"). Tapping it done means the jar matches again.
3. **After a reward**, the celebration says how many stars to take out, and that evening's jar job is
   *🫙 Take 40 stars out of my jar, for Trip to the park.* The jar goes down by exactly what the screen did.
4. **Optional reminder** (off unless you turn it on, under the jar switch): when a part of the day is finished,
   the celebration adds *"Tonight you'll put 14 stars in your jar"*, and after the evening, *"Now put 21 stars in
   your jar!"*, shown and said aloud.

   <img src="docs/screenshots/jar-reminder.png" width="560" alt="Morning done! You found a new sticker! Tonight you'll put 5 stars in your jar.">
5. If the jar and the screen ever drift (a spill, a lost pom-pom), the Grown-up corner shows what the jar should
   hold, with **It matches now** to set it straight.

With the jar off, none of these jobs appear.

| | |
|---|---|
| ![The evening's jobs, with a jar job first: Take 40 stars out of my jar for Trip to the park](docs/screenshots/jar-evening.png) | ![Grown-up corner: the real star jar switch, what each jar should hold, and printing](docs/screenshots/jar-settings.png) |
| **Star jar time:** the jar job comes first in the evening. | **Grown-up corner:** the jar switch, what each jar should hold, and printing. |

**Printouts** (Grown-up corner → Print, and 🎟️ in the reward shop)

- **This week's chart** (or next week's, or every child's): one A4 page per child in their colour, each job as a
  picture with a box for every day it happens. School-day jobs are greyed at the weekend and on holidays. There
  are rows for the day's stars and the jar.
- **Reward tickets:** the reward's picture, the child's name, the stars it took and the date, and a reminder to
  take those stars out of the jar. Hand it over, and take it back when the trip happens.

![A printed weekly chart: Maya's week, a row per job with its picture and a box for each day](docs/screenshots/print-chart.png)

<p align="center"><img src="docs/screenshots/print-ticket.png" width="460" alt="A printed reward ticket: Trip to the park, for Maya, earned with 40 stars, take 40 stars out of the jar tonight"></p>

**Printing from a tablet or phone:** no download needed. **Print** opens the device's own print screen: choose a
printer, or save a PDF. On an iPad, tap Print, then the share button, then **Save to Files**; on Android, choose
**Save as PDF**.

## Customise it with Claude Code

The Grown-up corner covers jobs, pictures, rewards, stages, times and children with no code at all. For more,
such as a new job list, another language or a new age stage, open this repository in
[Claude Code](https://claude.com/claude-code) and ask in your own words. [`CLAUDE.md`](CLAUDE.md) tells Claude
how Star Garden is built and how to keep your saved data working. [`CUSTOMIZING.md`](CUSTOMIZING.md) has
requests you can paste in.

## Privacy and safety

- Your data stays on your own computer or in your own Google Drive. There's no Star Garden account or cloud.
- The weather sends only your town's position, rounded to about 1 km, to [Open-Meteo](https://open-meteo.com),
  and only if the weather is on. The page also loads two fonts from Google Fonts.
- The sum in front of the Grown-up corner is a **child lock, not security**.
- Keep a home server on your home network; don't forward its port to the internet.
- The "add another screen" QR code contains the connection key, so only share it with your family.

English only for now: the words and the read-aloud voice are English.

## Maintainer

Star Garden is made and maintained by **Swapan Shridhar** ([github.com/swapanshridhar](https://github.com/swapanshridhar)).
Bug reports and ideas are welcome as GitHub issues; see [`CONTRIBUTING.md`](CONTRIBUTING.md) before sending
changes.

## Licence

Free software under the [GNU Affero General Public License v3.0](LICENSE): use it, change it and share it. If
you run a changed copy as a service for other people, you must offer them your source code too.

Copyright © 2026 Swapan Shridhar.
