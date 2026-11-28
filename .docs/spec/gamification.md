# Game system

This is the motivation layer around lessons: XP, the daily goal, streaks, leagues, skill
ratings, mastery and review, quests, badges, the daily formula, cases and friends. The
playground shows each part on its own screen: `xp`, `streak`, `quests`, `achievements`,
`moments`, `weekend`, `share`, `friends` and `notifs`.

The rule behind every choice here: the game should send people towards useful practice and
then get out of the way. Rewards follow accuracy and consistency, never time spent staring at
the app. Nothing a learner can buy changes their standing.

## Two measures, kept apart

**XP measures practice.** It is earned for finishing things, with small bonuses for getting
them right first time. It fills the daily goal, ranks the weekly league and adds to a lifetime
total on the profile.

**Skill ratings measure what someone knows.** Each topic (absolute references, SUMIFS,
XLOOKUP, and so on) has a rating from 0 to 100, driven by first-try accuracy and time on
problems that use it. Ratings are what teachers, certificates and recommendations read. XP
never stands in for them, which means grinding XP cannot fake skill.

## XP

| Activity | XP | Notes |
|---|---|---|
| Lesson | 20 to 40 | Set by length. A 6-minute lesson is 30. |
| No wrong checks | +10 | Every step passed on its first check. |
| No hints | +5 | Hints cost nothing; this rewards not needing them. |
| Review session | 10 + 1 per card | Up to 20. |
| Practice set | 15 | Five generated problems on a weak skill. |
| Shortcut run | 15 | +5 for a personal best. |
| Daily formula | 10 | +5 if shorter than that day's median. |
| Case level | 20 each | Up to 100 per case, once per case. |
| Checkpoint | 50 | The mixed test at the end of a world. |
| Mock exam | 60 | Once a day. |
| Replaying a finished lesson | 5 | Counts three times a day, then 0. |

The lesson rule lives in `player.js` as `XP_RULES` and `lessonXP()`, and the XP screen's
calculator calls the same function, so the numbers agree everywhere. Assignments earn the same
XP as the lesson; teachers see accuracy and time, not XP.

## Daily goal

Four options: 10 XP (light, about 5 minutes), 30 (steady), 50 (serious) and 100 (intense).
The goal is a minimum, not a score. It can be changed at any time and has no effect on the
streak. The goal-reached moment appears once a day and says there is no need to keep going.

## Streak

- A day counts when the learner finishes one thing: a lesson, a review, a run, a daily formula
  or a case level. It does not need to reach the daily goal. Keeping the bar low makes a streak
  about showing up, which is the habit we want.
- Days end at midnight on the learner's device. Travel can make a day shorter or longer; we
  never count a day twice or skip one because of a time zone change.
- **Freezes** cover a missed day automatically. A learner holds up to three. They are earned by
  finishing the weekly quest (one each), and Pro includes two on the first of each month.
  Freezes cannot be bought on their own.
- **Repair.** If a day is missed with no freeze, the streak pauses for 48 hours. Finishing two
  lessons or one checkpoint in that window repairs the day. Repair is earned through practice
  and is never offered for money.
- After the window, the streak resets to 1 on the next practice. The longest streak stays on
  the profile, and XP, skills and badges are unaffected.
- Milestones at 7, 30, 50, 100 and 365 days get a moment and a badge tier. Other days show the
  streak in the top bar and nowhere louder.

## Leagues

- Weekly, Monday 00:00 to Sunday 23:59 local time. 30 people per league, matched by recent XP
  so the table is winnable.
- Six tiers named after Excel number formats: General, Number, Currency, Accounting,
  Scientific, Custom.
- Top 5 move up, bottom 5 move down, everyone else stays. General can't go down and Custom
  can't go up. Anyone with 0 XP for the week is removed from the table rather than counted as
  last, so inactive accounts don't push active people down.
- Leagues are optional. Turning them off keeps XP, streak and badges; the learner simply isn't
  ranked.
- The week-close screen (`weekend`) shows the outcome once, on the first visit after Sunday.
  Moving down is written plainly: no red, no loss language, and a reminder that one good week
  brings them back.

## Mastery and review

Every lesson has a mastery level, shown as a cell fill on the path and in the library:

| Level | How it is reached |
|---|---|
| New | Not started. |
| Learned | Lesson finished. |
| Practised | Passed a review or practice round at least a day later. |
| Mastered | Passed unassisted at least seven days after it was learned. |

Each finished lesson adds cards to the review deck (shortcuts, functions and concepts).
Cards are scheduled with spaced repetition. If a card is missed, or a skill rating drops
because the topic hasn't been practised, the lesson's level drops by one and a review is
suggested. Ratings decay slowly: about 1 point a week after a month without practice, and
never below the level a learner last proved unassisted minus 15.

Skill ratings move in four named bands: learning (below 50), solid (50 to 69), strong (70 to
84) and expert (85 and above). Crossing a band gets a small moment, at most one per session.

## Quests

- **Daily:** three quests that reset at local midnight. One follows the daily goal, one asks
  for accuracy (never speed), and one points at review or a weak skill. Quests are picked from
  unlocked content only.
- **Weekly:** finish the daily quests on any 5 days of the week. Reward: one streak freeze.
- **Monthly challenge:** a themed goal such as Lookup month (15 activities that use a lookup).
  Reward: a badge for that month. Past months show as earned or missed.
- **Friend quest:** a shared XP target with one friend for the week. Both get a freeze.

Quest rewards are freezes and badges only. There is no currency.

## Badges

Eighteen badges at launch, most with bronze, silver and gold tiers. Each shows the share of
active learners holding each tier.

| Group | Badges |
|---|---|
| Streaks | Streak (7, 30, 100 days), Weekend regular |
| Formulas | First formula, Lock smith, Fill-down, No hints needed |
| Speed | Mouse-free, Under a minute (60, 45, 40 seconds) |
| Competition | Case runner, Top 1,000 (1,000, 100, 10), Short and sweet, Promoted |
| Learning | World finisher, Mastered, Certified practice, monthly challenge badges |
| Class | On time, Helped a classmate |

Badges reward things that matter for learning: accuracy, consistency, breadth and speed with
the keyboard. None reward raw time in the app.

## Competitive loops

- **Daily formula.** One puzzle per day for everyone. Score is formula length and number of
  tries; the result histogram and other people's solutions open after you solve it or after
  the day ends. Share cards never show the formula on the day.
- **Cases.** One live case a week, in the style of Excel esports: four or five levels with
  rising difficulty, a points total and a leaderboard. Solutions open when the case closes.
- **Shortcut runs.** Timed sequences of real tasks with personal bests and a mouse-free flag.
  Compared with yourself first; friend challenges are opt-in.

## Social

- Following is mutual-visibility: your profile is visible to people you follow back.
- The feed shows only things you've chosen to share: lessons finished, streak milestones,
  daily results, promotions and badges.
- Friend challenges (a daily formula or a shortcut run) don't affect XP or league places. They
  expire after 48 hours.
- Class members can't see each other's personal activity. Accounts under 13 have friends and
  public profiles turned off.

## Moments

The moments screen lists every celebration and state change with when it appears and how
often. Rules: one moment at a time, never in the middle of a step, the main button always
continues, and Esc closes. Confetti, in reference colours, is reserved for lesson complete,
goal, streak milestone, badge, personal best, promotion and certificate. Reduced motion turns
it into a fade. Sound is off by default.

## Notifications

- At most one streak reminder a day, at the learner's chosen time, and only if they haven't
  practised.
- No reminder once the goal is reached, and none between 10 pm and 7 am.
- If reminders are ignored for 7 days we stop sending them and say so.
- League results on Sunday evening, new case on Monday, assignments when set and 24 hours
  before they're due, and an optional weekly summary email.
- Every type can be turned off in settings. Copy says what happened and what the learner can
  do; it never guilts or uses fake urgency.

## Fairness and anti-grind rules

- Replaying finished lessons earns 5 XP three times a day, then nothing. Review is the better
  path and earns more.
- Mock exams earn XP once a day, case levels once per case.
- Hints never cost XP; they only remove the no-hints bonus and mark the step as assisted for
  mastery.
- League groups are matched by recent XP so a new learner isn't placed against someone who
  practises for hours.
- Anything bought (Pro, Teams) unlocks content and convenience, never rank, XP or badges.

## What we deliberately don't do

- **No hearts or lives.** Mistakes are how people learn a formula. Limiting attempts punishes
  exactly the behaviour we want and pushes people to guess carefully rather than try.
- **No gem currency or shop.** A currency adds a second economy to balance and invites
  pay-to-skip. Rewards are freezes and badges, earned by practising.
- **No paid streak repair.** Repair is earned through two lessons in 48 hours.
- **No leaderboards by default for children.** Under-13 accounts get personal bests only.
- **No fake urgency.** No countdowns on things that don't expire, and no messages like "you're
  about to lose everything".
- **No XP for time spent.** Time is shown for the learner's own information and never rewarded.
