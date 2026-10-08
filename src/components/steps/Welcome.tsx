import { useEffect } from 'react'
import logoOnDark from '../../../assets/mindmash-logo-light.svg'
import logoOnLight from '../../../assets/mindmash-logo-dark.svg'
import { BRAND, UI, WELCOME, WELCOME_BACKGROUND, WELCOME_THEME, type WelcomeTheme } from '../../config/tokens'
import { buttonPrimary } from '../styles'

type Props = {
  onStart: () => void
  /** One-time message at the top (after "Delete my data"). */
  notice?: string | null
  /** The look; set in one place, WELCOME_THEME in tokens.ts (the prop is there for tests). */
  theme?: WelcomeTheme
}

/** Small solid lime heart for the footer, about the height of the text. */
function Heart() {
  return (
    <svg viewBox="0 0 24 22" className="inline-block h-[0.95em] w-auto align-[-0.1em]" role="img" aria-label="love">
      <path fill={WELCOME.accent} d="M12 21.6 10.3 20C4.2 14.5 0 10.7 0 6.1 0 2.6 2.7 0 6.2 0c2 0 3.9.9 5.8 2.6C13.9.9 15.8 0 17.8 0 21.3 0 24 2.6 24 6.1c0 4.6-4.2 8.4-10.3 13.9L12 21.6Z" />
    </svg>
  )
}

/**
 * Gap between the bottom of the logo and the card's top edge. The lime badge reaches 1.15rem (18.4 px) into it, so the
 * minimum is 43 px (not 40): at least 24 px stay between the badge and the logo on every screen.
 */
const LOGO_TO_CARD = 'clamp(43px, 6.5vh, 56px)'
/**
 * Top margin of the lime tag, so the visible gap between the capitals of line 2 and the capitals inside the tag equals
 * the gap between lines 1 and 2 (measured at 390 px wide, see DESIGN.md §6).
 */
const TAG_MARGIN_TOP = '0'
/** Tag inset (in the h1's em): the side bearings of the G/D and the S, so the lime edges meet the letters' ink. */
const TAG_INSET_LEFT = 0.074
const TAG_INSET_RIGHT = 0.042
/** Tag font size relative to the headline. */
const TAG_FONT = 0.88

/**
 * The hero card (from the Figma Make design): brand blue with a ring pattern in the top right, the headline
 * "GOOD TALKS / DESERVE / A FOLLOW-UP" (the last line a lime tag), the supporting line, an empty lime badge on the top
 * edge and a black arrow tab of the same size on the bottom edge (with a hairline, so its lower part stays visible on
 * the navy page). Tag alignment rule: the h1 is only as wide as "GOOD TALKS" (its widest line); the tag fills exactly
 * that width without adding to it (width 0, min-width 100 %), so the lime runs from the ink edge of the G and D to the
 * ink edge of the S, with the tag text centered inside. Looks the same in both themes.
 */
function HeroCard() {
  return (
    <div
      className="relative isolate rounded-[2.5rem_0_2.5rem_0] px-6 pt-[4.5rem] pb-[4.25rem] shadow-[0_1.75rem_5rem_rgba(0,0,0,0.22)] min-[480px]:px-9 min-[480px]:pb-[4.75rem] [@media(min-height:600px)_and_(max-height:759px)]:pt-[3.75rem] [@media(min-height:600px)_and_(max-height:759px)]:pb-[3rem] [@media(max-height:599px)]:pt-[3.25rem] [@media(max-height:599px)]:pb-[2.75rem]"
      style={{ background: WELCOME.card }}
    >
      {/* Pattern: one ring with two soft indigo halos, clipped to the card. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
        <div
          className="absolute -top-[5.5rem] -right-[5rem] aspect-square w-[17rem] rounded-full"
          style={{ border: '1px solid rgba(255, 255, 255, 0.24)', boxShadow: '0 0 0 2.3rem rgba(83, 99, 238, 0.32), 0 0 0 4.6rem rgba(83, 99, 238, 0.18)' }}
        />
      </div>

      <h1
        data-step-heading
        tabIndex={-1}
        className="relative w-fit font-bold text-white uppercase outline-none"
        style={{ fontSize: 'clamp(2.15rem, 10.8vw, 3.5rem)', letterSpacing: 'normal', lineHeight: 1 }}
      >
        <span className="block whitespace-nowrap">Good talks</span>
        <span className="block whitespace-nowrap">deserve</span>
        <span
          className="block text-center font-extrabold whitespace-nowrap text-black"
          style={{
            width: 0,
            minWidth: `calc(100% - ${TAG_INSET_LEFT + TAG_INSET_RIGHT}em / ${TAG_FONT})`,
            marginLeft: `calc(${TAG_INSET_LEFT}em / ${TAG_FONT})`,
            background: BRAND.lime,
            fontSize: `${TAG_FONT}em`,
            padding: '0.03em 0 0.09em',
            borderRadius: '0 0.28em 0.28em 0',
            transform: 'rotate(-0.5deg)',
            marginTop: TAG_MARGIN_TOP,
          }}
        >
          a follow-up
        </span>
      </h1>
      <p className="relative mt-5 text-left text-[1rem] leading-[1.5] font-bold text-balance [@media(max-height:599px)]:mt-4 [@media(max-height:599px)]:text-[0.875rem] [@media(max-height:599px)]:leading-[1.4]" style={{ color: WELCOME.cardText }}>
        Your LinkedIn QR code on your lock screen makes it one scan
      </p>

      {/* Lime badge on the top edge: an empty shape (decorative), the same size as the arrow tab. */}
      <div aria-hidden="true" className="absolute -top-[1.15rem] right-5 size-[3.6rem] rounded-[1.15rem_1.15rem_0_1.15rem]" style={{ background: BRAND.lime }} />

      {/* Arrow tab on the bottom edge (decorative, not a control). */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-5 -bottom-[1.15rem] grid size-[3.6rem] place-items-center rounded-[0_1.15rem_1.15rem_1.15rem] bg-black"
        style={{ outline: '1px solid rgba(255, 255, 255, 0.15)' }}
      >
        <svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke={BRAND.lime} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 5v17M7 15l7 7 7-7" />
        </svg>
      </div>
    </div>
  )
}

/**
 * Welcome (DESIGN.md §6). Top to bottom: the notice area, the logo (128 px, centered), the hero card, free space, the
 * button "Create your wallpaper" and the credit line, both anchored at the bottom. WELCOME_THEME (tokens.ts) picks the
 * look: 'dark' (default): the navy WELCOME_BACKGROUND, the light logo, a borderless lime button, the muted credit line.
 * 'light': the off-white page of Steps 1 to 4, the dark logo, the bordered lime button. Short screens (under 760 px tall) get less card padding first; very short ones (under 600 px) less padding
 * again, then a 112 px logo, then a smaller supporting line, so everything fits without scrolling down to 320 × 568.
 */
export function Welcome({ onStart, notice, theme = WELCOME_THEME }: Props) {
  const dark = theme === 'dark'

  // The browser and status bar color: off-white everywhere (index.html), navy while the dark Welcome screen shows.
  useEffect(() => {
    if (!dark) return
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const before = meta?.content
    meta?.setAttribute('content', WELCOME.base)
    return () => {
      if (meta && before) meta.setAttribute('content', before)
    }
  }, [dark])

  return (
    <div className={`welcome h-full ${dark ? 'welcome-dark' : ''}`} style={{ background: dark ? WELCOME_BACKGROUND : UI.page }}>
      {/* Gutters 24, content max 480 centered; 24 below the credit line plus the home indicator area. Scrolls only if a
          very small screen can't fit it all. */}
      <div className="relative mx-auto flex h-full max-w-[480px] flex-col overflow-x-hidden overflow-y-auto px-6 pt-[max(24px,calc(env(safe-area-inset-top)+12px))] pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div role="status" className="min-h-0">
          {notice && (
            <p
              className={`mb-4 flex items-center gap-2 rounded-btn border px-3.5 py-2.5 text-[14px] font-medium ${dark ? 'border-welcome-muted/40 bg-black/25 text-welcome-ink' : 'border-line bg-surface text-ink'}`}
            >
              <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true">
                <path d="M3 8.5l3 3 7-7" fill="none" stroke={dark ? WELCOME.accent : UI.action} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {notice}
            </p>
          )}
        </div>

        <img src={dark ? logoOnDark : logoOnLight} alt="Mindmash" className="mx-auto block h-auto w-32 shrink-0 [@media(max-height:599px)]:w-28" />

        <div className="shrink-0" style={{ marginTop: LOGO_TO_CARD }}>
          <HeroCard />
        </div>

        {/* Free space: at least 40 px between the arrow tab (which hangs 1.15rem below the card) and the button. */}
        <div aria-hidden="true" className="min-h-[calc(40px+1.15rem)] flex-1" />

        <button type="button" onClick={onStart} className={`${dark ? buttonPrimary.replace('border-2 border-black', 'border-0') : buttonPrimary} w-full shrink-0`}>
          Create your wallpaper
        </button>
        <p className={`mt-6 shrink-0 text-center text-[12px] leading-[16px] font-normal ${dark ? 'text-welcome-muted' : 'text-muted'}`}>
          Made with <Heart /> by THYNK Studio
        </p>
      </div>
    </div>
  )
}
