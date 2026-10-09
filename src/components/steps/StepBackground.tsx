import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { HexColorPicker } from 'react-colorful'
import { BRAND, BRAND_NAME, GRADIENT_STYLES, GRADIENT_STYLE_NAMES, isCustomizableStyle, WALLPAPER_PRESETS } from '../../config/tokens'
import { backgroundValue, parseBackground, swatchCss, type Gradient } from '../../lib/background'
import { normalizeHex } from '../../lib/contrast'
import { cardClass, focusRing, helpClass, stepTitle } from '../styles'

type Props = {
  /** Stored background: "#RRGGBB" or "gradient:style:#base:#glow" */
  value: string
  /** The gradient's style and colors (kept while a solid color is chosen). */
  gradient: Gradient
  onChange: (bg: string) => void
  /** New gradient settings, and the background value that shows them. */
  onGradientChange: (gradient: Gradient, bg: string) => void
  /** QR contrast gate (DESIGN.md, "Client decision"): 'hint' below 4.5:1, 'block' (Save disabled) below 3:1. */
  qrGate: 'ok' | 'hint' | 'block'
  /** The Mindmash mark (always part of the QR code) was left out because the profile link is too long for it. */
  qrMarkSkipped: boolean
  /** The wallpaper preview at a given height in CSS px (its width follows the wallpaper's shape). */
  preview: (height: number) => ReactNode
  /** Tallest the preview gets (its size before it became flexible). */
  previewMaxHeight: number
}

/** The preview shrinks to make room for the controls, but never below this height. */
const PREVIEW_MIN_HEIGHT = 140

/** Circles with their names below. Every chip has a visible 1 px border, so Off-white and Charcoal show on the page. */
const optionClass = `flex min-w-[56px] flex-col items-center gap-1.5 rounded-sm text-[11px] font-bold tracking-[0.04em] whitespace-nowrap uppercase ${focusRing}`
const chipClass = 'grid size-12 place-items-center rounded-full border border-chip-line bg-cover bg-center'
const selectedChip = 'outline-2 outline-offset-[3px] outline-selected'
const hexInputClass =
  'block h-12 w-full min-w-0 rounded-btn border border-field-line bg-input px-3.5 text-[16px] font-medium text-ink uppercase focus:border-action focus:outline-2 focus:outline-offset-2 focus:outline-focus'
const smallLabel = 'text-[12px] font-bold tracking-[0.1em] text-muted uppercase'

/** 32 px visible: 2 px inset + 28 px segments. */
const segmentGroup = 'flex h-8 gap-0.5 rounded-btn border border-chip-line bg-segment-track p-0.5'
/** Selected: light fill and navy text. Unselected: no fill, muted text. Each segment's tap area reaches 44 px tall. */
const segment = (on: boolean) =>
  `relative h-7 grow rounded-[7px] text-[12px] font-bold uppercase after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] ${on ? 'bg-segment-fill text-ink shadow-[0_0_0_1px_var(--ui-chip-border)]' : 'text-muted'} ${focusRing}`

type EditorProps = { id: string; color: string; onPick: (hex: string) => void; inputRef?: RefObject<HTMLInputElement | null>; label: string }

/** The color panel: picker area, hue slider, swatch and hex field. Typing only applies a complete hex. */
function ColorEditor({ id, color, onPick, inputRef, label }: EditorProps) {
  const [text, setText] = useState(color)
  const [shown, setShown] = useState(color)
  // Follow the color when it changes from outside (a preset, the other gradient stop).
  if (color !== shown) {
    setShown(color)
    setText(color)
  }
  const pick = (hex: string) => {
    setText(hex)
    setShown(hex)
    onPick(hex)
  }
  return (
    <>
      <HexColorPicker className="color-picker" color={color} onChange={(hex) => pick(hex.toUpperCase())} aria-label={label} />
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="size-12 shrink-0 rounded-btn border border-chip-line" style={{ background: color }} />
        <label htmlFor={id} className={smallLabel}>
          Hex
        </label>
        <input
          ref={inputRef}
          id={id}
          className={hexInputClass}
          value={text}
          maxLength={7}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value)
            const hex = normalizeHex(e.target.value)
            if (hex && /^#?[0-9a-f]{6}$/i.test(e.target.value.trim())) {
              setShown(hex)
              onPick(hex)
            }
          }}
          onBlur={() => {
            const hex = normalizeHex(text)
            if (hex) pick(hex)
            else setText(color)
          }}
        />
      </div>
    </>
  )
}

const COLOR_CHIPS = [
  { key: 'base', name: 'Background' },
  { key: 'glow', name: 'Glow' },
] as const

/**
 * Step 3 (ported from the ConnAct edition): preview, one row of options (Black, Charcoal, Off-white, Gradient, Custom),
 * and one card with "Solid" (one color) and "Gradient": a Style row with two named tiles, Custom (Bottom) and Default
 * (Mindmash), and two color chips, Background and Glow. Default is fixed (the Welcome screen look), so the color chips
 * hide while it is selected; the user's Background and Glow stay saved and come back with Custom. The card follows the choice: a solid swatch
 * shows Solid, the gradient swatch shows Gradient with its saved style and colors. Custom opens the mode used last
 * (Solid if that was the fixed Default gradient).
 */
export function StepBackground({ value, gradient, onChange, onGradientChange, qrGate, qrMarkSkipped, preview, previewMaxHeight }: Props) {
  const hexRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const gradientControlsRef = useRef<HTMLDivElement>(null)
  // Height of the Style row and chips, remembered so Solid mode reserves the same room (no jump).
  const gradientControlsH = useRef(0)
  const [previewH, setPreviewH] = useState(previewMaxHeight)
  const bg = parseBackground(value)
  const isGradient = bg?.kind === 'gradient'
  const isCustom = bg?.kind === 'solid' && !WALLPAPER_PRESETS.some((p) => p.value === bg.hex)
  const mode = isGradient ? 'gradient' : 'solid'
  const [lastMode, setLastMode] = useState<'solid' | 'gradient'>(mode)
  // Last solid color (shown in Solid mode while a gradient is chosen).
  const [customSolid, setCustomSolid] = useState<string>(bg?.kind === 'solid' ? bg.hex : BRAND.black)
  const solidColor = bg?.kind === 'solid' ? bg.hex : customSolid
  // The color being edited in Gradient mode; the color panel opens only after a chip is tapped.
  const [editing, setEditing] = useState<'base' | 'glow' | null>(null)
  const customizable = isCustomizableStyle(gradient.style)

  const chooseSolid = (hex: string) => {
    setLastMode('solid')
    setCustomSolid(hex)
    onChange(hex)
  }
  const applyGradient = (g: Gradient) => {
    setLastMode('gradient')
    onGradientChange(g, backgroundValue({ kind: 'gradient', ...g }))
  }
  const showSolid = () => {
    setLastMode('solid')
    if (isGradient) onChange(customSolid)
  }

  // The preview takes the height left in the scroll area once everything else on the step (without the
  // open color panel) is placed: from its current size down to PREVIEW_MIN_HEIGHT.
  useLayoutEffect(() => {
    const root = rootRef.current
    const area = root?.closest('main')
    if (!root || !area) return
    const fit = () => {
      // Exact (fractional) heights, so rounding never adds a pixel of scrolling.
      const h = (el: Element | null) => el?.getBoundingClientRect().height ?? 0
      if (gradientControlsRef.current) gradientControlsH.current = h(gradientControlsRef.current)
      const editor = editorRef.current
      // The open color panel, with the gap in front of it, doesn't count: it may scroll.
      const editorH = editor ? h(editor) + parseFloat(getComputedStyle(editor.parentElement!).rowGap || '0') : 0
      const others = h(root) - h(previewRef.current) - editorH + (gradientControlsRef.current ? 0 : gradientControlsH.current)
      setPreviewH(Math.floor(Math.max(PREVIEW_MIN_HEIGHT, Math.min(previewMaxHeight, area.clientHeight - others))))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(area)
    ro.observe(root)
    return () => ro.disconnect()
  }, [previewMaxHeight])

  return (
    // Short screens (small Android phones): 6 px vertical spacing, after the preview reached its minimum.
    <div ref={rootRef} className="flex flex-col gap-3 pb-3 [@media(max-height:650px)]:gap-1.5 [@media(max-height:650px)]:pb-1.5">
      <h1 data-step-heading tabIndex={-1} className={stepTitle}>
        Choose your background
      </h1>
      <div ref={previewRef} className="flex justify-center" style={{ height: previewH }}>
        {preview(previewH)}
      </div>
      {qrGate !== 'ok' && (
        <p role="status" className="-mt-1.5 text-center text-[12px] leading-[1.5] font-medium text-danger">
          This background makes the QR hard to scan. Try a lighter or darker color.
        </p>
      )}

      <div role="group" aria-label="Background" className="flex items-start justify-between">
        {WALLPAPER_PRESETS.map((p) => {
          const on = p.value === 'gradient' ? isGradient : value === p.value
          return (
            <button
              key={p.value}
              type="button"
              aria-pressed={on}
              className={`${optionClass} ${on ? 'text-ink' : 'text-muted'}`}
              onClick={() => (p.value === 'gradient' ? applyGradient(gradient) : chooseSolid(p.value))}
            >
              <span aria-hidden="true" className={`${chipClass} ${on ? selectedChip : ''}`} style={{ background: p.value === 'gradient' ? swatchCss(gradient) : p.value }} />
              {p.name}
            </button>
          )
        })}
        <button
          type="button"
          aria-pressed={isCustom}
          className={`${optionClass} ${isCustom ? 'text-ink' : 'text-muted'}`}
          onClick={() => {
            // Opens the panel in the mode used last.
            if (lastMode === 'gradient' && customizable) {
              applyGradient(gradient)
              setEditing((e) => e ?? 'base')
            } else showSolid()
            requestAnimationFrame(() => {
              hexRef.current?.focus()
              hexRef.current?.select()
            })
          }}
        >
          {/* Decorative color wheel. */}
          <span aria-hidden="true" className={`${chipClass} ${isCustom ? selectedChip : ''}`} style={{ background: 'conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }} />
          Custom
        </button>
      </div>

      <div className={`${cardClass} flex flex-col gap-2 px-3 pt-2 pb-3 [@media(max-height:650px)]:gap-1.5`}>
        <div role="group" aria-label="Background type" className={segmentGroup}>
          {(['solid', 'gradient'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} className={segment(mode === m)} onClick={() => (m === 'solid' ? showSolid() : applyGradient(gradient))}>
              {m === 'solid' ? 'Solid' : 'Gradient'}
            </button>
          ))}
        </div>

        {mode === 'solid' ? (
          <div ref={editorRef} className="flex flex-col gap-2.5 pt-0.5">
            <ColorEditor id="hex" label="Custom color" color={solidColor} onPick={chooseSolid} inputRef={hexRef} />
          </div>
        ) : (
          <>
            <div ref={gradientControlsRef} className="flex flex-col gap-2 [@media(max-height:650px)]:gap-1.5">
              <span className={smallLabel}>Style</span>
              {/* 44 px square tiles with their names below, from the left. */}
              <div role="group" aria-label="Gradient style" className="flex gap-4">
                {GRADIENT_STYLES.map((st) => {
                  const on = gradient.style === st
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={on}
                      aria-label={`Gradient style ${GRADIENT_STYLE_NAMES[st]}`}
                      onClick={() => applyGradient({ ...gradient, style: st })}
                      className={`${optionClass} ${on ? 'text-ink' : 'text-muted'}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`block size-11 rounded-[10px] border border-chip-line ${on ? 'outline-2 outline-offset-2 outline-selected' : ''}`}
                        style={{ background: swatchCss({ ...gradient, style: st }) }}
                      />
                      {/* The name below the tile, styled like the chip names (GRADIENT_STYLE_NAMES: Custom, Default). */}
                      {GRADIENT_STYLE_NAMES[st]}
                    </button>
                  )
                })}
              </div>

              {/* Hidden (room kept, so nothing jumps) while the fixed Mindmash style is selected. */}
              <div className={`flex flex-col gap-2 [@media(max-height:650px)]:gap-1.5 ${customizable ? '' : 'invisible'}`} inert={!customizable}>
                  <span className={smallLabel}>Colors</span>
                  <div role="group" aria-label="Gradient color being edited" className="grid grid-cols-2 gap-2">
                    {COLOR_CHIPS.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        aria-pressed={editing === c.key}
                        aria-expanded={editing === c.key}
                        onClick={() => setEditing((e) => (e === c.key ? null : c.key))}
                        // 36 px visible, 44 px tap area (4 px of invisible padding above and below).
                        className={`relative flex h-9 min-w-0 items-center gap-2 rounded-pill border bg-input px-2 text-left after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] ${editing === c.key ? 'border-selected' : 'border-field-line'} ${focusRing}`}
                      >
                        <span aria-hidden="true" className="size-5 shrink-0 rounded-full border border-chip-line" style={{ background: gradient[c.key] }} />
                        {/* Swatch and label only; the hex value shows inside the color picker. */}
                        <span className="flex min-w-0 flex-col text-[12px] leading-[14px]">
                          <span className="font-bold text-muted">{c.name}</span>
                        </span>
                      </button>
                    ))}
                  </div>
              </div>
            </div>
            {editing && customizable && (
              <div ref={editorRef} className="flex flex-col gap-2.5 pt-0.5">
                <ColorEditor
                  id="hex-gradient"
                  label={editing === 'base' ? 'Gradient background color' : 'Gradient glow color'}
                  color={gradient[editing]}
                  onPick={(hex) => applyGradient({ ...gradient, [editing]: hex })}
                  inputRef={hexRef}
                />
              </div>
            )}
          </>
        )}
      </div>

      {qrMarkSkipped && <p className={helpClass}>Your profile link is long, so the {BRAND_NAME} mark is left out to keep the QR code easy to scan.</p>}
    </div>
  )
}
