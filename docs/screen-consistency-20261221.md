# Screen and transition consistency — December 21, 2026

This pass follows the current painting entrance and shared studio. It retains the authored story, artwork, save formats and AI contracts. The user-facing workspace name is now **Workshop**, matching its entrance; existing `view=workspace` URLs and storage keys remain compatible.

## Changes

- The studio keeps its navy header and existing wordmark across Explore, Build, Review and Project tools. The conditional cream/italic header in `explore-welcome.css` was removed.
- Both entrance menus use the same return location on their logo and bottom action. Guided Scenario gained a skip link and shares `src/features/painting/menu.js` with Workshop, preserving explicit simulation settings through entry and return links.
- Final checks now handles the `checkActivityPage` reference pager. Feedback paging focuses the new task heading. Task focus uses the shared page heading, including Explore's `ai-title`.
- Immediately cancelling a circuit journey restores focus to the originating paper title if its action is still opening.
- Phone feedback portraits clip within the reserved portrait area. Pixel's desktop hand/portrait overflow rule applies above 600px, preventing artwork from extending into mobile dialogue.
- The review server uses `studio.html`, not the painting template. Both entrance menus are in the catalogue, whose screen-number limit follows its actual length. Build fixtures initialize their scroll controller, so their selected section and visible content agree.

## Coverage and evidence

The existing screen inventory covers Home, every information topic, all seven story scenes and answer states, Explore, seven Build sections, four Review steps, saved ideas, comparisons, project tools, loading/offline/error states, guide library and preview, completion, dialogs, and all 12 Idea Lab details. It checks desktop, tablet, phone, small phone, short desktop, landscape, compact phone, short phone, compact tablet and wide desktop.

The new `npm run test:consistency` exercises both entrances at four sizes, reduced-motion navigation, normal animated travel and return, immediate Escape cancellation, simulation continuity, live-controller final-check paging, feedback focus, and stable Build/Review header styles. AI services are mocked.

The [full numbered report](../artifacts/consistency-20261221/report.html) pairs desktop and phone screenshots for every inventory entry. The [JSON results](../artifacts/consistency-20261221/verified/responsive-audit.json) include every viewport. Generated evidence is local and ignored by Git. Native Chrome was also used to inspect scenario entry and the repaired Build fixture; some native captures include a cropped window edge and are not used as final layout evidence.

Final validation passed: 1,240 captures covering 124 inventory states at ten sizes, plus both entrance menus and their journeys at four sizes. The report has 126 numbered entries. All 32 offline suites, static-server checks, the new consistency suite, six-size menu checks, and both shared-route journeys passed. The route checks include real downloaded HTML guides and Canvas rubric CSV files, approval, completion, offline guide opening, and saved-work preservation. Formatting checks for the changed implementation and audit files and `git diff --check` also passed.

## Limits

Screen captures and geometry/contrast checks complement interaction checks; they do not establish accessibility conformance. Live AI output, actual device voices, screen-reader announcements, deployed hosting and arbitrary user-authored content combinations are outside this pass.
