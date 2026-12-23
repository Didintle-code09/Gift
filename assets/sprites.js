// sprites.js: pixel pets, sweater patterns and palettes for the gift maker
// Every pet is a 16x16 grid drawn front-facing, sitting down
// Legend for each character in a grid:
//   .  transparent (nothing drawn)
//   o  outline (dark)
//   b  body base colour
//   l  body light colour (belly, snout)
//   e  eye
//   n  nose / inner ear (pink)
//   S  sweater area, filled by the knit pattern the sender picks

const PETS = {                                   // all pets, keyed by id
  puppy: {                                       // the puppy
    name: "Puppy",                               // label shown in the picker
    colors: { o: "#1a1012", b: "#e2b07a", l: "#f7e3c8", e: "#1a1012", n: "#ff7aa8" }, // tan puppy colours
    grid: [                                      // 16 rows of 16 characters
      "................",                        // row 0: empty space above the head
      "..oo........oo..",                        // row 1: tips of the floppy ears
      ".obbo......obbo.",                        // row 2: ears
      ".obbboooooobbbo.",                        // row 3: ears joining the top of the head
      "..obbbbbbbbbbo..",                        // row 4: head
      "..obbbbbbbbbbo..",                        // row 5: head
      "..obeebbbbeebo..",                        // row 6: eyes (top half)
      "..obeebbbbeebo..",                        // row 7: eyes (bottom half)
      "..obbbllllbbbo..",                        // row 8: snout
      "...obllnnllbo...",                        // row 9: nose
      "...oSSSSSSSSo...",                        // row 10: sweater collar
      "..oSSSSSSSSSSo..",                        // row 11: sweater body
      "..oSSSSSSSSSSo..",                        // row 12: sweater body
      "..oSSSSSSSSSSo..",                        // row 13: sweater body
      "..obboSSSSobbo..",                        // row 14: paws poking out under the sweater
      "...oo.oooo.oo..."                         // row 15: feet outline
    ]                                            // end of the puppy grid
  },                                             // end of the puppy
  kitten: {                                      // the kitten
    name: "Kitten",                              // label shown in the picker
    colors: { o: "#1a1012", b: "#f5a04a", l: "#ffe2bf", e: "#2a8a4a", n: "#ff7aa8" }, // ginger kitten colours
    grid: [                                      // 16 rows of 16 characters
      "..o..........o..",                        // row 0: ear tips
      "..oo........oo..",                        // row 1: ears
      "..obo......obo..",                        // row 2: ears
      "..obboooooobbo..",                        // row 3: ears joining the head
      "..obbbbbbbbbbo..",                        // row 4: head
      ".obbbbbbbbbbbbo.",                        // row 5: wide cheeks
      ".obbeebbbbeebbo.",                        // row 6: eyes (top half)
      ".obbeebbbbeebbo.",                        // row 7: eyes (bottom half)
      ".obbbllnnllbbbo.",                        // row 8: muzzle and nose
      "..obbllllllbbo..",                        // row 9: chin
      "...oSSSSSSSSo...",                        // row 10: sweater collar
      "..oSSSSSSSSSSo..",                        // row 11: sweater body
      "..oSSSSSSSSSSo.o",                        // row 12: sweater body, tail tip
      "..oSSSSSSSSSSoob",                        // row 13: sweater body, tail
      "..obboSSSSobbobo",                        // row 14: paws and tail curl
      "...oo.oooo.oooo."                         // row 15: feet and tail base
    ]                                            // end of the kitten grid
  },                                             // end of the kitten
  bunny: {                                       // the bunny
    name: "Bunny",                               // label shown in the picker
    colors: { o: "#1a1012", b: "#d9d2e6", l: "#ffffff", e: "#1a1012", n: "#ff9fc0" }, // lilac-grey bunny colours
    grid: [                                      // 16 rows of 16 characters
      "....oo....oo....",                        // row 0: ear tips
      "...obbo..obbo...",                        // row 1: ears
      "...onbo..onbo...",                        // row 2: pink inner ears
      "...onbo..onbo...",                        // row 3: pink inner ears
      "...obbo..obbo...",                        // row 4: ear bases
      "..oobboooobboo..",                        // row 5: top of the head
      "..obbbbbbbbbbo..",                        // row 6: head
      "..obeebbbbeebo..",                        // row 7: eyes (top half)
      "..obeebbbbeebo..",                        // row 8: eyes (bottom half)
      "...obllnnllbo...",                        // row 9: nose and cheeks
      "...oSSSSSSSSo...",                        // row 10: sweater collar
      "..oSSSSSSSSSSo..",                        // row 11: sweater body
      "..oSSSSSSSSSSo..",                        // row 12: sweater body
      "..oSSSSSSSSSSo..",                        // row 13: sweater body
      "..obboSSSSobbo..",                        // row 14: paws
      "...oo.oooo.oo..."                         // row 15: feet outline
    ]                                            // end of the bunny grid
  },                                             // end of the bunny
  capybara: {                                    // the capybara
    name: "Capybara",                            // label shown in the picker
    colors: { o: "#1a1012", b: "#a8703e", l: "#c98f58", e: "#1a1012", n: "#6b4226" }, // brown capybara colours
    grid: [                                      // 16 rows of 16 characters
      "................",                        // row 0: empty
      "................",                        // row 1: empty
      "...oo......oo...",                        // row 2: tiny ears
      "..obooooooooboo.",                        // row 3: top of the head
      "..obbbbbbbbbbbo.",                        // row 4: head
      ".obbbbbbbbbbbbo.",                        // row 5: head
      ".obbebbbbbbebbo.",                        // row 6: sleepy eyes
      ".obbbbbbbbbbbbo.",                        // row 7: face
      ".obbllllllllbbo.",                        // row 8: big snout
      ".obllnllllnllbo.",                        // row 9: nostrils
      "..oSSSSSSSSSSo..",                        // row 10: sweater collar
      ".oSSSSSSSSSSSSo.",                        // row 11: sweater body
      ".oSSSSSSSSSSSSo.",                        // row 12: sweater body
      ".oSSSSSSSSSSSSo.",                        // row 13: sweater body
      ".obboSSSSSSobbo.",                        // row 14: paws
      "..oo.oooooo.oo.."                         // row 15: feet outline
    ]                                            // end of the capybara grid
  }                                              // end of the capybara
};                                               // end of PETS

// Sweater patterns: each returns true where the accent colour goes
// x and y are stitch coordinates; the pattern repeats across any size
const PATTERNS = {                               // all knit patterns, keyed by id
  stripes:  (x, y) => y % 4 < 2,                 // two-row horizontal stripes
  zigzag:   (x, y) => Math.abs((x % 6) - 3) === y % 4, // chevron zigzag lines
  hearts:   (x, y) => {                          // a small repeating heart motif
    const h = ["0101", "1111", "0110", "0000"];  // 4x4 heart bitmap, 1 = accent stitch
    return h[y % 4][x % 4] === "1";              // look up the stitch in the bitmap
  },                                             // end of hearts
  snow:     (x, y) => {                          // snowflake dots in a diamond lattice
    const cx = x % 6, cy = y % 6;                // position inside the 6x6 tile
    return (cx === 3 && cy !== 0) || (cy === 3 && cx !== 0); // a little plus-shaped flake
  },                                             // end of snow
  checks:   (x, y) => ((x >> 1) + (y >> 1)) % 2 === 0 // 2x2 checkerboard
};                                               // end of PATTERNS

// Yarn palette the sender picks sweater colours from
const YARN = [                                   // list of yarn colours
  "#e8336b", "#ff8fb8", "#ffffff", "#1a1012",    // hot pink, soft pink, white, black
  "#c0392b", "#2e8b57", "#f2c14e", "#4a7bd1",    // christmas red, pine green, gold, blue
  "#8e5bd6", "#f07c2c"                           // purple, orange
];                                               // end of YARN

// Bouquet palettes: the flower colours the bouquet engine can use
const BOUQUETS = {                               // all bouquet palettes, keyed by id
  stargazer: { name: "Stargazer", petal: "#d6246e", edge: "#ffffff", basket: "#c96f9a" }, // the original pink lilies
  blush:     { name: "Blush",     petal: "#ff9fc0", edge: "#fff1f5", basket: "#e8b7c8" }, // soft pink
  ruby:      { name: "Ruby",      petal: "#b3122e", edge: "#ff6b81", basket: "#7a3b2e" }, // deep red roses
  sunny:     { name: "Sunny",     petal: "#f2c14e", edge: "#fff6d6", basket: "#c9a46a" }, // yellow
  lilac:     { name: "Lilac",     petal: "#9b6bd6", edge: "#efe4ff", basket: "#b9a3d6" }  // purple
};                                               // end of BOUQUETS

if (typeof module !== "undefined") module.exports = { PETS, PATTERNS, YARN, BOUQUETS }; // allow Node to load this file for tests
