# Prompt for Claude Code (one-go build)

Paste everything below the line into Claude Code, run from the unzipped `gifted` folder. It builds the whole app in one pass without stopping.

---

Build **Gifted**, a single-file web app for Moratamotho Devs: the sender builds a pixel gift (a 3D cross-stitch bouquet, a knitted sweater and a pixel pet wearing it, plus a note) and shares it as one link. The receiver opens the link, unwraps a pixel gift box and sees the bouquet spinning with the pet beside it.

**Build the entire app in ONE GO. Do not stop to ask me questions or wait for approval between steps. Make sensible decisions yourself, test everything yourself, fix what breaks, and only report back when the whole app is finished and working.**

Read these first:
1. `DESIGN.md`: the full spec (flow, link format, tokens, motion, requirements). Follow it exactly.
2. `design/Gifted Mockup.png` and `design/Gifted Mockup.html`: what every screen should look like.
3. `assets/sprites.js`: the pets, knit patterns, yarn colours and palettes. Use this data as is.
4. `engine/Digital Bouquet.html`: the working bouquet renderer with 5 flower types, 6 palettes, baby's breath and a flower picker. Reuse its `build(cfg)` and flower makers.

**Output:** one file, `dist/index.html`, with everything inlined (CSS, JS, sprites, base64 woff2 fonts from `npm pack @fontsource/silkscreen @fontsource/jetbrains-mono`). It must work offline and when opened straight from the file system.

Build all of this:
1. **The bouquet engine** as `createBouquet(canvas, { flowers, palette, baby })`, returning `{ start, stop, set(cfg) }`. Keep the cross-stitch look, auto-zoom, drag and tap zoom. Rebuilding after a change must take under 150ms.
2. **The sender builder:** steps 01–04 with progress pips, Back and Next, and state kept in one object.
   - Step 01: flower cards (mix 1–3, thumbnails from `design/thumb-*.png`), colour swatches, a baby's breath toggle and the live bouquet preview.
   - Step 02: the knit swatch (V stitches, re-knits row by row on change), pattern chips, and main and accent yarn.
   - Step 03: the 4 pets wearing the sweater, plus an optional pet name.
   - Step 04: To, From and Message (160-character counter), then WRAP IT.
3. **Link encoding and decoding** per DESIGN.md §3 (UTF-8 safe base64url, versioned, validated, fall back to the builder).
4. **The share screen:** WhatsApp share (`https://wa.me/?text=` + encoded message and link), copy link with a "copied" toast, and the native share sheet when `navigator.share` exists.
5. **The receiver:** closed box with a wobble → tap → unwrap animation → bouquet + pet (bounces when tapped, blinks) + typed message → SEND ONE BACK opens an empty builder.
6. **Polish:** `prefers-reduced-motion`, the `.js` progressive-enhancement guard with a 4s timeout, pausing the bouquet when hidden or off screen, and the dpr cap at 1.5.

Rules:
- No frameworks, no CDNs, no build step needed to run it. Vanilla JS and canvas only.
- **Comment every line of code.**
- Mobile first: 390x844, but it must also look good at a 1280px desktop width.
- Keep the link under about 600 characters.

**Before you finish, test it yourself with Playwright (install it if needed) and fix every failure:**
- Build a gift through all 4 steps, open its link in a fresh page, unwrap it, and confirm the bouquet, pet and message all show.
- Test an emoji message, a broken link, an empty hash, and every flower, pet and pattern combo at least once.
- Zero console errors, and about 60fps on the receiver screen.
- Take screenshots of every screen at 390x844 and save them to `dist/screens/`.

**When everything passes, report back once with:** the file size, the length of a sample link, a sample gift link, the screenshot list, and anything you'd improve next.
