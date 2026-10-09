/**
 * Mindmash edition: every color, radius and font name lives here.
 * Source: design/DESIGN.md (brand sheet of 3 Oct 2026, checked against mindmash.club). Steps 1–4 use the
 * light off-white UI ("App UI theme"); the Welcome screen stays dark on the brand gradient.
 *
 * Values marked "adjusted" failed WCAG AA as given in DESIGN.md; the original is noted next to them.
 */

/* ---------- Brand ---------- */

/**
 * The brand name in running text. Defined once so it can be changed later. "Mindmash" matches the logo lockup; the
 * spelling in running text is not confirmed yet.
 */
export const BRAND_NAME = 'Mindmash'

export const BRAND = {
  navy: '#0E1A27',
  indigo: '#5363EE',
  blue: '#3545D6',
  lime: '#C2F84B',
  black: '#000000',
  white: '#FFFFFF',
} as const

/* ---------- App interface (steps 1–4: light) ---------- */

export const UI = {
  /** Never pure white. */
  page: '#F5F4EF',
  surface: '#ECEBE5',
  input: '#FBFAF6',
  /** Dividers, card borders (decorative). */
  border: '#D9D7CE',
  /**
   * Input outlines: adjusted from #8A97A6 (2.7:1 on the page, 2.85:1 on the input) to #7E8B9A, the same
   * blue-grey a little darker, so it reaches 3:1 on both (WCAG 1.4.11).
   */
  fieldBorder: '#7E8B9A',
  /** Color chip border, switch off state (decorative: the chips are labelled). */
  chipBorder: '#BDBBB0',
  track: '#D9D7CE',
  text: BRAND.navy,
  muted: '#5B6B7D',
  /** Placeholders, the "OR" divider and the fixed link prefix. */
  subtle: '#5B6B7D',
  /** Primary button fill. Never used as text on the light UI (1.3:1). */
  accent: BRAND.lime,
  onAccent: BRAND.black,
  /** Text actions (Edit, Test link), progress fill, switch on, focus outline. */
  action: BRAND.blue,
  error: '#C62828',
  focus: BRAND.blue,
  /** Selected color chip ring. */
  selected: BRAND.navy,
  /** Solid | Gradient switch: track (the page color inside the card) and the selected segment's fill. */
  segmentTrack: '#F5F4EF',
  segmentFill: '#FBFAF6',
  backdrop: 'rgba(0, 0, 0, 0.6)',
} as const

/**
 * The Welcome screen's look, switched in one place (DESIGN.md §6). 'dark' (the default): the navy look
 * (WELCOME_BACKGROUND, the light logo, a borderless lime button, the muted credit line). 'light': the off-white page of
 * Steps 1 to 4, the dark logo, the bordered lime button. The hero card looks the same in both.
 */
export type WelcomeTheme = 'light' | 'dark'
export const WELCOME_THEME: WelcomeTheme = 'dark'

/** Welcome screen (DESIGN.md §2 and §6). */
export const WELCOME = {
  base: BRAND.navy,
  text: BRAND.white,
  /** neutral/muted, 8.5:1 on navy. */
  muted: '#A9B6C7',
  accent: BRAND.lime,
  focus: BRAND.lime,
  /** Hero card surface: brand blue (#3545D6), from the Figma Make design. */
  card: BRAND.blue,
  /** Supporting line on the card: white at 92 % (16 px, 700). */
  cardText: 'rgba(255, 255, 255, 0.92)',
} as const

/** The solid color a color at reduced opacity shows on a background (for contrast checks). */
export function blend(hex: string, alpha: number, on: string): string {
  const rgbOf = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [f, b] = [rgbOf(hex), rgbOf(on)]
  return '#' + f.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('').toUpperCase()
}

/**
 * The Welcome screen's own background (DESIGN.md §6), independent of the wallpaper gradient: navy, a soft indigo glow at
 * the top left and a soft lime glow at the right edge (the approved look).
 */
export const WELCOME_BACKGROUND = [
  `radial-gradient(130% 75% at -5% -5%, ${[[1, 0], [0.55, 25], [0.2, 50], [0, 78]].map(([a, p]) => `${rgba(BRAND.indigo, a)} ${p}%`).join(', ')})`,
  `radial-gradient(100% 65% at 115% 62%, ${[[0.6, 0], [0.34, 28], [0.12, 55], [0, 80]].map(([a, p]) => `${rgba(BRAND.lime, a)} ${p}%`).join(', ')})`,
  BRAND.navy,
].join(', ')

function rgba(hex: string, alpha: number): string {
  return `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${alpha})`
}

/* ---------- Shape ---------- */

export const RADIUS = {
  small: '6px',
  button: '12px',
  card: '16px',
  pill: '999px',
  /**
   * Leaf-shaped buttons (DESIGN.md §5, from mindmash.club): rounded top left, pill-round right side, almost square
   * bottom left. Not 999px on the right: the browser would then shrink every corner and the top left would turn square.
   * 26px is half the 52px button height.
   */
  leaf: '20px 26px 26px 4px',
  /** The same shape for the 44px small button (22px = half its height). */
  leafSmall: '18px 22px 22px 4px',
} as const

/* ---------- Fonts ---------- */

/** One family for everything: Manrope (bundled variable font, weights 200–800). */
export const FONT_FAMILY = '"Manrope Variable", "Manrope", Verdana, sans-serif'
/** Lock screen overlay in the preview only (the iPhone's own clock font). */
export const SYSTEM_FONT = '-apple-system, system-ui, sans-serif'

/* ---------- Wallpaper ---------- */

export const WALLPAPER = {
  /** Name, title, company and QR modules: white or black, whichever has the higher worst-case contrast. */
  textLight: BRAND.white,
  textDark: BRAND.black,
  /** "LET'S CONNECT!" where lime reaches 4.5:1, otherwise the text color. */
  label: BRAND.lime,
} as const

/** A color at reduced opacity, as a CSS color. */
export function withAlpha(hex: string, alpha: number): string {
  return `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')}, ${alpha})`
}

/**
 * The solid wallpaper presets (Black #191919, Charcoal #212121, Off-white #E3E3E3, as chosen by the client; Off-white is
 * the ConnAct edition's CleanWhite). Wallpaper colors only: the app's own colors (UI.page #F5F4EF, BRAND.black for UI
 * text and borders) stay separate and unchanged.
 */
export const WALLPAPER_BLACK = '#191919'
export const WALLPAPER_CHARCOAL = '#212121'
export const WALLPAPER_OFF_WHITE = '#E3E3E3'

/**
 * The chip row on step 3 (plus Custom), in this order. Solid values are stored as "#RRGGBB"; "gradient" stands for the
 * current gradient (style, Background and Glow). Indigo, lime and white are custom colors only, and so are earlier
 * preset values (#000000, #F5F4EF): still valid, shown as the custom color.
 */
export const WALLPAPER_PRESETS = [
  { name: 'Black', value: WALLPAPER_BLACK },
  { name: 'Charcoal', value: WALLPAPER_CHARCOAL },
  { name: 'Off-white', value: WALLPAPER_OFF_WHITE },
  { name: 'Gradient', value: 'gradient' },
] as const

/* ---------- Gradient (ported from the ConnAct edition: same styles, geometry and stops) ---------- */

/** Gradient styles, in the order shown on step 3. Bottom takes the user's colors; Mindmash is fixed. */
export const GRADIENT_STYLES = ['bottom', 'mindmash'] as const
export type GradientStyle = (typeof GRADIENT_STYLES)[number]
/** The names shown below the style tiles and in the Step 4 summary ("Gradient, Custom"). Change them here only. */
export const GRADIENT_STYLE_NAMES: Record<GradientStyle, string> = { bottom: 'Custom', mindmash: 'Default' }
/** Styles with a Background and Glow the user can change. */
export const isCustomizableStyle = (style: GradientStyle) => style !== 'mindmash'

/**
 * Every gradient: a solid Background color plus one Glow in the Glow color that fades to fully transparent, with
 * ConnAct's five stops ([position along the fade, Glow opacity], peak 0.28). Each style scales the opacities to its own
 * peak (GRADIENT_GEOMETRY), keeping the positions, so the fade keeps its shape.
 */
export const GLOW_STOPS = [
  [0, 0.28],
  [0.22, 0.17],
  [0.45, 0.08],
  [0.7, 0.03],
  [1, 0],
] as const

/**
 * Style geometry, as fractions of the wallpaper, and each style's Glow peak. Ported from ConnAct, then made stronger
 * (DESIGN.md §7, deliberately different from ConnAct): mean glow opacity about 0.1, brightest point 0.55 to 0.75, and the
 * QR area stays readable (glow opacity at most 0.25 there; the QR scan tests, text colors and contrast gate decide).
 * - bottom ("band"): a straight fade from the bottom edge upward (CSS 0°); `reach`: how far the fade goes, as a share of
 *   the full distance (unchanged from ConnAct). Peak 0.6.
 * - mindmash ("layers"): fixed colors, the Welcome screen's background (MINDMASH_GRADIENT). Its `peak` is the indigo
 *   glow's.
 */
export const GRADIENT_GEOMETRY = {
  bottom: { kind: 'band', direction: 0, reach: 0.48, peak: 0.6 },
  mindmash: { kind: 'layers', peak: 1 },
} as const

/** An elliptical glow (CSS "radial-gradient(rx ry at cx cy, stops)"), as fractions of the screen. */
export type GlowLayer = { color: string; radiusX: number; radiusY: number; centerX: number; centerY: number; stops: readonly (readonly [number, number])[] }

/**
 * The Mindmash gradient: navy with an indigo glow at the top left and a lime glow at the right edge, the same geometry
 * and stops as the Welcome screen (WELCOME_BACKGROUND; a test checks that the CSS is identical). Layers are listed bottom to top: lime first,
 * indigo drawn over it (CSS lists the top layer first). Lime peak 0.6 as on Welcome: measured on the rendered
 * wallpaper, white text and QR keep at least MINDMASH_QR_MIN_CONTRAST against every pixel behind them (DESIGN.md §7).
 */
export const MINDMASH_GRADIENT: { base: string; layers: readonly GlowLayer[] } = {
  base: BRAND.navy,
  layers: [
    { color: BRAND.lime, radiusX: 1, radiusY: 0.65, centerX: 1.15, centerY: 0.62, stops: [[0, 0.6], [0.28, 0.34], [0.55, 0.12], [0.8, 0]] },
    { color: BRAND.indigo, radiusX: 1.3, radiusY: 0.75, centerX: -0.05, centerY: -0.05, stops: [[0, 1], [0.25, 0.55], [0.5, 0.2], [0.78, 0]] },
  ],
}

/**
 * The preselected wallpaper (DESIGN.md §7): the Mindmash gradient. Its base and glow are the colors Custom (Bottom) starts
 * with: navy Background, indigo Glow.
 */
export const GRADIENT_DEFAULT = { style: 'mindmash', base: BRAND.navy, glow: BRAND.indigo } as const


/**
 * The note on the post-save screen when the image was not saved ("Your image has not been saved yet", after a cancelled
 * share): only that box. Text and border are separate tokens so either can change on its own.
 */
export const SAVE_ERROR = {
  border: '#FF5C4D',
  text: '#FF5C4D',
  background: '#FED0CB',
} as const

/* ---------- Preview (phone mockup on steps 2–4) ---------- */

export const PREVIEW = {
  ring: UI.chipBorder,
  /** Dashed safe-zone lines: lime at 70 % on dark wallpapers, black at 45 % on light ones (DESIGN.md §7). */
  guideOnDark: 'rgba(194, 248, 75, 0.7)',
  guideOnLight: 'rgba(0, 0, 0, 0.45)',
  buttonOnDark: 'rgba(40, 40, 40, 0.55)',
  buttonEdgeOnDark: 'rgba(255, 255, 255, 0.18)',
  buttonOnLight: 'rgba(0, 0, 0, 0.12)',
  buttonEdgeOnLight: 'rgba(0, 0, 0, 0.15)',
} as const

/* ---------- Contrast checks (run by npm test) ---------- */

export type ContrastCheck = { name: string; fg: string; bg: string; min: number }

export const UI_CONTRAST_CHECKS: ContrastCheck[] = [
  { name: 'Text on page', fg: UI.text, bg: UI.page, min: 4.5 },
  { name: 'Text on surface card', fg: UI.text, bg: UI.surface, min: 4.5 },
  { name: 'Input text', fg: UI.text, bg: UI.input, min: 4.5 },
  { name: 'Muted text on page', fg: UI.muted, bg: UI.page, min: 4.5 },
  { name: 'Muted text on surface card', fg: UI.muted, bg: UI.surface, min: 4.5 },
  { name: 'Prefix and placeholder on input', fg: UI.subtle, bg: UI.input, min: 4.5 },
  { name: 'Text actions on page (Edit)', fg: UI.action, bg: UI.page, min: 4.5 },
  { name: 'Text actions on surface card (Test link, Edit)', fg: UI.action, bg: UI.surface, min: 4.5 },
  { name: 'Button text on lime', fg: UI.onAccent, bg: UI.accent, min: 4.5 },
  { name: 'Error text on page', fg: UI.error, bg: UI.page, min: 4.5 },
  { name: 'Delete button: white text on red', fg: BRAND.white, bg: UI.error, min: 4.5 },
  { name: 'Delete my data link on page', fg: UI.error, bg: UI.page, min: 4.5 },
  { name: 'Input outline on page', fg: UI.fieldBorder, bg: UI.page, min: 3 },
  { name: 'Input outline on input fill', fg: UI.fieldBorder, bg: UI.input, min: 3 },
  { name: 'Focus ring on page', fg: UI.focus, bg: UI.page, min: 3 },
  { name: 'Focus ring on input', fg: UI.focus, bg: UI.input, min: 3 },
  { name: 'Selected chip ring on page', fg: UI.selected, bg: UI.page, min: 3 },
  { name: 'Primary button border on page', fg: BRAND.black, bg: UI.page, min: 3 },
  { name: 'Progress fill on track', fg: UI.action, bg: UI.track, min: 3 },
  { name: 'Selected segment text (Solid | Gradient)', fg: UI.text, bg: UI.segmentFill, min: 4.5 },
  { name: 'Unselected segment text', fg: UI.muted, bg: UI.segmentTrack, min: 4.5 },
  { name: 'Welcome: text on navy', fg: WELCOME.text, bg: WELCOME.base, min: 4.5 },
  { name: 'Welcome: muted text on navy', fg: WELCOME.muted, bg: WELCOME.base, min: 4.5 },
  { name: 'Welcome: lime on navy', fg: WELCOME.accent, bg: WELCOME.base, min: 4.5 },
  { name: 'Welcome card: white headline on the card', fg: BRAND.white, bg: WELCOME.card, min: 4.5 },
  { name: 'Welcome card: supporting line (white 92 %) on the card', fg: blend(BRAND.white, 0.92, WELCOME.card), bg: WELCOME.card, min: 4.5 },
  { name: 'Welcome card: black text on the lime tag', fg: BRAND.black, bg: BRAND.lime, min: 4.5 },
  { name: 'Welcome light: credit line on the page', fg: UI.muted, bg: UI.page, min: 4.5 },
  { name: 'Welcome light: notice text on its card', fg: UI.text, bg: UI.surface, min: 4.5 },
  { name: 'Welcome light: button border (black) on the page', fg: BRAND.black, bg: UI.page, min: 3 },
]

export const WALLPAPER_CONTRAST_CHECKS: ContrastCheck[] = [
  { name: 'White text and QR on Black', fg: WALLPAPER.textLight, bg: WALLPAPER_BLACK, min: 4.5 },
  { name: 'Lime label on Black', fg: WALLPAPER.label, bg: WALLPAPER_BLACK, min: 4.5 },
  { name: 'White text and QR on Charcoal', fg: WALLPAPER.textLight, bg: WALLPAPER_CHARCOAL, min: 4.5 },
  { name: 'Lime label on Charcoal', fg: WALLPAPER.label, bg: WALLPAPER_CHARCOAL, min: 4.5 },
  { name: 'Black text, QR and label on Off-white', fg: WALLPAPER.textDark, bg: WALLPAPER_OFF_WHITE, min: 4.5 },
  { name: 'White text and QR on the gradient Background (navy)', fg: WALLPAPER.textLight, bg: GRADIENT_DEFAULT.base, min: 4.5 },
  { name: 'Lime label on the gradient Background (navy)', fg: WALLPAPER.label, bg: GRADIENT_DEFAULT.base, min: 4.5 },
]

/**
 * ACCEPTED EXCEPTION, NEEDS THE OWNER'S DECISION: the save error box colors as specified fall below the usual minimums
 * (text 4.5:1, border 3:1). They are listed here with their measured ratios so the test reports them, and they are NOT
 * part of UI_CONTRAST_CHECKS (which must pass). Measured: text #FF5C4D on #FED0CB 2.19:1, border #FF5C4D on #FED0CB
 * 2.19:1 (2.77:1 against the page).
 */
export const ACCEPTED_CONTRAST_EXCEPTIONS: (ContrastCheck & { measured: number })[] = [
  { name: 'Save error box: text on its background', fg: SAVE_ERROR.text, bg: SAVE_ERROR.background, min: 4.5, measured: 2.19 },
  { name: 'Save error box: border on its background', fg: SAVE_ERROR.border, bg: SAVE_ERROR.background, min: 3, measured: 2.19 },
  { name: 'Save error box: border on the page', fg: SAVE_ERROR.border, bg: UI.page, min: 3, measured: 2.77 },
]

/* ---------- CSS variables ---------- */

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)

/** Writes the tokens as CSS variables (--ui-page, --ui-radius-leaf, --welcome-muted, --ui-font, …). */
export function applyTokens(doc: Document = document): void {
  const decls = [
    ...Object.entries(UI).map(([k, v]) => `--ui-${kebab(k)}: ${v};`),
    ...Object.entries(WELCOME).map(([k, v]) => `--welcome-${kebab(k)}: ${v};`),
    ...Object.entries(RADIUS).map(([k, v]) => `--ui-radius-${kebab(k)}: ${v};`),
    `--ui-font: ${FONT_FAMILY};`,
  ].join(' ')
  const style = doc.createElement('style')
  style.id = 'app-tokens'
  style.textContent = `:root { color-scheme: light; ${decls} }`
  doc.getElementById('app-tokens')?.remove()
  doc.head.appendChild(style)
}
