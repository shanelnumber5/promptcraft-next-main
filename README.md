# PromptCraft

A creative instructional-design playground for higher education instructors. Understand the requirements. Challenge the conventions. Protect the creative spark.

## Start

On Windows, double-click **start-local.cmd** and open **http://127.0.0.1:3080** in Chrome. The launcher uses installed Node or VS Code’s bundled runtime. With Node 22 or newer, `npm start` also works. There is no build step or runtime package dependency.

## Design an activity

- **Guided Scenario** starts with Pixel and Maya’s classroom example, with on-screen dialogue and optional device-voice narration, then opens the shared studio. Returning learners can replay the story without changing their saved design.
- **Creative Workspace** opens that studio directly.
- **Idea Lab** shows all 12 illustrative starting points in one scrolling page, with search and text filters for learning focus.
- **Course Guide** previews your saved design and approved teaching decisions.

Both routes use **Explore → Build → Review**. Explore offers three possibilities, combinations and saved alternatives. Build brings together the starting material, course and learners, requirements, creative direction, instructor interaction and activity directions. The board can support sharing, peer review, collaboration, direct responses or discussion. A post/reply/follow-up cycle is optional.

Review starts the first Babbage check automatically; subsequent checks are educator controlled. Maya and Pixel offer perspectives and questions to clarify. Teaching-note proposals change your saved wording only when you accept them. Complete the final checks to save the approved version, preview or download the guide, and finish with Pixel.

**Help** contains the same ordered page links on every route, **Project** backup/import, resources, reset, and the current task's **Activity tools**; the guide library uses **Guide options**. Explore → Build → Review remains the main task navigation, with quieter section links and predictable Back/Continue controls. Review has four numbered links. Entering Rubric creates it automatically; subsequent direction changes update it in the background without interrupting the editor. Each criterion has its own editing page. Start over is available in Review, the completion screen, and Help, with confirmation. Scenario and Workspace saves are independent. Use project backup to move work between browsers or addresses. Existing saved-project keys and validation remain compatible. Scenario uses `promptcraft_next_opening_v1` plus `promptcraft_scenario_studio_v1`; Workspace uses `promptcraft_assignment_workspace_v1`. Browser addresses have separate local storage.

The [editorial visual system](docs/editorial-design-20261119.md) uses full-bleed color and imagery and plain numbered navigation. The current typography uses locally hosted Fraunces headings and Manrope body text, with Georgia and system sans-serif fallbacks. Text is at least 18px. Cards, outer frames, rounded panels, shadows, eyebrow labels, and decorative menu arrows are removed.

## AI and privacy

AI requests send assignment details and design notes to the configured Babbage service and Chat MT AI. Babbage is a collaborator; the educator decides what to accept. Maya is a fictional student perspective, not evidence of actual student experience. The prototype does not collect formal participant research data.

The browser uses the existing backend at `https://promptcraft-discussion.netlify.app/.netlify/functions/babbage`. Its API key stays on the backend. The `scenario1` request envelope and legacy response field names remain unchanged. The local server serves static files and needs no AI key. Errors preserve your work; Dev simulation is labeled and never silently substitutes for a failed live request.

## Checks

- `npm run test:unit`: 28 offline suites; unmocked global fetch is blocked.
- `node tests/browser/story-audio.test.cjs`: keyboard story entry, replay preservation, and narration controls; speech output is mocked.
- `node tests/browser/menu-navigation.test.cjs`: keyboard dropdowns, full-bleed home layout, saved-work entry, and no-scroll checks at six sizes.
- `npm test`: offline suites plus local static-server checks.
- `npm run test:browser`: shared Scenario and Workspace browser fixtures.
- `npm run test:lab`: Idea Lab browser fixtures.
- `npm run test:accessibility`: public-page layout, contrast, ARIA, skip-link and dialog keyboard checks at four viewport sizes.
- `npm run test:screens`: all information topics, story scenes/choices, studio states, dialogs and Idea Lab details at ten viewport sizes, with screenshots and layout/contrast audits. Checks include actual button visibility and separation between content and navigation.
- `npm run test:responsive`: resize an open activity and guide across desktop, phone, landscape and a 200% equivalent viewport; check long content and saved-work preservation.
- `npm run test:round-two`: answer states, board spacing, automatic rubric refresh, paged comparisons, animated analysis and reduced motion, standalone guide/print layout, restored feedback checkpoints, and confirmed reset.

Browser checks require installed Chrome or `PC_CHROME_EXECUTABLE`. They use mocked AI and temporary browser profiles. Set `PC_BROWSER_DEVICE` for selected Idea Lab viewports, or `PC_BROWSER_OUTPUT` for a screenshot destination. See the [responsiveness and accessibility review](docs/responsiveness-accessibility-20261101.md) for coverage and limitations. Live AI quality must be reviewed separately.

The [November 10 screen review](docs/responsive-review-20261110.md) records the expanded screen inventory and mobile layout fixes. Browser suites share local ports; run them sequentially.

Manual live checks in `tests/manual/` require the explicit `RUN_LIVE_BABBAGE=1` or `RUN_LIVE_MAYA=1` opt-in and send fictional sample context to the backend.

Prettier is the only development dependency. `npm run format` and `npm run format:check` cover the source, server, tests and documentation. Generated outputs belong in the ignored `artifacts/` folder.

## Test samples

Run `node scripts/review-screens.mjs` for local visual samples at `http://127.0.0.1:3081/review.html?screen=loading`. Change `screen` to `suggested`, `rubric`, or `final` for the four Babbage-related screens. Additional samples are `offline`, `empty-review`, `board-plan`, `board-wrong`, `board-last`, and `guide`. These previews render production components with fixed sample data; they do not call Babbage or change saved projects. They check presentation, not the live service or its response quality.

The same local server provides `/audit.html`: a catalogue of 106 public pages, story states, Studio tasks and dialogs, with desktop, short, tablet and phone viewport choices. Its diagnostics flag horizontal overflow, unnamed controls and duplicate IDs. Inspect the rendered screens and keyboard behavior as well; these diagnostics do not establish accessibility conformance. The public pages use their normal navigation, while Studio samples use temporary sample state.

The November 30–December 1, 2026 visual pass inspected the 106 catalogue states in native Chrome, primarily at 1440 × 780. Selected scenario, Build, Review, loading, dialog and public-page layouts were also inspected at 1440 × 600, 390 × 844 and 320 × 640. The pass included the exported rubric table and reference columns, Help-menu keyboard focus, and Escape returning focus to Help. AI-related screens used fixed sample data; live responses, device speech, screen-reader behavior and accessibility conformance remain outside this pass. This is screen-state coverage, not every content and viewport combination.

The December 2, 2026 regression check used native Chrome on a separate local origin. Typing `test` and `joke` with individual keystrokes preserved field focus and normal Tab navigation; the joke cameo opened without the reported DOM-removal exception. The centered activity editor, continuation labels in Review and Final checks, and the earlier draft’s last lines above the footer were inspected. The production Babbage health endpoint returned HTTP 200, and a fictional sample received live feedback through both the client API and the local browser; Maya and Pixel’s feedback screens also loaded. The reported “Failed to fetch” was not reproduced on this machine. This does not verify a deployed frontend or every network environment.

Development samples require an explicit local opt-in: open `http://127.0.0.1:3080/?view=workspace&devSamples=1` (or add `devSamples=1` to the local Scenario Studio URL). In Help → Activity options → Project tools, choose `good`, `bad`, `joke`, `test`, or `dev`, select **Load development sample**, and confirm replacement. The controls and action are unavailable on non-loopback hosts. Typing those words in any activity field never loads a sample, even with the local opt-in enabled. Samples retain the previous draft, do not approve the activity, and subsequent AI actions use the normal connection. `?mockBabbage=1` separately enables labeled Dev simulation.

Scenario Studio now commits its complete project in one atomic write to the existing `promptcraft_scenario_studio_v1` key, marked with `scenarioSaveVersion: 1`. The original `promptcraft_next_opening_v1` record is retained as a compatibility copy. Current Studio, story/replay, resume and Guide readers use the committed snapshot if that copy is missing or stale, and Studio displays a recovery notice. A failed snapshot write leaves the previous save untouched. Existing unmarked saves and version-1 project backups remain supported; agreeing legacy pairs upgrade only when saved. Disagreeing legacy pairs are blocked from autosave and offer a complete-project recovery download or backup import instead of combining records. No collection fields were added.

## Maintenance

Studio footer and guide-preview layout belong in `src/styles/responsive-layout.css`. Their previous rules were removed from the feature stylesheets. Footer rows size to their contents; save status and actions have separate grid positions, and content scrolls above the footer. Viewport listeners share one animation-frame scheduler and account for the visual viewport when the keyboard opens.

Story composition belongs in `src/styles/story-layout.css`; comparison pages and rubric editing belong in `src/styles/studio-pages.css`. Long notes and drafts use the shared `reading-sections.js` pager. Rubric requests use an independent cancellable controller that rejects stale responses. Guide preview and download share the single `src/features/design/guide-styles.js` stylesheet, with embedded fonts for offline use and a single-column print layout.

The November 29–December 1 refinements are in `src/styles/review-refinements.css`. Scenario questions all require a response and allow continuing after feedback, with explicit result labels. Header narration forwards to the activity's controls. The loading scene uses a decorative SVG cutaway with counter-rotating gears, stepped number columns and a fixed frame; reduced-motion preferences stop its animation. Regenerate the standalone guide's font data after changing local fonts with `node scripts/embed-guide-fonts.mjs`, then format the generated module.

The browser uses optimized WebP artwork and `babbage-mark-small.svg`; original PNGs and the original embedded-PNG SVG remain as sources. To regenerate the optimized copies with Google's WebP tools, run `node scripts/optimize-images.cjs /path/to/cwebp`. Run `node scripts/check-image-assets.cjs /path/to/dwebp` to decode every optimized image and report download savings. These tools are only needed when changing artwork; deployment has no image-processing dependency. Character expressions preload with two low-priority downloads at a time and reuse decoded images during dialogue.

See [the source map](docs/project-map.md), [cleanup record](docs/repository-cleanup-20261030.md), [artwork provenance](docs/asset-provenance.md), and [character guidance](docs/characters/guide.md). This is a complete cleaned repository. Extract it into a fresh folder rather than overlaying it on an older checkout, which would leave retired files behind. No deletion script is required. Historical development notes and retired artwork remain preserved in the original uploaded repository archive.

For new scenes, Build sections, saved fields, ideas, or AI workflows, follow [Expanding PromptCraft](docs/expanding-promptcraft.md). It explains the reusable modules, extension points, save compatibility, and checks to run.

The [November 18 navigation audit](docs/navigation-audit-20261118.md) records the new-user walkthrough and shared screen structure. The guided scenario's HTML guide includes its worked example, Maya's before/after experience, teaching guidance, activity, references, and any saved assessment rubric. Both routes' browser checks open actual downloaded HTML files offline and verify the embedded Canvas CSV download.
