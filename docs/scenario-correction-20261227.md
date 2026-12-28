# Scenario correction — December 27, 2026

This corrects the entrance, dialogue and progress treatment rejected in the latest screenshots.

- The entrance has the explicit Guided Scenario title, one short explanation, one Start scenario action and an ordinary return link. Remove the competing Workshop link, repeated destination label, oversized navy section and stretched return affordance.
- Restore the wide dialogue panel below the cast, including its previous navy surface and light-blue speaker heading. Read aloud sits beneath the text at the right. Remove the floating side panel.
- Fit complete character artwork inside the cast area with `object-fit: contain`, removing the 120–145% enlargement that cropped the figures. Wide layouts retain the two-person classroom; compact layouts show the current speaker.
- Replace numbered progress boxes with one thin progress line and the existing step count. The primary action explicitly says Next: View the plan.
- Keep a useful portrait size on short phones; the classroom reading area can scroll while navigation stays visible.

The correction is limited to these surfaces. Saved designs, story content, narration opt-in and board questions are preserved.

## Verification

`node tests/browser/scenario-view.test.cjs` checks the live entrance, complete image bounds, minimum portrait size, dialogue placement, visible navigation, forward actions and advancing progress at 1920×1080, 1280×720, 390×844, 320×568 and 844×390. The matching screenshots were inspected visually; passing contrast or layout checks alone is not treated as design acceptance.

The 33 offline suites and static-server/source checks pass. Narration/replay is checked with mocked device voices; no audible voice-quality claim is made.

Current images and the [three-screen visual preview](../artifacts/scenario-correction-20261227/review.html) are in `artifacts/scenario-correction-20261227/`. This replaces the rejected Scenario comparisons in the preceding presentation review.
