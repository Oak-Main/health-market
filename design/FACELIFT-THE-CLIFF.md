# FaceLift — "The Cliff" (Nov 29, 2026)

Homepage visual overhaul from the Nov 26 Lovable architect pack. The Lovable
comp sitting never produced a repo, so the design was built directly from the
pack's P1/P2 spec. Appearance only.

## Seed

A stark, exact page whose one visual is a diagram of the 400% FPL drop. The tool
sits in a worksheet card, and the enrollment dates form a deadline rail.

| Token | Light | Dark | Use |
|---|---|---|---|
| paper | `#F7F5F0` | `#0F1215` | page |
| card | `#FFFFFF` | `#161A1F` | cards |
| ink | `#14181F` | `#ECE9E3` | text |
| plateau teal | `#0F6B63` | `#4FB8AC` | brand mark, primary buttons, links |
| cliff red | `#B8321C` | `#F07A62` | only the drop and error states |
| deadline amber | `#8A5A08` | `#E2A646` | dates and the next deadline |
| rule | `#D9D4CA` | `#2C333B` | borders and dividers |

Every text pairing is at least 5.4:1 (WCAG AA). Radius 6 px on cards, 4 px on inputs.

## Type

Self-hosted woff2 in `public/fonts/` (OFL), `font-display: swap`; only the heading face is preloaded.

- Young Serif 400 for headings
- Instrument Sans 400/500/600 for body and UI
- Spline Sans Mono 400/500 for figures, rail dates and inputs

There were no collisions: none of the three families appears in `Oak-Main/utility-engine`
or `Oak-Main/FaceLift-Visuals`. The teal also moves further from smokesignal's
`#12808C`, the holder in `utility-engine/reports/portfolio-uniqueness-register.md`.

## Rules kept

- No copy changes. New labels reuse existing strings verbatim: the nav uses "Estimate" and
  "Open Enrollment dates"; the hero button uses "Find my dropoff point"; the diagram uses "400% FPL" and "one dollar".
- Form ids, names, options and order are unchanged. `app.js` is unchanged (its version hash still holds).
- The rail's three dates are pinned to `public/oe-window.json` by `test/oe-window.test.ts`.
- `.rail-next` marks December 15 by hand. Move it to January 15 after December 15.

## Deviations from the pack

- The secondary "Check the federal income range" panel sits under the worksheet rather
  than beside it. It's a closed `<details>` inside the form, so a side column would sit
  empty, and moving it out of the form would change how its submit button works.
- No `[KJ: …]` placeholders shipped. The rail stops carry no captions, because the paragraph
  under the rail already gives the meaning of each date.
