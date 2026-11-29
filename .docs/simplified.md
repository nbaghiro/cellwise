# Simplified product: open library, badges only

This replaces the game system in `product.md` and narrows the surface list. The research in
`plan.md` and the exercise format specs in `spec/lesson-types-*.md` still apply. The other
specs (`gamification.md`, much of `packaging.md`, `teaching-org.md` and `platforms.md`) describe the
larger version and are kept for reference.

The playground for this version is `.scratchpad/simple/index.html`. It opens on the Library and
uses the same design variation controls as the larger playground.

## The rules

1. **Courses and units stay.** Six courses group the eleven units. A unit holds its exercises
   (what the larger version called lessons). A course is a suggested grouping, not a sequence.
2. **Everything is open.** Any course, unit or exercise can be started and finished at any time.
   The product can suggest what to try next. It never requires an order, a placement result or a
   finished prerequisite. It does require an account: the app opens after sign-in, and progress
   and badges are kept on the account. The site's try-it exercise is the one place that plays
   without one.
3. **Badges are the only reward.**
   - Finishing an exercise earns its badge.
   - Finishing every exercise in a unit earns the unit badge.
   - Finishing every unit in a course earns the course badge.
   - Badges don't expire. An exercise can be done again at any time; it doesn't earn a second badge.
4. **Done, or not yet.** There are no scores, ratings, mastery levels or review schedules. The
   exercise page shows time and hints used, because they help the learner, but they don't change
   the badge.

There is no XP, daily goal, streak, league, quest, level or certificate. A course badge is the
closest thing to a certificate. If a verifiable certificate is needed later, it can be issued
from a course badge without changing the rules above.

## Badge design

The badges use the postmark direction, chosen from the badge art page (`.scratchpad/badges/`).

- **Exercise badge:** a round postmark in the unit's colour with the exercise's icon. From 40px it
  has three cancellation waves; from 96px the unit name runs along the top of the ring and the date
  earned along the bottom. Before it's earned it shows as a dashed grey circle.
- **Unit badge:** a perforated stamp with a single frame. Course badge: the same stamp with a
  double frame. From 96px the unit or course name is printed inside.
- Small sizes drop the text and waves so the badge stays readable in lists.

The library, unit pages and the course page show progress as rows of small exercise badges
rather than percentages, so a learner sees which exercises are done, not only how many.

## Surfaces

13 screens, down from 62.

| Screen | Purpose |
|---|---|
| Library (home) | Started exercises, badge count, courses, all units, search across every exercise |
| Course | The course's units with their badges, and what the course badge needs |
| Unit | Every exercise with format, level, time and badge state, and what's left for the unit badge |
| Exercise | The exercise player; ends with the badge moment, the unit's progress and the next suggestion |
| Badges | Counts, recently earned, course and unit badges, and every exercise badge |
| Reference | Functions with a live sheet to try them, linked to the exercises that use them |
| Profile | Badge showcase and a short settings section |
| Class (teacher) | Learners by units, showing badges earned |
| Assign (teacher) | Pick a set of exercises to suggest to a class, with an optional due date |
| Landing, Pricing | Public pages |
| Sign in, Create account, Reset password | Full-screen pages between the site and the app, in the site's green band |
| What changed, Exercise formats | Notes for the team, not part of the product |

The full kept, merged and cut list, with reasons, is on the What changed screen.

## Exercises

An exercise is the same thing as a lesson in the larger version: a short run of steps in the
lesson player, mostly in a live sheet and checked on the result. The formats are described in
`spec/lesson-types-learn.md` and `spec/lesson-types-skill.md`. In this version:

- Each exercise has one main format, shown on the unit page.
- The last exercise in most units is a **case**: a timed, multi-part problem. It earns a badge
  like any other exercise and isn't required to open anything.
- Shortcut drills and task runs live in the units they belong to, mainly Grid basics. The
  Keyboard only course gathers them.
- Mock exams, projects and recall cards are left out for now. Recall depended on a review
  schedule, which this version doesn't have.

## Teaching

A teacher suggests exercises; a learner can still do anything. The class view counts badges per
unit for each learner, and an assignment is a set of exercises with an optional due date. A
learner who finished an exercise before it was assigned already has the badge, and it counts.

## Free and Pro

Free covers the Excel starter course and the first exercise of every unit. Pro opens every
exercise. Teams adds classes and assignments. Pro exercises are labelled, not hidden.

## Open questions

- Whether a light streak or weekly summary is worth adding back once badges are in use.
- Whether the daily puzzle comes back as a daily exercise with its own badge.
- How to handle exercises that change when Excel changes: replace the exercise and keep the
  badge, or retire the badge.

## Two simpler levels

Layout and styling are settled on Analyst with the icon rail. Two further versions show how far
the product can be reduced. All four playgrounds share the same data, exercise player and badge
design, and the explorer bar has a Version switch between them.

| Version | Folder | Screens | Badges |
|---|---|---|---|
| Full | `.scratchpad/playground/` | 62 | XP, streaks, leagues and the rest (earlier direction) |
| Simple | `.scratchpad/simple/` | 13 | Exercise, unit and course badges |
| Simpler | `.scratchpad/simpler/` | 4 | Exercise and unit badges |
| Simplest | `.scratchpad/simplest/` | 2 | Exercise badges only |

**Simpler.** There are no course pages; courses are filter chips on the Exercises screen. That
screen lists the units on the left and the selected unit's exercises on the right, so the library,
course and unit pages become one. The rest is Badges (unit badges and every exercise badge),
Reference and the exercise player. No profile, teacher or public pages.

**Simplest.** One page of exercises grouped by unit. Each tile is the exercise's badge, so the
page is also the collection, with a count of badges collected, search and a done filter. The only
other screen is the exercise player. No unit or course badges, no reference, no courses.
