# Screen alignment review — December 29, 2026

The information pages now use a single aligned column at widths up to 1000px. The topic chooser, article and artwork share the header gutter. Older tablet sidebar row spans and artwork column positions had created an unintended narrow column beside the article, squeezing the chooser. Phone articles also inherited an extra 24px inset. The chooser now fills the content width and has a minimum height of 44px on tablets as well as phones.

The saved-work recovery screen now uses the studio gutter for its heading, message and reset action. It previously started at the window edge. The shared renderer applies this to Workshop and Guided Scenario recovery states.

Responsive information-page layout belongs in `src/styles/responsive-layout.css`. The redundant phone spacing rules were removed from `src/styles/review-refinements.css`.

## Verification

The screen review covers 149 states at each of these ten sizes: 1280×800, 820×1024, 390×844, 320×568, 1280×600, 844×390, 360×640, 320×480, 1024×768 and 1920×1080. Coverage includes every information topic, story stage and answer state, Build section, Review page, studio utility, AI loading/error state, closing page, dialog and Idea Lab detail section, plus empty and saved Course Guide libraries.

`node tests/browser/screen-review.test.cjs` checks layout, visible navigation, labels, dialog bounds and contrast. It now also checks the information-page column alignment and recovery-page gutters. Geometry accounts for the normal scrollbar on long public pages. Screenshots were visually inspected for representative desktop, tablet, phone and landscape layouts, including the affected pages.

The final run passed all 1,490 captures with no recorded layout or contrast failures.

The Guided Scenario and Workshop entrances were additionally captured at all ten sizes. Their checks covered centered content, separate actions, minimum 44px action heights and horizontal overflow.

`npm test` passes the source-usage audit, 33 offline unit suites and static-server checks. Prettier and `git diff --check` pass for the changes.

Screenshots and machine-readable audits are stored in the ignored `artifacts/alignment-20261229/` directory. The screen fixtures use sample data and mocked AI; this review concerns presentation rather than live AI responses or every possible user-authored text length.
