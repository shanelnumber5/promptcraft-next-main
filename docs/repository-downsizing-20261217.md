# Repository downsizing · December 17, 2026

The application checkout is approximately **4.55 MB**, down from **24.76 MB** (about **82% smaller**). These decimal sizes cover source-controlled files plus the new replacement assets, excluding `.git`, installed dependencies and ignored outputs. The starting measurement excludes the preview HTML file that was already deleted before this pass.

| Change                        |               Before |                  After |
| ----------------------------- | -------------------: | ---------------------: |
| Artwork and font assets       |     22,185,683 bytes |        2,321,186 bytes |
| Two complete variable fonts   | 525,140 bytes of TTF | 248,904 bytes of WOFF2 |
| Generated local review output |  2,992,487,737 bytes |                Removed |

Removed 24 source PNGs with active WebP counterparts, the large embedded-PNG emblem and two original TTF files. Every removed original was verified to be unmodified and recoverable byte-for-byte from Git before removing its working-tree copy. Git history, dependencies, active artwork, licenses, provenance, saved-state compatibility and application features remain intact. The installed dependencies are used by formatting, source auditing and the Netlify backend.

The existing WebP artwork was not recompressed. All 24 WebP images decoded successfully; all twenty portrait alpha channels matched their source PNGs exactly. WOFF2 conversion preserves glyph order, character maps, glyph coordinates, hint programs and variation tables without subsetting. The font converter's temporary installation was removed. Guide HTML embeds the smaller fonts and stays self-contained offline.

Ignored `artifacts/` contained generated screenshots, browser profiles, logs, old checkout copies and review archives. Those disposable local files were removed. Historical review documents retain their observations and may link to captures that are no longer present. Current browser checks write temporary output outside the checkout by default.

Asset maintenance now uses an external source-artwork directory; see the README. The image checker works directly against retained WebP files. Repository tests require every retained asset to have a production reference. Character pixel transparency and placement checks now inspect the actual WebP files in Chrome rather than depending on duplicate PNGs. Both HTTP font responses and offline guide font loading have explicit checks.

Validation:

- Source-usage audit, all 31 offline unit suites and static-server checks pass.
- Both shared-route Chrome journeys pass at desktop, tablet, phone and small-phone sizes, including artwork decoding, font loading, approval, preview/download parity, offline HTML fonts, embedded Canvas CSV and saved-work preservation.
- Idea Lab passes at all five configured sizes. Round 2 checks pass for boards, rubric refresh, comparison, reduced motion, offline guide/print, restored feedback and route-specific reset.
- Changed-file formatting and Git whitespace checks pass.

Browser AI responses are mocked. No live AI request, deployment, dependency change or Git history rewrite is part of this pass.
