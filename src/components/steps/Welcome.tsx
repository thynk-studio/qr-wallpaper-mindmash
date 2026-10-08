import mindmashLogo from '../../../assets/mindmash-logo-light.svg'
import { WELCOME, WELCOME_BACKGROUND } from '../../config/tokens'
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
 * space above the text (raised a little, as on Mindmash's own lock screen); at the bottom, left-aligned: the headline
 * ("GOOD TALKS DESERVE A FOLLOW-UP" with "a follow-up" in lime), the body line, the button and the credit line.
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
          Type: Manrope 400 / 700 / 800 only. Display (headline): 800, 32/36 at 390 px wide, down to 28 at 360 (line height
          1.125), balanced over two lines. Body 16/24, 400. Caption (credit line) 12/16, 400. The button label is unchanged.
          Headline and body left-aligned on the 24 px gutter, the credit line centered; the button spans the content width. Spacing (px): headline 16 body 32 button
          24 credit line.
        */}
        <div className="relative flex flex-col text-left">
          <h1
            data-step-heading
            tabIndex={-1}
            className="leading-[1.125] font-extrabold text-balance text-welcome-ink uppercase outline-none"
            style={{ fontSize: 'clamp(28px, calc(28px + (100vw - 360px) * 4 / 30), 32px)' }}
          >
            {/* Always four lines: "GOOD / TALKS / DESERVE / A FOLLOW-UP", the last one in lime. */}
            Good
            <br />
            talks
            <br />
            deserve
            <br />
            <span className="whitespace-nowrap text-welcome-accent">a follow-up</span>
          </h1>
          {/* Always one line: 16 px where it fits, otherwise just small enough for the column (the sentence is 27.9 em
              wide; 28 em leaves a little room). About 12.3 px on a 390 px phone, 11.2 px at 360. */}
          <p className="mt-4 leading-[24px] font-normal whitespace-nowrap text-welcome-ink" style={{ fontSize: 'min(16px, calc((min(100vw, 480px) - 48px) / 28))' }}>
            Your LinkedIn QR code on your lock screen makes it one scan.
          </p>
          {/* No border here (lime fill only). The button is border-box with a fixed height and full width, so removing the
              2 px border keeps its outer size; only the Welcome button changes. */}
          <button type="button" onClick={onStart} className={`${buttonPrimary.replace('border-2 border-black', 'border-0')} mt-8 w-full`}>
            Create your wallpaper
          </button>
          <p className="mt-6 text-center text-[12px] leading-[16px] font-normal text-welcome-muted">
            Made with <Heart /> by THYNK Studio
          </p>
        </div>
      </div>
    </div>
  )
}
