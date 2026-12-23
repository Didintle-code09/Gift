# Gifted: design spec

**One line:** a gift that never wilts. The sender picks a pixel bouquet, knits a sweater, chooses a pet to wear it and writes a note. One link carries the whole gift.

Brand: Moratamotho Devs · moratamothodevs.co.za/gift

---

## 1. Principles
- **One HTML file.** No server, no database, no account. The gift lives inside the link (URL hash).
- **Cross-stitch everything.** The bouquet, the pets, the sweater and the box all use the same pixel/stitch look, with a 1px gap between cells.
- **Phone first.** 390px wide, works on older iPhones and in the WhatsApp in-app browser.
- **One signature moment:** the receiver taps the box, it wobbles, the ribbon unties, the lid pops, and the bouquet spins up with the pet beside it.

## 2. Flow

### Sender (4 steps + share)
| # | Screen | What happens |
|---|--------|--------------|
| 01 | Pick the flowers | Live spinning bouquet that rebuilds on every change. Flower cards with real thumbnails: lilies, roses, tulips, daisies, sunflowers (mix up to 3, at least 1). Colour: stargazer, blush, ruby, sunny, lilac, white. Optional + Baby's breath filler. |
| 02 | Knit a sweater | A big knitted swatch with V-shaped stitches. Choose a pattern (stripes, zigzag, hearts, snow, checks) plus main and accent yarn. Changing anything re-knits the swatch row by row from the top (about 0.6s). |
| 03 | Who's wearing it? | A 2x2 grid of pets (puppy, kitten, bunny, capybara), each already wearing the sweater. Optional pet name. |
| 04 | Write a note | To, From, Message (max 160 characters, counter, emoji allowed). Button: WRAP IT 🎁 |
| 05 | It's wrapped | Pixel gift box, the link, SEND ON WHATSAPP (wa.me/?text=…), COPY LINK. |

### Receiver
| # | Screen | What happens |
|---|--------|--------------|
| 06 | Closed box | "From {from}", "Something for {to}", gift box idles with a little wobble, TAP TO UNWRAP blinks. |
| 07 | Opened | Unwrap animation → the bouquet spins (drag to rotate) → the pet sits beside the basket and bounces when tapped → the message types out in the card → SEND ONE BACK 💐 opens the builder empty. |

## 3. Data in the link
```
https://moratamothodevs.co.za/gift#<payload>
payload = base64url(JSON.stringify(gift))
gift = {
  v: 1,                 // format version
  to: "Lerato",         // max 24 chars
  fr: "Didintle",       // max 24 chars
  m: "message…",        // max 160 chars
  f: ["lily","rose"],   // 1–3 of: lily, rose, tulip, daisy, sunflower
  b: "stargazer",       // palette: stargazer | blush | ruby | sunny | lilac | white
  bb: 1,                // baby's breath filler on (1) or off (0)
  p: "puppy",           // pet id
  n: "Biscuit",         // pet name, optional, max 16
  k: "hearts",          // sweater pattern id
  c1: 0, c2: 2          // main and accent yarn index into YARN
}
```
- Encode UTF-8 safely so emoji survive (TextEncoder, then base64url).
- Bad or missing payload → open the builder (step 01).
- Keep the link under about 600 characters.

## 4. Visual tokens
| Token | Value | Use |
|-------|-------|-----|
| --ink | #0b0709 | background |
| --panel | #171014 | fields, cards |
| --line | #2c1f26 | borders |
| --pink | #e8336b | primary buttons, progress |
| --blush | #ff8fb8 | labels, links |
| --cream | #f6eee6 | text |
| --dim | #9a8790 | secondary text |

- **Fonts:** Silkscreen (headings, buttons) and JetBrains Mono (body). Embed both as base64 woff2, because Google Fonts may be blocked.
- **Buttons:** solid pink with a 4px darker "pressed" shadow (#8f1640). On tap, move down 2px.
- **Pixels:** canvas with `image-rendering: pixelated` and a 1px stitch gap.

## 5. Assets provided
- `assets/sprites.js`: 4 pets as 16x16 grids (the `S` cells are the sweater), 5 knit patterns, 10 yarn colours, 5 bouquet palettes.
- `engine/Digital Bouquet.html`: the 3D cross-stitch bouquet renderer (spin, auto zoom, drag, tap zoom). It already has 5 flower types, 6 palettes, baby's breath, finer stitching and a working flower picker. Try it with `#f=rose,tulip&p=ruby&b=1` (add `&ui=0` to hide the picker). Its `build(cfg)` function is the piece to reuse.
- `design/thumb-*.png`: rendered thumbnails for the flower cards.
- `design/Gifted Mockup.html` and `.png`: the screens above.

## 6. Motion
- Swatch re-knits row by row (stagger 20ms per row).
- Pets blink every 3–5s and bounce 2px on tap.
- Unwrap: box wobble (3 shakes) → ribbon cells vanish outwards → lid flies up → box cells burst into confetti stitches → bouquet scales in.
- Respect `prefers-reduced-motion`: skip the confetti, use quick fades.

## 7. Must work
- Content shows even if JavaScript fails partway (scope the hide-before-reveal CSS under `.js`, with a 4s safety timeout).
- Old iPhones (iOS 15+), Android Chrome, and the WhatsApp in-app browser.
- 60fps on mid phones: cap dpr at 1.5 and pause the bouquet when it's off screen.
- Every line of code commented.
