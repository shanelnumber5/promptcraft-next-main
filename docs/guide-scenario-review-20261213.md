# Guide and scenario review · December 13, 2026

This pass continues the menu and Build space work through the Course Guide and all seven scenario steps. It preserves the authored questions, answer choices, explanations, artwork, and teaching rationale while reducing repeated instructions and making the next action clearer. Captures and test logs are in `artifacts/guide-scenario-20261212/`, where this pass began.

1. **Guide structure · Checked.** The long lemonade example now has two focused chapters: the initial situation/first plan, then the peer question/revision. Teaching moves remain a separate chapter, with each example reply paired with its explanation. Reusable scene and flow renderers supply the illustrations. The in-progress live guide now has six sections instead of five; approved fixtures also include a rubric section.

![Revised first-plan chapter in the live preview](../artifacts/guide-scenario-20261212/06-guide-preview-after.png)

Compare the [previous combined chapter](../artifacts/guide-scenario-20261212/01-guide-preview-before.png) with the [separate peer question and revision](../artifacts/guide-scenario-20261212/07-guide-revision-after.png). The distinction between a proposed improvement and evidence that it works is retained.

2. **Preview, download, and print · Checked.** The index uses short section names, and the primary footer action identifies its destination, such as “Next: Question & revision.” On phones, Download and Close occupy one toolbar row above the section chooser. The standalone HTML guide has Contents and named Next links at the end of each section. These links are hidden in the paginated preview and print output. Preview and download still share one immutable content snapshot and stylesheet, with embedded fonts for offline use.

![Phone guide preview with named next action](../artifacts/guide-scenario-20261212/final-browser/scenario-guide-preview-phone.png)

Plan artwork is smaller beside mobile text, practice steps stack as a numbered list, and teaching moves use paired rows on wide screens. Desktop preview text has a readable width limit. Both routes were checked through actual HTML downloads, offline section links, embedded Canvas CSV export, and the print layout.

3. **Scenario questions and screen space · Checked.** The prompt is the visible question heading; the repeated board title remains available to assistive technology. One short instruction explains that answers can change. Before an answer, the muted disabled action says “Choose a response.” Mobile padding is smaller, and the header fits the page chooser and Listen/Replay controls into two rows. Choices, narration, and the seven-step progress indicator remain available.

![Revised question layout in the live phone preview](../artifacts/guide-scenario-20261212/05-scenario-phone-after.png)

The [previous phone layout](../artifacts/guide-scenario-20261212/03-scenario-phone-before.png) showed only part of the first choice. The revised 375 × 667 capture shows two complete choices and part of the third. At every tested width up to 700px, the unanswered-question checks require at least 44px of the first choice to be visible inside the activity area, including the 320 × 480 viewport. Longer choices remain scrollable above the persistent navigation.

4. **Feedback, replay, and handoff · Checked.** Answered questions expose a Read feedback link. It moves keyboard focus to the explanation and scrolls it into the activity area without changing the selected answer or browser location. Any response still permits continuing after feedback; the correctness explanations remain intact. All seven steps, completed-story replay, closing narration controls, and the path into the workspace were exercised. Replay preserves saved designs.

![Keyboard-focused explanation after using Read feedback](../artifacts/guide-scenario-20261212/story/phone-feedback-2.png)

The shared opening renderer/controller owns this interaction for every question. Guide section composition stays in `opening/guide-content.js`; the exporter generates short labels and offline navigation, and the preview consumes those labels. No new dependencies or parallel scenario-specific layout system were introduced. See [Expanding PromptCraft](expanding-promptcraft.md) for extension points.

Live Server now ignores generated artifacts and log files, retaining its existing default ignore patterns. This prevents screenshot and test output from reloading the user's preview. The local server was restarted on port 5501 to apply the repository setting.

Verification passed: source usage across 104 browser modules; all 31 offline suites and static-server checks; shared Scenario/Workspace journeys at four sizes; resize/rotation and long-content checks; six-size menu checks; public-route keyboard, dialog, and focus checks; and the Round 2 offline-guide/print suite. The story suite covered desktop, two phone widths, and landscape. The final screen inventory passed **1,240 screen/viewport combinations across ten sizes**, from 320 × 480 to 1920 × 1080, with zero reported layout or contrast failures. Changed source, tests, configuration, and documentation pass Prettier and `git diff --check`.

AI responses and speech output were mocked in automated fixtures. Native Chrome live-preview checks covered the revised guide and unanswered question layouts; device speech had no available voices during the automated run, so listening was not verified. Phone layouts were emulated, and this pass does not establish physical-device behavior or screen-reader conformance.
