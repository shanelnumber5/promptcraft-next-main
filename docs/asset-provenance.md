# Asset provenance

The original PromptCraft and campus-photo repositories are separate reference sources and have not been edited.

The December 17, 2026 downsizing pass removed duplicate source PNGs, the original embedded-PNG SVG and TTF fonts from the working tree after verifying every original was unmodified and recoverable byte-for-byte from Git. Active artwork remains unchanged in WebP; fonts use WOFF2 without subsetting. Historical source filenames in the artwork notes describe provenance. Keep future source artwork outside the application checkout.

| Active asset                              | Source                                                                                                                                                                                              |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assets/backgrounds/classroom.webp`       | AI-edited classroom plate; see [classroom prompt](classroom-image-prompt.md)                                                                                                                        |
| Twenty realistic Maya and Pixel portraits | Owner-supplied artwork catalogued in [artwork integration](characters/artwork-integration.md)                                                                                                       |
| `assets/brand/babbage-mark-small.svg`     | Optimized copy of the original PromptCraft emblem                                                                                                                                                   |
| `assets/brand/gfc-river-otters.png`       | Supplied college identity artwork                                                                                                                                                                   |
| `favicon.ico`                             | Original P626 icon retained in P628                                                                                                                                                                 |
| `assets/fonts/fraunces.woff2`             | Losslessly compressed [Google Fonts Fraunces variable font](https://github.com/google/fonts/tree/main/ofl/fraunces), distributed under the [SIL Open Font License](asset-licenses/fraunces-OFL.txt) |
| `assets/fonts/manrope.woff2`              | Losslessly compressed Manrope variable font, distributed under the [SIL Open Font License](asset-licenses/manrope-OFL.txt)                                                                          |

The classroom revision used the previous classroom plate as an edit target and campus `16-study-lounge.jpg` as a furniture proportion reference. Earlier unused classroom copies were removed from this working repository during cleanup. Original source images remain in their source repositories.

The active realistic Maya and Pixel portraits are the twenty supplied files listed in [the inspected artwork inventory](characters/artwork-integration.md). They replace the legacy character illustrations in the interface. Legacy images were removed from the cleaned checkout and remain preserved in the original uploaded repository archive. The supplied [character guide](characters/guide.md) defines the current identities; the shared catalog prevents assigning one character's artwork to the other.

Lemonade diagrams and the loading engine are code-native SVG illustrations. Their text and teaching content stay accessible in the HTML interface. The brand emblem is unchanged.

The current module includes live Babbage clarification and optional suggestions through the existing Netlify backend, local approval, offline guide export, and Professor Pixel's recap. Research recording and publishing are not implemented.

The owner supplied `assets/people/babbage-engine.png` on October 21, 2026 as the updated engine artwork. It replaces the earlier engine photograph on information topics. Display-only framing accommodates its transparent margins; the source PNG is unchanged.

The built-in image_gen tool produced `assets/people/babbage-engine-repaired.png` from the supplied engine to complete the missing wooden corner. The original remains preserved in the uploaded repository archive and Git history. See [repair prompt and provenance](engine-corner-repair.md). Information topics now use `assets/people/babbage-engine-repaired.webp`.
