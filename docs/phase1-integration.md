# Phase 1 controlled integration record

Branch: `integration-phase1-visual-writing`, based on `abc71f3`.
Sources verified on 2026-12-06: visual `0d0a85d`, writing `61bee73`; no subsequent tip changes found. Technical source remains `abc71f3`.

Scope: selective integration only. No stable merge, push, deployment, Phase 2, live AI requests, or real educator/participant data.

## Batch 1 — Story flow

Ported the visual story transition state machine, staged Maya/Pixel responses, plan comparison, and response narration. Saved response stages restore through the existing Phase 1 canonical snapshot reader. Kept current portrait decoding, artwork, reset protection, authored rationale, explicit icon/text outcomes, handoff, and consistent allow-any-response continuation policy. Did not import the visual branch's older mixed continuation rules.

Validation: 29 offline suites pass (including 10 new story-flow cases), plus server checks. Updated existing replay/outcome assertions for the intentional staged response UI; coverage of replay byte preservation, wrong/correct feedback, and saved answers remains. No browser rendering or live audio quality claim.

## Batch 2 — Build navigation and final-check routing

Split Learning goal & access and Required elements into directly addressable Build sections. Kept existing radio styling hooks and field IDs/storage schema. Final checks link to the corresponding page and field; delegated links prevent a full navigation and restore focus. All registry page IDs are accepted in Build deep links. Retained the existing final-check reference material; local paging follows in batch 3.

Validation: all 29 offline suites and server checks pass. Existing field-preservation tests now check the new section locations without dropping fields. Both Scenario and Workspace render all nine Build sections. Phase 1 fault-injection, sample opt-in, confirmation, reentry and recovery tests remain passing.

## Batch 3 — Reading controls and menus

Integrated complete-draft comparison tabs, short reading pages, final-check paging and local tools tabs, Review section navigation, keyboard handlers, and a Resources event target shared across routes. Preserved the earlier draft comparison in Review, final-check reference text and reasoning edit, empty Review invitation, draft approval gates, and existing controller ownership/cancellation. Menu journeys appear only where the public nav is hidden. Retained the existing menu size pending responsive styling.

Validation: all 30 offline suites and server checks pass. Added paging boundary, text preservation, roving tabindex, Arrow/Home/End navigation, selection and focus checks against the real delegated handlers with a mock DOM. Download actions are asserted once in the new Downloads panel rather than in the old footer. Rendered keyboard/layout acceptance remains pending.

## Batch 4 — Course Guide

Integrated section introductions, guide contents, before/after example layout, teaching check-ins, instructor-plan inclusion, responsive guide theme, and preview pagination (including rubric reading fragments). Preserved existing embedded variable Fraunces/Manrope assets and font loader API; excluded the older duplicate three-file font pipeline. Preview still clones state before awaiting and downloads the same immutable HTML snapshot. Guide library still resolves the Phase 1 committed canonical record. Standalone exports retain complete rubric tables/CSV, mobile rubric labels and source alignment.

Validation: 30 offline suites and server checks pass, including committed-snapshot, guide purity, approval, rubric export and backup compatibility checks. Updated exact heading/label expectations for the approved structural changes. Actual DOM pagination, print layout, preview resizing and download opening require browser acceptance; no claim of measured rendering is made.

## Batch 5 — Visual components, waiting and responsive support

Added a selective visual-flow component layer for centered dialogue/boards, reading controls, draft comparison, Review tools, menu, preview and compact Build fields. Retained current header narration, viewport observation, short-screen scrolling fallback, form radio hooks, optimized artwork and the fixed-hub engine illustration. Hidden tabs/pages remain hidden at all widths and retain visible focus outlines; the older force-display-hidden overrides and wholesale viewport replacement were excluded. Waiting uses background inertness, cancellation focus restoration and indeterminate motion (disabled under reduced motion). Replay and final-board restart now use the same confirmed protected reset.

Registered both visual screen-flow suites: `npm run test:screen-flow` is included in the offline runner; `npm run test:visual-flow` uses the existing isolated headless harness. Kept its existing AI/rubric fixtures, test dispatches and transport protections. Adjusted the reset fixture to implement the real storage API and font assertions to compare the two current variable-font files byte-for-byte, rather than obsolete duplicate static font files. Existing completion assertions now require exactly 100 only on completion. Browser guide-index assertion targets the persistent example link after its label changed.

Validation: 31 offline suites (including all 18 visual screen-flow cases) and server checks pass. Browser harness and new visual runner syntax checks pass. No new dependencies. Browser execution was not retried: prior attempts stopped at Runtime.enable before application assertions; this remains environmental, with Computer Use restrictions respected. No rendered-layout or animation-quality claim.

## Batch 6 — Authored dialogue, instructions and help

Integrated the writing branch's character turns, activity prompts, Home and Idea Lab copy, Build labels, menu/help text, guide wording and closing reflection. Kept the requested 16px desktop step spacing and added the visual author's brief responsive answer labels without changing option IDs or answer policy. Reconciled five text conflicts by retaining new layouts and controls while applying authored copy. Kept the existing alignment/non-validation statements alongside the new practical guidance, and retained the current reset wording and Phase 1 snapshot reader. No response fields, decision records, reflection storage, research collection, AI ownership or approval behavior changed.

Validation: all 31 offline suites and server checks pass. Copy assertions were updated to the authored wording; all twelve Idea Lab final steps are now checked under their explicit Revisit your response heading rather than requiring a removed boilerplate prefix. Existing browser story/replay helpers now traverse and assert both character turns; outcome assertions cover separate correct and incorrect summaries with icons and reasons. Canceled restart asserts exact dialogue preservation. Browser files are syntax-checked only. Board overflow checks still require complete fitted content; CSS overflow policy alone no longer masquerades as measured clipping. Final rendered acceptance remains pending.

## Batch 7 — Chat MT writing guidance

Integrated the writing branch's prose guidance in the shared Chat MT system message: direct wording, grounded claims, distinct character voices, preserved exact quotations/placeholders, and a final repetition/accuracy check. Existing role routing, response schemas, token budgets, parsing, malformed-response retry, cancellation, provider configuration and educator messages remain unchanged.

Validation: mocked-provider regression checks cover Maya/Pixel turns and Babbage draft, review and targeted revision requests. They assert the writing instructions, existing role/schema instructions and exact preservation of educator messages/quotations. Full offline runner and server checks pass. Output quality with the live model is outside this offline verification.

## Integrated commit sequence

| Batch | Commit | Result |
| --- | --- | --- |
| 1 | `f576f81` | Staged story feedback and resumable character transitions |
| 2 | `76975cb` | Split learning/requirements and focused final-check links |
| 3 | `edfd695` | Reading pages, draft comparison tabs and final-review tools |
| 4 | `2ac36a5` | Course Guide structure, preview pagination and snapshot exports |
| 5 | `9ba863b` | Selective visual components, waiting accessibility and test registration |
| 6 | `f441bb9` | Authored dialogue, instructions, menu/help copy and corresponding test selectors |
| 7 | This report's commit | Chat MT writing guidance and contract-preservation regression checks |

No source branch or stable version was merged or modified. Each batch was tested before committing. Test output is available locally under `artifacts/integration-batch1-tests.txt` through `integration-batch7-tests.txt`, with the final combined offline run in `artifacts/integration-final-tests.txt`; artifacts are ignored and are not shipped application files.

## Significant conflict resolutions and exclusions

| Area | Resolution and reason |
| --- | --- |
| Scenario reads and saves | Preserve `readScenarioMain`, canonical atomic snapshot, legacy mirror/recovery and backup/reset behavior. The visual branch's direct legacy read and earlier controller code would bypass Phase 1 protection. |
| Sample loading | Preserve explicit loopback development opt-in, confirmation, reentry guard, focus restoration and disconnected-field guard. Exclude implicit keyword replacement. |
| Story progression | Use visual staged character responses and persisted stages; preserve current consistent allow-any-response policy rather than restoring older mixed answer gates. |
| Studio controller | Port registry deep links and targeted focus only; preserve request ownership, aborts, automatic rubric lifecycle, optional character feedback, save/error guards and viewport observer cleanup. |
| Reading and Review | Preserve earlier/current draft access, final-check reference material and reasoning edits. Keep hidden panel semantics and focus outlines rather than force-showing hidden panels. |
| Guide | Use new section schema with matching preview splitter/theme; preserve canonical reader and immutable clone, exported full tables/CSV, two embedded current variable fonts, mobile rubric labels and source alignment. Exclude duplicate older font files and loader. |
| Visual layout | Add selected component rules after current layers. Keep current header narration, optimized assets, fixed-hub engine and responsive viewport foundation. Exclude visual ancestry's removal of the newer layout styles and its whole-viewport replacement. |
| Writing | Preserve authored changes within reconciled markup. Keep current alignment/non-validation statements alongside the new actionable guidance. Reset instructions still describe the implemented independent-path reset. |
| Browser harness | Register new suite without importing the older harness that removed current fixtures and coverage. Update existing helpers for staged feedback and revised selectors; retain measured fit, preservation and outcome checks. |

The source tips were checked before integration. The visual branch's older main-line ancestry was not merged. No lockfile, dependencies, framework, research collection code or deployment configuration changed.

## Verification boundaries and remaining acceptance

| Status | Evidence or requirement |
| --- | --- |
| Verified offline | 31 suites, including the unchanged Phase 1 protection regression file, all 18 registered screen-flow cases, 10 story transitions, reading keyboard/focus handlers, mocked AI contracts, backup/reset/recovery fault injection, committed guide snapshots and server checks. |
| Verified by source inspection | Phase 1 storage/sample modules remain byte-for-byte unchanged from `abc71f3`; their controller integrations remain intact. No merge markers. Changed JavaScript syntax and Git whitespace checks pass. |
| Requires rendered browser testing | All seven story steps and response stages; typing/focus after rerender; keyboard traversal and screen-reader announcements; recovery/import/download UI; independent resets; preview pagination, tables, list numbering, links, fonts and print; resize/zoom and scroll access at desktop, tablet and phone sizes. |
| Environmental limitation | Prior isolated browser attempts stalled at `Runtime.enable` before assertions. Computer Use could not verify Chrome's URL. Neither restriction was bypassed. No new screenshots or rendered acceptance results are claimed. |
| Requires Shanel's review | Artistic fit of composition and engine movement against the supplied video, clarity/tone of reconciled dialogue and instructions, actual keyboard/screen-size experience, and approval before stable integration. Live AI writing quality requires a separately functioning service and fictional data. |

Recommended next steps: review this branch and its seven commits; run the registered localhost browser suites in a functioning permitted environment (`test:visual-flow`, `test:scenario-studio`, `test:workspace-layout`, `test:round-two`, `test:responsive`, `test:accessibility`, and the existing story-audio runner); complete the manual keyboard/assistive-technology and guide/animation checks with fictional projects. Reconcile any measured findings on this isolated branch, then request explicit approval before stable integration. No Phase 2 work has begun. No outstanding substantive artistic, instructional or research decision was needed to complete this preparation; final acceptance remains pending.

## Changed-file manifest

- `docs/phase1-integration.md`
- `index.html`
- `netlify/functions/lib/chatmt.js`
- `package.json`
- `src/app/entry.js`
- `src/app/storage.js`
- `src/features/design/ai-waiting.js`
- `src/features/design/closing.js`
- `src/features/design/feedback-conversation.js`
- `src/features/design/guide-preview-pages.js`
- `src/features/design/guide-preview.js`
- `src/features/design/guide-styles.js`
- `src/features/design/guide.js`
- `src/features/design/loading.js`
- `src/features/entry/guide-screen.js`
- `src/features/entry/home-interactions.js`
- `src/features/entry/info-screen.js`
- `src/features/entry/screen.js`
- `src/features/idea-lab/ideas.js`
- `src/features/idea-lab/screen.js`
- `src/features/opening/content.js`
- `src/features/opening/controller.js`
- `src/features/opening/flow.js`
- `src/features/opening/guide-content.js`
- `src/features/opening/narration.js`
- `src/features/opening/screen.js`
- `src/features/workspace/build-view.js`
- `src/features/workspace/controller.js`
- `src/features/workspace/creative-view.js`
- `src/features/workspace/draft-comparison.js`
- `src/features/workspace/final-checks.js`
- `src/features/workspace/partner-view.js`
- `src/features/workspace/review-view.js`
- `src/features/workspace/section-frame.js`
- `src/shared/dropdown.js`
- `src/shared/guide-help.js`
- `src/shared/reading-pages.js`
- `src/styles/integration-flow.css`
- `src/styles/styles.css`
- `tests/browser/browser-harness.cjs`
- `tests/browser/round-two-checks.cjs`
- `tests/browser/story-audio-checks.cjs`
- `tests/browser/visual-flow-checks.cjs`
- `tests/browser/visual-flow.test.cjs`
- `tests/browser/workspace-layout-checks.cjs`
- `tests/run-unit.cjs`
- `tests/unit/ai-waiting.test.cjs`
- `tests/unit/babbage.test.cjs`
- `tests/unit/chatmt-profile.test.cjs`
- `tests/unit/creative.test.cjs`
- `tests/unit/design.test.cjs`
- `tests/unit/idea-lab.test.cjs`
- `tests/unit/opening-route.test.cjs`
- `tests/unit/reading-controls.test.cjs`
- `tests/unit/round-two.test.cjs`
- `tests/unit/rubric.test.cjs`
- `tests/unit/scenario-studio.test.cjs`
- `tests/unit/screen-flow.test.mjs`
- `tests/unit/story-flow.test.mjs`
- `tests/unit/workspace-project.test.cjs`
- `tests/unit/workspace-review.test.cjs`

Final source-position recheck on 2026-12-06 confirmed visual `0d0a85dd069206dfaf74f36402880c9a32e31d34` and writing `61bee735f9364ee97aefa1fae635db3066c41844`. The local technical branch remains `abc71f355fd0ab297329c989dde984c2f17fa2bf`. Technical and integration branches have no remote head. No subsequent source changes were incorporated.

Compatibility: existing saved-project keys, version-1 portable backups, legacy Scenario records and canonical snapshots remain supported by the unchanged Phase 1 implementation. New story response stages are explicitly restored. Build page IDs and all educator field IDs remain stable, with two additive navigation sections. The embedded fonts use the existing licensed variable-font files. The CSS and guide DOM still require rendered acceptance; offline tests do not certify browser layout, screen-reader behavior, print pagination or artistic quality.


## Pull-request reconciliation, 2026-12-11

Merged the current `chatmt-browser-test` branch (`982a2ab`) into this integration branch to resolve PR #10's conflict. Retained the recent unused-style and retired-dialog cleanup. The controller keeps the protected development-sample action and removes retired popup actions. Canonical Scenario storage, backup/recovery safeguards, authored copy and the selected visual-flow changes remain in place.

Validation: `npm test` passes all 31 offline unit suites and the server checks after installing the existing lockfile dependencies. `git diff --check` and controller syntax checks pass. No live AI requests were made. Rendered layout, animation, assistive-technology and artistic acceptance remain pending. PRs #8 and #9 are superseded by the selective integration recorded above; their branches are retained.

Secret-scanning triage found one old Chrome test-profile artifact in the initial commit, rather than an application credential. The current tracked source has no matching key or tracked environment files. `artifacts/` and `.env` files remain ignored. The alert was closed as used in tests with an explanatory note; history was not rewritten and no credentials were revoked.
