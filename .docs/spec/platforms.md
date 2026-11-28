# Platforms

The product runs where people learn Excel: at a desk, with a keyboard. Everything else
supports that. This spec covers which platforms we build, in what order, and what each one is
for. The playground shows the mobile companion (Mobile group) and the search palette and
system states (Overview group).

## Web first

The web app is the whole product: lessons, runs, cases, exams, teaching and admin. It needs a
desktop browser with a physical keyboard. Lessons work at 1280 pixels wide and above; at
narrower widths the coach panel moves above the grid. Below roughly 900 pixels we show a
message that lessons need a larger screen, and offer the daily formula and review instead.

Supported browsers are the current and previous versions of Chrome, Edge, Safari and Firefox.

### Keyboard capture

Shortcuts are captured from real key events and labelled for the learner's platform (Mac or
Windows, chosen in settings and detected on first visit). Three limits apply in a browser:

1. **Reserved shortcuts.** Browsers keep Ctrl/Cmd+W, T, N, Tab, Q and a few others. Chrome
   and Edge let a page capture most of these in fullscreen through the Keyboard Lock API, so
   runs offer a fullscreen mode there. Safari and Firefox don't support it.
2. **Windows KeyTips.** Pressing Alt alone moves focus to the browser menu in some browsers.
   We capture Alt sequences inside the grid, and mark steps that can't be captured reliably.
3. **Keyboard layouts.** Shortcuts are matched by physical key code where Excel does the same
   (for example Ctrl+; for today's date) and by character where Excel does.

A step we can't capture is marked "practise in Excel" and doesn't count against the learner.
The empty and error states screen shows how this reads.

### Search and commands

Ctrl/Cmd+K opens a palette that searches lessons, functions, shortcuts and screens. Typing
`=` turns it into a calculator using the practice engine; Enter opens the formula in the
sandbox. It's the fastest way around for keyboard users and doubles as the function lookup.

### Offline

Opened lessons keep working offline. Answers are saved on the device and synced when the
connection returns. Leagues, cases and the daily formula need a connection; case answers made
offline are timed from when they were made, not from when they arrive.

## Desktop app (later)

A desktop wrapper (Tauri or Electron) exists for one reason: capturing every shortcut,
including the browser-reserved ones and Windows KeyTips. It's the same web app inside. It
becomes worth building when the finance track launches, because that audience trains for
keyboard-only modelling and will notice the gaps.

## Mobile companion

The phone app keeps the habit going away from the desk. It covers:

- The daily formula, with a formula keypad instead of a full keyboard: function keys, a
  reference key for the cells in the puzzle, string and operator keys, and backspace that
  removes whole tokens. Scoring is the same as on desktop.
- Review cards for shortcuts, functions and concepts, on the same spaced schedule as desktop.
  Shortcut cards on the phone are recall only.
- Streak, daily goal, league standings, home screen widgets and reminders.
- Notifications for assignments and case results.

It does not run path lessons, runs, cases or exams. They need a physical keyboard and a grid
larger than a phone, and a cut-down version would teach habits that don't transfer to Excel.
Teacher and admin tools stay on the web; a read-only class summary may come later.

The mobile app is built with React Native (Expo) and shares the engine and the content
format with the web app. Tablets with a keyboard can use the web app.

## Excel add-in (later)

An Office add-in task pane that coaches inside real Excel: today's lesson against the
learner's own workbook, shortcut prompts while they work, and the daily formula. It's the
strongest version of the product for companies, because practice happens in the tool they
use. It depends on the content and checker being mature, so it comes after the core web
product. Office.js limits what we can observe (no raw key events), so shortcut coaching in the
add-in is limited to prompts, not measurement.

## Accessibility

- Every screen works without a mouse. The grid follows Excel's keyboard model, and focus is
  always visible.
- Screen reader support for the grid uses the ARIA grid pattern: the active cell announces its
  address, value and formula, matching how Excel's own screen reader support works. Reference
  colours are never the only signal; each colour also has the reference text.
- Feedback in the lesson footer is announced through a live region.
- Timed runs and cases offer an untimed practice mode. Timed leaderboards stay timed, and the
  untimed mode is labelled.
- Motion is limited to the cursor, correct answers and streaks, and respects reduced motion.
- Colour contrast meets WCAG 2.2 AA in the Analyst theme. A dark theme and a high contrast
  theme are planned.

## Localisation

Locale affects formulas, not only interface text:

- **Separators.** Many locales use `;` between arguments and `,` as the decimal mark. The
  engine parses and displays both, following the learner's chosen locale.
- **Function names.** Localised Excel translates function names (SUMME, SOMME, SUMA). Lessons
  store formulas in English and display them in the learner's locale. Learners can switch
  function names to English, which many professionals use.
- **Dates and numbers.** Formatting follows the locale; lessons that teach date serial numbers
  explain the 1900 date system, which is the same everywhere.
- **Shortcuts.** Some shortcuts differ by keyboard layout and language version. These need a
  per-locale table and testing in each localised Excel.

The first release is English only. Spanish, Portuguese (Brazil), German and French are the
likely next languages, based on the size of the Excel training market in each; that needs
checking before we commit.

## Open questions

- Whether the desktop app ships with the finance track or after it.
- Whether the add-in can be built on the same checker, given what Office.js exposes.
- Which locale to add first.
