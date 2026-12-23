<p align="center">
  <img src="design/readme/banner.svg" alt="GIFTED: a gift that never wilts. Flowers, a sweater, a pet and a note, sent as one link. By Moratamotho Devs." width="100%">
</p>

<p align="center">
  <b>A gift that never wilts.</b><br>
  Stitch a pixel bouquet, knit a sweater, dress a pet in it, write a note.<br>
  Then send the whole thing as <b>one link</b>.
</p>

<p align="center">
  <code>ONE HTML FILE</code>&nbsp;
  <code>NO SERVER</code>&nbsp;
  <code>NO ACCOUNT</code>&nbsp;
  <code>WORKS OFFLINE</code>&nbsp;
  <code>LINK &lt; 600 CHARS</code>
</p>

<p align="center">
  <a href="#-how-it-works">How it works</a> ·
  <a href="#-the-gift">The gift</a> ·
  <a href="#-whats-in-the-box">What's in the box</a> ·
  <a href="#-build-it">Build it</a> ·
  <a href="#-the-link">The link</a> ·
  <a href="#-the-look">The look</a>
</p>

<img src="design/readme/divider.svg" alt="" width="100%">

## 🎁 How it works

There's no server, no database and no sign-up. **The gift lives inside the link** (in the URL hash), so it opens anywhere, even in the WhatsApp in-app browser.

<table>
<tr>
<td width="58%" valign="top">

### Sender: build the gift

| | Step | What happens |
|:-:|---|---|
| `01` | **Pick the flowers** | Mix up to 3 kinds and pick a colour. The bouquet rebuilds live as you change things. |
| `02` | **Knit a sweater** | Choose a pattern and two yarns. The swatch re-knits row by row. |
| `03` | **Who's wearing it?** | Pick a puppy, kitten, bunny or capybara, already in your sweater. |
| `04` | **Write a note** | To, From and up to 160 characters. Emoji are fine. Hit **WRAP IT 🎁** |
| `05` | **It's wrapped** | Send on WhatsApp, copy the link, or use the share sheet. |

### Receiver: open the gift

| | Step | What happens |
|:-:|---|---|
| `06` | **Closed box** | *"Something for you"*. The box wobbles and **TAP TO UNWRAP** blinks. |
| `07` | **Opened** | Ribbon unties, lid pops, confetti stitches burst, the bouquet spins up, the pet bounces when tapped, the note types itself out. Then: **SEND ONE BACK 💐** |

</td>
<td width="42%" align="center" valign="middle">
  <img src="design/readme/unwrap.svg" alt="The receiver's closed gift box, wobbling, with TAP TO UNWRAP blinking" width="100%">
  <br><sub><i>06 · the box wobbles, the ribbon unties</i></sub>
</td>
</tr>
</table>

<p align="center">
  <img src="design/Gifted%20Mockup.png" alt="All seven screens: four sender steps, the wrapped screen, the closed box and the opened gift" width="100%">
  <br><sub><i>All 7 screens. Open <a href="design/Gifted%20Mockup.html"><code>design/Gifted Mockup.html</code></a> to see them in a browser.</i></sub>
</p>

<img src="design/readme/divider.svg" alt="" width="100%">

## 💐 The gift

### The bouquet

A 3D bouquet drawn in **cross-stitch**: every cell is a stitch with a 1px gap. It spins, zooms to fit, and you can drag it around or tap to zoom.

<table>
<tr>
<td align="center" rowspan="2" width="34%"><img src="design/bouquet-still.png" alt="A spinning stargazer lily bouquet in cross-stitch" width="100%"></td>
<td align="center"><img src="design/thumb-lily.png" width="96" alt="Lilies"><br><sub><b>LILIES</b></sub></td>
<td align="center"><img src="design/thumb-rose.png" width="96" alt="Roses"><br><sub><b>ROSES</b></sub></td>
<td align="center"><img src="design/thumb-tulip.png" width="96" alt="Tulips"><br><sub><b>TULIPS</b></sub></td>
</tr>
<tr>
<td align="center"><img src="design/thumb-daisy.png" width="96" alt="Daisies"><br><sub><b>DAISIES</b></sub></td>
<td align="center"><img src="design/thumb-sunflower.png" width="96" alt="Sunflowers"><br><sub><b>SUNFLOWERS</b></sub></td>
<td align="center" valign="middle"><sub>mix <b>1–3</b> kinds<br><b>+</b> baby's breath<br>filler</sub></td>
</tr>
</table>

**Colours:** `stargazer` · `blush` · `ruby` · `sunny` · `lilac` · `white`

### The sweater

Five knit patterns in **V-shaped stitches**. Pick any two of the 10 yarns: one main, one accent.

<p align="center"><img src="design/readme/knits.svg" alt="Five knit swatches: stripes, zigzag, hearts, snow and checks" width="100%"></p>

### The pet

Four 16×16 pets. Each one is already wearing the sweater you knitted, and blinks every few seconds. You can give it a name too.

<p align="center"><img src="design/readme/pets.svg" alt="A puppy, kitten, bunny and capybara, each in a different knitted sweater" width="100%"></p>

<img src="design/readme/divider.svg" alt="" width="100%">

## 📦 What's in the box

```text
gifted/
├── 📜 README.md                  you are here
├── 🧾 PROMPT.md                  paste into Claude Code to build the app
├── 📐 DESIGN.md                  the full spec: flow, link format, tokens, motion
├── 🧶 assets/
│   └── sprites.js                pets, knit patterns, yarn and bouquet palettes
├── 🌸 engine/
│   └── Digital Bouquet.html      the working 3D cross-stitch bouquet renderer
└── 🎨 design/
    ├── Gifted Mockup.html        all 7 screens, open in a browser (swipe sideways)
    ├── Gifted Mockup.png         the same screens as one image
    ├── mockup.src.html           mockup source
    ├── build_mockup.py           inlines the fonts into the mockup
    ├── bouquet-still.png         bouquet still used in the mockup
    ├── thumb-*.png               flower card thumbnails (×5)
    └── readme/                   art for this README, drawn from sprites.js
```

> [!TIP]
> **Try the engine right now.** Open `engine/Digital Bouquet.html` and add `#f=rose,tulip&p=ruby&b=1` to the URL. Add `&ui=0` to hide the flower picker.

<img src="design/readme/divider.svg" alt="" width="100%">

## 🛠 Build it

The app gets built by Claude Code from this pack:

```bash
# 1. unzip and step inside
cd gifted

# 2. start Claude Code
claude

# 3. paste everything under the line in PROMPT.md
```

You get **`dist/index.html`**: a single file with all the CSS, JS, sprites and fonts inlined. It runs offline and straight from the file system. Test screenshots go in `dist/screens/`.

<details>
<summary><b>What the build has to do</b></summary>
<br>

- [ ] Vanilla JS and `<canvas>` only. No frameworks, no CDNs, no build step needed to run it
- [ ] Silkscreen + JetBrains Mono embedded as base64 woff2
- [ ] Mobile first at **390×844**, still good at 1280px wide
- [ ] Bouquet rebuilds in **< 150ms** and runs at **60fps** on mid phones (dpr capped at 1.5, paused when off screen)
- [ ] Content still shows if JavaScript fails partway (`.js` guard with a 4s safety timeout)
- [ ] Respects `prefers-reduced-motion`: no confetti, quick fades
- [ ] Works on iOS 15+, Android Chrome and the WhatsApp in-app browser
- [ ] Every line of code commented

</details>

<img src="design/readme/divider.svg" alt="" width="100%">

## 🔗 The link

The whole gift goes into the URL hash. It's encoded UTF-8 safe (so emoji survive) and versioned.

```text
https://moratamothodevs.co.za/gift#<payload>

payload = base64url( JSON.stringify(gift) )
```

```js
gift = {
  v:  1,                  // format version
  to: "Lerato",           // max 24 chars
  fr: "Didintle",         // max 24 chars
  m:  "message…",         // max 160 chars, emoji ok
  f:  ["lily", "rose"],   // 1–3 of: lily, rose, tulip, daisy, sunflower
  b:  "stargazer",        // stargazer | blush | ruby | sunny | lilac | white
  bb: 1,                  // baby's breath on / off
  p:  "puppy",            // puppy | kitten | bunny | capybara
  n:  "Biscuit",          // pet name, optional, max 16
  k:  "hearts",           // stripes | zigzag | hearts | snow | checks
  c1: 0, c2: 2            // main + accent yarn (index into YARN)
}
```

> [!NOTE]
> If the link is broken, empty or from a version the app doesn't know, it quietly opens the builder at step 01 instead of an error page.

<img src="design/readme/divider.svg" alt="" width="100%">

## 🎨 The look

**Cross-stitch everything.** The bouquet, the pets, the sweater and the box all share one pixel look: `image-rendering: pixelated` with a 1px stitch gap.

<p align="center"><img src="design/readme/tokens.svg" alt="Colour tokens: ink, panel, line, pink, blush, cream, dim" width="100%"></p>

| Token | Hex | Used for |
|---|---|---|
| `--ink` | `#0b0709` | background |
| `--panel` | `#171014` | fields, cards |
| `--line` | `#2c1f26` | borders |
| `--pink` | `#e8336b` | primary buttons, progress |
| `--blush` | `#ff8fb8` | labels, links |
| `--cream` | `#f6eee6` | text |
| `--dim` | `#9a8790` | secondary text |

**Type:** Silkscreen for headings and buttons, JetBrains Mono for body text.
**Buttons:** solid pink sitting on a 4px `#8f1640` "pressed" shadow. They drop 2px when tapped.
**Motion:** swatch knits at 20ms per row · pets blink every 3–5s and hop 2px · the box shakes 3 times before it opens.

<img src="design/readme/divider.svg" alt="" width="100%">

<p align="center">
  <sub>
    Made with 🧶 and a lot of tiny squares by <b>Moratamotho Devs</b><br>
    <a href="https://moratamothodevs.co.za">moratamothodevs.co.za</a>
  </sub>
</p>

<p align="center"><sub><i>The README art is drawn from <code>assets/sprites.js</code>. Redraw it with <code>node design/readme/build_readme_art.js</code>.</i></sub></p>
