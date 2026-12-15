# NetQuest redesign plan

Keep the approved typography, controls and Pip artwork. Give each screen a layout that suits its purpose. Leave the public pages visually unchanged.

## Rollout status

- [x] 1. Dashboard and navigation. Implemented. The 10 dashboard and navigation tests and all 84 frontend tests passed. The production build passed. Visual checks across the five routes, theme preferences and public pages remain unconfirmed.
- [x] 2. Shared practice flow. All eight games use the new setup and results screens. Mode and difficulty screens fit at 320px and 1280px. Port practice passed a browser check from keyboard answer through feedback to results.
- [x] 3. Active practice. All eight games use the shared status and feedback components. The production build and 128 tests passed.
- [x] 4. Learning paths and lessons. All seven lessons have interactive labs. Chrome exercised the controls in 84 guest combinations across three widths, light and dark themes, and both motion preferences. No page overflow, clipped lab controls or browser errors were reported. See the VLAN lab on [mobile](learning/screens/vlan-reader-mobile320.png) and [desktop](learning/screens/vlan-reader-desktop.png).
- [x] 5. Supporting pages. See the [desktop and mobile review sheet](learning/supporting.html). Guest checks covered four routes at 390px and 1440px in both themes. Populated rankings and profile save failures were tested with mocked data.

## Phase 5 supporting pages

Keep the typography, controls and navigation consistent. Give each screen its own composition. Use a warm medal collection for achievements, a dark scoreboard for rankings and a quiet form for settings. Avoid repeating the dashboard masthead. Both leaderboard sizes use [RankList](../../src/components/ui/leaderboard/RankList.jsx) and the same data hook. Guests skip the rankings request and can open personal achievements when rankings are unavailable. Settings explains local guest saves.

## Final verification

The production build passed after reader integration. All 164 frontend tests passed with `npm test -- src`. All eight backend tests passed with `node --test backend/test/security.test.js`. Unfiltered Vitest also discovers the Node suite and reports it as empty.

## Phase 4 design review

[Learning Paths](../../src/components/ui/LearningPaths.jsx) reuses the dashboard device illustrations. Continue opens the first incomplete lesson in catalog order. All lessons stay available. When every lesson is complete, the primary action offers review. Six listing tests passed alongside dashboard and router checks (44 tests total).

The [first lesson sample](learning/review.html) was too simple. The [broadcast lab](learning/lab.html) is the approved direction. Try both teams with VLANs on and off. Use the section menu to review the reading, port settings, quiz and completion states. The sample uses local assets and saves no progress. Its section count, wording and quiz are for review only.

[LessonDetail](../../src/components/ui/LessonDetail.jsx) uses a desktop section index and a mobile contents menu. The catalog supplies the header and duration. The reader skips duplicate handout metadata where the old module numbers and times disagree. The Markdown files are unchanged. [LessonLab](../../src/components/ui/learning/LessonLab.jsx) selects an interactive example by lesson key. Labs run in the opening section and do not write progress or award XP.

Completion follows the current app. A passing quiz or manual completion saves the lesson and awards XP once. The next lesson is a link. The automatic redirect in the older phase 0 notes was absent from the pre-redesign reader.

## Phase 2 design review

The [first desktop review](practice/directions/compare.html) established B as the preferred direction. Keep its illustrated choices, purple Time Attack poster and four answer tiles. Use C's short explanation, with the mistaken association in coral and the correct value in green. Save Pip for moments when the character helps the learner. Avoid repeating the reading pose across screens.

[B1 answer feedback](practice/directions/b1-feedback.png) is approved. Keep the four answer tiles, mint footer, gold lock and short color-coded explanation. The [three earlier poster variations](practice/directions/compare-b.html) were not approved. B3 was closest, but the dark track contrasted too strongly with the light Practice scene.

Use the [paired mode selection](practice/directions/paired-modes.png) for this rollout. The study cards and stopwatch share lighting, cloud details and scale. Keep the topic in the header and use "Choose your pace" as the main prompt. Use the learner's real stats. The [poster artwork](../../public/pip/mode-pair.png) contains both scenes, with Practice on top and Time Attack below.

Use the Practice section of `/dev/ui-lab` to compare the shared screens without saving progress. Verify actual answers, bonuses and XP in the game routes.

The [first prototype](practice/index.html) is an interaction reference. Its visual design was not approved. Practice starts on Easy. Only Time Attack asks for difficulty. The prototype uses sample data and a short round. It does not save progress or award XP.

During questions, keep the prompt and answers still. Use Jakarta headings and DM Sans text. Pair feedback colors with words and icons. Keep XP notices nonblocking and return focus after a milestone closes.

Keep the existing timers, answer cooldown, bonuses, scoring and XP logic. Phase 3 covers the remaining active game layouts.

## Phase 3 design decisions

Use [PracticePlay](../../src/components/ui/practice/PracticePlay.jsx) and its [shared styles](../../src/styles/ui/PracticePlay.css) for active rounds. The status row shows the mode, available stats and actions. The feedback area explains the answer and keeps XP separate. On phones it follows the answers so it cannot cover them. The Question tab in `/dev/ui-lab` shows both correct and incorrect responses without saving progress.

Keep each game's existing submission timing. Port, Command Line and Tech Acronym use answer tiles. Protocol accepts a typed answer. Subnetting marks each of the four fields and explains corrections. Network Topology, Encryption and Firewall Rules advance on submission, so their feedback identifies the previous item. Firewall scoring counts rules and does not validate their content.

Chrome checks covered Practice and Time Attack at 320, 768 and 1280 pixels with reduced motion. Light practice and dark timed rounds fit without horizontal page overflow. All eight practice rounds reached results. At 320 pixels, checks included keyboard answers, correct and incorrect subnet submissions, the longest command example and a temporary 1800-pixel diagram in both diagram layouts. The current question generators supply no diagram images. The checks used guest sessions with mocked API responses.

## Approved dashboard direction

Use [B, Learning path](dashboard/directions/b.html) with the mint fade from [A, Open page](dashboard/directions/a.html) across the next lesson header. Keep the illustrated path, practice shelf, slim desktop rail and mobile tabs. Let the mint fade into the path. Avoid wrapping each group in another card.

The [comparison](dashboard/compare.html) uses example learner data. In the app, use completed lessons and scores to recommend the next activity. Keep the lesson as the primary raised green action and let learners open other lessons directly.

## Implementation order

| Pass | Design once | Apply and verify |
| --- | --- | --- |
| 1. Dashboard and navigation | Extract approved colors, type, corners, shadows, focus and motion into the existing foundations. Build the recommendation, activity card and progress display in the dashboard. | Check the header, sidebar and mobile drawer on all five full-layout routes. Check light, dark and system preferences. Compare public pages before and after. |
| 2. Shared practice flow | Use Port as a working example. Design mode, difficulty, a question with feedback and results. Include a small XP notice and a milestone example. | All eight games render the same mode, difficulty and results components. Check each consumer for long text, mode options, retry and return actions. Verify an XP award appears once. |
| 3. Active practice | Prove the shared status area and feedback on Port and Subnetting. Keep question content and inputs replaceable. | Apply to the other six activities in groups by actual answer layout. Preserve timers, hints, streaks, power-ups, scoring and existing game state. Check all four subnet answers and the longest command and diagram content on phones. |
| 4. Learning | Reuse the dashboard activity card for Learning Paths where the information matches. Design one lesson with reading, code, a check and completion. | Check the lesson shell, tabs, long content, resume and completion. Reuse feedback styles across preview, practice and lessons without coupling their scoring. |
| 5. Remaining pages | Reuse progress displays for achievements, shared ranking rows for both leaderboard sizes, and form controls for settings. | Check empty and populated states, errors, theme switching, profile edits, guest limitations and keyboard navigation. Review only exceptions. |

## Where changes carry over

* `src/routes/AppRoutes.jsx` separates public, dashboard, lesson and game layouts. The header and sidebar cover dashboard, paths, achievements, leaderboard and settings. Keep the focused reading and practice layouts.
* `src/styles/ui/LandingPage.css` scopes the approved look to `.shell`. Pull reusable values into `src/styles/foundations/` and update `src/components/foundations/Primitives.jsx` where needed. Keep hero sizing, illustration masks and the hand wave local. Check `phase5-6.css` for overrides. Use the existing `/dev/ui-lab` for state comparisons.
* Under `src/components/ui/`, use `GameModeSelectScreen`, `DifficultySelectScreen`, `practice/PracticePlay` and `GameEndScreen`. Port and Tech Acronym also use `ui/GameHUD` for bonus notifications. Keep lesson feedback independent of game scoring.
* The milestone dialog, mobile drawer and XP status have different behavior. Reuse surface styles, close controls and focus handling where appropriate. Keep XP nonblocking. Check dismissal, focus return and reduced motion separately.
* Settings uses its own controls. Lesson content has specialized styles in `LessonDetail*.css`. Budget explicit checks for both after the shared changes.

## Keep each pass small

1. Start with this file, one approved reference image and the component being changed. Use targeted searches for consumers. Read only the relevant sections of the [behavior contracts](phase-0/fixed-contracts.md) and [smoke flows](phase-0/smoke-flows.md). Skip old concepts, generated HTML with embedded assets, lesson data and unrelated game logic.
2. Approve the dashboard, the practice flow and one lesson in detail. For everything else, compare a single sheet of changed states. Ask for another review only when a new interaction or layout needs a decision.
3. Implement a shared component with its first real consumer. Test a contrasting second consumer before generalizing. Pass the next implementer the component path, approved reference, exceptions and checks. Keep design decisions with Astra, bounded implementation with Opus and inventory or regression checks with Luna.
4. Run targeted tests during each pass. Before handoff, run the build and full frontend suite. Check keyboard focus, 320px overflow, tablet layout, desktop and reduced motion. Report failures and changed states. Record a short decision summary here so the next pass can skip the previous conversation.
