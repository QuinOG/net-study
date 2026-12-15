# NetQuest certification roadmap

Build a short daily study session for A+, Network+ and Security+. A learner picks an exam, solves a problem, gets an explanation and comes back to practise what they missed. Keep guest study available. Offer an account for syncing progress.

## Release sequence

| Stage | Work | Exit test |
| --- | --- | --- |
| 0. Visual cleanup | Finish route recovery, loading and in-game notices. Keep the reader, path, awards and scoreboard distinct. | Check phone and desktop, keyboard, light and dark themes and reduced motion. Retry and bonus timing still work. |
| 1. Requirements | Record the exam edition, source revision and objective IDs for each track. Map all seven existing lessons, their labs and eight games. Mark each objective missing, drafted, reviewed or published. | Every objective has an owner and a coverage status. Separate optional history and advanced routing material from required work. |
| 2. Design and prototype | Use the existing network trace lab for a Network+ pilot. Prototype exam choice, today's lesson and a return visit. Add one A+ and one Security+ example below. | A new learner can choose a track, finish a short lesson, explain a mistake and resume after reload. Switching tracks preserves progress. |
| 3. Implementation | Build a versioned catalog, review queue and Supabase adapter. Run the same pilot as guest and signed in. Start Luna's writing batches alongside engineering. | A learner can import guest work once, then resume on another device. Repeated requests give no extra XP. |
| 4. Content and testing | Release reviewed units in small batches across the three tracks. Pilot the smaller practice menu. | Each published objective has a reviewed explanation, an applied example and an independent check. Label incomplete tracks as previews. |
| 5. Beta and migration | Rehearse the data import on staging, then enable Supabase for a small cohort. Compare progress, errors and recovery with the old backend. | No unexplained differences in completion or XP. Demonstrate restore and rollback before broad rollout. |
| 6. Operation | Check broken questions and sync failures weekly. Check exam revisions monthly and before publishing. | Assign reported errors to a reviewer, record fixes by content version and rerun affected tests. |

Astra owns product decisions, design and sequencing. Opus implements app and database changes. Luna writes and edits lessons with the unslop skill, maps coverage and runs regression checks. A subject reviewer checks the answer keys and technical claims before publication.

## First learning sessions

| Track | Learner problem | What the learner does | Return visit |
| --- | --- | --- | --- |
| A+ Core 1 | A laptop has only USB-C and a monitor has HDMI. | Compare two port specifications and choose a compatible display connection. | Choose a dock for a different laptop and explain which spec matters. |
| A+ Core 2 | A printer works from one app but another sends jobs to the wrong queue. | Inspect the selected printer and choose the simplest check first. | Distinguish an app setting from a system default. |
| Network+ | A local printer still works when the internet goes down. | Trace a local message and a web request with the existing lab. | Predict which destination needs a gateway on a different network. |
| Security+ | A colleague needs temporary read access to one folder. | Compare permission sets and choose the smallest grant that meets the request. | Decide what access to remove when the assignment ends. |

Use these [A+ Core 1](https://assets.ctfassets.net/82ripq7fjls2/1oSdlyujpaX3GrM0rir6Ge/91afb2be72785281e8fb4c0d9a70c6f4/CompTIA-A-220-1201-Exam-Objectives-3.0.pdf), [A+ Core 2](https://assets.ctfassets.net/82ripq7fjls2/6I8WL66IBa1AUovioDGrnM/f74a7eca336fd4e4c8e723a1f893086d/CompTIA-A-220-1202-Exam-Objectives-3.0.pdf), [Network+](https://assets.ctfassets.net/82ripq7fjls2/113XqW3JHT7AlIU33M63I0/af42da2af7383a38f318bad10aa9afbd/Network_Plus_N10-009_Exam_Objectives.pdf) and [Security+](https://assets.ctfassets.net/82ripq7fjls2/6TYWUym0Nudqa8nGEnegjG/efe4d00ab0b7980a594b83edf67db802/CompTIA_Security__SY0-801_Exam_Objectives__2.0_.pdf) objective documents as planning references. Confirm availability and retirement dates for the intended exam and language before locking versions. Keep editions separate during transitions.

## Lesson production and review

Start with the [authoring guide and sample rewrite](curriculum/authoring.md). Luna first edits the network foundations lesson, then the six remaining lessons. Split long readings at a decision the learner can practise. Preserve existing lesson keys, URLs, quiz parsing, lab mapping and earned credit. Keep deeper material available as optional reading. Draft missing units by objective, using original scenarios and questions.

Store track, exam code, objective IDs, prerequisites, lesson ID, revision, source, reviewer and status in the catalog. Share explanations across tracks when the task matches. Give each track its own assessment. Check for duplicate IDs, missing files, invalid answer keys, broken links and unreachable prerequisites in CI.

Aim for a five minute first session. Ask one prediction before the example. Give a reason for each answer and a new example after a miss. Schedule missed skills for the next visit. Start with reviews after one, three and seven days and tune the intervals from delayed recall. Keep completion, XP and evidence of recall separate. A skipped question or an ungraded reflection cannot establish mastery.

## Practice menu proposal

| Existing games | Recommendation | Condition |
| --- | --- | --- |
| Port, Protocol, Tech Acronym | Combine into one short recall activity with selectable topics. | Keep old links as topic shortcuts and preserve score history. |
| Subnetting | Keep a dedicated worked exercise. | Explain the first wrong calculation and let learners retry it. |
| Command Line, Network Topology, Encryption | Move relevant questions into lessons and review sessions. | Verify each prompt has enough context and any required diagram. |
| Firewall Rules | Withhold from graded practice first. | The current scorer counts rules. Require tests where a wrong answer of the right length fails before awarding credit. |

Test this menu against the current one. Track starts, finishes and correct answers on a different question at the next visit. Keep a game prominent if it improves recall or teaches a distinct skill. Do not delete saved scores or routes during the trial.

## Supabase migration

1. Inventory calls in [api.js](../src/services/api.js), direct requests and local storage. Record response fixtures for auth, profiles, settings, stats, games, rankings and guest import. Keep Markdown and labs in Git for review and rollback.
2. Add a provider switch behind the existing service interface. Use Supabase Auth for sessions and Postgres for profiles, enrollments, attempts, lesson progress, reviews, XP events and earned achievements. Keep the current guest store usable offline.
3. Apply versioned migrations in local and staging environments. Follow [Supabase row level security guidance](https://supabase.com/docs/guides/database/postgres/row-level-security). Test anonymous access, ownership and cross-account denial. Expose only opted-in display names and aggregate scores for rankings. Keep privileged credentials off the client.
4. Validate graded results on the server. Write the attempt, progress and XP together. Use a unique attempt ID for retries and a unique learner and lesson award for first completion. Merge guest completions by stable ID. Never accept a client XP total as a ranked score.
5. Rehearse a MongoDB export and import with a legacy user ID mapping. Check password compatibility and test account recovery if resets are needed. Compare record counts and per-user progress. Resolve identity conflicts before switching writes.
6. Back up the old store. Pause writes for the final delta, reconcile and switch one cohort at a time. Keep one authoritative writer per learner. On a sync failure or unexplained discrepancy, pause the cohort, replay new events into the old store, verify totals and switch back. Retire Express and MongoDB only after the recovery window closes.

## Release checks

Run `npm test -- src`, `node --test backend/test/security.test.js` and `npm run build` separately. Add database policy tests and end-to-end coverage for interrupted sessions, duplicate submissions, guest import, password recovery and track switching. Test 320, 768 and 1280 pixel widths, keyboard focus, screen reader announcements, both themes and reduced motion.

For beta, record lesson starts, finishes, return visits, delayed first-try accuracy and sync errors by track and revision. Avoid logging free-text answers or email addresses. Compare cohorts using the same review interval. Stop a release for lost progress, duplicate awards, private data exposure or a confirmed wrong answer key.
