# Teaching and organisations

This covers the side of the product used by teachers, trainers and company admins. The
playground screens are Class, Assignments, Learners, Lesson builder, Common mistakes,
Gradebook and New class (Teach group), Join a class (Learn group), and Company admin and
Company skills report (Org group).

There are two buyers with similar needs. A teacher runs a class for a term and grades it. A
company runs teams indefinitely and wants to know whether skills improve. Both assign work,
watch progress and act on mistakes, so they share one set of tools. The differences are in
setup (classes and terms against teams and SSO), in privacy defaults and in reporting.

## Roles

| Role | Sees | Can do |
|---|---|---|
| Learner | Their own progress | Join classes or a company, do assigned and personal work |
| Teacher | Progress, scores and wrong answers on work done for their classes | Create classes, assign, grade, build lessons |
| Co-teacher | Same as teacher for a shared class | Same, except delete or archive the class |
| Manager (company) | Progress and scores on their team's assigned work | Assign to their team |
| Admin (company) | Every team's progress | Members, teams, SSO, SCIM, data export |
| Owner (company) | Everything an admin sees | Billing and seats, transfer ownership |

The boundary that matters most: a teacher or manager sees work done *for* their class or team,
never a learner's personal lessons, streak history or other classes. Learners are told this in
plain words when they join (see Join a class).

## Class lifecycle

1. **Create.** Four steps on one screen: details (name, section, course, term dates), privacy
   and leagues, invites, and LMS connection. Every setting can be changed later. A preview
   shows what learners see when they join.
2. **Join.** Learners type a six-character code (`7KQ-42M`) or open a join link, see the class
   and teacher, read what the teacher will see, then join. A teacher can require approval for
   each join when a link is shared publicly. Codes can be reset; old codes stop working.
3. **Run.** The Class screen is the teacher's home: roster heatmap by skill, this week's
   activity, open assignments and a mistakes summary.
4. **Archive.** After the end date the class becomes read-only. Scores stay exportable, and a
   teacher can duplicate the class for the next term with the same assignments shifted to new
   dates. Learners keep their own progress.

Co-teachers are added by email and get the same view. A school admin role (one person who
sees every class in a school) is planned for district deals but not designed yet.

## Assignments

An assignment is any library item with a due date: a lesson, a world, a shortcut run, a case,
a review set or a teacher-built lesson. Each has:

- Who it's for (whole class, a group, or the learners in a mistake group).
- Open date and due date. Late hand-ins are allowed and flagged, unless the teacher closes the
  assignment.
- Attempts: unlimited by default. The score recorded is first-try accuracy, so retries help
  learning without inflating the grade. Teachers can allow a fresh attempt for one learner.
- Hints on or off. Hints are on by default; a hint marks a step as assisted rather than wrong.

Assigned work appears at the top of the learner's home page and counts towards their streak
and XP like any other work.

## Common mistakes

This is the feature that makes the teacher side worth using, and it depends on the lesson
checker described in the lesson types spec.

**How groups form.** Each wrong answer is stored with its lesson step, cell, the formula or
value entered, and the misconception the checker matched, if any. Answers are grouped first by
the matched misconception (for example "absolute reference missing, rate slid down"), then by
normalised formula for answers no rule matched. A group is shown when three or more learners
in the class make the same mistake in the same step.

**What a group shows.** The wrong formula next to a working one with reference colours, a
one-paragraph explanation of what went wrong, the learners affected, and what happened next
(fixed on the next try, fixed after a hint, still wrong when the step closed). This last part
tells the teacher whether the hint is doing its job.

**What the teacher can do.** Assign a short review to exactly those learners (one click, due
in a few days), mark the group as discussed in class, or open the step in the lesson builder to
improve the task or hint.

Unmatched groups are the input for new misconception rules. We review them across all classes
(anonymised) and add rules and hints for the frequent ones.

## Gradebook and LMS

The gradebook is a grid: learners by assignments, coloured by score band, with a class average
row and per-learner averages. Cells show percent, points out of 10, or complete/retry, chosen
per class. Clicking a cell shows attempts, time and whether it was late, with actions to allow a
retry, override the score, send a reminder or excuse.

Export is a CSV of the current view. LMS sync covers:

- **Google Classroom.** Roster import and assignment posting; grades returned when an
  assignment closes.
- **LTI 1.3 with Advantage** (Canvas, Moodle, Schoology, Brightspace). Deep linking so
  teachers pick lessons from inside the LMS, names and roles for rostering, and assignment and
  grade services for passback.

Closed assignments send scores automatically; open assignments send when they close, so
learners don't see a grade change while they're still working. The sync status and last sync
time are always visible in the gradebook.

## Authoring

The lesson builder treats a lesson as a sheet. The teacher marks cells as given, answer or
locked, writes the task and concept text, and adds checks (expected value, must be a formula,
must survive changed inputs, must reference a given cell) and hints. Preview runs the lesson
exactly as a learner sees it. Teacher-built lessons stay private to their classes unless the
teacher shares them to a school library. Detailed authoring rules live with the content model
in the packaging spec.

## Company admin

Companies buy seats on the Teams plan. The admin area covers:

- **Members and seats.** Search, filter by team, change roles, deactivate, import by CSV,
  invite by email. Seat usage is always visible; seats added mid-term are charged pro rata.
- **Teams.** A team has members, a default track and a manager. Teams can sync from the
  identity provider through SCIM groups.
- **Roles.** A fixed matrix of Learner, Manager, Admin and Owner. Custom roles are not planned.
- **Single sign-on.** SAML 2.0 and OIDC, domain verification by TXT record, an option to
  require SSO for verified domains (owners keep a password fallback), and SCIM 2.0
  provisioning.
- **Billing.** Plan, seats, next invoice, payment by card or by invoice (net 30, 25 seats or
  more), invoice history.
- **Data and privacy.** Progress and audit-log export, retention for deactivated members, data
  location (EU or US), and the DPA, subprocessor list and security overview.

## Reporting

The company skills report shows active learners, lessons completed, median practice time and
median rating change, a teams-by-skills heatmap, weekly active learners, and measured speed on
the same practice tasks over time.

The report states what it doesn't claim. We don't estimate hours saved at work, because we
can measure speed in a practice run but not in someone's own workbooks. Ratings describe
practice inside the product and aren't a certification. Teams under five people are merged
with another team so no individual can be identified from a team number. If a customer wants
to measure impact at work, we help them set up a before-and-after task with their own files.

## Privacy for schools and minors

- **Young learner mode** is a class setting for learners under 13 (under 16 in the EU). It
  turns off public profiles, global leagues, friends and share cards. Learners sign in with the
  class code and a picture password; we collect no email address. Leagues are limited to the
  class or turned off.
- **School data** is processed under a school data agreement; we act as processor. COPPA,
  FERPA and GDPR (including the UK Age Appropriate Design Code) shape the defaults above. These
  need legal review before the Schools plan launches.
- **Teacher visibility** is limited to class work, as described under Roles.
- **Deletion.** When a school ends its agreement, class data is deleted after the retention
  period it chose. Learners over the age threshold can keep a personal account and their own
  progress.

## Open questions

- Whether a school-wide admin role is needed for the first school customers or can wait.
- Whether managers should see wrong answers for their team's assigned work. Teachers do; for
  employees it may feel like surveillance. The current design says no.
- How much of the authoring kit to open to companies, who may want lessons using their own
  data.
