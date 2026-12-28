# Current source map

Scenario and Workshop share the same studio implementation. Scenario adds Pixel’s opening story. Route-specific labels, save adapters and resets live in `src/features/workspace/routes.js`.

For extension recipes and state ownership, see [Expanding PromptCraft](expanding-promptcraft.md).

| Change                                              | Source                                                                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Entry and information routes                        | `src/app/entry.js`, `src/features/entry/`                                                                                |
| Painting entrance composition                       | `src/features/painting/bootstrap.js`, `painting.js`                                                                      |
| Painting artwork, menus and information             | `src/features/painting/surface.js`, `sections.js`, `paper-notes.js`, `information.js`                                    |
| Circuit journey and return                          | `src/features/painting/journey.js`                                                                                       |
| Opening story, scenes and handoff                   | `src/features/opening/`                                                                                                  |
| Shared studio lifecycle                             | `src/features/workspace/controller.js`                                                                                   |
| Reusable field changes                              | `src/features/workspace/editing.js`                                                                                      |
| Requested conversation-revision lifecycle           | `src/features/workspace/conversation-controller.js`                                                                      |
| Studio stage labels, planning fields and limits     | `src/features/workspace/config.js`                                                                                       |
| Ordered Build sections and shared action bar        | `src/features/workspace/build-view.js`                                                                                   |
| Studio shell and activity preview                   | `src/features/workspace/screen.js`                                                                                       |
| Section navigation and utility views                | `src/features/workspace/section-frame.js`, `views.js`                                                                    |
| Explore and creative refinement                     | `src/features/workspace/creative.js`, `creative-view.js`, `partner-view.js`                                              |
| Review, clarification and teaching-note proposals   | `src/features/workspace/review-view.js`, `review-ai.js`, `feedback-questions.js`, `teaching-notes.js`                    |
| Review request lifecycle and cancellation           | `src/features/workspace/review-controller.js`                                                                            |
| Workspace saves and portable projects               | `src/features/workspace/storage.js`, `project-file.js`, `project-controller.js`                                          |
| Scenario saves and legacy restoration               | `src/features/workspace/scenario-storage.js`, `src/app/storage.js`                                                       |
| Shared active Babbage instructions                  | `src/features/workspace/prompt.js`, `src/shared/purposeful-redesign.js`                                                  |
| AI lifecycle and service adapter                    | `src/features/design/controller.js`, `babbage-client.js`                                                                 |
| Maya reading and dialogue                           | `src/features/design/maya-client.js`, `maya-dialog.js`                                                                   |
| Rich-text editor, controls and directions rendering | `src/shared/directions-editor.js`, `directions-editor-controls.js`, `directions.js`                                      |
| Guide export and preview                            | `src/features/design/guide.js`, `guide-styles.js`, `guide-preview.js`                                                    |
| Browser file downloads                              | `src/shared/download.js`                                                                                                 |
| Rubric state, limits and scoring                    | `src/features/workspace/rubric-model.js`, `rubric-edit.js`                                                               |
| Rubric rendering, requests and files                | `src/features/workspace/rubric-view.js`, `rubric-service.js`, `rubric-export.js`; `rubric.js` re-exports the feature API |
| Pixel recap and spoken closing                      | `src/features/design/closing.js`                                                                                         |
| Field definitions and approval rules                | `src/features/setup/content.js`, `src/features/design/content.js`                                                        |
| Stylesheet entry and cascade order                  | `src/styles/styles.css`                                                                                                  |
| Header reflow and short-screen navigation           | `src/styles/header-layout.css`, `responsive-layout.css`                                                                  |
| Current browser harness                             | `tests/browser/browser-harness.cjs`                                                                                      |
| Unused-import and declaration audit                 | `scripts/check-source-usage.mjs`                                                                                         |

## Compatibility

Keep existing storage keys, saved fields and the scenario1 request envelope. `panels.js` still validates old saved panel names and supports the shared next-action helper. Starter text in `content.js` is still used to recognize and safely clean repeated legacy starter exchanges. The fallback Babbage prompt supports states without workspace metadata. These are active compatibility dependencies.

The stylesheet layers still include shared rules accumulated across development. Only rules proven to require removed screen containers were pruned. `guided-design.css` retains shared document, loading and conversation rules despite its historical filename. Do not remove a mixed stylesheet based on its name.

## Verification

The architecture suite follows static and lazy imports, checks every app module and stylesheet is reachable, and verifies relative test helpers exist. Repository tests reject unused assets and missing references. Other offline suites cover saved-state restoration, independent routes, project import/export, request ownership, cancellation, stale feedback and guide rendering.

Browser fixtures cover current shared routes and Idea Lab with mocked AI. A syntax check does not establish visual correctness. No live AI call is necessary for repository cleanup.

## Shared task interface

`src/features/workspace/page-frame.js` owns the task heading, progress label, secondary tools and the Back/Next row. Build, Review, Explore, previews and project tools use this component. `section-frame.js` owns section navigation and `renderSectionNext()`, which derives the next button's label from the section registry. `src/styles/responsive-layout.css` owns footer reflow and guide-library/preview layout. `src/styles/idea-lab.css` owns the paged Idea Lab. `build-scroll.css` owns single-section Build pages. Guide entries and idea starters share the responsive index spacing and wide-screen column rules; each keeps its actions beside its own content. See the [wide-screen space review](fullscreen-space-20261213.md).

Build places `renderSectionPicker()` in that heading. `src/styles/build-layout.css` owns Build's field columns and full-width editor; the shared footer still follows the common viewport constraints. The [Build space review](build-space-20261212.md) records the responsive composition and its verification.

Scenario-specific guide content lives in `src/features/opening/guide-content.js`, split into first plan, peer question/revision and teaching moves. The scenario route supplies its `guideSections` adapter; `guideOptions()` snapshots that content together with the approved design and rubric. The exporter and paginated preview share that snapshot, short section labels and section order. Standalone guides generate Contents/Next links; the preview names the next destination in its fixed footer. Scenario question feedback navigation belongs in the shared opening renderer/controller. See the [guide and scenario review](guide-scenario-review-20261213.md) for the latest screenshots and checks, and the [navigation audit](navigation-audit-20261118.md) for the screen structure.

The main menu's component styles live in `src/styles/entry.css`; older menu passes have been removed from the shared override files. `src/shared/narration.js` owns cancellable device speech, and `narration-controls.js` updates the shared controls. `src/features/opening/narration.js` maps authored scenario content to speech without owning persistence. Opening and completion share the classroom renderer and audio controls. See the [menu and story audit](menu-story-audit-20261119.md) for replay preservation, accessibility, and listening-verification limits.

`src/shared/public-navigation.js` owns the single page chooser and contextual Help/Tools labels. `studio.html` supplies four main destinations, Home on the logo, and informational links under Help. `src/shared/dropdown.js` proxies relevant secondary actions into On this page, excluding disabled commands and commands already visible in the task. Studio menus retain Project tools and two help resources; reset belongs inside the Project tools screen. `review-refinements.css` owns menu appearance; `header-layout.css` owns header and menu reflow at every viewport. The guide library displays its two actions directly. `src/styles/editorial.css` owns the full-bleed visual theme, loaded after compatibility styles. See the [editorial design notes](editorial-design-20261119.md) and [menu simplification review](menu-simplification-20261213.md).

`src/styles/navigation-structure.css` groups the global menu, anchors the stage navigation, aligns topic indexes and task actions, and keeps Idea Lab's learning-focus dropdown visible without a duplicate sidebar.
