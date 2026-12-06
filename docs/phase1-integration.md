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
