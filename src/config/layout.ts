/**
 * Wallpaper layout constants (DESIGN.md §7, sizes measured from the mockup's wallpaper).
 *
 * Vertical zones are fractions of the wallpaper HEIGHT.
 * Everything else is a fraction of the wallpaper WIDTH, so the layout
 * scales the same way on every screen size.
 */
import { FONT_FAMILY } from './tokens'

/** Top area covered by the clock and date (the tall iOS 26 clock reaches ~25 %). No QR or text here. */
export const SAFE_TOP = 0.35
/** Bottom area covered by the torch and camera buttons and the home indicator. */
export const SAFE_BOTTOM = 0.15
/** Clear space kept between the content and both safe-zone lines (share of screen HEIGHT). */
export const SAFE_MARGIN = 0.02
/** Clear space around the content on every side, so a slight zoom by the phone never cuts it off. */
export const EDGE_MARGIN = 0.08

/**
 * Fitting the stack into the safe zone. The QR code keeps its size (it must stay scannable);
 * the gaps and line heights flex first:
 * 1. Gaps start smaller the more optional fields (title, company) are filled: 100 / 90 / 80 %.
 * 2. If it's still too tall, all gaps compress together (down to GAP_MIN, so they stay one scale),
 *    and the title/company line height goes to its minimum.
 * 3. Then the text shrinks (down to TEXT_MIN_SCALE).
 * 4. Only as a last resort (a short 16:9 phone with long text) the QR code shrinks, down to QR_MIN_WIDTH.
 */
export const GAP_BY_FILLED_FIELDS = [1, 0.9, 0.8]
export const GAP_MIN = 0.35
export const TEXT_MIN_SCALE = 0.8
export const QR_MIN_WIDTH = 0.42

/* ---------- QR code ---------- */

/**
 * QR area width (modules plus the quiet zone). There is no card: the modules sit directly on the wallpaper
 * (DESIGN.md, "Client decision"). Fixed; only shrinks as the very last resort. Mockup: 13.5em on 390.
 */
export const QR_WIDTH = 0.554
/** Quiet zone around the QR modules, in modules: plain wallpaper, no backing. The QR spec requires 4. */
export const QR_QUIET_ZONE_MODULES = 4

/**
 * Rounded QR style (DESIGN.md, "QR code drawing"), in modules. Tested limits: rounder finder centers (1.0, 1.5)
 * failed in jsQR, a rounder finder ring failed in OpenCV. Do not go above these.
 */
export const QR_MODULE_RADIUS = 0.25
export const QR_FINDER_RING_RADIUS = 1.0
export const QR_FINDER_CENTER_RADIUS = 0.5

/* ---------- Content ---------- */

/**
 * Name (700, uppercase), title and company (400, 16 px on a 390 px screen: DESIGN.md §7), never wider than the
 * QR area. Title and company: one line each, shrinking in small steps to 70 %. Name: one line down to 60 %,
 * then two lines (down to 60 % again). Only if that still doesn't fit does a line go below its floor, just
 * enough to fit.
 */
export const NAME_SIZE = 26 / 390
export const META_SIZE = 16 / 390
export const NAME_MIN_FIT = 0.6
export const META_MIN_FIT = 0.7
export const NAME_LINE_HEIGHT = 1.08
export const META_LINE_HEIGHT = 1.35
/** Tightest title/company line height when the stack has to compress (the name's stays as designed). */
export const META_LINE_HEIGHT_MIN = 1.12

/** "LET'S CONNECT!": 800 uppercase, letter spacing 0.02em, sized so its letters span exactly the visible QR modules. */
export const QR_LABEL = 'LET’S CONNECT!'
export const LABEL_TRACKING = 0.02

/**
 * One spacing unit for the whole stack (name, title/company, QR code, label), as a share of the SAFE ZONE's
 * height, so it shrinks with shorter screens. Every gap is a multiple of it, and all gaps compress together.
 * One unit = the mockup's 0.55em gap on a 1179 × 2556 phone (safe zone 1176 px).
 */
export const SPACE = 0.0226
/** Name → title/company (title and company are one paragraph, separated by line spacing only). */
export const GAP_NAME_TO_META = 1
/**
 * Text → QR area, and QR area → "LET'S CONNECT!". The stack is fitted and centered with GAP_TO_QR, so the QR code and
 * the label keep their place; the name, title and company are then drawn GAP_TEXT_TO_QR above the QR area instead,
 * which moves the text down toward the code. 1.2 units cut the visible gap (last line's ink to the QR area, quiet zone
 * included) by about 30 % (56 → 39 px on a 1179 × 2556 iPhone wallpaper).
 */
export const GAP_TO_QR = 2
export const GAP_TEXT_TO_QR = 1.2
export const GAP_QR_TO_LABEL = 2

/**
 * Mindmash mark in the center of the QR code (DESIGN.md §7, "Center mark"): a circle 31 % of the QR area's width
 * across is cleared of modules and left unpainted (the wallpaper shows through). The mark's own circle fills 88 % of
 * it, so a clear ring surrounds it. With the mark the QR code uses error correction level H (30 % of the code can be
 * lost), because the cleared circle removes real modules.
 */
export const QR_MARK_DIAMETER = 0.31
export const QR_MARK_ICON_FILL = 0.88
/**
 * From QR version 7 on (a profile link of about 33+ characters at level H), the code has an alignment pattern
 * right in its center, under the mark, and scans clearly worse (tested). The mark is then left out.
 */
export const QR_MARK_MAX_VERSION = 6

/** Canvas font: the app's one font family (Manrope). */
export const CANVAS_FONT = FONT_FAMILY

/** Name: Manrope Bold. Title and company: Regular, not the brand's Light, because they shrink on small phones (DESIGN.md §3). */
export const NAME_WEIGHT = 700
export const META_WEIGHT = 400
export const LABEL_WEIGHT = 800
export const PLACEHOLDER_WEIGHT = 700
