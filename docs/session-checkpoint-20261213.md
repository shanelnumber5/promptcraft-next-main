# Session checkpoint · December 13, 2026

The current refactor and interface pass is ready to pause. Submission targets the existing `chatmt-browser-test` branch; production merging is a separate step.

Completed work includes shared download handling, separated rubric/editing/conversation modules, request cancellation and cached-page restoration, compact Build layouts, focused guide chapters and offline navigation, keyboard-accessible scenario feedback, wide-screen guide/Idea Lab indexes, and simplified contextual menus. Existing save formats and independent Scenario/Workspace records are preserved.

The header now uses one four-destination chooser, Home on the logo, and Help/Tools appropriate to the current screen. Draft commands appear with the draft. Reset belongs in Project tools. Internal navigation respects save failures, including development-mode links rewritten to absolute URLs.

Latest verification passed all 31 offline suites, the 104-module source-usage audit, static-server checks, both shared-route journeys, responsive resizing/rotation, six-size menu checks, offline guide/print and reset checks, public-route keyboard/dialog checks, all seven story steps and replay, and 1,240 screen/viewport combinations at ten sizes with zero reported layout or contrast failures. Changed files pass Prettier and `git diff --check`. Automated AI and speech are mocked; physical-device and screen-reader testing were outside this pass.

Start with these review notes when resuming:

- [Menu simplification](menu-simplification-20261213.md)
- [Wide-screen space](fullscreen-space-20261213.md)
- [Guide and scenario activities](guide-scenario-review-20261213.md)
- [Build space](build-space-20261212.md)
- [Request lifecycle](request-lifecycle-20261212.md)
- [Expansion and reuse guidance](expanding-promptcraft.md)

Run `npm start` for the local server, or use the existing VS Code Live Server configuration on port 5501. Generated evidence stays in ignored `artifacts/`; the latest menu logs and screenshots are in `artifacts/menus-20261213/`. Keep those files locally for comparison. Live Server ignores artifacts and logs to avoid reloading the user's preview during checks.

No further feature change is queued. Resume with a review of the simplified navigation in live preview and the user's next requested refinement.
