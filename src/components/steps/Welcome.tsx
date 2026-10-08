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
 * space above the text (raised a little, as on Mindmash's own lock screen); at the bottom, centered: the eyebrow, the
 * headline ("CONNECTING JUST / GOT EASIER." with "got easier." in lime), the body line, the trust line, the button and
 * the credit line.
 */
export function Welcome({ onStart, notice }: Props) {
  return (
    <div className="welcome h-full" style={{ background: WELCOME_BACKGROUND }}>
      {/* Gutters 24, content max 480 centered; 24 below the credit line plus the home indicator area. */}
      <div className="relative mx-auto flex h-full max-w-[480px] flex-col overflow-hidden px-6 pt-[max(24px,calc(env(safe-area-inset-top)+12px))] pb-[calc(24px+env(safe-area-inset-bottom))]">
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
        {/* Centered in the free space, then raised ~110 px (on a 390 × 844 phone) so it doesn't crowd the text. On short
            screens (under 700 px) it is raised less, so its top never leaves the screen: only the space between the logo
            and the text shrinks, never the type. */}
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <img src={mindmashLogo} alt="Mindmash" className="block h-auto w-[78%] max-w-[300px] -translate-y-[min(110px,13dvh)] [@media(max-height:700px)]:-translate-y-[min(110px,6dvh)]" />
        </div>

        {/*
          Type: Manrope 400 / 700 / 800 only, three styles plus the button label.
          - Caption 12/16: eyebrow (700, uppercase, 0.08em; white: the muted color measured 3.5:1 over the lime glow),
            trust line and credit line (400, muted).
          - Display: 800, 32/36 at 390 px wide, down to 28 at 360 (line height 1.125), balanced over two lines.
          - Body 16/24, 400.
          Everything centered. Spacing (px): eyebrow 16 headline 16 body 32 trust line 8 button 24 credit line.
        */}
        <div className="relative flex flex-col items-center text-center">
          <p className="text-[12px] leading-[16px] font-bold tracking-[0.08em] text-welcome-ink uppercase">Made for the {BRAND_NAME} community.</p>
          <h1
            data-step-heading
            tabIndex={-1}
            className="mt-4 leading-[1.125] font-extrabold text-balance text-welcome-ink uppercase outline-none"
            style={{ fontSize: 'clamp(28px, calc(28px + (100vw - 360px) * 4 / 30), 32px)' }}
          >
            {/* Each half stays together, so it breaks as "CONNECTING JUST / GOT EASIER."; the lime span is independent of it. */}
            <span className="whitespace-nowrap">Connecting just</span> <span className="whitespace-nowrap text-welcome-accent">got easier.</span>
          </h1>
          <p className="mt-4 text-[16px] leading-[24px] font-normal text-balance text-welcome-ink">Your LinkedIn QR code. Right on your lock screen.</p>
          <p className="mt-8 text-[12px] leading-[16px] font-normal text-welcome-muted">Free. No account needed.</p>
          <button type="button" onClick={onStart} className={`${buttonPrimary} mt-2 w-full`}>
            Create your wallpaper
          </button>
          <p className="mt-6 text-[12px] leading-[16px] font-normal text-welcome-muted">
            Made with <Heart /> by THYNK Studio
          </p>
        </div>
      </div>
    </div>
  )
}
