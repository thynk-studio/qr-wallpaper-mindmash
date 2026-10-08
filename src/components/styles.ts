/** Shared class strings. Type scale from DESIGN.md §3, components from §5 and "App UI theme". */

export const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/** "STEP 2 OF 4": Small, 700, uppercase, muted. */
export const stepLabel = 'text-[12px] font-bold tracking-[0.1em] text-muted uppercase'

/** Step title (H1): 24 px / 700 / uppercase. Receives focus when a step opens. */
export const stepTitle = 'text-[24px] leading-[1.1] font-bold text-ink uppercase outline-none'

/** Intro under a step title: Body, 15 px Light (the brand's text weight), muted. */
export const introClass = 'text-[15px] leading-[1.5] font-light text-muted'

/** Field label: 14 px / 600, with an optional hint on the right ("required", "13/80", "optional"). */
export const labelRow = 'flex items-baseline justify-between gap-3 text-[14px] leading-[1.4] font-semibold text-ink'
export const labelHint = 'text-[14px] font-medium text-muted'

/** Small help text: 12 px / 500, muted. */
export const helpClass = 'text-[12px] leading-[1.5] font-medium text-muted'

/**
 * Inputs: off-white fill, blue-grey outline, radius 12 px, navy text. 16 px text, because iOS zooms into
 * inputs with smaller text. Focus: blue outline.
 */
export const inputClass =
  'block h-12 w-full min-w-0 rounded-btn border border-field-line bg-input px-3.5 text-[16px] font-medium text-ink placeholder:text-subtle ' +
  'focus:border-action focus:outline-2 focus:outline-offset-2 focus:outline-focus aria-[invalid=true]:border-danger'

/**
 * Primary (DESIGN.md §5): lime, black text, 2 px black border, 700 uppercase, 52 px tall, in the leaf shape
 * (rounded top left, pill-round right side, almost square bottom left).
 */
export const buttonPrimary =
  'inline-flex h-[52px] min-w-0 items-center justify-center gap-2 rounded-leaf border-2 border-black bg-accent px-4 text-[15px] leading-none font-bold text-on-accent uppercase ' +
  'hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 ' +
  focusRing

/** Secondary (light UI): transparent, 2 px navy border and text, same leaf shape. */
export const buttonSecondary =
  'inline-flex h-[52px] min-w-0 items-center justify-center gap-2 rounded-leaf border-2 border-ink bg-transparent px-4 text-[15px] leading-none font-bold text-ink uppercase ' +
  'hover:bg-ink/5 disabled:opacity-40 ' +
  focusRing

/** Destructive action ("Delete" in the confirmation): red fill, white text (5.6:1), same leaf shape. */
export const buttonDanger =
  'inline-flex h-[52px] min-w-0 items-center justify-center gap-2 rounded-leaf border-2 border-danger bg-danger px-4 text-[15px] leading-none font-bold text-white uppercase ' +
  'hover:brightness-110 disabled:opacity-40 ' +
  focusRing

/** Smaller secondary (Upload LinkedIn QR code): 44 px, still a full touch target, leaf shape scaled to its height. */
export const buttonSecondarySmall = buttonSecondary.replace('h-[52px]', 'h-11').replace('text-[15px]', 'text-[14px]').replace('rounded-leaf', 'rounded-leaf-sm')

/** Blue uppercase text action (Test link, Edit): 44 px touch target. */
export const textAction = 'inline-flex min-h-11 shrink-0 items-center rounded-sm px-1 text-[13px] font-bold tracking-[0.04em] text-action uppercase hover:underline ' + focusRing

/** Cards (surface fill, light line, radius 16). */
export const cardClass = 'rounded-card border border-line bg-surface'

/** Collapsing parts (title, header, bottom bar) in compact mode: height and opacity, about 150 ms, none with reduced motion. */
export const collapsible = (hidden: boolean) =>
  `grid transition-[grid-template-rows,opacity,margin] duration-150 ease-out motion-reduce:transition-none ${hidden ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'}`
