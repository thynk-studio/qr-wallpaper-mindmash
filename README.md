# QR Wallpaper · Mindmash edition (concept)

Concept proposal by THYNK Studio. Not an official Mindmash product. Do not share publicly before approval.

Mindmash members turn their LinkedIn QR code into a lock screen wallpaper in four steps. Everything runs in the browser: no account, no backend, nothing uploaded, no fonts or scripts from other servers. Inputs stay in `localStorage` on the device, and "Delete my data" clears them.

- Design: [`design/DESIGN.md`](design/DESIGN.md) (tokens and rules, including the client decision: QR code without a card).
- Assets: [`assets/`](assets): the Mindmash mark (`mindmash-mark.svg`, navy circle; `mindmash-mark-light.svg`, the same with a white circle) and the full logo (`mindmash-logo-dark.svg` as supplied; `mindmash-logo-light.svg`, recolored white with a navy drawing and cropped, for the dark Welcome screen). Client brand files: keep this repository private.
- All colors, radii, the gradient and the font family are in [`src/config/tokens.ts`](src/config/tokens.ts). The font is Manrope (variable, bundled via `@fontsource-variable/manrope`).

## Flow

0. **Welcome**: on the navy background with indigo and lime glows (an off-white version is one setting away, `WELCOME_THEME`). Mindmash logo at the top, the blue hero card "GOOD TALKS / DESERVE / A FOLLOW-UP" (the last line a lime tag exactly as wide as "GOOD TALKS") with "Your LinkedIn QR code on your lock screen makes it one scan", CREATE YOUR WALLPAPER, "Made with ♥ by THYNK Studio". Returning visitors with a valid link go straight to the Save screen.
1. **Your LinkedIn**: profile name after a fixed `linkedin.com/in/` (a pasted full link is reduced to the name, tracking removed), or a QR screenshot (decoded on the device, never uploaded; LinkedIn links only). Test link. Next only (no Back); without a valid link it explains what's missing instead of moving on.
2. **About you**: a "Show QR code only" switch (hides the fields and the text on the wallpaper; the fields keep their text), then name, title and company, all optional, live preview below the fields.
3. **Choose your background** (ported from the ConnAct edition, with stronger glows): Black, Charcoal, Off-white, Gradient (default) or Custom, and one card with SOLID | GRADIENT. The gradient has three styles: Top and Bottom with two colors, Background and Glow, and Mindmash, the fixed Welcome screen look (navy with indigo and lime glows); default Top, navy, indigo. The QR code sits directly on the wallpaper in black or white, whichever reads better, with the Mindmash mark in its center (error correction H; left out only for very long links). "LET'S CONNECT!" is always shown below it. If a custom background makes the QR code hard to scan, a hint appears; below 3:1 Save is blocked.
4. **Save**: preview with lock screen overlay and safe-zone guides, EDIT rows, the privacy line and "Delete my data" (with a confirmation), Save. Then setup steps for the detected phone (both, with tabs, only on a computer).

Steps 1–4 use a light, off-white interface; the Welcome screen is dark.

The wallpaper is exported at the phone's exact size (screen size × pixel density). On a computer it uses 1179 × 2556 (iPhone shape). Safe zones: top 35 %, bottom 15 %.

Light-on-dark QR codes (black, indigo, the gradient, dark custom colors) are inverted codes. jsQR's own inverted mode misses indigo; it decodes once the image is inverted, as most phone scanners do. The iPhone Camera reads them; test other scanners (including LinkedIn's) on a real phone.

## Develop

```bash
npm install
npm run dev -- --host   # open the Network URL on a phone on the same Wi-Fi
npm test                # contrast checks, scan tests on rendered wallpapers, link parsing, flow, storage
npm run lint
npm run build
```

Sharing to Photos needs HTTPS; on a LAN IP the app falls back to a download.
