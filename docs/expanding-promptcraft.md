# Expanding PromptCraft

Start with [the source map](project-map.md). Scenario and Creative Workspace share the studio; add shared behavior there so both routes benefit. The app uses browser ES modules and native DOM events, with no build step or browser runtime packages. The Netlify preview backend uses `@netlify/blobs` for temporary feedback jobs.

## Responsibilities

| Layer                | Owns                                                                       | Main files                                                                                     |
| -------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Route adapters       | Experience labels, loading, saving, reset                                  | `src/features/workspace/routes.js`, `storage.js`, `scenario-storage.js`                        |
| Studio composition   | Current state, navigation, rendering, delegated actions                    | `src/features/workspace/controller.js`                                                         |
| Studio configuration | Stage IDs/labels, planning-field names, text and saved-idea limits         | `src/features/workspace/config.js`                                                             |
| Build sections       | Ordered section definitions, field renderers, shared action bar            | `src/features/workspace/build-view.js`                                                         |
| Views                | Render HTML from state; escape user text                                   | `screen.js`, `views.js`, `review-view.js`, `partner-view.js`                                   |
| Review lifecycle     | Automatic first check, manual retries, cancellation, request ownership     | `src/features/workspace/review-controller.js`                                                  |
| AI adapters          | Request construction and response validation                               | `review-ai.js`, `creative.js`, `src/features/design/babbage-client.js`, `maya-client.js`       |
| Editing              | Markdown rendering/serialization and delegated toolbar/paste/drop controls | `src/shared/directions.js`, `directions-editor.js`, `directions-editor-controls.js`            |
| Field changes        | State edits, approval invalidation, policy details, preserved answers      | `editing.js`                                                                                   |
| Conversation edits   | One revision request, cancellation, stale-result protection                | `conversation-controller.js`                                                                   |
| Rubrics              | State/limits, editing, HTML, AI requests and file formats                  | `rubric-model.js`, `rubric-edit.js`, `rubric-view.js`, `rubric-service.js`, `rubric-export.js` |

Paths without a directory in this table are under `src/features/workspace/`.

`request-lifecycle.js` owns `scheduleRubric()` and the common `cancel()` path for active and queued AI work. Cancel before replacing the project or loading a sample, not just before launching another request. Its live `getState()` callback prevents delayed work from crossing project boundaries. The mount repaints cancelled work on persisted-page restoration while preserving an idle editor's DOM and focus.

Keep DOM work in views and the mount controller. Keep request construction, validation, and state rules independent of the DOM where possible. The review controller accepts service overrides for offline tests; its `getState()` callback always reads the latest project after reset/import.

`editWorkspaceField(state, { scope, field, value })` owns changes to teacher, design and workspace fields. Its result tells the mount whether to rerender or clear a suggestion while preserving answered questions. `editRubric(state, edit)` applies criterion, parameter, descriptor and point edits without DOM access; it rejects invalid indexes and point values. Keep their save, focus and rendering effects in the mount.

Rubric limits and scoring belong in `rubric-model.js`. Renderers, AI requests and exports consume that model. The existing `rubric.js` import path re-exports the feature API for compatible callers; new internal code can import directly from the responsible module.

## Add a Build section

Add an entry to `buildSections` in `build-view.js` at the desired position. Its ID, title, and renderer drive the section chooser, navigation targets, current-section marker, and Next section destination. For example, after adding `reflectionPlan` to the planning-field list:

```js
{
  id: 'reflection',
  title: 'Reflection plan',
  render: state => metaField(
    'reflection-plan',
    'reflectionPlan',
    'How will students use feedback?',
    state.workspace.reflectionPlan,
  ),
},
```

The local `metaField` helper escapes the field value. Shared teacher fields use `renderField` from `src/shared/form-fields.js`. Use `data-workspace-meta` for workspace planning text, `data-setup-form` for teacher fields, or `data-design-form` for existing design fields so delegated edits follow the normal save and approval flow. For new HTML templates, escape user text with `escapeHTML`.

The optional `compile: true` setting makes the section's main action Build my activity. Otherwise, it advances to the next section. Keep the final `draft` section's existing ID: it owns the editable activity and the transition to Review. The `buildPages` export in `views.js` remains available for existing callers.

`renderSectionNext()` in `section-frame.js` derives button labels from these same section titles; Review uses it too. Pass only relevant secondary actions to `renderStudioPage({ actions })`; the contextual Tools menu exposes them under On this page. It filters out disabled actions and commands already visible in the task. Build supplies preview/rebuild only for an existing draft. Reset belongs in Project tools alongside backup/import; informational pages belong in Help. Keep the four main destinations in the single `#public-page` chooser in `index.html`, Home on the logo, and About in Help. `public-navigation.js` synchronizes the chooser and menu context and dispatches chooser navigation through the normal link/save guards. Run `npm run test:menus` when changing this navigation, including blocked-save checks.

Build passes `renderSectionPicker()` into the shared page frame's `headingExtra`. Reuse `workspace-build-grid` for related field pairs: `build-layout.css` places them in columns when space permits and stacks them on phones. It also owns the course-field arrangement, compact Build heading, starting-material proportions, and full-width draft editor. Keep footer and viewport constraints in `responsive-layout.css`; avoid adding fixed editor heights or another section-navigation row.

## Add a saved planning field

1. Add its name to `workspacePlanningFields` in `config.js`. This keeps edit handling and save restoration aligned and applies `MAX_WORKSPACE_TEXT` consistently. These fields default to an empty value when absent from old saves; render them with an empty fallback, as `metaField` does.
2. Add its control to a Build renderer. For a different field type, add an explicit default, validation/restoration rule in `storage.js`, and edit handling in the mount controller.
3. Workspace fields already participate in assignment context and are sent by `src/features/design/babbage-client.js`. Explain a new field's purpose in `prompt.js` when needed. Decide whether it affects review identity (`reviewFingerprint` in `review-ai.js`), final checks, guide output, or preview, and include it in the relevant functions. A saved field alone does not explain to an AI service how to use it.
4. Add a save/reload and project-import test. Add an approval-invalidation test if it changes the assignment's meaning.

`createWorkspaceRecord` in `storage.js` is the shared version-1 serializer used by browser saves and project downloads. Scenario extras also use it through `saveWorkspace`. It omits the transient save notice. Restoration deliberately validates known fields, so adding a field to state without adding its restoration rule is insufficient.

Retain existing storage keys and IDs. Scenario's original save and studio extras are separate from the Workspace save. Imports validate route identity; do not merge their storage as part of adding a feature. Structural save-format changes need an explicit migration and fixtures for existing saves.

## Add story content, ideas, or another experience

- **Story scenes:** edit `src/features/opening/content.js`. Follow the existing scene, board, dialogue, portrait, and choice shapes. Keep scene and option IDs stable for saved progress. `sceneReady` in `src/app/storage.js` handles progression; `allowAnyResponse` enables reflective choices where every response can continue. Changing `contentVersion` invalidates older saves, so use a deliberate compatibility decision.
- **Idea Lab entries:** extend `src/features/idea-lab/ideas.js` with a unique ID and the existing entry fields. `adapt.js` handles the handoff to Workspace. Review catalog-version and saved-idea compatibility before changing old IDs.
- **Characters:** follow [the character guide](characters/guide.md) and the shared artwork catalog in `src/shared/character-art.js`.
- **Another experience:** add its route, labels, and isolated storage adapter, then wire it through `src/app/entry.js` and the appropriate entry link. `designRoute` and the legacy opening save currently recognize the two existing experiences; a new scenario also needs explicit scenario-content selection and save validation. The Build registry alone does not create a new scenario.

## Add an action or AI workflow

Use a descriptive `data-action` value and handle it in the shared mount controller. Delegate from the stable app element because rendering replaces its children. Bind editor controls once per mount, not once per render. Reuse `syncFinalCheck`, `invalidateWorkspaceApproval`, and `controller.syncBabbage()` as appropriate before saving substantive edits.

For review behavior, use `reviews.check()`, `reviews.runAutomatic()`, and `reviews.cancel()`. Call cancellation before replacing the project. A request must not save, render, or open a deferred dialog for a different project. Keep the automatic-first-review/manual-recheck behavior unless the product flow intentionally changes. Keep Dev simulation labeled and free of live calls.

Requested edits after the Maya/Pixel conversation use `createConversationRevisionController()`. Its live `getState()` callback and request identity protect progress, errors and completion against cancellation, retries and project replacement. Call `cancel()` before reset/import/departure; inject `requestRevision` for offline tests. The mount's `onApplied` callback handles navigation to the edited draft.

New AI workflows should use the shared JSON transport and existing service adapters. Preserve the `scenario1` request envelope unless the backend changes with it. Test timeouts, cancellation, stale results, and errors with injected or mocked services.

`postJSON()` supplies a safe HTTP error with its status when no feature-specific `httpError` callback is provided. Use that callback and `unreadableMessage` to give task-specific recovery instructions. Keep response-shape validation in the feature adapter.

## Add a file export

Call `downloadFile(content, filename, type)` from `src/shared/download.js`. It attaches a temporary link, starts the download, removes the link even if the click fails, and releases the object URL after the browser can read it. Keep file serialization and validation in the feature module. Project backups, standalone guides and rubric CSV/HTML already use this helper. Guide fonts are embedded at import time; no asynchronous font-preparation call is needed. Keep rubric point calculations in `rubricRatingPoints()` so editing and exports remain consistent.

## Verify an expansion

Run `npm test` for the source-usage audit, 33 offline suites and static-server checks. `workspace-workflow.test.cjs` covers review ownership, stale dialogs, retry behavior, and save/export consistency. Architecture and repository checks follow static/lazy imports, including cache-version query strings, and reject missing modules and unused assets. `npm run check:usage` can run the conservative unused-import and top-level declaration audit separately; it accounts for test and preview callers, including browser fixture strings.

Run `npm run test:browser` for both shared routes at four viewport sizes. The browser fixtures include editor heading/format/paste/drop behavior, replacement-editor bindings, layout, contrast, and keyboard focus. Update section fixtures when adding a section. Use `npm run test:lab` for Idea Lab changes and `npm run test:accessibility` for public-page changes. These fixtures mock AI; they do not establish live response quality.

Format changed files with the existing Prettier configuration. Put generated screenshots, logs, and audits in the ignored `artifacts/` directory.

## Reuse the task and guide frames

Render new studio tasks with `renderStudioPage()` from `workspace/page-frame.js`. Pass a task title, `step`, content, `back`, `next` and optional `actions`; the component keeps secondary tools above the shared Back/Continue row. Use `renderSectionFrame()` for section navigation. Do not add a competing dark menu or duplicate navigation inside the task body. Keep scenario wording out of these components.

Scenario guide content is an array of `{ id, title, body }` sections supplied by the route's `guideSections` adapter. `opening/guide-content.js` divides the current scenario into the first plan, peer question and revision, and teaching moves. New scenarios can supply different sections while reusing the exporter, preview, contents list and offline styling. In `design/guide.js`, add short labels to `contentsLabels` for new section IDs; the exporter writes `data-guide-label`, which supplies the preview index and named next action. Standalone Contents/Next links are generated from the same ordered sections. Continue to provide isolated save adapters and explicit scenario selection as described above; shared layouts do not create storage migrations.

Scenario questions share the renderer and controller in `opening/screen.js` and `opening/controller.js`. Keep the question prompt visible and its board heading accessible without repeating it visually. After an answer, the shared Read feedback link focuses and scrolls to `#choice-feedback`; update the answer helper with the feedback during partial rendering so keyboard focus and radio inputs remain intact. Reuse this path for new questions rather than adding separate feedback navigation per scene.

Keep saved-design and idea-index layout in `styles/responsive-layout.css`. The guide list and Idea Lab grid share column spacing and switch to two columns at 1000px; a single saved design keeps one column. Place actions below their own description, preserving proximity when adjacent entries have different title or summary lengths. Wide headings pair the title with its introduction; the Idea Lab also pairs search with learning-focus filters. Keep these rules out of the older theme overrides. Test both short and long entry content, one/two saved designs, narrow screens, and keyboard preview/return before expanding either index.

Use the inline AI-use controls and rubric preference in Build. Visiting a stage or section should preserve the draft and its location without opening an optional tool. Review's rubric section supports criteria and descriptor editing in the shared task frame. The existing waiting and character dialogs retain their focused roles.
