# PromptCraft

A creative instructional-design playground for higher education instructors. Understand the requirements. Challenge the conventions. Protect the creative spark.

## Start

On Windows, double-click **start-local.cmd** and open **http://127.0.0.1:3080** in Chrome. The launcher uses installed Node or VS Code’s bundled runtime. With Node 22 or newer, `npm start` also works. The browser app and local server need no build step or runtime packages. The Netlify preview backend uses `@netlify/blobs` for temporary feedback jobs.

## Living-painting entrance

The home page now uses the existing Figma living-painting design. Move across the painting to reveal the pale drawing, scroll to a section, then hover, tap or focus its title to open the paper note. Only Guided Scenario and Workshop enter the circuit journey. Idea Lab and Course Guide open directly.

Workshop uses the revised two-choice paper menu: Bring my activity (or Continue your activity for a readable existing save), and Find an idea first. These choices open the current refactored application, not the old prototype's bundled studio. The working application is `studio.html`; existing `index.html?view=...` bookmarks forward there. The app's Home control returns to the originating painting section. Scenario and Workshop returns travel through the light.

The painting's visuals and WOFF2 fonts are local files. There is no framework or runtime dependency added for the design. Normal links use the existing Chat MT configuration. Simulation is enabled only when explicitly requested with `mockBabbage=1`.

See [the integration record](docs/living-painting-integration-20261217.md) for preserved modules, routes and verification boundaries.

## Design an activity

- **Guided Scenario** starts with Pixel and Maya’s classroom example, with on-screen dialogue and optional device-voice narration, then opens the shared studio. Returning learners can replay the story without changing their saved design.
- **Workshop** opens that studio directly.
- **Idea Lab** pages through 12 illustrative starting points, with labelled search and learning-focus filters. Details have three short sections and a persistent Develop in Workshop action.
- **Course Guide** previews your saved design and approved teaching decisions.

Both routes use **Explore → Build → Review**. Explore offers three possibilities, combinations and saved alternatives. Build brings together the starting material, course and learners, requirements, creative direction, instructor interaction and activity directions. The board can support sharing, peer review, collaboration, direct responses or discussion. A post/reply/follow-up cycle is optional.

Review starts the first Babbage check automatically; subsequent checks are educator controlled. Maya and Pixel offer perspectives and questions to clarify. Teaching-note proposals change your saved wording only when you accept them. Complete the final checks to save the approved version, preview or download the guide, and finish with Pixel.

The compact header has the **PromptCraft** logo and one **Menu**. The logo returns to the painting. Menu contains current-page actions, Project tools, destinations, and resources. Preview/rebuild appear with an existing draft. Reset lives in Project tools alongside backup/import; the story and studio keep restart actions in Menu or Project tools, with confirmation. Project tools also provides conversation history and connection details. The guide library shows its two actions directly, emphasizing Continue designing for work in progress and Open guide for an approved design. Explore → Build → Review remains the main task navigation; section actions name their next destination. Review has four numbered links. Entering Rubric creates it automatically; subsequent direction changes update it in the background without interrupting the editor. Each criterion has its own editing page. Scenario and Workspace saves are independent. Use project backup to move work between browsers or addresses. Existing saved-project keys and validation remain compatible. Scenario uses `promptcraft_next_opening_v1` plus `promptcraft_scenario_studio_v1`; Workspace uses `promptcraft_assignment_workspace_v1`. Browser addresses have separate local storage.

The [editorial visual system](docs/editorial-design-20261119.md) uses full-bleed color and imagery and plain numbered navigation. The current typography uses locally hosted Fraunces headings and Manrope body text, with Georgia and system sans-serif fallbacks. Text is at least 18px. Reading pages use open layouts; classroom dialogue and answer choices use restrained panels.

## AI and privacy

AI requests send assignment details and design notes to the configured Babbage service and Chat MT AI. Babbage is a collaborator; the educator decides what to accept. Maya is a fictional student perspective, not evidence of actual student experience. The prototype does not collect formal participant research data.

The browser uses the existing backend at `https://promptcraft-discussion.netlify.app/.netlify/functions/babbage`. Its API key stays on the backend. The `scenario1` request envelope and legacy response field names remain unchanged. The local server serves static files and needs no AI key. Errors preserve your work; Dev simulation is labeled and never silently substitutes for a failed live request.

## Checks

- `npm run check:usage`: conservative source audit for unused imports and unreferenced top-level declarations in browser modules, including exports without callers in source, scripts or tests.
- `npm run test:unit`: 33 offline suites; unmocked global fetch is blocked.
- `node tests/browser/story-audio.test.cjs`: keyboard story entry, replay preservation, and narration controls; speech output is mocked.
- `npm run test:menus`: grouped menu spacing, touch targets, keyboard navigation, named next destinations, saved-work preservation, and rendered contrast at six sizes.
- `npm test`: source-usage audit, offline suites and local static-server checks.
- `npm run test:browser`: shared Scenario and Workspace browser fixtures.
- `npm run test:lab`: Idea Lab browser fixtures.
- `npm run test:accessibility`: public-page layout, contrast, ARIA, skip-link and dialog keyboard checks at four viewport sizes.
- `npm run test:screens`: all information topics, story scenes/choices, studio states, dialogs and Idea Lab details at ten viewport sizes, with screenshots and layout/contrast audits. Checks include actual button visibility and separation between content and navigation.
- `npm run test:consistency`: both entrance menus, animated and reduced-motion journeys, return/cancel focus, simulation continuity, final-check reference paging, feedback focus, and stable stage headers.
- `npm run test:responsive`: resize an open activity and guide across desktop, phone, landscape and a 200% equivalent viewport; check long content and saved-work preservation.
- `npm run test:round-two`: answer states, board spacing, automatic rubric refresh, paged comparisons, animated analysis and reduced motion, standalone guide/print layout, restored feedback checkpoints, and confirmed reset.

Browser checks require installed Chrome or `PC_CHROME_EXECUTABLE`. They use mocked AI and temporary browser profiles. Set `PC_BROWSER_DEVICE` for selected Idea Lab viewports, or `PC_BROWSER_OUTPUT` for a screenshot destination. See the [responsiveness and accessibility review](docs/responsiveness-accessibility-20261101.md) for coverage and limitations. Live AI quality must be reviewed separately.

The [November 10 screen review](docs/responsive-review-20261110.md) records the expanded screen inventory and mobile layout fixes. Browser suites share local ports; run them sequentially.

Manual live checks in `tests/manual/` require the explicit `RUN_LIVE_BABBAGE=1` or `RUN_LIVE_MAYA=1` opt-in and send fictional sample context to the backend.

Prettier is the only development dependency. `npm run format` and `npm run format:check` cover the source, server, tests and documentation. Generated outputs belong in the ignored `artifacts/` folder.

## Test samples

Run `node scripts/review-screens.mjs` for local visual samples at `http://127.0.0.1:3081/review.html?screen=loading`. Change `screen` to `suggested`, `rubric`, or `final` for the four Babbage-related screens. Additional samples are `offline`, `empty-review`, `board-plan`, `board-wrong`, `board-last`, and `guide`. These previews render production components with fixed sample data; they do not call Babbage or change saved projects. They check presentation, not the live service or its response quality.

The same local server provides `/audit.html`: a catalogue of 108 public pages, entrance menus, story states, Studio tasks and dialogs, with desktop, short, tablet and phone viewport choices. Its diagnostics flag horizontal overflow, unnamed controls and duplicate IDs. Inspect the rendered screens and keyboard behavior as well; these diagnostics do not establish accessibility conformance. The public pages use their normal navigation, while Studio samples use temporary sample state and initialize Build at the selected section.

The November 30–December 1, 2026 visual pass inspected the 106 catalogue states in native Chrome, primarily at 1440 × 780. Selected scenario, Build, Review, loading, dialog and public-page layouts were also inspected at 1440 × 600, 390 × 844 and 320 × 640. The pass included the exported rubric table and reference columns, Help-menu keyboard focus, and Escape returning focus to Help. AI-related screens used fixed sample data; live responses, device speech, screen-reader behavior and accessibility conformance remain outside this pass. This is screen-state coverage, not every content and viewport combination.

The December 2, 2026 regression check used native Chrome on a separate local origin. Typing `test` and `joke` with individual keystrokes preserved field focus and normal Tab navigation; the joke cameo opened without the reported DOM-removal exception. The centered activity editor, continuation labels in Review and Final checks, and the earlier draft’s last lines above the footer were inspected. The production Babbage health endpoint returned HTTP 200, and a fictional sample received live feedback through both the client API and the local browser; Maya and Pixel’s feedback screens also loaded. The reported “Failed to fetch” was not reproduced on this machine. This does not verify a deployed frontend or every network environment.

Type `good`, `bad`, `joke`, `test`, or `dev` into the subject or starting-directions field to load a development example. This replaces the current route’s activity, retains the previous draft as the earlier version, does not request AI feedback while filling, and does not approve the activity. Subsequent AI actions use the normal connection. `?mockBabbage=1` enables labeled Dev simulation.

## Maintenance

The [December 21 refactor](docs/refactor-20261221.md) separates painting responsibilities and project-file handling, removes retired journey UI and its CSS, and simplifies the studio renderer interfaces.

The [December 21 screen consistency review](docs/screen-consistency-20261221.md) records the shared Workshop naming, stable studio header, matching entrance returns, keyboard-focus fixes, final-check pager, phone portrait clipping, and repaired screen catalogue.

The [December 12 lifecycle follow-up](docs/request-lifecycle-20261212.md) centralizes active-request and delayed-work cancellation, protects manual rubric edits, and checks cached-page restoration.

The [deep refactor and responsive review](docs/deep-refactor-responsive-20261211.md) documents the separated field/rubric/request modules, landscape and narrow-phone fixes, screen evidence and regression coverage. Shared header reflow belongs in `src/styles/header-layout.css`.

Browser downloads share `src/shared/download.js`: project JSON, guide HTML and rubric CSV/HTML use the same temporary-link handling and delayed object-URL cleanup, including failed clicks. Add future exports through `downloadFile(content, filename, type)`. Rubric editing, tables and CSV use `rubricRatingPoints()` for the same full/half/zero scoring rule. Guide fonts are embedded at module load; preview and download require no font-preparation request.

Run `npm run check:usage` when adding or retiring modules. It uses the existing Prettier parser without another dependency. This is a conservative check: fixture strings count as references, and shadowed names can hide unused bindings. The architecture and repository suites separately verify module/stylesheet reachability, references and asset usage. Keep artwork sources outside the application checkout and retain saved-state compatibility code that still has callers.

The [December 11 cleanup record](docs/repository-cleanup-20261211.md) lists the shared utilities, removed paths, verification results and existing browser-suite limitations.

Shared footer and guide-library/preview layout belong in `src/styles/responsive-layout.css`. The paged Idea Lab lives in `src/styles/idea-lab.css`. Build shows one mounted section at a time through `build-view.js` and `build-scroll.css`; changing sections preserves field values and editor undo history. Footer rows size to their contents; save status and actions have separate grid positions. Viewport listeners share one animation-frame scheduler and account for the visual viewport when the keyboard opens.

Story composition belongs in `src/styles/story-layout.css`; comparison pages and rubric editing belong in `src/styles/studio-pages.css`. Long notes and drafts use the shared `reading-sections.js` pager. Rubric requests use an independent cancellable controller that rejects stale responses. Guide preview and download share the single `src/features/design/guide-styles.js` stylesheet, with embedded fonts for offline use and a single-column print layout.

The November 29–December 1 refinements are in `src/styles/review-refinements.css`. Scenario questions all require a response and allow continuing after feedback, with explicit result labels. Narration controls stay with the current dialogue or board. Loading uses a quiet indeterminate status and an explicit Cancel action; reduced-motion preferences stop its animation. Regenerate the standalone guide's font data after changing local fonts with `node scripts/embed-guide-fonts.mjs`, then format the generated module.

The browser uses optimized WebP artwork and `babbage-mark-small.svg`. Duplicate source PNGs, the original embedded-PNG SVG and TTF fonts were removed from the working tree; their unmodified originals remain recoverable from Git history. To regenerate artwork with Google's WebP tools, run `node scripts/optimize-images.cjs /path/to/cwebp /path/to/source-assets`, where the external source directory mirrors the asset folders. Run `node scripts/check-image-assets.cjs /path/to/dwebp` to decode every optimized image. These tools are only needed when changing artwork; deployment has no image-processing dependency. Character expressions preload with two low-priority downloads at a time and reuse decoded images during dialogue.

Local fonts use WOFF2 with all original glyphs and variable-font data preserved. Guide exports embed the same fonts for offline use. After changing a font, regenerate its embedded copy with `node scripts/embed-guide-fonts.mjs`. Font licenses and provenance stay in `docs/`. The [December 17 downsizing record](docs/repository-downsizing-20261217.md) documents size savings and validation. Generated review screenshots, browser profiles and old checkout archives are disposable and are no longer bundled; older review notes may refer to those local captures.

See [the source map](docs/project-map.md), [cleanup record](docs/repository-cleanup-20261030.md), [artwork provenance](docs/asset-provenance.md), and [character guidance](docs/characters/guide.md). This is a complete cleaned repository. Extract it into a fresh folder rather than overlaying it on an older checkout, which would leave retired files behind. No deletion script is required. Historical development notes and retired artwork remain preserved in the original uploaded repository archive.

For new scenes, Build sections, saved fields, ideas, or AI workflows, follow [Expanding PromptCraft](docs/expanding-promptcraft.md). It explains the reusable modules, extension points, save compatibility, and checks to run.

The [December 12 menu review](docs/menu-progression-20261212.md) records menu consolidation, spacing, named next steps, direct guide actions, and responsive verification.

The [Build space review](docs/build-space-20261212.md) covers the combined heading/section chooser, compact course fields, paired planning prompts, and activity editor that uses the available workspace.

The [guide and scenario review](docs/guide-scenario-review-20261213.md) covers focused guide chapters, shared preview/download navigation, compact question layouts, keyboard feedback access, and the full seven-step scenario replay.

The [wide-screen space review](docs/fullscreen-space-20261213.md) covers the Course Guide and Idea Lab indexes, their compact headings, nearby actions, and responsive columns.

The [menu simplification review](docs/menu-simplification-20261213.md) records the single page chooser, contextual Help/Tools, relocated reset, duplicate-action filtering, and navigation save protection.

The [November 18 navigation audit](docs/navigation-audit-20261118.md) records the new-user walkthrough and shared screen structure. The guided scenario's HTML guide includes its worked example, Maya's before/after experience, teaching guidance, activity, references, and any saved assessment rubric. Both routes' browser checks open actual downloaded HTML files offline and verify the embedded Canvas CSV download.

The [December 26 presentation review](docs/presentation-20261226.md) records the 1920×1080 smartboard target, phone/header redesign, clearer progress, paged choices and dialogue updates. Run `node tests/browser/presentation.test.cjs` for the new interaction checks.

The [Scenario correction](docs/scenario-correction-20261227.md) restores the bottom dialogue, fits the complete character artwork and simplifies the entrance and progress indicator.
