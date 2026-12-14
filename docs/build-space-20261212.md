# Build space usage · December 12, 2026

This pass changes the composition of all seven Build sections in both Creative Workspace and Guided Scenario. It follows the menu review, with a specific focus on reclaiming space for the fields and editor.

1. **Section heading and chooser · Checked.** Desktop places the section chooser beside the heading. On phones the full-width chooser supplies the visible section title, while the heading remains available to screen readers. This removes the separate navigation strip and repeated mobile title.
2. **Course fields · Checked.** The four short course answers use a two-by-two arrangement on desktop. Learning goal and access needs occupy the other column. All six fields fit without scrolling at 1280 × 800. Tablets use wider, stacked short fields; phones stack the complete form.

![Revised course section in the live preview](../artifacts/build-space-20261212/03-course-after.png)

The [captured previous course section](../artifacts/build-space-20261212/01-course-before.png) used separate chooser and title rows, four vertically stacked short fields, and taller text areas. The [revised phone capture](../artifacts/build-space-20261212/04-course-phone.png) shows the compact chooser and the larger field area.

3. **Starting material, requirements, and paired prompts · Checked.** Starting material places title/source choices beside a larger directions field. Requirements places AI choices and the rubric preference beside instruction notes and protected requirements. Sharing, creative direction, and instructor-interaction prompts use two columns when space allows and one column on phones.

![Requirements choices beside notes](../artifacts/build-space-20261212/final-browser/layout-desktop-build-ai-use.png)

4. **Activity editor · Checked.** Removed the old 760px width cap and fixed viewport-based height. The editor now aligns with the other fields and fills the available width and remaining height. Long editor content scrolls inside the editor; compact screens retain a scrolling field area so the toolbar stays reachable. On phones, repeated editor labels/help are visually hidden but retain their accessible names and descriptions, leaving the first draft lines visible above the footer.

![Activity editor uses the available workspace](../artifacts/build-space-20261212/final-browser/layout-desktop-build-draft.png)

`build-layout.css` owns these compositions. The shared `workspace-build-grid` class handles paired fields, and `renderSectionPicker()` reuses the section registry for the heading control. Retired combined/stacked-field rules and the previous fixed editor rules were removed from the older style files. Field IDs, saving, approval rules, and navigation handlers remain shared between routes.

The route regression tests now check that the chooser belongs to the heading, the desktop heading stays compact, all course fields fit, paired prompts change layout at narrow widths, and the draft uses the available space without a second scrollbar. Logs and screenshots are under `artifacts/build-space-20261212/`.

Verification passes: all 31 offline suites, source-usage and static-server checks, shared Scenario/Workspace journeys, resize/rotation checks, and the six-size menu suite. The full inventory passed 1,240 screen/viewport combinations across ten sizes, with zero reported layout or contrast failures. After the last mobile-editor presentation adjustment, another 496 combinations across four compact sizes passed; the shared route and resize suites were also rerun successfully. Changed files pass Prettier and `git diff --check`.

Tests use mocked AI and emulated viewports. Screen-reader and physical-device testing were outside this pass.
