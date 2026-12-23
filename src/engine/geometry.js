// geometry.js: every 3D point of the cross-stitch bouquet
// Ported from engine/Digital Bouquet.html (flowers, leaf, baby's breath, woven basket) and extended
// with 5 more containers and 5 more leaf styles. build(cfg) returns a Float32Array, 7 floats per point:
//   x, y, z, normal x, normal y, normal z, packed colour (a Uint32 sharing the same bytes)
// The packed colour is r | g<<8 | b<<16 | kind<<24, where kind 0 = matte, 1 = glossy, 2..102 = glass with alpha (kind-2)/100

// ================= OPTION LISTS (shared with the UI and the link) =================
export const BASKETS = ['woven', 'vase', 'pot', 'kraft', 'hatbox', 'bucket'];          // every container id
export const BASKET_NAMES = { woven: 'Woven basket', vase: 'Glass vase', pot: 'Ceramic pot', kraft: 'Kraft wrap', hatbox: 'Hat box', bucket: 'Tin bucket' }; // labels
export const BASKET_COLORS = {                                                       // container colours, RGB
  natural: [196, 150, 96],                                                           // natural wicker / kraft
  rose: [200, 116, 156],                                                             // dusty rose
  blush: [232, 178, 198],                                                            // soft blush
  cocoa: [128, 76, 52],                                                              // dark cocoa
  sage: [138, 170, 130],                                                             // sage green
  cream: [234, 224, 204],                                                            // cream
  sky: [140, 182, 224]                                                               // sky blue
};                                                                                   // end of BASKET_COLORS
export const LEAVES = ['classic', 'eucalyptus', 'fern', 'monstera', 'ivy', 'none'];  // every leaf style id
export const LEAF_NAMES = { classic: 'Classic', eucalyptus: 'Eucalyptus', fern: 'Fern', monstera: 'Monstera', ivy: 'Trailing ivy', none: 'No leaves' }; // labels
export const FLOWERS = ['lily', 'rose', 'tulip', 'daisy', 'sunflower'];              // every flower id
export const FLOWER_NAMES = { lily: 'Lilies', rose: 'Roses', tulip: 'Tulips', daisy: 'Daisies', sunflower: 'Sunflowers' }; // labels

// ================= SMALL HELPERS (from the engine) =================
const norm = v => { const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }; // length-1 version of a vector (sqrt is much faster than Math.hypot)
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; // cross product
const ax = (o, v, s) => { o[0] += v[0] * s; o[1] += v[1] * s; o[2] += v[2] * s; };  // add v*s onto point o
const lin = (a, s, b, t) => [a[0] * s + b[0] * t, a[1] * s + b[1] * t, a[2] * s + b[2] * t]; // a*s + b*t
function basis(A) { const t = Math.abs(A[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const U = norm(cross(A, t)); return [U, cross(A, U)]; } // two axes at right angles to A
let seed = 11;                                                                       // seed for repeatable randomness
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // repeatable random 0..1
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; // cheap noise
const mix = (a, b, t) => a + (b - a) * t;                                             // blend numbers
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));                              // keep x in [a, b]
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; // blend colours (inlined for speed)
const shade = (c, s) => [c[0] * s, c[1] * s, c[2] * s];                              // scale a colour's brightness
// Ring pools: per-point scratch arrays that get reused instead of allocated, which keeps the garbage collector quiet.
// Only for values used straight away (add() copies them); anything kept for longer uses the allocating versions above.
const ringC = Array.from({ length: 24 }, () => [0, 0, 0]); let ic = 0;               // colour scratch arrays
const ringP = Array.from({ length: 8 }, () => [0, 0, 0]); let ip = 0;                // position scratch arrays
const ringN = Array.from({ length: 8 }, () => [0, 0, 0]); let iN = 0;                // normal scratch arrays
const keepc = mixc;                                                                  // allocating blend, for colours kept across a loop
function mixr(a, b, t) {                                                             // blend colours into a pooled array
  const o = ringC[ic = (ic + 1) % 24];                                               // next scratch array
  o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; // the blend
  return o;                                                                          // short-lived result
}                                                                                    // end of mixr
function at0(C) { const o = ringP[ip = (ip + 1) % 8]; o[0] = C[0]; o[1] = C[1]; o[2] = C[2]; return o; } // a pooled copy of a start point
function nlin(a, s, b, t) {                                                          // normalised a*s + b*t into a pooled array
  const x = a[0] * s + b[0] * t, y = a[1] * s + b[1] * t, z = a[2] * s + b[2] * t;   // combine
  const l = Math.sqrt(x * x + y * y + z * z) || 1;                                   // length
  const o = ringN[iN = (iN + 1) % 8]; o[0] = x / l; o[1] = y / l; o[2] = z / l;      // normalise into scratch
  return o;                                                                          // short-lived result
}                                                                                    // end of nlin

// ================= COLOURS (from the engine) =================
export const PALETTES = {                                                            // deep / main / light per palette
  stargazer: { deep: [140, 16, 56], main: [214, 56, 126], light: [252, 238, 242] },  // pink stargazer
  blush: { deep: [196, 84, 124], main: [255, 154, 188], light: [255, 241, 246] },    // soft pink
  ruby: { deep: [92, 6, 22], main: [182, 22, 48], light: [255, 122, 140] },          // deep red
  sunny: { deep: [196, 116, 18], main: [246, 192, 58], light: [255, 246, 212] },     // yellow
  lilac: { deep: [78, 40, 138], main: [156, 106, 214], light: [241, 229, 255] },     // purple
  white: { deep: [196, 190, 176], main: [244, 240, 232], light: [255, 255, 255] }    // white
};                                                                                   // end of PALETTES
export const PALETTE_DOTS = { stargazer: '#d6387e', blush: '#ff9abc', ruby: '#b61630', sunny: '#f6c03a', lilac: '#9c6ad6', white: '#f4f0e8' }; // swatch colours
let PAL = PALETTES.stargazer;                                                        // palette the petals use right now

// ================= THE POINT BUFFER =================
const STRIDE = 7;                                                                    // floats per point
let buf = new Float32Array(STRIDE * 220000);                                         // reusable build buffer (grows if needed)
let u32 = new Uint32Array(buf.buffer);                                               // the same bytes, seen as whole colours
let n = 0;                                                                           // how many points are in the buffer
function grow() {                                                                    // double the buffer when it fills up
  const next = new Float32Array(buf.length * 2);                                     // twice as big
  next.set(buf);                                                                     // copy what we have
  buf = next; u32 = new Uint32Array(buf.buffer);                                     // switch to the new buffer
}                                                                                    // end of grow
const byte = v => (v < 0 ? 0 : v > 255 ? 255 : v | 0);                               // clamp to a 0..255 integer
function add(p, nr, r, g, b, kind = 0) {                                             // add one point (with the engine's fabric wobble)
  if ((n + 1) * STRIDE > buf.length) grow();                                         // make room
  let hh = Math.imul((p[0] * 4096) | 0, 73856093) ^ Math.imul((p[1] * 4096) | 0, 19349663) ^ Math.imul((p[2] * 4096) | 0, 83492791); // integer hash of the position
  hh = Math.imul(hh ^ (hh >>> 13), 1274126177);                                      // mix the bits
  const w = 0.93 + 0.14 * ((hh >>> 0) / 4294967296);                                 // repeatable thread-colour wobble (no Math.sin: faster)
  const o = n * STRIDE;                                                              // where this point starts
  buf[o] = p[0]; buf[o + 1] = p[1]; buf[o + 2] = p[2];                               // position
  buf[o + 3] = nr[0]; buf[o + 4] = nr[1]; buf[o + 5] = nr[2];                        // normal
  u32[o + 6] = byte(r * w) | (byte(g * w) << 8) | (byte(b * w) << 16) | (kind << 24); // packed colour + kind
  n++;                                                                               // one more point
}                                                                                    // end of add
const addc = (p, nr, c, kind = 0) => add(p, nr, c[0], c[1], c[2], kind);            // add a point from a colour array

// ================= FLOWERS (ported as-is from the engine) =================
function lily(C, A, sc) {                                                            // a lily: 6 curling petals + stamens
  const [U, V] = basis(A);                                                           // axes around the flower
  const L = 0.62 * sc;                                                               // petal length
  const twist = rnd() * 6.28;                                                        // random twist
  for (let k = 0; k < 6; k++) {                                                      // six petals
    const th = twist + k * Math.PI / 3;                                              // petal angle
    const e = lin(U, Math.cos(th), V, Math.sin(th));                                 // out along the petal
    const T = lin(U, -Math.sin(th), V, Math.cos(th));                                // across the petal
    for (let i = 0; i <= 52; i++) {                                                  // base to tip
      const u = i / 52;                                                              // 0 base, 1 tip
      const a = 0.5 + 1.3 * u * u;                                                   // opens and curls back
      const ca = Math.cos(a), sa = Math.sin(a);                                      // bend cos/sin
      const w = 0.17 * sc * Math.sin(Math.PI * Math.pow(u, 0.75));                   // width profile
      for (let j = -10; j <= 10; j++) {                                              // across the petal
        const v = j / 10;                                                            // -1..1
        const p = at0(C);                                                // start at the centre
        ax(p, A, L * u * ca * 0.9 + 0.04 * sc * v * v + 0.012 * sc * Math.sin(u * 30) * v * v); // along the axis, cupped, wavy
        ax(p, e, L * u * sa);                                                        // outwards
        ax(p, T, v * w);                                                             // sideways
        const nr = nlin(A, sa, e, -ca);                                         // surface direction
        const edge = Math.abs(v);                                                    // 0 middle, 1 edge
        const f = clamp((1 - Math.pow(edge, 1.6)) * clamp((u - 0.06) / 0.35, 0, 1), 0, 1); // colour strength
        let c = mixr(PAL.light, PAL.main, f);                                        // pale edge into palette colour
        if (edge < 0.08 && u > 0.1) c = mixr(c, PAL.deep, 0.35);                     // darker groove
        if (u < 0.12) c = mixr([205, 228, 178], c, u / 0.12);                        // greenish throat
        if (u > 0.15 && u < 0.62 && edge < 0.7 && hash(i * 3.1 + k * 17 + C[0] * 9, j * 7.3 + C[2] * 5) < 0.06) c = PAL.deep; // freckles
        addc(p, nr, c);                                                              // save the point
      }                                                                              // end across
    }                                                                                // end along
  }                                                                                  // end petals
  for (let s = 0; s < 6; s++) {                                                      // six stamens
    const th = twist + 0.5 + s * Math.PI / 3;                                        // stamen angle
    const d = norm(lin(A, 1, lin(U, Math.cos(th), V, Math.sin(th)), 0.38));          // leans outwards
    for (let t = 0; t <= 26; t++) { const p = at0(C); ax(p, d, 0.46 * sc * t / 26); add(p, d, 190, 215, 150); } // pale green stalk
    for (let q = 0; q < 30; q++) { const p = at0(C); ax(p, d, 0.46 * sc + (rnd() - 0.5) * 0.04 * sc); ax(p, U, (rnd() - 0.5) * 0.05 * sc); ax(p, V, (rnd() - 0.5) * 0.05 * sc); add(p, d, 176, 78, 34); } // pollen tip
  }                                                                                  // end stamens
}                                                                                    // end of lily

function rose(C, A, sc) {                                                            // a rose: petals spiralling around the centre
  const [U, V] = basis(A);                                                           // axes around the rose
  for (let k = 0; k < 16; k++) {                                                     // 16 petals, inside out
    const r0 = (0.04 + 0.014 * k) * sc;                                              // petal distance from centre
    const hgt = (0.17 + 0.004 * k) * sc;                                             // petal height
    const phi0 = k * 2.4;                                                            // golden-angle spiral
    const span = 1.25 + 0.05 * k;                                                    // how far each petal wraps
    const steps = 16 + 2 * k;                                                        // more points on bigger petals
    for (let i = 0; i <= steps; i++) {                                               // around the petal
      const s = i / steps;                                                           // 0..1 around
      const ph = phi0 + span * s;                                                    // the angle
      const dir = lin(U, Math.cos(ph), V, Math.sin(ph));                             // outwards
      for (let j = 0; j <= 14; j++) {                                                // up the petal
        const h = j / 14;                                                            // 0 bottom, 1 rim
        const rr = r0 * (1 + (0.1 + k * 0.025) * h * h) * (0.88 + 0.12 * Math.sin(Math.PI * s)) + (k > 9 ? 0.015 * sc * Math.pow(h, 4) : 0); // flare + rolled rim
        const top = h * hgt * (0.72 + 0.28 * Math.sin(Math.PI * s));                 // edge rises in the middle
        const p = at0(C);                                                // start at the centre
        ax(p, A, top - 0.06 * sc);                                                   // lift
        ax(p, dir, rr);                                                              // push out
        const nr = nlin(dir, 1, A, 0.3 * h);                                    // faces out, tilts up
        const lift = h * 0.8 + (k / 16) * 0.2;                                       // colour position
        let c = lift < 0.6 ? mixr(PAL.deep, PAL.main, lift / 0.6) : mixr(PAL.main, PAL.light, (lift - 0.6) * 0.9); // deep → main → light
        c = mixr(PAL.deep, c, (0.55 + 0.45 * Math.sqrt(Math.sin(Math.PI * s))) * (k % 2 ? 0.9 : 1)); // overlap shading
        addc(p, nr, c);                                                              // save
      }                                                                              // end up
    }                                                                                // end around
  }                                                                                  // end petals
  for (let k = 0; k < 5; k++) {                                                      // five green sepals
    const th = k * 1.2566 + 0.3;                                                     // sepal angle
    const e = lin(U, Math.cos(th), V, Math.sin(th));                                 // its direction
    for (let i = 0; i <= 12; i++) { const u = i / 12; const p = at0(C); ax(p, A, -0.07 * sc - 0.05 * sc * u * u); ax(p, e, 0.06 * sc + 0.2 * sc * u); add(p, A, 60, 120, 60); } // walk along it
  }                                                                                  // end sepals
}                                                                                    // end of rose

function tulip(C, A, sc) {                                                           // a tulip: six petals forming a cup
  const [U, V] = basis(A);                                                           // axes
  const twist = rnd() * 6.28;                                                        // random twist
  for (let k = 0; k < 6; k++) {                                                      // three outer + three inner petals
    const inner = k % 2 === 1;                                                       // inner petal?
    const th = twist + k * Math.PI / 3;                                              // centre angle
    for (let i = 0; i <= 30; i++) {                                                  // up the petal
      const u = i / 30;                                                              // 0 base, 1 tip
      for (let j = -12; j <= 12; j++) {                                              // across
        const v = j / 12;                                                            // -1..1
        const ang = th + v * 0.66 * (1 - 0.45 * Math.pow(u, 2.2));                   // narrows to a soft point
        const dir = lin(U, Math.cos(ang), V, Math.sin(ang));                         // outwards
        const r = sc * (0.03 + 0.15 * Math.sin(Math.PI * (0.1 + 0.8 * u))) * (inner ? 0.9 : 1); // bulb shape
        const h = 0.42 * sc * u + 0.05 * sc * (1 - v * v) * Math.pow(u, 3);          // height with a tip
        const p = at0(C);                                                // base
        ax(p, A, h - 0.12 * sc);                                                     // up
        ax(p, dir, r);                                                               // out
        const nr = nlin(dir, 1, A, -0.45 * Math.cos(Math.PI * (0.1 + 0.8 * u))); // tilts with the bulb
        let c = mixr(PAL.deep, PAL.main, clamp(u * 1.8, 0, 1));                      // deep base, palette above
        if (u > 0.78) c = mixr(c, PAL.light, (u - 0.78) * 1.6);                      // pale tip
        if (Math.abs(Math.sin(v * 9)) < 0.12) c = mixr(c, PAL.deep, 0.15);           // faint streaks
        addc(p, nr, c);                                                              // save
      }                                                                              // end across
    }                                                                                // end up
  }                                                                                  // end petals
  for (let m = 0; m < 260; m++) {                                                    // fill the inside of the cup
    const rr = 0.13 * sc * Math.sqrt(m / 260), an = m * 2.39996;                     // spiral radius and angle
    const p = at0(C);                                                    // centre
    ax(p, A, 0.06 * sc); ax(p, lin(U, Math.cos(an), V, Math.sin(an)), rr);           // inner disc
    addc(p, A, mixr(PAL.deep, [40, 30, 20], 0.4));                                   // dark inner colour
  }                                                                                  // end fill
}                                                                                    // end of tulip

function daisy(C, A, sc, sun) {                                                      // daisy / sunflower: rays around a domed centre
  const [U, V] = basis(A);                                                           // axes
  const N = sun ? 30 : 22, R = (sun ? 0.16 : 0.08) * sc, L = (sun ? 0.3 : 0.27) * sc; // petal count, disc radius, petal length
  const twist = rnd() * 6.28;                                                        // random twist
  for (let k = 0; k < N; k++) {                                                      // ray petals
    const th = twist + k * 6.2832 / N + (sun && k % 2 ? 0.1 : 0);                    // angle (sunflowers get a back row)
    const e = lin(U, Math.cos(th), V, Math.sin(th));                                 // outwards
    const T = lin(U, -Math.sin(th), V, Math.cos(th));                                // across
    for (let i = 0; i <= 18; i++) {                                                  // along the petal
      const u = i / 18;                                                              // 0..1
      const w = (sun ? 0.05 : 0.034) * sc * Math.sin(Math.PI * Math.pow(u, 0.6));    // rounded width
      for (let j = -4; j <= 4; j++) {                                                // across
        const v = j / 4;                                                             // -1..1
        const p = at0(C);                                                // centre
        ax(p, e, R * 0.9 + L * u);                                                   // out from the disc
        ax(p, A, -0.07 * sc * u * u - (sun && k % 2 ? 0.015 * sc : 0));              // droop
        ax(p, T, v * w);                                                             // across
        let c = sun ? mixr([170, 100, 12], [252, 206, 52], clamp(u * 1.6, 0, 1)) : mixr([236, 230, 200], [255, 255, 252], clamp(u * 2, 0, 1)); // petal colour
        c = mixr([120, 80, 30], c, (k % 2 ? 0.82 : 1) * (1 - 0.25 * v * v));        // separate the petals
        addc(p, nlin(A, 1, e, 0.15 * u), c);                                    // save
      }                                                                              // end across
    }                                                                                // end along
  }                                                                                  // end rays
  const S = sun ? 1100 : 340;                                                        // seeds in the disc
  for (let m = 0; m < S; m++) {                                                      // golden-spiral seeds
    const rr = R * Math.sqrt(m / S);                                                 // radius
    const a = m * 2.39996;                                                           // angle
    const dir = lin(U, Math.cos(a), V, Math.sin(a));                                 // outwards
    const h = 0.04 * sc * (1 - (rr / R) * (rr / R));                                 // dome height
    const p = at0(C);                                                    // centre
    ax(p, A, h); ax(p, dir, rr);                                                     // up and out
    const c = sun ? (m % 3 ? [70, 40, 18] : [110, 66, 26]) : (m % 4 ? [238, 168, 28] : [205, 128, 18]); // brown or gold
    addc(p, nlin(A, 1, dir, rr / R * 0.6), c);                                  // save
  }                                                                                  // end seeds
}                                                                                    // end of daisy

// flower makers by name, with a size factor (from the engine)
const MAKERS = {                                                                     // name → maker
  lily: { make: (C, A, s) => lily(C, A, s), size: 1 },                               // lily
  rose: { make: (C, A, s) => rose(C, A, s), size: 1.05 },                            // rose
  tulip: { make: (C, A, s) => tulip(C, A, s), size: 1.45 },                          // tulip
  daisy: { make: (C, A, s) => daisy(C, A, s, false), size: 1 },                      // daisy
  sunflower: { make: (C, A, s) => daisy(C, A, s, true), size: 0.95 }                 // sunflower
};                                                                                   // end of MAKERS

function babysBreath(DOME) {                                                         // tiny white filler blossoms (from the engine)
  for (let c = 0; c < 70; c++) {                                                     // clusters around the dome
    const yv = 0.15 + rnd() * 0.85, th = rnd() * 6.2832, rv = Math.sqrt(1 - yv * yv); // a direction on the upper dome
    const base = lin(DOME, 1, [Math.cos(th) * rv, yv, Math.sin(th) * rv], 1.0 + rnd() * 0.14); // cluster centre
    for (let b = 0; b < 7; b++) {                                                    // blossoms per cluster
      const q = [base[0] + (rnd() - 0.5) * 0.12, base[1] + (rnd() - 0.5) * 0.12, base[2] + (rnd() - 0.5) * 0.12]; // blossom position
      for (let k = 0; k < 6; k++) add([q[0] + (rnd() - 0.5) * 0.02, q[1] + (rnd() - 0.5) * 0.02, q[2] + (rnd() - 0.5) * 0.02], [0, 1, 0], 250, 248, 240); // a tiny puff
    }                                                                                // end blossoms
  }                                                                                  // end clusters
}                                                                                    // end of babysBreath

// ================= CONTAINERS =================
// Every container sits with its rim near y = 0 and its foot near y = -1.5, so the flower dome always fits on top.
// profile(y) gives the outside radius at height y (used to wrap trailing ivy around it).

function lathe(steps, rows, y0, y1, radius, colorAt, kind = 0, kindAt = null) {      // sweep a profile around the vertical axis
  for (let i = 0; i < steps; i++) {                                                  // around
    const ph = i / steps * Math.PI * 2;                                              // angle
    const cx = Math.cos(ph), sz = Math.sin(ph);                                      // direction
    for (let j = 0; j <= rows; j++) {                                                // bottom to top
      const t = j / rows;                                                            // 0..1
      const y = mix(y0, y1, t);                                                      // height
      const r = radius(t, ph);                                                       // radius here
      const dr = (radius(Math.min(1, t + 0.01), ph) - radius(Math.max(0, t - 0.01), ph)) / (0.02 * (y1 - y0) || 1); // slope dr/dy
      const nr = norm([cx, -dr, sz]);                                                // outward normal tilted by the slope
      addc([cx * r, y, sz * r], nr, colorAt(t, ph), kindAt ? kindAt(t, ph) : kind);  // save the point
    }                                                                                // end rows
  }                                                                                  // end around
}                                                                                    // end of lathe

function ring(R, y, tube, steps, col, kind = 0, stripes = 0) {                       // a rolled tube rim around the top
  for (let i = 0; i < steps; i++) {                                                  // around the rim
    const ph = i / steps * Math.PI * 2;                                              // angle
    for (let j = 0; j < 14; j++) {                                                   // around the tube
      const q = j / 14 * Math.PI * 2;                                                // tube angle
      const o = [Math.cos(ph), 0, Math.sin(ph)];                                     // outward
      const nr = [o[0] * Math.cos(q), Math.sin(q), o[2] * Math.cos(q)];              // tube surface direction
      const p = [o[0] * R + nr[0] * tube, y + nr[1] * tube, o[2] * R + nr[2] * tube]; // point on the tube
      const st = stripes ? (Math.sin(ph * stripes + q * 2) > 0 ? 1.16 : 0.96) : 1;   // twisted rope stripes (optional)
      addc(p, nr, shade(col, st), kind);                                             // save
    }                                                                                // end tube
  }                                                                                  // end rim
}                                                                                    // end of ring

function disc(R, y, count, colorAt, kind = 0, rInner = 0) {                          // a flat disc (or annulus) facing up
  for (let m = 0; m < count; m++) {                                                  // golden-spiral samples
    const f = m / count;                                                             // 0..1 through the spiral
    const rr = Math.sqrt(mix(rInner * rInner / (R * R), 1, f)) * R;                  // even spread between rInner and R
    const a = m * 2.39996;                                                           // spiral angle
    addc([Math.cos(a) * rr, y, Math.sin(a) * rr], [0, 1, 0], colorAt(rr / R, a, m), kind); // save
  }                                                                                  // end samples
}                                                                                    // end of disc

function moss(R, y) {                                                                // green floral moss so open tops never look hollow
  disc(R, y, 7200, (f, a, m) => {                                                    // dense disc
    const h = hash(m * 0.37, f * 13);                                                // per-tuft noise
    return h < 0.18 ? [84, 130, 58] : h < 0.6 ? [52, 92, 42] : [36, 66, 32];        // three greens
  });                                                                                // end of colours
}                                                                                    // end of moss

const CONTAINERS = {                                                                 // every container's shape and attachment points
  woven: {                                                                           // the engine's original woven basket
    rimR: 1.24, leafR: 0.95, leafY: 0.1, dome: 0.28, foot: -1.55,                    // rim radius, leaf ring, dome height, foot
    profile: y => 0.52 + 0.72 * Math.pow(clamp((y + 1.55) / 1.55, 0, 1), 0.75),      // radius at height y
    make(col) {                                                                      // ported from the engine's basket()
      for (let i = 0; i < 260; i++) {                                                // around
        const ph = i / 260 * Math.PI * 2;                                            // angle
        for (let j = 0; j <= 80; j++) {                                              // bottom to rim
          const t = j / 80;                                                          // 0..1
          const r = 0.52 + 0.72 * Math.pow(t, 0.75);                                 // widens towards the top
          const y = -1.55 + 1.55 * t;                                                // height
          const p = [Math.cos(ph) * r, y, Math.sin(ph) * r];                         // point
          const nr = norm([Math.cos(ph), -0.35, Math.sin(ph)]);                      // outward, slightly down
          const row = Math.floor(t * 15);                                            // woven row
          const s = Math.sin(ph * 30 + row * Math.PI);                               // over-under weave
          const w = 0.8 + 0.2 * Math.sign(s) * Math.min(1, Math.abs(s) * 3);         // brighter on top strands
          const gap = (t * 15) % 1 < 0.12 ? 0.7 : 1;                                 // dark gap between rows
          add(p, nr, col[0] * w * gap, col[1] * w * gap, col[2] * w * gap);          // save
        }                                                                            // end rows
      }                                                                              // end around
      ring(1.24, 0.02, 0.07, 280, col, 0, 60);                                       // thick rolled rope rim
      moss(1.18, -0.04);                                                             // moss inside
    }                                                                                // end of make
  },                                                                                 // end of woven
  vase: {                                                                            // glass vase with water
    rimR: 0.86, leafR: 0.6, leafY: 0.16, dome: 0.4, foot: -1.55,                     // narrower rim, dome lifted
    profile: y => { const t = clamp((y + 1.55) / 1.55, 0, 1); return 0.55 + 0.35 * Math.sin(Math.PI * (0.15 + 0.7 * t)) + 0.15 * Math.pow(t, 6); }, // bulging profile
    make(col, ctx) {                                                                 // glass, water, stems
      const tint = keepc([176, 218, 242], col, 0.22);                                 // light blue tint, nudged by the chosen colour
      const water = -0.62;                                                           // the water line height
      const prof = t => 0.55 + 0.35 * Math.sin(Math.PI * (0.15 + 0.7 * t)) + 0.15 * Math.pow(t, 6); // radius for 0..1
      lathe(240, 72, -1.55, 0, t => prof(t),                                         // the glass wall
        t => (mix(-1.55, 0, t) < water ? mixr(tint, [96, 186, 204], 0.45) : tint), 0, // bluer below the water line
        t => (mix(-1.55, 0, t) < water ? 2 + 40 : 2 + 12));                          // more opaque under water, clear above
      const tw = (water + 1.55) / 1.55;                                              // water line as 0..1
      for (let i = 0; i < 300; i++) {                                                // the visible water line
        const ph = i / 300 * Math.PI * 2;                                            // angle
        for (let j = 0; j < 3; j++) {                                                // a thin band
          const r = prof(tw) + 0.004;                                                // just outside the glass
          addc([Math.cos(ph) * r, water + j * 0.012, Math.sin(ph) * r], [Math.cos(ph), 0.3, Math.sin(ph)], [214, 248, 255], 1); // bright glossy line
        }                                                                            // end band
      }                                                                              // end water line
      disc(prof(tw) * 0.98, water, 2600, () => [120, 204, 222], 2 + 34);             // the water surface, see-through
      disc(prof(0) * 0.98, -1.53, 1500, () => mixr(tint, [255, 255, 255], 0.3), 2 + 50); // thick glass base
      ring(prof(1), 0, 0.035, 260, [226, 244, 252], 1);                              // the polished glass lip
      if (ctx.stems) {                                                               // stems only once there is something to hold up
        for (let s = 0; s < 14; s++) {                                               // fourteen stems
          const a = s * 2.39996, top = 0.22 + 0.18 * hash(s, 3);                     // angle and how far up the top sits
          const r0 = 0.12 + 0.18 * hash(s, 7), r1 = 0.08 + 0.34 * hash(s, 11);        // spread at the top and at the bottom
          for (let j = 0; j <= 90; j++) {                                            // down the stem
            const t = j / 90, y = mix(top, -1.48, t), rr = mix(r0, r1, t);            // height and spread
            const c = y < water ? [64, 128, 92] : [74, 136, 58];                     // bluer under the water
            for (let q = 0; q < 4; q++) {                                            // a little thickness
              const o = q * 1.5708;                                                  // around the stem
              addc([Math.cos(a) * rr + Math.cos(o) * 0.012, y, Math.sin(a) * rr + Math.sin(o) * 0.012], [Math.cos(o), 0, Math.sin(o)], c); // save
            }                                                                        // end thickness
          }                                                                          // end stem
        }                                                                            // end stems
      }                                                                              // end if stems
    }                                                                                // end of make
  },                                                                                 // end of vase
  pot: {                                                                             // smooth glossy ceramic pot
    rimR: 1.13, leafR: 0.85, leafY: 0.12, dome: 0.32, foot: -1.5,                    // rim and attachments
    profile: y => (y > -0.28 ? 1.13 : 0.66 + 0.4 * clamp((y + 1.5) / 1.22, 0, 1)),   // tapered body, straight rim band
    make(col) {                                                                      // glaze shading and a thick rim
      lathe(230, 70, -1.5, -0.28, t => 0.66 + 0.4 * t, t => shade(col, 0.72 + 0.28 * t), 1); // the tapered body, darker at the foot
      lathe(260, 22, -0.28, 0.04, () => 1.13, () => shade(mixr(col, [255, 255, 255], 0.12), 1), 1); // the rim band, a touch lighter
      for (let i = 0; i < 260; i++) {                                                // the lip under the rim band
        const ph = i / 260 * Math.PI * 2;                                            // angle
        for (let j = 0; j <= 4; j++) { const r = mix(1.06, 1.13, j / 4); addc([Math.cos(ph) * r, -0.28, Math.sin(ph) * r], [0, -1, 0], shade(col, 0.5), 1); } // dark underside
      }                                                                              // end lip
      disc(1.13, 0.04, 2400, () => mixr(col, [255, 255, 255], 0.2), 1, 0.98);        // flat top of the rim
      moss(1.0, 0.0);                                                                // moss inside
    }                                                                                // end of make
  },                                                                                 // end of pot
  kraft: {                                                                           // brown kraft paper cone with a ribbon
    rimR: 1.3, leafR: 0.95, leafY: 0.22, dome: 0.4, foot: -1.8,                      // paper rises higher around the flowers
    profile: y => { const t = clamp((y + 1.8) / 2.2, 0, 1); return 0.08 + 1.32 * Math.pow(t, 1.15); }, // a cone
    make(col) {                                                                      // paper, tissue, ribbon, bow
      const paper = [196, 152, 102];                                                 // kraft brown
      const R = t => 0.08 + 1.32 * Math.pow(t, 1.15);                                // cone radius for 0..1
      for (let i = 0; i < 320; i++) {                                                // around
        const ph = i / 320 * Math.PI * 2;                                            // angle
        const topT = 1 - 0.09 * Math.abs(Math.sin(ph * 2.5));                        // the jagged, folded top edge
        for (let j = 0; j <= 92; j++) {                                              // bottom to top
          const t = j / 92;                                                          // 0..1
          if (t > topT) break;                                                       // stop at the folded edge
          const fold = Math.sin(ph * 9 + t * 2);                                     // big soft folds
          const r = R(t) * (1 + 0.045 * fold);                                       // folds push the paper in and out
          const y = -1.8 + 2.2 * t;                                                  // height
          const fibre = 0.94 + 0.1 * hash(Math.floor(ph * 70), Math.floor(t * 40)); // paper fibre speckle
          addc([Math.cos(ph) * r, y, Math.sin(ph) * r], norm([Math.cos(ph), -0.55, Math.sin(ph)]), shade(paper, (0.84 + 0.16 * fold) * fibre)); // save
        }                                                                            // end rows
      }                                                                              // end around
      for (let i = 0; i < 300; i++) {                                                // cream tissue paper peeking above the kraft
        const ph = i / 300 * Math.PI * 2;                                            // angle
        const tip = 1.07 - 0.07 * Math.abs(Math.cos(ph * 3.5));                      // scalloped tissue points
        for (let j = 0; j <= 20; j++) {                                              // the top part only
          const t = mix(0.82, tip, j / 20);                                          // from inside the cone to the scallop tip
          const r = R(Math.min(t, 1)) * 0.95;                                        // just inside the kraft
          addc([Math.cos(ph) * r, -1.8 + 2.2 * t, Math.sin(ph) * r], norm([Math.cos(ph), -0.4, Math.sin(ph)]), [242, 230, 216]); // save
        }                                                                            // end rows
      }                                                                              // end tissue
      const bandT = 0.36, br = R(bandT) + 0.03;                                      // ribbon height and radius
      for (let i = 0; i < 200; i++) {                                                // the ribbon band
        const ph = i / 200 * Math.PI * 2;                                            // angle
        for (let j = 0; j <= 14; j++) {                                              // ribbon width
          const y = -1.8 + 2.2 * bandT - 0.1 + j * 0.014;                            // height across the band
          addc([Math.cos(ph) * br, y, Math.sin(ph) * br], [Math.cos(ph), 0, Math.sin(ph)], shade(col, j === 0 || j === 14 ? 0.8 : 1), 1); // glossy ribbon
        }                                                                            // end width
      }                                                                              // end band
      const K = [0, -1.8 + 2.2 * bandT, br + 0.04];                                  // the knot, at the front
      for (let side = -1; side <= 1; side += 2) {                                    // two bow loops
        for (let a = 0; a < 90; a++) {                                               // around the loop
          const ang = a / 90 * Math.PI * 2;                                          // loop angle
          for (let w = 0; w < 5; w++) {                                              // ribbon width
            const p = [K[0] + side * (0.14 + 0.13 * Math.cos(ang)), K[1] + 0.09 * Math.sin(ang), K[2] + 0.03 + (w - 2) * 0.012]; // loop point
            addc(p, [0, 0, 1], shade(col, 0.85 + 0.25 * Math.sin(ang)), 1);           // glossy, shaded round the loop
          }                                                                          // end width
        }                                                                            // end loop
        for (let s = 0; s <= 30; s++) {                                              // a tail hanging down
          const u = s / 30;                                                          // 0..1 down the tail
          for (let w = -2; w <= 2; w++) addc([K[0] + side * (0.04 + 0.1 * u) + w * 0.01, K[1] - 0.04 - 0.2 * u, K[2] + 0.05 - 0.02 * u], [0, 0, 1], shade(col, 0.9), 1); // a short strip that stays on the paper
        }                                                                            // end tail
      }                                                                              // end loops
      for (let m = 0; m < 160; m++) { const a = m * 2.39996, rr = 0.05 * Math.sqrt(m / 160); addc([K[0] + Math.cos(a) * rr, K[1] + Math.sin(a) * rr, K[2] + 0.06], [0, 0, 1], shade(col, 0.75), 1); } // the knot
      moss(1.1, 0.08);                                                               // greenery inside
    }                                                                                // end of make
  },                                                                                 // end of kraft
  hatbox: {                                                                          // round hat box with a lid edge
    rimR: 1.19, leafR: 0.9, leafY: 0.12, dome: 0.3, foot: -1.35,                     // rim and attachments
    profile: y => (y > -0.22 ? 1.19 : 1.12),                                         // straight sides, lid band sticks out
    make(col) {                                                                      // body, ribbon band, lid edge
      const lid = keepc(col, [255, 255, 255], 0.16);                                  // the lid is a shade lighter
      lathe(270, 64, -1.35, -0.22, () => 1.12, (t, ph) => {                          // the body
        if (t > 0.42 && t < 0.52) return [246, 238, 228];                            // a cream ribbon band around the middle
        return shade(col, 0.86 + 0.08 * Math.sign(Math.sin(ph * 40)));               // fine vertical pinstripes
      });                                                                            // end body
      lathe(280, 16, -0.22, 0.06, () => 1.19, t => (t < 0.14 ? shade(lid, 0.62) : lid)); // the lid band, dark edge line at its bottom
      for (let i = 0; i < 280; i++) {                                                // underside of the lid band
        const ph = i / 280 * Math.PI * 2;                                            // angle
        for (let j = 0; j <= 4; j++) { const r = mix(1.12, 1.19, j / 4); addc([Math.cos(ph) * r, -0.22, Math.sin(ph) * r], [0, -1, 0], shade(col, 0.45)); } // shadowed ledge
      }                                                                              // end underside
      disc(1.19, 0.06, 2600, () => shade(lid, 1.08), 0, 1.04);                       // the lid edge seen from above
      moss(1.05, 0.02);                                                              // moss inside
    }                                                                                // end of make
  },                                                                                 // end of hatbox
  bucket: {                                                                          // tin bucket with ridges
    rimR: 1.2, leafR: 0.9, leafY: 0.1, dome: 0.28, foot: -1.4,                       // rim and attachments
    profile: y => 0.8 + 0.36 * clamp((y + 1.4) / 1.4, 0, 1),                         // tapers towards the foot
    make(col) {                                                                      // brushed metal, ridges, rolled rim, ears
      const metal = keepc([178, 186, 194], col, 0.24);                                // tin, tinted by the chosen colour
      const ridge = t => Math.exp(-Math.pow((t - 0.22) / 0.025, 2)) + Math.exp(-Math.pow((t - 0.52) / 0.025, 2)) + Math.exp(-Math.pow((t - 0.82) / 0.025, 2)); // three ridges
      lathe(270, 84, -1.4, 0, t => 0.8 + 0.36 * t + 0.035 * ridge(t),                // ridged wall
        (t, ph) => shade(metal, (0.86 + 0.3 * ridge(t)) * (0.92 + 0.12 * hash(Math.floor(ph * 90), 1))), 1); // ridge highlights + brushed streaks
      ring(1.18, 0.0, 0.05, 280, shade(metal, 1.12), 1);                             // rolled rim
      for (let side = -1; side <= 1; side += 2) {                                    // two handle ears
        for (let m = 0; m < 260; m++) {                                              // a small riveted plate
          const a = m * 2.39996, rr = 0.09 * Math.sqrt(m / 260);                     // spiral sample
          const ph = side > 0 ? 0 : Math.PI, o = [Math.cos(ph), 0, Math.sin(ph)];    // the side it sits on
          const T = [-o[2], 0, o[0]];                                                // tangent along the wall
          const p = lin(o, 1.17, T, Math.cos(a) * rr);                               // across the plate
          p[1] = -0.16 + Math.sin(a) * rr;                                           // up the plate
          addc(p, o, rr < 0.025 ? [235, 238, 240] : shade(metal, 0.8), 1);           // shiny rivet in the middle
        }                                                                            // end plate
      }                                                                              // end ears
      moss(1.12, -0.03);                                                             // moss inside
    }                                                                                // end of make
  }                                                                                  // end of bucket
};                                                                                   // end of CONTAINERS

// ================= LEAVES =================
function classicLeaf(C, D, up, sc) {                                                 // the engine's leaf
  const S = norm(cross(D, up));                                                      // across the leaf
  const N = norm(cross(S, D));                                                       // leaf face
  for (let i = 0; i <= 34; i++) {                                                    // along
    const u = i / 34;                                                                // 0 stem, 1 tip
    const w = 0.13 * sc * Math.sin(Math.PI * Math.pow(u, 0.8));                      // pointed both ends
    for (let j = -7; j <= 7; j++) {                                                  // across
      const v = j / 7;                                                               // -1..1
      const p = at0(C);                                                  // stem
      ax(p, D, 0.55 * sc * u);                                                       // along, drooping
      ax(p, N, -0.18 * sc * u * u + 0.03 * sc * v * v);                              // droop + cup
      ax(p, S, v * w);                                                               // across
      const vein = Math.abs(v) < 0.12 || Math.abs(Math.sin(u * 22 - Math.abs(v) * 4)) < 0.1 ? 0.78 : 1; // veins
      add(p, N, 52 * vein, mix(150, 112, u) * vein, 64 * vein);                      // green
    }                                                                                // end across
  }                                                                                  // end along
}                                                                                    // end of classicLeaf

function classic(K) {                                                                // nine leaves around the rim (from the engine)
  for (let i = 0; i < 9; i++) {                                                      // around
    const th = i / 9 * Math.PI * 2 + 0.3;                                            // angle
    const D = norm([Math.cos(th), 0.25, Math.sin(th)]);                              // outwards, slightly up
    classicLeaf([Math.cos(th) * K.leafR, K.leafY, Math.sin(th) * K.leafR], D, [0, 1, 0], 1); // one leaf
  }                                                                                  // end around
}                                                                                    // end of classic

function eucalyptus(K) {                                                             // round silver-green coins on stems
  for (let s = 0; s < 11; s++) {                                                     // eleven stems
    const th = s / 11 * Math.PI * 2 + 0.15;                                          // angle around the rim
    const out = [Math.cos(th), 0, Math.sin(th)];                                     // outwards
    const base = [out[0] * K.leafR, K.leafY, out[2] * K.leafR];                      // where it starts
    const L = 0.8 + 0.3 * rnd(), lift = 0.55 + 0.35 * rnd();                         // length and how upright
    const at = u => [base[0] + out[0] * L * u, base[1] + lift * L * u - 0.35 * u * u, base[2] + out[2] * L * u]; // the arching stem
    for (let i = 0; i <= 60; i++) addc(at(i / 60), [0, 1, 0], [128, 118, 100]);      // the thin woody stem
    const S = [-out[2], 0, out[0]];                                                  // sideways
    let side = 1;                                                                    // coins alternate sides
    for (let u = 0.12; u <= 1.0; u += 0.1) {                                         // coins along the stem
      const c0 = at(u);                                                              // stem point
      const rr = 0.085 - 0.035 * u;                                                  // bigger coins near the base
      const C = lin(c0, 1, S, side * rr * 0.95);                                     // coin centre beside the stem
      const N = norm(lin(lin(out, 0.6, [0, 1, 0], 0.8), 1, S, side * 0.3 * hash(s, u * 10))); // coin face, a little tilted
      const [U, V] = basis(N);                                                       // axes on the coin
      for (let m = 0; m < 110; m++) {                                                // the coin disc
        const a = m * 2.39996, f = Math.sqrt(m / 110);                               // spiral sample
        const p = lin(lin(C, 1, U, Math.cos(a) * f * rr), 1, V, Math.sin(a) * f * rr); // point on the disc
        addc(p, N, mixr([116, 152, 140], [188, 208, 196], f * f));                   // silver-green, paler rim
      }                                                                              // end disc
      side = -side;                                                                  // next coin on the other side
    }                                                                                // end coins
  }                                                                                  // end stems
}                                                                                    // end of eucalyptus

function fern(K) {                                                                   // long feathery fronds
  for (let f = 0; f < 9; f++) {                                                      // nine fronds
    const th = f / 9 * Math.PI * 2 + 0.5;                                            // angle
    const out = [Math.cos(th), 0, Math.sin(th)];                                     // outwards
    const S = [-out[2], 0, out[0]];                                                  // sideways
    const base = [out[0] * K.leafR, K.leafY, out[2] * K.leafR];                      // start
    const L = 1.0 + 0.2 * rnd();                                                     // frond length
    const at = u => [base[0] + out[0] * L * u, base[1] + 0.5 * L * u - 0.8 * L * u * u, base[2] + out[2] * L * u]; // arches out and down
    const tan = u => norm([out[0] * L, 0.5 * L - 1.6 * L * u, out[2] * L]);          // direction along the frond
    for (let i = 0; i <= 70; i++) addc(at(i / 70), [0, 1, 0], [70, 120, 50]);        // the midrib
    for (let i = 2; i <= 30; i++) {                                                  // leaflets along the frond
      const u = i / 31;                                                              // position along
      const T = tan(u), N = norm(cross(S, T));                                       // along and face directions
      const len = 0.19 * Math.sin(Math.PI * Math.pow(u, 0.75)) + 0.02;               // long in the middle, short at both ends
      for (let side = -1; side <= 1; side += 2) {                                    // both sides
        const D = norm(lin(S, side, T, 0.45));                                       // leaflets sweep forwards
        for (let q = 0; q <= 10; q++) {                                              // along the leaflet
          const v = q / 10;                                                          // 0..1
          for (let w = -1; w <= 1; w++) {                                            // a little width
            const p = lin(lin(at(u), 1, D, len * v), 1, T, w * 0.012 * (1 - v));     // leaflet point
            ax(p, N, -0.03 * v * v);                                                 // leaflets curl down a bit
            addc(p, N, mixr([46, 120, 52], [126, 186, 86], v * 0.8 + u * 0.2));      // darker inside, bright tips
          }                                                                          // end width
        }                                                                            // end leaflet
      }                                                                              // end sides
    }                                                                                // end leaflets
  }                                                                                  // end fronds
}                                                                                    // end of fern

function monstera(K) {                                                               // big split leaves
  for (let l = 0; l < 5; l++) {                                                      // five leaves
    const th = l / 5 * Math.PI * 2 + 0.9;                                            // angle
    const out = [Math.cos(th), 0, Math.sin(th)];                                     // outwards
    const base = [out[0] * K.leafR, K.leafY + 0.02, out[2] * K.leafR];               // start
    const D = norm([out[0], 0.42, out[2]]);                                          // the midrib points out and up
    const S = norm(cross(D, [0, 1, 0]));                                             // across the leaf
    const N = norm(cross(S, D));                                                     // the leaf face
    const sc = 0.95 + 0.15 * rnd();                                                  // a little size variety
    for (let i = 0; i <= 56; i++) {                                                  // along the midrib
      const u = i / 56;                                                              // 0 base, 1 tip
      const w = 0.4 * sc * Math.pow(Math.sin(Math.PI * Math.min(1, (u + 0.1) / 1.06)), 0.7); // heart-shaped width
      for (let j = -26; j <= 26; j++) {                                              // across
        const v = j / 26;                                                            // -1..1
        const av = Math.abs(v);                                                      // distance from the midrib
        if (av > 0.32 && ((u * 6.5 + av * 1.1) % 1) < 0.13) continue;                // the iconic slits cut in from the edge
        const p = [base[0], base[1], base[2]];                                       // start at the base
        ax(p, D, 0.78 * sc * u);                                                     // along
        ax(p, N, -0.32 * sc * u * u + 0.05 * sc * v * v);                            // arching droop, slight cup
        ax(p, S, v * w);                                                             // across
        const vein = av < 0.05 ? 1.7 : Math.abs(Math.sin(u * 20 + av * 6)) < 0.08 ? 1.25 : 1; // pale midrib and veins
        addc(p, N, shade([30, 96, 46], vein), 1);                                    // deep glossy green
      }                                                                              // end across
    }                                                                                // end along
  }                                                                                  // end leaves
}                                                                                    // end of monstera

function ivyLeaf(C, out, down, size) {                                               // one 5-lobed ivy leaf on the outside wall
  const N = out;                                                                     // it faces outwards
  const X = norm(cross(down, N));                                                    // sideways on the wall
  for (let a = 0; a < 40; a++) {                                                     // around the leaf
    const ang = a / 40 * Math.PI * 2;                                                // angle
    const lobe = size * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(ang * 2.5)), 0.6)); // five pointed lobes
    for (let q = 0; q <= 7; q++) {                                                   // centre to edge
      const f = q / 7;                                                               // 0..1
      const p = lin(lin(C, 1, X, Math.cos(ang) * lobe * f), 1, down, Math.sin(ang) * lobe * f); // point on the leaf
      ax(p, N, 0.02 * (1 - f));                                                      // a slight dome
      const vein = Math.abs(Math.sin(ang * 2.5)) < 0.12 ? 1.5 : 1;                   // pale veins out to the lobes
      addc(p, N, shade(mixr([34, 88, 40], [70, 130, 58], f), vein));                 // dark ivy green
    }                                                                                // end radius
  }                                                                                  // end around
}                                                                                    // end of ivyLeaf

function ivy(K) {                                                                    // vines that trail over the edge and hang down
  for (let v = 0; v < 8; v++) {                                                      // eight vines
    const th0 = v / 8 * Math.PI * 2 + 0.2;                                           // where it leaves the rim
    const drop = Math.min(1.25, -K.foot - 0.15) * (0.7 + 0.3 * rnd());               // how far it hangs
    const at = s => {                                                                // a point on the vine, s = 0..1
      const y = K.leafY + 0.04 - s * (drop + K.leafY);                               // down the side
      const th = th0 + 0.22 * Math.sin(s * 4 + v);                                   // a gentle sway
      const r = K.profile(Math.min(y, -0.02)) + 0.06;                                // hug the outside wall
      return [Math.cos(th) * r, y, Math.sin(th) * r];                                // the point
    };                                                                               // end of at
    for (let i = 0; i <= 90; i++) addc(at(i / 90), [0, 0, 1], [96, 92, 52]);         // the vine itself
    for (let i = 0; i < 10; i++) {                                                   // leaves along the vine
      const s = 0.04 + i * 0.1;                                                      // position
      const p = at(s), th = Math.atan2(p[2], p[0]);                                  // the point and its angle
      const out = [Math.cos(th), 0, Math.sin(th)];                                   // outwards from the wall
      const side = i % 2 ? 1 : -1;                                                   // alternate sides
      const C = lin(lin(p, 1, [-out[2], 0, out[0]], side * 0.06), 1, out, 0.03);     // leaf centre beside the vine
      ivyLeaf(C, out, [0, -1, 0], 0.1 - 0.025 * s);                                  // smaller towards the end
    }                                                                                // end leaves
  }                                                                                  // end vines
}                                                                                    // end of ivy

const LEAF_MAKERS = { classic, eucalyptus, fern, monstera, ivy, none: () => {} };    // leaf style → maker

// ================= BUILD THE BOUQUET =================
export function normalizeCfg(cfg = {}) {                                             // fill in defaults and drop anything unknown
  return {                                                                           // the clean settings
    basket: BASKETS.includes(cfg.basket) ? cfg.basket : 'woven',                     // container
    basketColor: BASKET_COLORS[cfg.basketColor] ? cfg.basketColor : 'natural',       // container colour
    leaves: LEAVES.includes(cfg.leaves) ? cfg.leaves : 'none',                       // leaf style
    flowers: (cfg.flowers || []).filter(f => MAKERS[f]).slice(0, 3),                 // up to three flower types (may be empty)
    palette: PALETTES[cfg.palette] ? cfg.palette : 'stargazer',                      // flower palette
    baby: !!cfg.baby                                                                 // baby's breath on or off
  };                                                                                 // end of settings
}                                                                                    // end of normalizeCfg

const parts = new Map();                                                             // cached parts: key → Float32Array
function part(key, make) {                                                           // build one part (or reuse it from the cache)
  let p = parts.get(key);                                                            // look it up
  if (p) { parts.delete(key); parts.set(key, p); return p; }                         // hit: mark as recently used
  n = 0;                                                                             // empty the build buffer
  make();                                                                            // write the part's points
  p = buf.slice(0, n * STRIDE);                                                      // exact-size copy (same type, so bytes copy exactly)
  parts.set(key, p);                                                                 // remember it
  if (parts.size > 40) parts.delete(parts.keys().next().value);                      // forget the oldest
  return p;                                                                          // done
}                                                                                    // end of part

export function buildParts(input) {                                                  // the bouquet as cached parts: [container, leaves, flowers]
  const cfg = normalizeCfg(input);                                                   // clean settings
  const K = CONTAINERS[cfg.basket];                                                  // the container
  const stems = cfg.flowers.length > 0 || cfg.leaves !== 'none';                     // does the vase need stems?
  const a = part(`c|${cfg.basket}|${cfg.basketColor}|${stems}`, () => {              // the container part
    seed = 7;                                                                        // its own repeatable randomness
    K.make(BASKET_COLORS[cfg.basketColor], { stems });                               // draw it
  });                                                                                // end container part
  const b = part(`l|${cfg.basket}|${cfg.leaves}`, () => {                            // the leaves part
    seed = 23;                                                                       // its own repeatable randomness
    LEAF_MAKERS[cfg.leaves](K);                                                      // draw them
  });                                                                                // end leaves part
  const c = !cfg.flowers.length ? new Float32Array(0) : part(`f|${K.dome}|${cfg.flowers.join('+')}|${cfg.palette}|${cfg.baby}`, () => { // the flowers part
    PAL = PALETTES[cfg.palette];                                                     // petal palette
    seed = 11;                                                                       // the engine's seed, so the dome matches the original
    const DOME = [0, K.dome, 0];                                                     // centre of the flower dome
    const COUNT = 17;                                                                // how many flowers (from the engine)
    for (let i = 0; i < COUNT; i++) {                                                // Fibonacci dome placement
      const yv = 1 - (i + 0.5) / COUNT * 0.92;                                       // how far down from the top
      const rv = Math.sqrt(1 - yv * yv);                                             // ring radius
      const th = i * 2.39996;                                                        // spiral angle
      const dir = [Math.cos(th) * rv, yv, Math.sin(th) * rv];                        // direction from the dome centre
      const C = lin(DOME, 1, dir, 0.98);                                             // where the flower sits
      const A = norm(lin(dir, 0.85, [0, 1, 0], 0.25));                               // which way it faces
      const sc = 0.85 + rnd() * 0.3;                                                 // size variety
      const m = MAKERS[cfg.flowers[i % cfg.flowers.length]];                         // spread the types around
      m.make(C, A, sc * m.size);                                                     // make it
    }                                                                                // end flowers
    if (cfg.baby) babysBreath(DOME);                                                 // optional baby's breath
  });                                                                                // end flowers part
  const list = [a, b, c].filter(x => x.length);                                      // drop empty parts
  list.hasGlass = cfg.basket === 'vase';                                             // tell the renderer to run its glass pass
  return list;                                                                       // the renderer draws these without joining them
}                                                                                    // end of buildParts

export function build(input) {                                                       // every point of the bouquet as ONE Float32Array
  const list = buildParts(input);                                                    // the cached parts
  const out = new Float32Array(list.reduce((s, x) => s + x.length, 0));              // room for all of them
  let at = 0;                                                                        // write position
  for (const x of list) { out.set(x, at); at += x.length; }                          // join them (same type, so bytes copy exactly)
  out.hasGlass = list.hasGlass;                                                      // glass flag for the renderer
  return out;                                                                        // done
}                                                                                    // end of build
