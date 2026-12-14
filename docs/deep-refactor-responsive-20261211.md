# Deep refactor and responsive review · December 11, 2026

PromptCraft keeps its existing browser-module architecture, saved-project formats and visual language. The refactor separates state rules and service lifecycles from the studio's DOM event handling.

## Reusable modules

| Responsibility                                                                                    | Owner                                               |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Teacher, design and workspace field edits; approval invalidation; preserved clarification answers | `src/features/workspace/editing.js`                 |
| Requested conversation edits; cancellation, retries, stale progress/errors and replaced projects  | `src/features/workspace/conversation-controller.js` |
| Rubric defaults, restoration, constraints, assignment naming and scoring                          | `src/features/workspace/rubric-model.js`            |
| Validated rubric changes without DOM or persistence                                               | `src/features/workspace/rubric-edit.js`             |
| Rubric and assessment HTML                                                                        | `src/features/workspace/rubric-view.js`             |
| Rubric request construction and response validation                                               | `src/features/workspace/rubric-service.js`          |
| Rubric CSV/HTML serialization and downloads                                                       | `src/features/workspace/rubric-export.js`           |
| Shared header reflow, including short landscape viewports                                         | `src/styles/header-layout.css`                      |

`rubric.js` retains the existing public import path by re-exporting the responsible modules. The studio mount still owns navigation, saving, rendering, focus and delegated DOM events. No new runtime dependency or build system was introduced. See [Expanding PromptCraft](expanding-promptcraft.md) for extension instructions.

## Screen review

The live preview was inspected in the user's existing Chrome window at `127.0.0.1:5501`. Its saved activity remained intact. Manual review used the [Product Design audit skill](C:/Users/Admin/.codex/plugins/cache/openai-curated-remote/product-design/0.1.56/skills/audit/SKILL.md) and [Computer Use skill](C:/Users/Admin/.codex/plugins/cache/openai-bundled/computer-use/26.1201.41126/skills/computer-use/SKILL.md).

Screenshots below are from this review run. Test screenshots use isolated profiles and mocked AI. Full-size captures and test logs are under ignored `artifacts/deep-review/`.

1. **Home and Workspace on desktop — healthy.** The header, stage links, form controls and footer fit. The saved title remained present after changing routes and viewport sizes. Captures: `01-home-desktop.png`, `02-workspace-desktop-before.png`, `08-workspace-desktop-after.png`.
2. **Workspace on portrait phones — fixed.** Normal portrait reflow worked at 375 × 667. At 320 × 568, the long primary action previously used three lines and crowded out the editor. Back now sizes to its label and the primary action receives the remaining width. Capture: `responsive/resize-small-phone.png`.
3. **Workspace in landscape and short viewports — fixed.** At 667 × 375, the two-row header and footer left almost no form area. At widths from 600 to 1100 and heights up to 500, the page chooser shares one header row; the footer also uses its compact row. At 320 × 480, compact section controls and heading/body spacing prevent the content track from overlapping navigation. Long Back labels wrap without squeezing the primary action. Shared viewport constraints now load after feature presentation, and the old duplicate section-layout rule and unused restart styles were removed. The resize suite verifies usable content, reachable controls, long text and save preservation, including a 200% equivalent viewport.
4. **Idea Lab and Help — healthy after fixes.** Idea Lab reflows in portrait and landscape using natural page scrolling. Help's Activity tools heading now has readable light text. The menu's groups stay in one vertical column instead of overflowing sideways on small screens. Its remaining entries scroll vertically. The dialog checks wait for removal before asserting that focus returns to Help.

### Landscape before and after

![Before: the header and footer crowd out the form](../artifacts/deep-review/04-workspace-landscape-before.png)

![After: one header row and a usable scrolling form](../artifacts/deep-review/05-workspace-landscape-after.png)

### Narrow-phone footer

![The long action fits beside Back without a three-line button](../artifacts/deep-review/responsive/resize-small-phone.png)

![Long Back labels wrap while Continue stays readable at 320 × 480](../artifacts/deep-review/screens-short/short-phone-studio-ideas.png)

### Help menu

![Help uses readable text and one scrolling column](../artifacts/deep-review/round-two/review-checks-320.png)

## Regression coverage

- `npm test`: source-usage audit, 30 offline suites and static-server checks pass. New cases exercise field edits, point/index validation, portable saves, cancellation/retry, stale errors/progress, replacement projects and concurrent educator edits.
- Shared Scenario/Workspace browser checks cover all seven Build pages, four Review pages, Explore, keyboard navigation, footer placement and rendered contrast at 1280 × 800, 820 × 1024, 390 × 844 and 320 × 568. Both routes also exercise approval, preview/download parity, offline guide/Canvas CSV downloads and guide-library save preservation.
- `test:responsive` passes rotation, long content, guide controls and saved-work preservation across desktop, phone, landscape, small phone and a 200% equivalent viewport.
- `test:round-two` passes rubric refresh, comparisons, motion/reduced motion, guide/print rendering, saved perspective checkpoints and journey-specific confirmed reset.
- `test:accessibility` passes its public-route, label/ARIA, skip destination, dialog Escape/focus and contrast checks at four viewport sizes.
- `test:screens` passes 1,240 screen-state/viewport combinations with zero reported layout or contrast failures at ten viewport sizes: 1280 × 800, 820 × 1024, 390 × 844, 320 × 568, 1280 × 600, 844 × 390, 360 × 640, 320 × 480, 1024 × 768 and 1920 × 1080. The final automated report is `artifacts/deep-review/screens-final/responsive-audit.json`.
- `test:lab` passes search/filtering, all twelve ideas, details, empty states, keyboard navigation and safe adaptation at five viewport sizes.
- All 48 changed source, test, configuration and documentation files pass the configured Prettier formatting check; `git diff --check` also passes.

The screen inventory also checks public topics, story stages/choices, studio utilities, AI states, closing, dialogs and Idea Lab details. Its tests now inspect the active header narration controls rather than a retired hidden story toolbar. Decorative `aria-hidden` artwork is excluded from the accessibility contrast audit; meaningful text remains checked.

These checks do not establish accessibility conformance or live AI quality. No physical-phone keyboard, screen reader or device speech output was evaluated.
