# Smartboard and phone presentation — December 26, 2026

**Follow-up:** the entrance, dialogue placement and numbered progress treatment below were corrected after user review. See [Scenario correction](scenario-correction-20261227.md) for the current layout.

The target supplied for the smartboard is **1920×1080**. This pass addresses the screenshots showing clipped Scenario questions, crowded phone headers, indistinct progress, an oversized loading illustration, ambiguous Explore/preview screens, the older completion format, an empty Maya modal and an unbounded Idea Lab.

## Changes

1. **Scenario boards:** one classroom frame reserves space for navigation and progress. All supplied plans, questions and answered states fit at the smartboard target. Phone boards use the full width and a single reading surface; longer questions remain readable through vertical scrolling on small phones.
2. **Phone and header:** one compact cream header contains the wordmark and Menu. Sources, restart and navigation are grouped in Menu. Narration stays beside the current dialogue or board. Phone margins are consistent.
3. **Progress:** numbered segments distinguish completed steps (navy), the current step (gold with a dark outline), and upcoming steps. The current step also exposes `aria-current="step"`. Completion tracks its four dialogue parts instead of displaying a permanently full one-step line.
4. **Loading:** remove the decorative engine SVG and use a quiet indeterminate status, real request-stage text, saved-work reassurance and cancellation. Reduced-motion preferences stop the pulse. No invented percentage is shown.
5. **Explore choices:** one idea at a time, numbered within the set, with Previous/Next idea and an explicit Explore this idea action. Combination, preference and saved-idea tools remain in Menu.
6. **Draft decision:** a labelled switch displays Babbage’s draft or the current draft. Use this draft and Keep mine make the decision explicit. Long drafts are paged without changing their source text.
7. **Conversation history:** name the speaker, page long messages, show the message number, and provide a return to exploration.
8. **Activity preview:** separate Activity directions and Design context; page the draft and groups of context fields. Return to editing is the primary footer action.
9. **Build:** show one section at a time rather than stacking seven paper sheets. Keep all fields and the editor mounted, preserving input, selection and editor undo history as sections change. Remove the scrolling/parallax and paper-wave machinery.
10. **Completion:** reuse the Scenario’s current portrait/dialogue renderer. One speaker and readable dialogue replace the earlier tiny phone character and separate composition. Keep the guide handoff and instructional guidance.
11. **Maya introduction:** a compact cream introduction explains the reading and provides Start the reading, replacing the full-height empty navy modal. Existing response, retry and cancellation behavior remains.
12. **Idea Lab:** two ideas per page on wider screens and one per page on phones, with labelled search and learning-focus controls and persistent paging. Details separate purpose, learning experience and instructor role. Develop in Workshop stays visible; returning preserves the filter and catalog page.

Saved-project schemas, independent Scenario/Workshop records, authored drafts, request contracts, approval and guide exports are preserved. Collapsible AI disclosures retain the service/privacy information.

## Verification

- 33 offline suites, source/architecture audits and static-server checks.
- Final verification completed December 27: 447 captures across 149 states at smartboard, phone and landscape sizes. Every capture passes layout and contrast checks; every 1920×1080 teaching screen passes the explicit overflow check. Open dialogs are also checked against the viewport bounds.
- Four-size interaction checks for section paging, mounted editor continuity, preview/context paging, Idea Lab return state, loading-dialog placement/cancellation and keyboard focus.
- Both complete Scenario/Workshop journeys, approval, restored work, every guide-preview section, actual HTML/Canvas CSV downloads, offline phone guides and library/resume behavior.
- Menu, Idea Lab and opt-in narration/replay regression checks across responsive sizes.

Generated screenshots, JSON results and the visual review are in ignored `artifacts/presentation-20261226/`. Browser AI and device speech are mocked; this verifies the controls and content lifecycle, not live AI quality or audible voice quality. Small screens retain vertical reading where needed; the no-scroll guarantee is tested against the supplied smartboard resolution and bounded fixtures. Arbitrarily long editable user input and standalone exported documents can require scrolling.

Open the [side-by-side visual review](../artifacts/presentation-20261226/review.html) for the 15 highlighted changes and the complete screen inventory.
