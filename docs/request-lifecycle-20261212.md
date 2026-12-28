# Request lifecycle follow-up · December 12, 2026

This pass finishes cancellation and restoration handling around the shared studio. It adds no visual styles or saved-project fields.

- `src/features/workspace/request-lifecycle.js` owns the debounced rubric refresh and the common cancellation path. Cancel, sample loading, reset, import and departure now stop active consultation/review/rubric/revision requests and queued refreshes together. A superseded timer cannot launch work for another project, even if its callback has already been queued.
- Rubric failures check the current project and request context before publishing an error. Replaced projects receive no stale completion render, and cancellation clears the earlier rubric error. Request context also includes requirements and manually editable rubric content, so a pending result cannot overwrite descriptor edits made while it was being prepared.
- Restoring a cached page repaints a cancelled waiting state. An idle cached editor keeps its existing DOM and focus. A reset that fails because browser storage is unavailable now refreshes the cancelled loading UI before displaying the error.

The existing `rubric.js` feature API, storage keys, project format and service envelopes remain compatible. New integrations should use `createWorkspaceRequestLifecycle()` with live `getState`, the shared AI state and the three service controllers. It exposes `scheduleRubric()` and `cancel()`; timer functions can be injected for deterministic tests.

## Verification

- `npm test`: source-usage audit, 31 offline suites and static-server checks.
- The new lifecycle suite covers debounce replacement, cancellation, queued callbacks, project replacement, stale failures, changed context and manual descriptor preservation.
- `test:responsive` covers rotation, long content, 200% equivalent viewport, saved drafts and guide controls. It now dispatches persisted page lifecycle events during a labeled simulated consultation and verifies that waiting UI closes while the draft survives. It separately verifies idle-editor DOM/focus preservation. This tests restoration handlers, not browser cache eligibility.
- Shared Scenario/Workspace browser journeys cover editing, review, approval and downloaded guides/Canvas CSV; the review suite covers rubric refresh, perspective checkpoints and confirmed resets.

Logs and screenshots are under ignored `artifacts/continuation-20261212/`. AI responses are mocked or explicitly simulated. The [December 11 report](deep-refactor-responsive-20261211.md) retains the broader ten-viewport visual evidence; its 1,240-screen inventory was not repeated for these lifecycle-only changes.
