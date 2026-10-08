import mindmashLogo from '../../../assets/mindmash-logo-light.svg'
import { BRAND_NAME, WELCOME, WELCOME_BACKGROUND } from '../../config/tokens'
import { buttonPrimary } from '../styles'

type Props = {
  onStart: () => void
  /** One-time message at the top (after "Delete my data"). */
  notice?: string | null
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
 * Welcome (DESIGN.md §6), on its own static background (navy with indigo and lime glows, not the wallpaper gradient): the light Mindmash logo, large and centered in the free
 * space above the text (raised a little, as on Mindmash's own lock screen); at the bottom the small label, the headline
 * ("YOUR LINKEDIN." / "RIGHT ON YOUR" / "LOCK SCREEN." in lime), the button and the footer.
 */
export function Welcome({ onStart, notice }: Props) {
  return (
    <div className="welcome h-full" style={{ background: WELCOME_BACKGROUND }}>
      <div className="relative mx-auto flex h-full max-w-[480px] flex-col overflow-hidden px-[22px] pt-[max(24px,calc(env(safe-area-inset-top)+12px))] pb-[max(24px,env(safe-area-inset-bottom))]">
        <div role="status" className="min-h-0">
          {notice && (
            <p className="flex items-center gap-2 rounded-btn border border-welcome-muted/40 bg-black/25 px-3.5 py-2.5 text-[14px] font-medium text-welcome-ink">
              <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true">
                <path d="M3 8.5l3 3 7-7" fill="none" stroke={WELCOME.accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {notice}
            </p>
          )}
        </div>
        {/* Centered in the free space, then raised ~110 px (on a 390 × 844 phone) so it doesn't crowd the text. */}
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <img src={mindmashLogo} alt="Mindmash" className="block h-auto w-[78%] max-w-[300px] -translate-y-[min(110px,13dvh)]" />
        </div>

        <div className="relative flex flex-col">
          <p className="text-[12px] font-bold tracking-[0.1em] text-welcome-muted uppercase">Made for the {BRAND_NAME} community.</p>
          {/* Two lines, never wrapping: shrinks on very narrow screens instead. The last line in lime. */}
          <h1
            data-step-heading
            tabIndex={-1}
            className="mt-3.5 leading-[1.05] font-bold whitespace-nowrap text-welcome-ink uppercase outline-none"
            style={{ fontSize: 'min(32px, 9.4vw)' }}
          >
            Connecting
            <br />
            <span className="text-welcome-accent">made easier.</span>
          </h1>
          {/* Body text (Body style, DESIGN.md §3: 15 px Light) in the Welcome text color. */}
          <p className="mt-3 text-[15px] leading-[1.5] font-light text-welcome-ink">Your LinkedIn QR code. Right on your lock screen.</p>
          {/* Trust line: centered, small, muted (the credit line's style), directly above the button. */}
          <p className="mt-7 text-center text-[12px] font-medium text-welcome-muted">Free. No account needed.</p>
          <button type="button" onClick={onStart} className={`${buttonPrimary} mt-2.5 w-full`}>
            Create your wallpaper
          </button>
          <p className="mt-6 text-center text-[12px] font-medium text-welcome-muted">
            Made with <Heart /> by THYNK Studio
          </p>
        </div>
      </div>
    </div>
  )
}
