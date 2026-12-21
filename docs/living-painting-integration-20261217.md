# Living-painting integration, December 17, 2026

## Sources and scope

The supplied `promptcraft-next-main - Copy(6).zip` is the application base. Its refactored request lifecycle, editing and rubric modules, six Build pages, optimized WebP artwork, WOFF2 guide fonts and current backend remain the authority. No PR #10 feature merge was requested or applied.

The visual source is the existing living-painting review and Workshop menu review 03. The current native Figma Workshop frames (desktop 67:22 and phone 67:40) were checked against the implementation. The native two-choice Workshop layout replaces the older three-column introduction. Its artwork is the existing local guide painting; font files were converted to WOFF2 without subsetting, with their licenses included.

## Integration

| Entry                                 | Destination                                                                 |
| ------------------------------------- | --------------------------------------------------------------------------- |
| Painting, Guided Scenario             | Circuit route, scenario-menu.html, then studio.html?view=play&story=1       |
| Painting, Workshop                    | Different circuit route, workshop.html, then existing Workspace or Idea Lab |
| Painting, Idea Lab                    | Current Idea Lab, without a circuit journey                                 |
| Painting, Course Guide                | Current saved-design library, without a circuit journey                     |
| About and how to play                 | Painting's paper information dialog                                         |
| App Home                              | Originating painting section, through the light for the two main branches   |
| Existing index.html?view=... bookmark | Same query forwarded to studio.html                                         |

`src/features/painting/` contains the visual entry code and styles. The refactored app remains at the root origin, so the new document names do not create separate local-storage namespaces. No current backend, AI contract, save schema, project format, export, or rubric module was replaced. The old prototype studio was not copied. Old toy dialogs, sample-only saves, fake guide downloads and forced mock-provider parameters were removed. The superseded static Home modules were removed rather than keeping a second menu.

The Home bridge runs after the existing application save guard and respects prevented navigation and modified clicks. The camera transition blocks background controls, keeps keyboard focus on its return control, and restores focus when dismissed. Return links preserve their originating section. Reduced-motion handling and the existing capped canvas resolution/adaptive frame work are retained.

The local static server serves only the named public documents and its existing source/asset roots. Environment files, server implementation files, package metadata and traversal paths remain blocked. Dependencies and Netlify functions are unchanged. New browser fonts use WOFF2; all original optimized application assets remain.

## Verification

- The uploaded base passed all 31 existing offline suites before integration.
- The integrated application passes the source-usage audit, 32 offline suites and static-server security checks. The added suite covers return routes, main-branch versus secondary navigation, explicit simulation, external links, modified clicks and the failed-save guard.
- Changed JavaScript and browser fixtures pass syntax checks; Git whitespace checks pass. Repository and architecture audits now cover all four public HTML documents and their imports/assets.
- Browser review observed the initial painting without controls, paper-title expansion, both different circuit routes, the Guided Scenario's actual first Maya scene, return through the light, the restored painting section, the Workshop layout and readable-save resume label, the About/How to play dialog, and the current 12-item Idea Lab.
- Workshop was inspected at a 1363 by 936 browser viewport and within a 390 by 800 iframe viewport. Its two desktop actions share a 560-pixel width. The phone layout had no horizontal overflow and fit in 800 pixels. A phone-width painting iframe also opened Idea Lab directly and returned to the Lab section.
- The older automated browser fixtures were updated for the new entrance. The complete automated browser matrix, device speech, assistive technology, live AI output, and every guided-story step were not rerun as part of this integration. Browser review used normal navigation and did not submit AI feedback requests.

This is a complete source package, not a patch or a deployment. It contains no node_modules, Git history, browser profiles, temporary review pages or generated screenshots. The original uploaded archive remains unchanged. No existing GitHub branch or public Site was overwritten.

## GitHub follow-up, December 21, 2026

The current branch already includes the living-painting assets and newer classroom, narration, navigation and continuous Build layouts from December 18. Reapplying the supplied package left six conflicts. They were resolved by preserving those newer implementations, including valid information-dialog labels, the story activity menu, readable painting controls and the corrected keyboard journey. The remaining package additions provide startup guidance, the integration record and both Instrument font licenses. The retired Chat MT preview HTML page is removed.

The menu layout check now verifies that all seven paper sections fit within the scrolling Build area, while retaining checks for full-width layout, aligned navigation and consistent stage spacing. The former flat-field gutter assertion described the superseded layout. Section-specific footer and menu checks preserve scroll position while focusing their keyboard controls, since tabbing through the entire continuous form legitimately activates later sections.

Follow-up verification passes the source-usage audit, all 32 offline suites, static-server checks, both shared-route browser journeys at four viewport sizes, menus at six viewport sizes, the portrait/layout suite, and the seven-step story replay and mocked narration checks. Both routes retain approval, guide preview/download parity, offline guide fonts, Canvas CSV export and saved-work preservation. These checks use mocked AI and speech; they do not establish live AI quality or assistive-technology conformance.
