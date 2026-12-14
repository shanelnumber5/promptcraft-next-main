# Repository cleanup · December 11, 2026

Follow-up: the [deep refactor and responsive review](deep-refactor-responsive-20261211.md) separates state, rendering and request ownership further, fixes short-screen layout issues, and updates the stale browser checks noted below. Its verification record supersedes the earlier browser-suite limitations in this initial pass.

The Scenario and Workspace routes continue to share their studio. This pass concentrates on smaller duplicated operations and code without production callers.

- Project JSON, guide HTML and rubric CSV/HTML downloads now use `src/shared/download.js`. Temporary links are attached consistently, removed after success or failure, and object URLs are released after the browser starts reading them.
- `rubricRatingPoints()` owns the full/half/zero scoring rule used by the editor, point-change labels, rendered tables and Canvas CSV.
- Removed the unused conversation-note guide renderer, its styles and option plumbing, the retired editable-table branch, unused Maya prefetch entry point, no-op font preparation and four unused imports. Saved conversation answers and the active criterion editor remain covered by tests.
- `postJSON()` supplies default HTTP and unreadable-response errors, so adapters without a custom error callback report an HTTP status instead of throwing a `TypeError`.
- `npm run check:usage` audits browser-module imports and top-level declarations using the existing Prettier parser. `npm test` runs it before the offline suites. It is conservative: shadowed names can hide unused bindings, and scripts/tests/fixture strings count as references. Existing architecture and repository suites cover module reachability, stylesheets, imports and assets separately.

Reuse and extension guidance is in [Expanding PromptCraft](expanding-promptcraft.md). Original artwork with an active optimized counterpart, saved-state compatibility code and route-specific storage remain intentional dependencies.

## Verification

- `npm test`: source audit, 28 offline suites and static-server checks pass.
- Audit smoke check: injected unused import, declaration and export are rejected; probes were removed afterward.
- Prettier passes for changed files. The repository-wide formatting command still reports existing issues in untouched files, including line endings.
- Targeted Chrome checks pass for actual downloads of project JSON, guide HTML and rubric CSV/HTML, exact file contents, both route previews and an offline standalone guide. The local smoke script and downloads are under ignored `artifacts/cleanup-download-smoke*`.
- The full shared-route browser suite stops at its header Home-link keyboard check. The strict review suite stops at its animated-analysis contrast audit. Both failures were reproduced against an untouched archive of `HEAD`; they remain outstanding. A targeted check does not establish full browser or accessibility coverage.

Browser checks used an isolated profile, mocked AI and the harness's existing sandbox-workaround option. No live AI requests were needed.
