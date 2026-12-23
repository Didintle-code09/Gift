// build_readme_art.js: draws the pixel art used by README.md as SVG files
// Run from the gifted folder with: node design/readme/build_readme_art.js
// Everything is drawn from assets/sprites.js so the README shows the real pets, patterns and yarn

const fs = require("fs");                                        // file system, to write the SVGs
const path = require("path");                                    // path helpers, to find files next to this script
const { PETS, PATTERNS, YARN } = require("../../assets/sprites.js"); // the project's own sprite data

const OUT = __dirname;                                           // write the SVGs next to this script
const T = {                                                      // the visual tokens from DESIGN.md §4
  ink: "#0b0709", panel: "#171014", line: "#2c1f26",             // background, cards, borders
  pink: "#e8336b", blush: "#ff8fb8", cream: "#f6eee6",           // primary, labels, text
  dim: "#9a8790", shadow: "#8f1640"                              // secondary text, pressed button shadow
};                                                               // end of tokens

// 5x7 pixel font: each glyph is 7 rows of 5 cells, "1" = stitch
const FONT = {                                                   // glyphs keyed by character
  A: ["01110","10001","10001","11111","10001","10001","10001"],  // A
  B: ["11110","10001","10001","11110","10001","10001","11110"],  // B
  C: ["01111","10000","10000","10000","10000","10000","01111"],  // C
  D: ["11110","10001","10001","10001","10001","10001","11110"],  // D
  E: ["11111","10000","10000","11110","10000","10000","11111"],  // E
  F: ["11111","10000","10000","11110","10000","10000","10000"],  // F
  G: ["01111","10000","10000","10011","10001","10001","01111"],  // G
  H: ["10001","10001","10001","11111","10001","10001","10001"],  // H
  I: ["11111","00100","00100","00100","00100","00100","11111"],  // I
  J: ["00111","00010","00010","00010","00010","10010","01100"],  // J
  K: ["10001","10010","10100","11000","10100","10010","10001"],  // K
  L: ["10000","10000","10000","10000","10000","10000","11111"],  // L
  M: ["10001","11011","10101","10101","10001","10001","10001"],  // M
  N: ["10001","11001","10101","10011","10001","10001","10001"],  // N
  O: ["01110","10001","10001","10001","10001","10001","01110"],  // O
  P: ["11110","10001","10001","11110","10000","10000","10000"],  // P
  Q: ["01110","10001","10001","10001","10101","10010","01101"],  // Q
  R: ["11110","10001","10001","11110","10100","10010","10001"],  // R
  S: ["01111","10000","10000","01110","00001","00001","11110"],  // S
  T: ["11111","00100","00100","00100","00100","00100","00100"],  // T
  U: ["10001","10001","10001","10001","10001","10001","01110"],  // U
  V: ["10001","10001","10001","10001","10001","01010","00100"],  // V
  W: ["10001","10001","10001","10101","10101","10101","01010"],  // W
  X: ["10001","10001","01010","00100","01010","10001","10001"],  // X
  Y: ["10001","10001","01010","00100","00100","00100","00100"],  // Y
  Z: ["11111","00001","00010","00100","01000","10000","11111"],  // Z
  0: ["01110","10011","10101","10101","11001","10001","01110"],  // 0
  1: ["00100","01100","00100","00100","00100","00100","01110"],  // 1
  2: ["01110","10001","00001","00110","01000","10000","11111"],  // 2
  3: ["11110","00001","00001","01110","00001","00001","11110"],  // 3
  4: ["00010","00110","01010","10010","11111","00010","00010"],  // 4
  5: ["11111","10000","11110","00001","00001","10001","01110"],  // 5
  6: ["00110","01000","10000","11110","10001","10001","01110"],  // 6
  7: ["11111","00001","00010","00100","01000","01000","01000"],  // 7
  8: ["01110","10001","10001","01110","10001","10001","01110"],  // 8
  9: ["01110","10001","10001","01111","00001","00010","01100"],  // 9
  " ": ["00000","00000","00000","00000","00000","00000","00000"], // space
  ".": ["00000","00000","00000","00000","00000","00000","00100"], // full stop
  "·": ["00000","00000","00000","00100","00000","00000","00000"], // middle dot
  "'": ["00100","00100","00000","00000","00000","00000","00000"], // apostrophe
  "-": ["00000","00000","00000","11111","00000","00000","00000"], // dash
  "#": ["01010","11111","01010","01010","01010","11111","01010"], // hash
  "<": ["00010","00100","01000","10000","01000","00100","00010"], // less than
  "/": ["00001","00010","00010","00100","01000","01000","10000"], // slash
  "♥": ["00000","01010","11111","11111","01110","00100","00000"]  // heart
};                                                               // end of FONT

// A "stitch layer" collects cells per colour so each colour becomes one compact <path>
function layer() {                                               // make an empty layer
  const byColor = new Map();                                     // colour -> list of path pieces
  return {                                                       // the layer API
    cell(x, y, s, color) {                                       // add one square stitch at (x,y) with size s
      if (!color) return;                                        // transparent cells draw nothing
      const g = Math.max(1, Math.round(s * 0.14));               // the gap between stitches, about 14% of a cell
      const w = s - g;                                           // the visible stitch width
      const d = `M${x} ${y}h${w}v${w}h-${w}z`;                   // a square as a tiny path
      if (!byColor.has(color)) byColor.set(color, []);           // start a list for a new colour
      byColor.get(color).push(d);                                // remember this stitch
    },                                                           // end of cell
    vstitch(x, y, s, color) {                                    // add one knitted "V" stitch at (x,y)
      const h = s / 2;                                           // half a cell, the middle of the V
      const d = `M${x + 1} ${y}L${x + h} ${y + s * 0.55}L${x + s - 1} ${y}L${x + s - 1} ${y + s * 0.42}L${x + h} ${y + s - 1}L${x + 1} ${y + s * 0.42}z`; // a chunky V shape
      if (!byColor.has(color)) byColor.set(color, []);           // start a list for a new colour
      byColor.get(color).push(d);                                // remember this stitch
    },                                                           // end of vstitch
    svg(extra = "") {                                            // turn the layer into SVG markup
      let out = "";                                              // collected markup
      for (const [c, ds] of byColor) out += `<path fill="${c}" d="${ds.join("")}"/>`; // one path per colour
      return `<g${extra}>${out}</g>`;                            // wrap in a group (optionally with attributes)
    }                                                            // end of svg
  };                                                             // end of the layer API
}                                                                // end of layer

// Draw text in the pixel font into a layer, returns the width used
function text(L, str, x, y, s, color) {                          // L = layer, s = stitch size
  let cx = x;                                                    // the pen position
  for (const ch of str.toUpperCase()) {                          // go letter by letter
    const g = FONT[ch] || FONT[" "];                             // unknown characters become spaces
    g.forEach((row, ry) => [...row].forEach((v, rx) => {         // every cell of the glyph
      if (v === "1") L.cell(cx + rx * s, y + ry * s, s, color);  // draw the lit cells
    }));                                                         // end of glyph
    cx += 6 * s;                                                 // advance: 5 cells + 1 cell of spacing
  }                                                              // end of letters
  return cx - x - s;                                             // width without the trailing gap
}                                                                // end of text

const textWidth = (str, s) => str.length * 6 * s - s;            // how wide a string will be, without drawing it

// Draw a pet wearing a sweater into a layer
function pet(L, id, x, y, s, pattern, main, accent) {            // id = pet key, s = stitch size
  const p = PETS[id];                                            // the pet's sprite data
  p.grid.forEach((row, gy) => [...row].forEach((ch, gx) => {     // every cell of the 16x16 grid
    let c = null;                                                // the colour for this cell
    if (ch === "S") c = PATTERNS[pattern](gx, gy) ? accent : main; // sweater cells take the knit pattern
    else if (ch !== ".") c = p.colors[ch];                       // other letters use the pet's colours
    L.cell(x + gx * s, y + gy * s, s, c);                        // draw it (transparent cells skip)
  }));                                                           // end of grid
}                                                                // end of pet

// A gift box sprite: W = ribbon/bow, P = box, D = box shade, L = lid
const BOX = [                                                    // 15 wide, 15 tall
  "...WW.....WW...",                                             // bow loops (top)
  "..W..W...W..W..",                                             // bow loops
  "..W...W.W...W..",                                             // bow loops meeting
  "...WWWWWWWWW...",                                             // bow knot
  "LLLLLLLWLLLLLLL",                                             // lid
  "LLLLLLLWLLLLLLL",                                             // lid
  ".PPPPPPWPPPPPP.",                                             // box
  ".PPPPPPWPPPPPP.",                                             // box
  ".PPPPPPWPPPPPP.",                                             // box
  ".PPPPPPWPPPPPP.",                                             // box
  ".PPPPPPWPPPPPP.",                                             // box
  ".PPPPPPWPPPPPP.",                                             // box
  ".DDDDDDWDDDDDD.",                                             // box shade
  ".DDDDDDWDDDDDD."                                              // box shade
];                                                               // end of BOX
const BOX_COLORS = { W: "#fff1f5", P: T.pink, D: "#c42459", L: "#ff4d82" }; // ribbon, box, shade, lid

function box(L, x, y, s) {                                       // draw the gift box into a layer
  BOX.forEach((row, gy) => [...row].forEach((ch, gx) => L.cell(x + gx * s, y + gy * s, s, BOX_COLORS[ch]))); // every cell
}                                                                // end of box

// Shared SVG wrapper: dark card with rounded corners and the motion styles
function wrap(w, h, body, title) {                               // w,h = size, body = inner markup
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">` + // root
    `<title>${title}</title>` +                                  // accessible name
    `<style>` +                                                  // motion, kept small and polite
    `.wob{transform-box:fill-box;transform-origin:50% 100%;animation:wob 3.2s ease-in-out infinite}` + // the box wobble
    `@keyframes wob{0%,70%,100%{transform:rotate(0)}74%{transform:rotate(-4deg)}78%{transform:rotate(4deg)}82%{transform:rotate(-3deg)}86%{transform:rotate(2deg)}90%{transform:rotate(0)}}` + // three shakes then rest
    `.blink{animation:blink 1.4s steps(1) infinite}@keyframes blink{50%{opacity:.25}}` + // TAP TO UNWRAP style blink
    `.bob{animation:bob 2.4s ease-in-out infinite}.bob2{animation-delay:-.6s}.bob3{animation-delay:-1.2s}.bob4{animation-delay:-1.8s}` + // pets bounce out of step
    `@keyframes bob{0%,80%,100%{transform:translateY(0)}88%{transform:translateY(-6px)}}` + // a small hop
    `@media (prefers-reduced-motion:reduce){.wob,.blink,.bob{animation:none}}` + // respect reduced motion
    `</style>` +                                                 // end of styles
    `<rect width="${w}" height="${h}" rx="18" fill="${T.ink}"/>` + // the ink card
    `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="17" fill="none" stroke="${T.line}" stroke-width="2"/>` + // the hairline border
    body + `</svg>`;                                             // the art and the close tag
}                                                                // end of wrap

function save(name, svg) {                                       // write an SVG and report its size
  fs.writeFileSync(path.join(OUT, name), svg);                   // write the file
  console.log(`${name.padEnd(14)} ${(svg.length / 1024).toFixed(1)} KB`); // print the size
}                                                                // end of save

// ---------- 1. banner.svg: the wordmark, the box and the pets ----------
{                                                                // own scope for the banner
  const W = 1200, H = 400;                                       // banner size
  const words = layer(), shadow = layer(), small = layer();      // title, title shadow, small text
  const tag = layer(), giftL = layer(), pets = [];               // tagline, gift box, one layer per pet
  text(shadow, "GIFTED", 64 + 6, 92 + 6, 14, T.shadow);          // the pressed shadow behind the title
  text(words, "GIFTED", 64, 92, 14, T.cream);                    // the big wordmark, 14px stitches
  text(small, "MORATAMOTHO DEVS · PRESENTS", 66, 52, 4, T.blush); // the kicker line above
  text(tag, "A GIFT THAT NEVER WILTS.", 66, 222, 6, T.cream);    // the tagline
  text(tag, "FLOWERS · A SWEATER · A PET · A NOTE", 66, 278, 4, T.dim); // what is inside
  text(tag, "ONE LINK", 66, 312, 4, T.pink);                     // the punchline
  box(giftL, 880, 70, 16);                                       // the gift box on the right
  const looks = [                                                // which sweater each pet wears
    ["puppy", "hearts", YARN[2], YARN[0]],                       // white with pink hearts
    ["kitten", "stripes", YARN[5], YARN[2]],                     // green and white stripes
    ["bunny", "snow", YARN[7], YARN[2]],                         // blue with snow
    ["capybara", "zigzag", YARN[4], YARN[6]]                     // red with gold zigzag
  ];                                                             // end of looks
  looks.forEach(([id, pat, a, b], i) => {                        // draw the four pets in a row
    const L = layer();                                           // a layer per pet so each can bob
    pet(L, id, 780 + i * 96, 300, 5, pat, a, b);                 // 5px stitches under the box
    pets.push(L.svg(` class="bob bob${i + 1}"`));                // bobbing group, staggered
  });                                                            // end of pets
  const body =                                                   // assemble the banner
    `<rect x="40" y="198" width="6" height="128" fill="${T.pink}"/>` + // a pink rule beside the tagline (decor)
    shadow.svg() + words.svg() + small.svg() + tag.svg() +       // the text layers
    giftL.svg(` class="wob"`) + pets.join("");                   // the wobbling box and the pets
  save("banner.svg", wrap(W, H, body, "Gifted: a gift that never wilts")); // write it
}                                                                // end of banner

// ---------- 2. pets.svg: the four pets, each in a different sweater ----------
{                                                                // own scope for the pets card
  const W = 1200, H = 300, L = layer(), labels = layer(), parts = []; // size and layers
  const looks = [                                                // pet, pattern, main, accent, label
    ["puppy", "hearts", YARN[2], YARN[0], "PUPPY"],              // the puppy
    ["kitten", "checks", YARN[8], YARN[6], "KITTEN"],            // the kitten
    ["bunny", "stripes", YARN[0], YARN[1], "BUNNY"],             // the bunny
    ["capybara", "snow", YARN[5], YARN[2], "CAPYBARA"]           // the capybara
  ];                                                             // end of looks
  looks.forEach(([id, pat, a, b, name], i) => {                  // one column per pet
    const cx = 150 + i * 300;                                    // the centre of this column
    const P = layer();                                           // a layer so the pet can bob
    pet(P, id, cx - 80, 40, 10, pat, a, b);                      // 10px stitches, 160px wide
    parts.push(P.svg(` class="bob bob${i + 1}"`));               // bobbing group
    text(labels, name, cx - textWidth(name, 4) / 2, 232, 4, i === 0 ? T.pink : T.dim); // the label, puppy highlighted like the mockup
  });                                                            // end of columns
  save("pets.svg", wrap(W, H, parts.join("") + labels.svg() + L.svg(), "The four pets: puppy, kitten, bunny, capybara")); // write it
}                                                                // end of pets card

// ---------- 3. knits.svg: the five sweater patterns as V-stitch swatches ----------
{                                                                // own scope for the knits card
  const W = 1200, H = 280, L = layer(), labels = layer();        // size and layers
  const looks = [                                                // pattern, main, accent
    ["stripes", YARN[0], YARN[2]],                               // pink and white
    ["zigzag", YARN[5], YARN[4]],                                // green and red
    ["hearts", YARN[2], YARN[0]],                                // white with pink hearts
    ["snow", YARN[7], YARN[2]],                                  // blue with snow
    ["checks", YARN[8], YARN[6]]                                 // purple and gold
  ];                                                             // end of looks
  const s = 12, cols = 15, rows = 14;                            // stitch size and swatch size in stitches
  looks.forEach(([pat, a, b], i) => {                            // one swatch per pattern
    const x0 = 50 + i * 226, y0 = 36;                            // the swatch's top-left
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) // every stitch
      L.vstitch(x0 + x * s, y0 + y * s, s, PATTERNS[pat](x, y) ? b : a); // accent where the pattern says
    text(labels, pat, x0 + (cols * s - textWidth(pat, 4)) / 2, 226, 4, T.blush); // the pattern name
  });                                                            // end of swatches
  save("knits.svg", wrap(W, H, L.svg() + labels.svg(), "Five knit patterns: stripes, zigzag, hearts, snow, checks")); // write it
}                                                                // end of knits card

// ---------- 4. tokens.svg: the colour tokens as stitched chips ----------
{                                                                // own scope for the tokens card
  const W = 1200, H = 210, L = layer(), labels = layer();        // size and layers
  const list = ["ink", "panel", "line", "pink", "blush", "cream", "dim"]; // the order from DESIGN.md
  list.forEach((k, i) => {                                       // one chip per token
    const x0 = 46 + i * 160, s = 12;                             // the chip position and stitch size
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) L.cell(x0 + x * s, 34 + y * s, s, T[k]); // a 9x8 stitched block
    text(labels, k, x0, 144, 3, T.cream);                        // the token name
    text(labels, T[k].slice(1), x0, 170, 3, T.dim);              // the hex value
  });                                                            // end of chips
  const outlines = ["ink", "panel", "line"].map((k, i) =>        // outlines so dark chips stay visible
    `<rect x="${46 + i * 160 - 5}" y="29" width="${9 * 12 + 8}" height="${8 * 12 + 8}" rx="4" fill="none" stroke="${T.dim}" stroke-opacity=".45" stroke-dasharray="4 4"/>`).join(""); // dashed frame
  save("tokens.svg", wrap(W, H, outlines + L.svg() + labels.svg(), "Colour tokens: ink, panel, line, pink, blush, cream, dim")); // write it
}                                                                // end of tokens card

// ---------- 5. divider.svg: a thin row of knitted hearts ----------
{                                                                // own scope for the divider
  const W = 1200, H = 28, L = layer(), s = 7;                    // size, layer and stitch size
  for (let y = 0; y < 4; y++) for (let x = 0; x < W / s; x++)    // four rows across the width
    L.cell(x * s, y * s, s, PATTERNS.hearts(x, y) ? T.pink : T.line); // pink hearts on dark yarn
  save("divider.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="divider">${L.svg()}</svg>`); // no card, just the stitches
}                                                                // end of divider

// ---------- 6. unwrap.svg: the receiver's closed box, wobbling ----------
{                                                                // own scope for the unwrap card
  const W = 420, H = 420, L = layer(), t1 = layer(), t2 = layer(); // size and layers
  text(t1, "FROM DIDINTLE", (W - textWidth("FROM DIDINTLE", 3)) / 2, 40, 3, T.blush); // the sender line
  text(t1, "SOMETHING FOR YOU", (W - textWidth("SOMETHING FOR YOU", 4)) / 2, 66, 4, T.cream); // the headline
  box(L, (W - 15 * 16) / 2, 120, 16);                            // the box, centred
  text(t2, "TAP TO UNWRAP", (W - textWidth("TAP TO UNWRAP", 4)) / 2, 368, 4, T.pink); // the call to action
  save("unwrap.svg", wrap(W, H, t1.svg() + L.svg(` class="wob"`) + t2.svg(` class="blink"`), "A wobbling pixel gift box: tap to unwrap")); // write it
}                                                                // end of unwrap card
