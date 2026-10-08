# DESIGN.md: QR Wallpaper, Mindmash edition

QR Wallpaper in the Mindmash brand. Same app, same flow, same layout rules as the Bits & Pretzels edition. Only the brand layer changes: colors, gradients, fonts, logo, QR code (no card) and center mark, welcome screen and button shape.

Status: concept proposal, not an official Mindmash product. The page title and description say so, and the page stays out of search engines (noindex). Do not use "official" wording until Mindmash has approved it.

Source: the Mindmash brand sheet (colors, fonts) and three logo SVGs supplied on 3 Oct 2026, checked against https://www.mindmash.club/ on 7 Oct 2026. The site confirms navy `#0E1A27`, blue `#3545D6` and lime `#C2F84B`, and shows flat color blocks and subtle corner radii. Mindmash is a curated AI networking community in Munich ("Ideas. Connections. Future."). Values marked (derived) are my own proposals built on the brand sheet, not taken from it.

Section numbers match the Bits & Pretzels DESIGN.md, so references like "DESIGN.md §7" in code comments still point to the right topic.

---

## Client decision: QR code without a card (overrides every card rule below)

The client chose the version where the QR code sits directly on the wallpaper. There is no card, no tile, no fill and no border behind the QR code. Wherever a section below says "card" or "tile", read: the QR area, drawn straight on the wallpaper. The mockup shows exactly this.

- **Module color = text color.** Black or white, whichever has the higher WORST-case contrast, measured over the text lines AND the whole QR area including its quiet zone. The QR code is rounded (see "QR code drawing").
- **Which color:** white QR on black, indigo and the default gradient. Black QR on Off-white and on light custom colors (for example white or lime).
- **Quiet zone:** 4 modules of plain wallpaper around the modules, no backing.
- **Center mark:** the modules are cleared in a circle (31% of the QR width) and the wallpaper shows through. The mark circle takes the module color: white modules get the white-circle mark (`mindmash-mark-light.svg`), black modules get the dark-circle mark (`mindmash-mark.svg`). The drawing in the mark shows the wallpaper.
- **Contrast gate (approved by the client):** the QR needs at least 4.5:1 against the lowest point behind it. If neither black nor white reaches that on a custom color or gradient, show a short hint on the background step ("This background makes the QR hard to scan. Try a lighter or darker color.") and block Save when the best value is below 3:1.
- **Inverted codes:** white modules on a dark background are an inverted QR code. That now includes the default look (gradient) and black. iPhone Camera reads it. LinkedIn's scanner is not confirmed. Test on a real phone before the pitch, because the default look depends on it.
- **Label:** "LET'S CONNECT!" spans exactly the width of the visible QR modules (the outer edges of the corner squares), not the quiet zone, and is centered under them. Color rule unchanged.
- **Tests:** the scan tests decode the rendered wallpaper with `inversionAttempts: "attemptBoth"` for every preset and for a custom gradient. Contrast tests check QR modules against the lowest background point instead of card pairs.

## 1. Brand character

- Dark, calm, technical, with one loud signal color. Deep navy canvas, white text, lime as the highlight.
- Friendly human touch comes from the handwritten logo mark. Everything else is clean and geometric.
- Headlines in Manrope Bold. Body text in a light weight. Short sentences.
- The website uses flat color blocks. The app UI stays flat. The wallpaper offers one soft, customizable gradient (section 7). The welcome screen has its own static navy background with indigo and lime glows (section 6).

---

## 2. Colors

### Brand (from the brand sheet)
| Token | Hex | Role |
|---|---|---|
| brand/navy | `#0E1A27` | Primary dark, UI page background, mark circle |
| brand/indigo | `#5363EE` | Secondary blue |
| brand/blue | `#3545D6` | Deep blue, strong accent |
| brand/lime | `#C2F84B` | Highlight: primary button, "Let's connect!", accents |
| brand/black | `#000000` | Black |
| brand/white | `#FFFFFF` | Text on dark, QR tile |

### Contrast table (computed, WCAG 2.x)
| Text | Background | Ratio | Use |
|---|---|---|---|
| white | black | 21.0 | text on black wallpaper |
| lime | black | 16.8 | label on black wallpaper |
| black | white | 21.0 | text on light custom colors such as a custom white |
| black | lime | 16.8 | text and label on lime wallpaper, text on the primary button |
| white | indigo | 4.8 | text on indigo wallpaper (passes, little room) |
| black | indigo | 4.4 | FAILS 4.5: never black text on indigo |
| lime | indigo | 3.8 | FAILS 4.5: the label must be white on indigo |
| white | navy | 17.6 | text in the app UI |
| lime | navy | 14.1 | highlights in the app UI |

Navy `#0E1A27` stays as the app UI background and as the color of the Mindmash mark's circle. It is no longer a wallpaper swatch.

### Neutrals (derived, blue-tinted so they sit well on the navy)
| Token | Hex |
|---|---|
| neutral/surface | `#142435` |
| neutral/input | `#1B2F45` |
| neutral/border | `#2B4260` (decorative lines only, 1.7:1 on navy) |
| neutral/field-border | `#6B83A3` (input outlines: 4.5:1 on navy, 3.5:1 on the input fill, meets 3:1 for UI components) |
| neutral/muted | `#A9B6C7` (secondary text: 8.5:1 on navy, 6.6:1 on the input fill) |

### System (derived)
| Token | Hex |
|---|---|
| error | `#FF7A7A` (7.0:1 on navy, 5.4:1 on the input fill) |

### Semantic mapping for the app (dark UI only)
| Role | Value |
|---|---|
| background/base | brand/navy `#0E1A27` |
| background/surface | neutral/surface `#142435` |
| background/input | neutral/input `#1B2F45` |
| border/subtle | neutral/border `#2B4260` |
| border/field | neutral/field-border `#6B83A3` |
| text/primary | brand/white `#FFFFFF` |
| text/secondary | neutral/muted `#A9B6C7` |
| accent/primary | brand/lime `#C2F84B` |
| text/on-accent | black `#000000` |
| focus ring | brand/lime, 2px, 2px offset |

The app is dark only, as the Bits & Pretzels edition was. Do not build a light mode.

---

## 3. Typography

### From the brand sheet
- Header font: **Manrope Bold**.
- Text font: **Manrope Light**.
- Highlight font: **Covered By Your Grace** (handwritten, one weight). Not used in this edition, see below.

Both are open fonts (SIL Open Font License). Files were supplied (`Manrope-VariableFont_wght.ttf`, `Covered_By_Your_Grace.ttf`). Prefer the npm package `@fontsource-variable/manrope` (smaller, same font, includes weights 300 to 800). If it is not available, bundle the supplied TTF with `@font-face`.

### The highlight font is not used in this edition
Covered By Your Grace is on the brand sheet, but "Let's connect!" is set in Manrope ExtraBold (800). Do not install or bundle Covered By Your Grace. If it is wanted later, it is one font token.

### Deviation from the brand sheet (decision, easy to reverse)
The brand sheet asks for Manrope Light for text. Light is thin and loses legibility at small sizes, especially light-on-dark and on a lock screen. Rule:
- Paragraph text at 15px and above in the UI: Light (300), as the brand says.
- Everything smaller than 15px in the UI (labels, helper text, step counter), inputs, buttons: Regular (400) or Medium (500).
- Wallpaper title and company: Regular (400), not Light, because they shrink on a small phone.
Keep the weights in tokens so they can be switched to Light in one place.

### App type scale (derived, mobile)
| Style | Size | Weight | Case | Line height |
|---|---|---|---|---|
| Display (welcome headline) | 32px | 700 | Uppercase | 1.05 |
| H1 (step title) | 24px | 700 | Uppercase | 1.1 |
| H2 | 18px | 700 | Uppercase | 1.2 |
| Label | 14px | 600 | Sentence | 1.4 |
| Body | 15px | 300 | Sentence | 1.5 |
| Small | 12px | 500 | Sentence | 1.5 |
| Button | 15px | 700 | Uppercase | 1 |

Manrope is a variable font, so 600 and 500 are available without extra files.

---

## 4. Shape and spacing

### Radius (derived, the brand sheet gives none)
The Mindmash logo and the moodboard cards are soft and rounded. Slightly rounder than the Bits & Pretzels edition:
| Token | Value | Usage |
|---|---|---|
| radius/small | 6px | Small elements |
| radius/button | 12px | Buttons, inputs |
| radius/card | 16px | Cards |
| radius/pill | 999px | Pills, circles |

The QR tile radius stays as defined in `layout.ts` (10 px on a 390 px screen) so it never touches the modules.

### Spacing (derived)
4px base. Steps: 4, 8, 12, 16, 24, 32, 48. Unchanged.

---

## 5. Components

### Primary button
- Shape taken from the button on mindmash.club: a leaf shape, rounded on the right like a pill and on the top left, almost square on the bottom left. `border-radius: 20px 26px 26px 4px`. Do NOT use 999px for the right corners: when the radii along one side add up to more than the button's size, the browser shrinks ALL corners by the same factor, and the 20px top-left corner would turn almost square. 26px is half of the 52px minimum height, which makes the right side a full half circle.
- Background brand/lime `#C2F84B`, text black `#000000`, 2px solid black border. Uppercase, weight 700.
- Full width, min height 52px. On the navy page the black border is barely visible, as on the website where the button sits on blue.

### Secondary button
- Transparent background, 1px lime border, lime text, uppercase, weight 700, same leaf shape as the primary button.

### Text link
- White text, underline on focus and hover. Lime for emphasized links.

### Inputs
- Background `#1B2F45`, 1px border `#6B83A3`, radius 12px, white text, label above in 14px/600.
- Focus: 2px lime ring.
- Error: border and message in `#FF7A7A`.

### Progress indicator
- Thin bar, track `#1B2F45`, fill lime. "STEP 2 OF 4" in Small, uppercase, neutral/muted.

---

## 6. Welcome screen

One setting picks the look: `WELCOME_THEME` in `src/config/tokens.ts`, `'dark'` (default: the navy screen) or `'light'` (the off-white page of Steps 1 to 4). It switches the page background, the logo version, the credit line color and the button border. The hero card is the same in both.

Top to bottom (both themes):
0. Notice area (the one-time message after "Delete my data"), at the very top.
1. Mindmash logo, 128px wide (112px on screens under 600px tall), centered, at the top, directly below the notice area. Top padding max(24px, safe area + 12px). Dark (default): the light logo (`mindmash-logo-light.svg`). Light: the dark logo (`mindmash-logo-dark.svg`, viewBox cropped like the light one).
2. Hero card (from the Figma Make design "Enhance Welcome Screen Style"), clamp(43px, 6.5vh, 56px) below the logo. The minimum is 43px, not 40, so at least 24px stay between the lime badge (it reaches 18.4px above the card) and the logo.
   - Surface: brand blue `#3545D6` (token `WELCOME.card`), radius 2.5rem 0 2.5rem 0, shadow 0 1.75rem 5rem rgba(0,0,0,0.22). Padding 4.5rem 1.5rem 4.25rem (from 480px wide: 4.5rem 2.25rem 4.75rem). Short screens get less card padding first: 3.75rem / 3rem top and bottom from 600 to 759px tall; under 600px tall 3.25rem / 2.75rem, then the 112px logo, then the supporting line at 0.875rem / 1.4 (1rem above it), so 320 x 568 fits without scrolling. Full content width.
   - Pattern: one ring in the top right (17rem, 1px white at 24 %, halos of 2.3rem and 4.6rem in indigo at 32 % and 18 %), clipped to the card.
   - Headline (h1, uppercase via CSS), clamp(2.15rem, 10.8vw, 3.5rem), letter spacing normal: "Good talks" / "deserve" in white, 700, line height 1; then "a follow-up" as a lime tag: black text, 800, 0.88em, padding 0.03em 0 0.09em, radius 0 0.28em 0.28em 0, rotate(-0.5deg), top margin 0. With that margin the gap between the capitals of lines 1 and 2 equals the gap between line 2 and the capitals inside the tag (11px each at 390px wide).
   - Tag alignment rule: the lime runs from the left ink edge of the D of "DESERVE" to the right ink edge of the S of "TALKS", so it is exactly as wide as "GOOD TALKS". The h1 is fit-content (as wide as its widest white line); the tag has width 0 and a min-width of 100 % minus the letters' side bearings (0.074em on the left, 0.042em on the right, in the headline's em), so it never widens the h1 or wraps. The tag text is centered. Checked by pixel measurement at 320 to 480px wide (within 1px).
   - Supporting line (p): "Your LinkedIn QR code on your lock screen makes it one scan" (no final full stop, deliberately). 1rem, line height 1.5, 700, white at 92 % (`WELCOME.cardText`), left aligned, balanced, full inner width, 1.25rem below the headline. Two lines at 390px wide.
   - Lime badge (decorative): an empty 3.6rem lime square on the top edge (top -1.15rem, right 1.25rem), radius 1.15rem 1.15rem 0 1.15rem, the same size as the arrow tab. No icon, image or text inside.
   - Arrow tab (decorative): 3.6rem black square on the bottom edge (bottom -1.15rem, right 1.25rem), radius 0 1.15rem 1.15rem 1.15rem, a lime down arrow (inline SVG), a 1px hairline in white at 15 % so its lower part stays visible on the navy page.
3. Free space (at least 40px between the arrow tab and the button).
4. Primary button (leaf shape, section 5): "Create your wallpaper". Dark (default): lime fill only, no border. Light: with the black 2px border, as on the other screens (the border carries the shape on the off-white page; lime alone is 1.1:1 there).
5. Credit line (12/16, 400, centered): "Made with [heart] by THYNK Studio". Dark: neutral/muted. Light: ui/muted.
6. 24px plus the safe area below.

Backgrounds: dark (default) uses `WELCOME_BACKGROUND` (navy with indigo and lime glows) and sets `theme-color` to navy while it shows; light uses the page color of Steps 1 to 4 (`#F5F4EF`), which is also the `html` background and the `theme-color` of all other screens. The notice keeps its look (dark: translucent black with white text; light: ui/surface card, ui/text).

### Logo files
Supplied:
- `MindMash_Logo_FIN-18.svg`: the mark only (navy circle with the white line drawing). Used in the QR center and as the favicon.
- `MindMash_Logo_FIN-20.svg`: full logo (mark above wordmark) in black and off-white. For light backgrounds.
- `MindMash_Logo_FIN-21.svg`: full logo with the wordmark in blue `#3545D6`. Not used in the app.

The app is dark only, so it needs a light version of the full logo: white wordmark and white circle, with the drawing inside the circle in navy `#0E1A27` (the inverse of FIN-20, as on Mindmash's own lock screen). Create it from FIN-20 by recoloring, do not redraw it. The artwork also sits inside a large empty viewBox: crop the viewBox to the artwork's bounding box so the logo has no invisible padding.

Do not recolor or distort the logo beyond that. If a light version already exists on Mindmash's side, use theirs.

---

## 7. Wallpaper

### Background options
Step 3 ("Choose your background") is ported from the ConnAct edition (same logic and stop positions); the colors, the light theme and the glow strength differ (see below).
- Chip row, circles with labels below, in this order: **Black** `#000000`, **Charcoal** `#1E1E1E` (the ConnAct edition's value; the Bits & Pretzels edition has no Charcoal), **Off-white** `#F5F4EF`, **Gradient**, **Custom** (rainbow wheel). Every chip has a visible 1px `#BDBBB0` border (Off-white and Charcoal show on the page). Indigo, lime and white are not presets; they stay available through Custom (a stored solid `#5363EE` stays valid).
- Default selection on first load, and the fallback for any invalid stored value: the gradient. Black is only used when the user picks it.
- Below the chips: ONE card with a two-tab switch, SOLID | GRADIENT. The card follows the chip: a solid chip (Black, Charcoal, Off-white, Custom) shows SOLID, the Gradient chip shows GRADIENT. Tapping a tab switches the mode and selects the matching chip. Custom opens the mode used last (Solid when that was the fixed Mindmash gradient).
  - SOLID: saturation/brightness square, hue slider, swatch and HEX field, all prefilled with the current color. Editing selects Custom (unless the result is a preset color).
  - GRADIENT: STYLE, three 44px thumbnails: **Top** (default), **Bottom**, **Mindmash**. COLORS: two pill fields, **Background** and **Glow** (color dot, label, hex); tapping one opens the color picker for it. Mindmash is fixed: the pills hide while it is selected (their room stays, so nothing jumps), and the user's Background and Glow come back with Top or Bottom.
- The gradient: a solid Background plus one Glow that fades to transparent with five stops at 0 / 22 / 45 / 70 / 100 % (ConnAct's positions). Each style scales ConnAct's opacities (0.28 → 0.17 → 0.08 → 0.03 → 0) to its own peak.
  - **Deliberately different from ConnAct:** at ConnAct's 0.28, indigo on navy is too faint, and on the live site only Bottom read well. Every style now puts about as much glow on screen as Bottom, and the QR area stays readable (glow opacity at most 0.25 there; the QR scan tests, text colors and contrast gate decide). Measured on a 1179 × 2556 wallpaper with white glow on black:
    | Style | Geometry (fractions of the wallpaper) | Peak | Brightest on screen | Mean glow | Max in QR area |
    |---|---|---|---|---|---|
    | Top (default) | ellipse 150 % × 70 % at 20 % / −8 % (ConnAct: 130 % × 45 %) | 0.75 | 0.60 | 0.098 | 0.053 |
    | Bottom | band 0°, reach 48 % (unchanged) | 0.6 | 0.60 | 0.099 | 0.167 |
    The old 70 %-near-plain rule from ConnAct no longer holds for the stronger glows. Corner and Diagonal were removed; a stored value in either style becomes the default gradient.
  - **Mindmash** (fixed colors, `MINDMASH_GRADIENT`): the Welcome screen's background on the wallpaper. Navy `#0E1A27`, an indigo `#5363EE` glow (ellipse 130 % × 75 % at −5 % / −5 %, stops 1 / 0.55 / 0.2 / 0 at 0 / 25 / 50 / 78 %) and, under it, a lime `#C2F84B` glow (ellipse 100 % × 65 % at 115 % / 62 %, stops 0.6 / 0.34 / 0.12 / 0 at 0 / 28 / 55 / 80 %). Its CSS is identical to `WELCOME_BACKGROUND` (tested); the canvas draws the two glows over navy and dithers. Stored as `gradient:mindmash:#0E1A27:#5363EE`; other colors in a stored value are ignored. Measured on the rendered wallpaper at the Welcome strength (no cap needed): lime opacity at most 0.3 behind the QR area and quiet zone, white QR 8.5:1 or more (iPhone 8.59, short phone 8.50, very tall 8.49), text lines and label 9.06:1 at the worst point, label lime.
  - The Gradient chip and the Style thumbnails draw exactly the wallpaper's gradient (same shape and peak), so they match it.
  - Default: style Top, Background navy `#0E1A27`, Glow indigo `#5363EE`.
  - CSS reference (default): `radial-gradient(150% 70% at 20% -8%, rgba(83,99,238,0.75) 0%, rgba(83,99,238,0.4554) 22%, rgba(83,99,238,0.2143) 45%, rgba(83,99,238,0.0804) 70%, rgba(83,99,238,0) 100%), #0E1A27`. The canvas draws the same geometry and stops, dithered ±1 level so it shows no bands.
- Stored as `#RRGGBB` or `gradient:<style>:#BASE:#GLOW` (for example `gradient:top:#0E1A27:#5363EE`). The gradient's style and colors are also kept separately, so they survive while a solid is selected.
- No photos, no other gradients.

### Text, card and label colors
One rule for everything, based on the background:
- Text color: black or white, whichever has the higher contrast with the background. For a gradient, measure the pixels actually behind the text lines and the QR card (the existing `colorsIn` sampling helper) and pick the color whose WORST contrast is higher. It must reach 4.5:1 in the sampled area. For the default gradient this gives white text, but compute it, because users can change the gradient colors.
- QR code: no card (see "Client decision"). The modules take the TEXT color, drawn directly on the wallpaper.
- Label "LET'S CONNECT!": lime when lime reaches at least 4.5:1 against the pixels behind it, otherwise the same color as the text. That gives lime on black and on the default gradient, white on indigo, black on Off-white and on light custom colors.
- Custom colors follow the same rules.
- There is no card and no card border.

### Inverted QR codes
On black, indigo and the default gradient (and on dark custom backgrounds) the QR code has light modules on a dark background. iPhone Camera reads these. I cannot confirm that every scanner does, including the LinkedIn app's own scanner. Test the inverted code with the iPhone Camera and the LinkedIn scanner before release. In the code, the jsQR tests must try both normal and inverted decoding (`inversionAttempts: "attemptBoth"`), and the existing scan test must cover a dark card with a center mark.

### Layout
Unchanged: optional name, title, company, QR card, label. All safe-zone, spacing and fit rules in `layout.ts` stay as they are.
- Name: Manrope Bold (700), uppercase. Title and company: Manrope Regular (400), sentence case, slightly larger than in the Bits & Pretzels edition: 16 px on a 390 px screen (`META_SIZE = 16 / 390`, was about 14). They still shrink to fit as before.
- QR area: same size and position as the old card box in `layout.ts`, quiet zone of at least 4 modules, no fill, no radius.
- Center mark: see below.
- Label below the QR area: "LET'S CONNECT!" in Manrope ExtraBold (800), uppercase, letter spacing 0.02em, sized so the visible letters span exactly the width of the visible QR modules (without the quiet zone), as in the Bits & Pretzels edition. Measure by the visible ink (existing `inkSpan` helper). Centered on the card, no rotation. Gap to the card: `GAP_QR_TO_LABEL`, as before.

### Center mark (replaces the pretzel)
The Mindmash mark (FIN-18) sits in the center of the QR code. It is a circle with the drawing cut out of it, so the drawing shows whatever is behind it. It needs no extra backing circle, only a clear ring so no module touches it.
- A circle 31% of the QR width across (unchanged `QR_MARK_DIAMETER`) is cleared of modules. Nothing is painted into it, the wallpaper shows through.
- The Mindmash circle fills 88% of that circle, leaving a clear ring.
- The mark's circle takes the MODULE color, the drawing shows the wallpaper. White modules: white-circle mark. Create it by recoloring only the circle path of FIN-18 (class `cls-3`, fill `#0e1a27`) to `#ffffff`. Black modules: the dark-circle mark; use a pure black or the supplied navy circle, both read as dark.
- Error correction level H, as before. The existing rule stays: from QR version 7 on, the mark is left out.
- Must still scan with white and with black modules. The existing jsQR test (`qrMark.test.ts`) is updated to the new mark and must pass.

### Safe zones
Unchanged: top 35%, bottom 15%, with the tall iOS 26 clock in the preview overlay. Notifications and the music player can still cover the lower part of the lock screen. That is the user's own setting and is not handled by the app.

### Preview
Preview safe-zone guides: lime at 70% on dark wallpapers, black at 45% on light ones.

---

## 7a. LinkedIn input (type or paste)

Unchanged from the Bits & Pretzels edition.

Screen "Your LinkedIn" (Step 1):
- Intro: "Your wallpaper needs the link to your LinkedIn profile. Paste it, or upload a screenshot of your LinkedIn QR code. We read the link from the screenshot, so you don't have to look it up."
- A field with a fixed prefix `linkedin.com/in/` and an editable part after it, the Upload button, and under it: "Open your QR code in the LinkedIn app, take a screenshot, and choose it here." (no LinkedIn menu names) and "The image is read on your device and not uploaded." (true: the image is decoded in the browser).
- No Back button; Next is full width and always tappable. Tapped without a valid link it stays on the step, shows an inline error under the field (role="alert") and moves focus to the field: "Add your LinkedIn profile link or upload your LinkedIn QR code to continue." for an empty field, the specific error below for invalid text. The message goes away once a valid link is set.

Parsing rules (run on `input` and on `paste`, after the paste lands):
1. Trim whitespace.
2. If the value contains `lnkd.in/`, reject with: "Short links (lnkd.in) can't be read. Please paste the full profile link or upload your QR screenshot." Do not touch the field's stored value.
3. If the value matches `linkedin.com/in/<handle>` (any subdomain, any protocol, any trailing slash or query string), extract `<handle>` and drop everything else.
4. Else if the value contains `linkedin.com/` but not `/in/`, reject with: "This looks like a company or other LinkedIn page. Please use your personal profile link."
5. Else treat the value as a typed handle: strip a leading `@`, strip anything after `/`, `?` or `#`.
6. URL-decode the result.
7. Validate against `^[\p{L}\p{N}_-]{2,100}$`. If it fails: "Please use only the part after linkedin.com/in/."
8. On success, replace the field's value with the clean handle and show `linkedin.com/in/<handle>`.

---

## 8. Save screen

Preview with lock screen overlay toggle and dashed safe-zone guides. Summary list with full-width tappable rows: LinkedIn profile (Edit), Details (Edit), Background (Edit).
- Under the rows: "Everything you enter stays in this browser only. We do not send it to anyone." Checked in the source and the built app: nothing sends user input anywhere (no analytics, no external requests; the QR screenshot is decoded on the device). Only actions the user starts leave the page: the phone's share sheet, and "Test link", which opens the LinkedIn profile.
- Below it a clear text button "Delete my data" (red, underlined, 44 px tap area). It opens a confirmation: "Delete your data?" / "This removes your name, title, company, LinkedIn link and background from this browser. Wallpapers you already saved stay on your phone." with "Delete" (red) and "Keep" (focused first). Delete clears the saved data and returns to Welcome, which shows "Your data was deleted from this browser."

### Saved screen
The device decides what is shown: on an iPhone or iPad only the iPhone steps, on an Android phone only the Android steps, no tabs. Only on a computer or an unknown device both, with iPhone / Android tabs and the note "Send the image to your phone first, for example by AirDrop or email."

## 9. Things to avoid

- No light mode
- No lime as a large UI surface (only buttons, highlights and the label; lime is no longer a wallpaper preset, only a custom color)
- Gradients only as the one wallpaper preset (customizable) and as the welcome screen background, never behind form fields or in components
- No colors outside the brand colors and the derived neutrals
- Covered By Your Grace is not used
- No Bits & Pretzels or Matchmakers assets, names or colors anywhere in this edition
- No "official" wording until Mindmash has approved it
- Do not change or overwrite the ConnAct edition or the Bits & Pretzels edition

## 10. Phone size

Unchanged. Detect the size of the phone the app is opened on (screen size x device pixel ratio) and export at exactly that resolution. No manual size option.

## Screen layout reference

Mobile steps follow the Bits & Pretzels app: Welcome, Step 1 Your LinkedIn, Step 2 About you, Step 3 Choose your background, Step 4 Save your wallpaper. Step label and 4px progress bar on top, scrolling content, fixed bottom bar with Back (outlined) and Next or Save (filled), both in the leaf shape; Step 1 has Next only, full width. Labels on the left with "optional" and the character count on the right of the label row (name 40, title 25, company 25 as in B&P). "Show QR code only" is a switch directly under the step title "About you": when on, the Name, Title and Company fields (and their counts) are hidden, only the switch and a larger preview of the QR code remain, and the wallpaper leaves out the text; the fields keep their text for when it is switched off. Step 1 shows no QR preview: the success row (check, link, Test link) is the confirmation. Step 2: the content preview card grows into the free space below the fields (24px above it, 16px to the bottom bar, at most 62 % of the content width with the fields shown) and scales down as a whole so it always fits above the bottom bar (switch on or off), never below 160px tall. Step 2 with the keyboard open (a text field focused and the visible height below 75 % of the full height): step label, progress bar, title, bottom bar and preview collapse (150ms, instant with reduced motion), so "(optional)", the switch and the three fields stay in view. Enter moves Name to Job title to Company (key hints next, next, done) and closes the keyboard in Company; a tap on the empty background closes it too. Other steps keep their layout with the keyboard open. Step 3: phone preview that fits the remaining height, one row of chips with labels (Black, Charcoal, Off-white, Gradient, Custom), one card below with SOLID | GRADIENT (section 7). Step 4: "One last check" with its tagline, the lock screen preview, Edit rows (Background shows "Gradient, Top", the preset name or the hex), privacy line and "Delete my data" (section 8).

## App UI theme (steps 1 to 4): light, like the website

The website has a white background, so the app screens (Step 1 to 4) use a gentle off-white instead of pure white. The Welcome screen stays on the dark gradient. The wallpaper itself is a separate thing and keeps its own backgrounds.

| Token | Hex | Use |
|---|---|---|
| ui/page | `#F5F4EF` | Screen and bottom bar background (never `#FFFFFF`) |
| ui/surface | `#ECEBE5` | Cards, list rows |
| ui/input | `#FBFAF6` | Input fill |
| ui/line | `#D9D7CE` | Dividers, progress track, card borders |
| ui/field-border | `#8A97A6` | Input border |
| ui/chip-border | `#BDBBB0` | Color chip border, switch off state |
| ui/text | `#0E1A27` | Text (about 16:1 on page) |
| ui/muted | `#5B6B7D` | Help text, labels (4.9:1 on page) |
| ui/action | `#3545D6` | Text actions (Edit, Test link), progress fill, focus outline (6.4:1 on page) |
| ui/error | `#C62828` | Limit reached |

- Primary button: lime `#C2F84B`, black text, 2px black border, leaf shape. The black border is clearly visible on the light page, as on the website.
- Secondary button: transparent, 2px `#0E1A27` border and text, leaf shape.
- Selected chip: 2px `#0E1A27` ring. Lime is no longer used for text on the light UI (1.3:1).
- Step 2, Step 3 and Step 4 previews use the preselected gradient wallpaper (style Top, navy, indigo). The app does not pick a different background for the user. The default selection in Step 3 is the gradient.
- Icon rule in the QR code: the mark circle always has the module color. White QR modules mean a white mark circle, black modules mean a dark mark circle.

## QR code drawing (rounded style)

The QR code is drawn by the app from the module grid of the `qrcode` library (error correction H), not as a plain image. Style:
- Data modules: rounded squares, full module size (1.0), corner radius 0.25 module.
- Corner squares (finder patterns): outer ring with corner radius 1.0 module (concentric inner edge stays square), center 3x3 with corner radius 0.5 module. Ring thickness and the 1:1:3:1:1 proportions stay exactly as in a standard QR code.
- Do not go rounder. Tested limits: a fully round center dot (radius 1.5) or a center radius of 1.0 already failed in jsQR, and a ring radius above 1.0 failed in OpenCV.
- Center mark: modules are cleared in a circle (33.5/216 of the QR width in radius), mark circle takes the module color.
- Verification, required before shipping: decode the real rendered wallpaper with jsQR (`inversionAttempts: "attemptBoth"`) for black, Charcoal, Off-white, the three gradient styles, a custom indigo, a light custom gradient, a custom white and other custom colors, in the card-less mode. Measured in this build: all pass except indigo, which jsQR's `attemptBoth` misses (it inverts after thresholding); indigo decodes once the image itself is inverted, as most phone scanners do. Scan indigo on a real phone. Test result in this mockup (jsQR and OpenCV): all pass, including white modules on a black card. This is a laptop decoder test, not a phone test. Scan the saved wallpaper with an iPhone camera and with LinkedIn's scanner before pitching.
