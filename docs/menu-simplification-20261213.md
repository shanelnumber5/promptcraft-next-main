# Menu simplification · December 13, 2026

The header previously showed six destinations alongside Help & tools and, in the story, two audio controls. The dropdown mixed task commands with general information. This pass reduces the visible navigation and makes menu contents depend on the current activity.

1. **Header · Checked.** Every viewport uses one four-destination page chooser: Guided Scenario, Creative Workspace, Idea Lab, and Course Guide. The PromptCraft logo is the Home link. About is available under Help. The separate desktop link list and its obsolete CSS were removed. Story audio remains available alongside the chooser when a story or completion screen is active.

![Previous header with all six page links](../artifacts/menus-20261213/01-header-before.png)

![Simplified header in the same live story](../artifacts/menus-20261213/03-header-after.png)

2. **Help and story tools · Checked.** Public pages use Help for informational destinations; the current informational page is omitted. Activities use Tools or Story tools, showing How to Play and Sources without repeating About, Characters, and Privacy. Story restart and the saved-activity return remain available in their relevant story state. Keyboard entry, Escape, focus restoration, and replay preservation were exercised.

![Previous story menu included every informational page](../artifacts/menus-20261213/02-menu-before.png)

![Story menu now contains story commands and two relevant help links](../artifacts/menus-20261213/04-story-menu-after.png)

3. **Studio commands · Checked.** Course fields and other planning sections expose only Project tools, How to Play, and Sources. Preview/rebuild appear when an existing draft is being edited. The shared menu filters disabled commands and commands already visible in the task, rather than repeating them in On this page. Reset is grouped with download/open project inside Project tools; its confirmation and journey isolation remain intact. Completion keeps its existing restart action.

![Draft Tools menu retains the relevant commands](../artifacts/menus-20261213/menus-final/wide-desktop-help-activity-tools.png)

![Course-field menu omits draft and reset commands](../artifacts/menus-20261213/menus-final/phone-course-tools.png)

4. **Navigation and saving · Checked.** The chooser follows ordinary link handling, so leaving a workspace first attempts to save it. A new blocked-storage fixture exposed that development-mode links rewritten to absolute URLs could bypass the old relative-link guard. The guard now recognizes internal links by origin, path, and destination. When saving fails, navigation is cancelled, the draft remains visible, the chooser returns to the current page, and the save notice names Project tools as the backup location. Keyboard navigation through the Home logo and chooser navigation were checked at six sizes.

`index.html` is the single destination list. `public-navigation.js` owns context and chooser behavior; `dropdown.js` owns disclosure, focus, and command deduplication; `header-layout.css` owns the header at every viewport. Older desktop link styles were removed from the theme overrides. The shared studio renderer and independent save formats are retained.

Verification passed: the six-size menu suite; both shared routes; resize/rotation and long-content checks; offline guide/print and reset confirmation; public-page keyboard/dialog checks; all seven story steps and replay; and all 31 offline suites, source usage, and static-server checks. The final screen sweep passed 1,240 screen/viewport combinations at ten sizes, with zero reported layout or contrast failures. Changed files pass Prettier and `git diff --check`. Logs and screenshots are under `artifacts/menus-20261213/`; the final screen inventory is `screens/responsive-audit.json`.

Automated AI responses and speech are mocked. Native Chrome was inspected at its current maximized size; phones and other viewports are emulated. This pass does not establish physical-device behavior, listening quality, or screen-reader conformance.
