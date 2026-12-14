# Menu spacing and progression review · December 12, 2026

Reviewed the existing Chrome live preview, implemented the changes in the shared interface, and checked both Scenario and Creative Workspace. The navy, cream, gold, Fraunces, and Manrope visual system remains the basis for the interface.

## 1. Open Help & tools · Checked

The previous Help panel mixed large information links with smaller project commands. It also carried an unused duplicate page list. The revised panel separates **On this page**, **Your project**, and **Help & resources**. Desktop uses two columns; phones stack the groups with a bounded scrolling panel. Actions use consistent 18px type and at least 44px touch targets. Empty project groups disappear on public pages.

Main pages remain in the header links or compact page chooser. Help topics and sources now live together in Help & tools. Project tools uses the same visible and accessible name throughout.

![Grouped desktop menu in the live preview](../artifacts/menu-review-20261212/03-help-after-desktop.png)

The [captured previous menu](../artifacts/menu-review-20261212/02-help-before.png) shows the original mixed hierarchy. Keyboard checks cover opening, reaching commands, modal return, and Escape focus restoration. Small screens intentionally scroll this supplementary menu when its contents exceed the available height.

## 2. Open Project tools · Checked

Backup and import stay under **Keep your work**. History, story replay, and AI details are grouped under **Conversation & connection**. Sources and Start over are no longer repeated on this screen; saved alternatives remain available in Explore.

![Project tools](../artifacts/menu-review-20261212/final-screens/desktop-studio-options.png)

Opening these tools and returning to the draft preserves saved work. Reset still uses the existing confirmation flow.

## 3. Advance through Build and Review · Checked

Next buttons now identify their destination, such as **Next: Course & learners** or **Next: Final checks**. The reusable `renderSectionNext()` gets that text from the same section registry that supplies the section menu. Build's unreachable rubric branch was removed.

![Long destination label at 320px](../artifacts/menu-review-20261212/final-menus/small-phone-long-next-destination.png)

A 320px check exposed the section chooser wrapping above a long heading and footer label. Keeping the chooser on one row restores room for the scrolling fields. The regression check verifies that content stays above the footer and the next button remains visible.

## 4. Resume or open a saved guide · Checked

The two saved-design actions are visible without a Guide options dropdown. Drafts emphasize **Continue designing**; approved designs emphasize **Open guide**. The primary action appears first in both visual and keyboard order. On phones the description and actions stack, giving the title and summary the full available width.

![Saved-guide actions on a phone](../artifacts/menu-review-20261212/final-browser/workspace-guide-library-phone.png)

The unused dropdown renderer and retired page-list/resource-label CSS were removed. Secondary tools continue to share the existing page frame and disclosure controller.

## Verification and limits

Evidence and logs are in `artifacts/menu-review-20261212/`. `npm run test:menus` is now a package-script entry for the existing six-size menu suite. It checks group headings, touch targets, keyboard navigation, saved-work preservation, destination labels, long-label footer placement, layout, and contrast.

Offline tests, shared route journeys, public accessibility checks, resize checks, and the full screen inventory provide complementary coverage. Browser journeys use temporary profiles and mocked AI. Manual screenshots came from the user's Chrome preview at `127.0.0.1:5501`.

The final screen inventory passes **1,240 screen/viewport combinations at ten viewport sizes**, with zero reported layout or contrast failures in `final-screens/responsive-audit.json`. All 31 offline suites, the source-usage audit, static-server checks, six-size menu checks, shared Scenario/Workspace journeys, public accessibility checks, and resize checks pass. Changed files pass Prettier and `git diff --check`.

These checks do not establish screen-reader conformance, physical-device keyboard behavior, or live AI quality. Compact section selects can shorten the displayed option text; the full section title remains directly below them.
