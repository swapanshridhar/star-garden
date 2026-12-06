# Customising Star Garden

## Without code

Most things are in the app. Tap **🔒 Grown-ups** and answer the sum to open the Grown-up corner:

| To change | Where |
|---|---|
| A child's name, birthday, photo or age stage | Children, Age stage, About |
| A child's colour, or their secret picture | About |
| How the voice says a child's name | Children → Say it like |
| One weekday's jobs (add or take off jobs for Mondays only, say) | Jobs → Show the jobs for → a day |
| Jobs: add, remove, reorder (drag the ⠿ handle), rename, hide for a while | Jobs → a part of the day |
| A job's picture (emoji, search, or a photo) | Tap the picture next to the job |
| Timers, clock times, 2-star "try it" jobs, or 🎓 Habit (a job that no longer needs stars) | Jobs → the job's row, or the weekly review's suggestion |
| School-day-only and weekend-only jobs | Jobs → Every day / School days / Weekend, or single days |
| Rewards and what they cost | Reward shop |
| A shared family goal | Family team goal |
| When morning and evening start, school days | Day and week |
| No school today, or a day off ahead (and whether it follows Saturday's or Sunday's jobs) | Holiday, at the top |
| Weather town, °C or °F | Weather |
| Wall tablet mode, full screen, sleep times, voice speed, "Who's here?", calm evenings | Screen and sound |
| Letting your child choose which job comes first | Jobs, under the list |
| How long your child spends on the screen | The weekly review, at the bottom of the Grown-up corner |
| The step-by-step set-up again | Set-up guide |
| Taking a star back, with a reason (off unless turned on) | Bonus stars and take-backs |
| A real star jar beside the screen | A real star jar |
| A weekly chart for the fridge, or a reward ticket | Print, or 🎟️ in the reward shop |
| Backups, moving to another computer | Saving and backup |

## With Claude Code

For bigger changes, clone the repository and open the folder in [Claude Code](https://claude.com/claude-code).
It reads `CLAUDE.md` first, which explains how Star Garden is built and how to keep your saved data working.
Then ask for what you want in your own words. Some examples:

**Jobs and ideas**
- "Add a 'Swimming days' group to the job ideas with: pack my swim bag, towel in the wash, hang up my costume."
- "Our mornings are rushed. Make the Age 4 morning jobs just: potty, teeth, dressed, shoes."
- "Add 'Feed the cat' and 'Practise violin for 10 minutes' to the ideas list, with a 10-minute timer on the violin."

**Rewards**
- "Replace the reward ideas with things that cost nothing: choose the bedtime story, stay up 15 minutes, pick the park."
- "Make rewards about 30% cheaper for the 2–3 and 4 stages."

**Pictures**
- "Add pictures for cricket, kabaddi and badminton to the picker."
- "When a job's name has 'violin' in it, pick the violin picture."

**Language**
- "Translate everything a child sees and hears into Hindi. Keep the Grown-up corner in English."
- "Make the read-aloud voice use Spanish (Spain)."

**Ages and stages**
- "Add a stage for 8-year-olds: checklist only, no timers, stars worth pocket money. Let the birthday allow
  age 8 too." (A birthday is kept only if it makes the child 2 to 7, so a new stage needs that widened as well.)
- "At age 5, don't show clock times yet."

**Looks**
- "Use a darker theme after 7 pm."
- "Make the job pictures bigger on the wall tablet."

Claude should build with `python3 build.py`, run a test copy on a spare port, and check the tablet and phone
layouts before telling you it's done. Ask it to, if it doesn't.

## Before you change anything

Take a backup first: Grown-up corner → Saving and backup → **Download backup**. If a change goes wrong, put the
old `src/app.html` back, rebuild, and restore the backup.
