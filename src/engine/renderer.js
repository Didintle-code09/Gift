// renderer.js: draws the bouquet's 3D points as cross-stitch cells on a canvas
// Ported from the frame() loop in engine/Digital Bouquet.html and extended with:
//   sizing to the canvas element, a glass pass, glossy highlights, the "stitches reassemble" intro,
//   pausing when off screen or hidden, an fps cap for small previews, and a cache of built bouquets
import { buildParts, normalizeCfg } from './geometry.js';                             // the point builder (cached parts, no joining)

// ================= BUILD CACHE =================
const cache = new Map();                                                             // settings key → built points
const CACHE_MAX = 24;                                                                // bouquets to remember (they share cached parts, so this is cheap)
export function cfgKey(cfg) {                                                        // a short string that identifies a bouquet
  const c = normalizeCfg(cfg);                                                       // clean settings
  return [c.basket, c.basketColor, c.leaves, c.flowers.join('+'), c.palette, c.baby ? 1 : 0].join('|'); // join the parts
}                                                                                    // end of cfgKey
export function getPoints(cfg) {                                                     // built point parts for settings, from cache when possible
  const key = cfgKey(cfg);                                                           // its key
  let pts = cache.get(key);                                                          // look it up
  if (pts) { cache.delete(key); cache.set(key, pts); return pts; }                   // hit: mark as recently used
  pts = buildParts(cfg).map(p => ({ f: p, u: new Uint32Array(p.buffer, p.byteOffset, p.length) })); // miss: build it, with a colour view per part
  pts.hasGlass = pts.length > 0 && cfgKey(cfg).startsWith('vase');                   // glass pass only for the vase
  cache.set(key, pts);                                                               // remember it
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);               // forget the oldest
  return pts;                                                                        // done
}                                                                                    // end of getPoints

export const stats = { sets: 0, lastSetMs: 0, maxSetMs: 0, frames: 0, drawMs: 0 }; // timings the test suite reads (rebuild time, frames drawn)

// ================= SHARED MATHS =================
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }; // unit vector
const LIGHT = norm([-0.45, 0.65, 0.62]);                                             // light direction in camera space (from the engine)
const HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);                               // half-way vector between light and viewer, for highlights
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));                              // keep x in [a, b]
const mix = (a, b, t) => a + (b - a) * t;                                             // blend numbers
const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));                   // smooth 0→1 step
const h01 = i => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }; // repeatable 0..1 per stitch
const STRIDE = 7;                                                                    // floats per point (matches geometry.js)

export function createBouquet(canvas, cfg, opts = {}) {                              // make a live bouquet on a canvas
  const o = {                                                                        // options with defaults
    detail: 150,                                                                     // stitches across the short side (bigger = finer)
    autoZoom: true,                                                                  // zoom into the flowers every 11s
    interactive: true,                                                               // drag to spin, tap to zoom
    spin: 0.38,                                                                      // spin speed (radians per second)
    fps: 60,                                                                         // frame cap (small previews use 30)
    ty: -0.32,                                                                       // height the camera aims at when zoomed out
    zoomTy: 0.55,                                                                    // height it aims at when zoomed in
    scale: 1,                                                                        // extra size multiplier
    yaw: 0,                                                                          // starting spin angle
    pitch: 0.3,                                                                      // how far the camera looks down
    ...opts                                                                          // caller's choices win
  };                                                                                 // end of options
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; // does the user ask for less motion?
  const ctx = canvas.getContext('2d');                                               // 2D drawing tool
  let pts = getPoints(cfg);                                                          // the points to draw
  let W = 0, H = 0, dpr = 1, cell = 3, cols = 0, rows = 0;                           // canvas and stitch-grid sizes
  let img = null, buf32 = null, zb = null, cb = null, gz = null, gc = null, ga = null, mask = null; // pixel and depth buffers
  let running = false, visible = true, raf = 0, last = 0;                            // loop state
  let t0 = performance.now();                                                        // when the spin clock started
  let yawDrag = 0, zoomKick = -99;                                                   // extra spin from dragging, time of the last tap zoom
  let asm = null;                                                                    // the "stitches reassemble" animation, when running

  function resize() {                                                                // size buffers to the canvas element (not the window)
    const cw = canvas.clientWidth, ch = canvas.clientHeight;                         // the element's CSS size
    if (!cw || !ch) return false;                                                    // hidden or not laid out yet
    dpr = Math.min(1.5, window.devicePixelRatio || 1);                               // sharper on retina, capped at 1.5 for speed
    const MAX_PX = 360000;                                                           // pixel budget per frame (keeps big desktop canvases at 60fps)
    if (cw * ch * dpr * dpr > MAX_PX) dpr = Math.sqrt(MAX_PX / (cw * ch));           // render smaller and let CSS scale it up (stitches stay crisp)
    const nw = Math.floor(cw * dpr), nh = Math.floor(ch * dpr);                      // real pixel size
    if (nw === W && nh === H && img) return true;                                    // nothing changed
    W = nw; H = nh;                                                                  // remember it
    canvas.width = W; canvas.height = H;                                             // size the drawing surface
    cell = Math.max(3, Math.round(Math.min(W, H) / o.detail));                       // one stitch, in pixels
    cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);                          // stitches across and down
    img = ctx.createImageData(W, H);                                                 // the pixel buffer we write into
    buf32 = new Uint32Array(img.data.buffer);                                        // pixels as whole colours
    zb = new Float32Array(cols * rows); cb = new Uint32Array(cols * rows);           // nearest solid depth and colour per stitch
    gz = new Float32Array(cols * rows); gc = new Uint32Array(cols * rows); ga = new Float32Array(cols * rows); // nearest glass depth, colour, opacity
    mask = new Float32Array(cell * cell);                                            // the brightness pattern inside one stitch
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {                  // fill the pattern (from the engine)
      if (x === cell - 1 || y === cell - 1) { mask[y * cell + x] = 0; continue; }    // a 1px gap between stitches
      const d1 = Math.abs(x - y), d2 = Math.abs(x + y - (cell - 2));                 // distance to each diagonal of the X
      let m = Math.min(d1, d2) <= Math.max(0.6, cell * 0.14) ? 1.12 : 0.74;          // the X strands are brighter
      if (x === 0 || y === 0) m *= 0.85;                                             // top/left edge darker for depth
      mask[y * cell + x] = m;                                                        // save it
    }                                                                                // end pattern
    return true;                                                                     // ready to draw
  }                                                                                  // end of resize

  function zoomAt(t) {                                                               // zoom amount at time t (from the engine)
    if (calm) return 1;                                                              // no zooming for reduced motion
    let z = 1;                                                                       // zoomed out
    if (o.autoZoom) { const p = t % 11; z = 1 + 0.8 * (ease((p - 5) / 1.6) - ease((p - 8.5) / 1.6)); } // in around 5s, out around 8.5s
    const k = t - zoomKick;                                                          // time since the last tap
    if (k >= 0 && k < 3.4) z = Math.max(z, 1 + 0.8 * (ease(k / 0.8) - ease((k - 2.2) / 1.1))); // tap zoom
    return z;                                                                        // done
  }                                                                                  // end of zoomAt

  function draw(now) {                                                               // draw one frame
    if (!img && !resize()) return;                                                   // nothing to draw into yet
    const t = (now - t0) / 1000;                                                     // seconds on the spin clock
    const yaw = o.yaw + (calm ? 0.08 : o.spin) * t + yawDrag;                        // spin around the vertical axis
    const pitch = o.pitch + (calm ? 0 : 0.06 * Math.sin(t * 0.5));                   // look down, gently bobbing
    const zoom = zoomAt(t);                                                          // current zoom
    const zi = clamp((zoom - 1) / 0.8, 0, 1);                                        // 0 zoomed out, 1 zoomed in
    const ty = mix(o.ty, o.zoomTy, zi);                                              // aim at the flowers when zoomed
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); // rotations
    zb.fill(1e9); cb.fill(0);                                                        // reset solid depth and colour
    const glass = !!pts.hasGlass;                                                    // does this bouquet have glass?
    if (glass) gz.fill(1e9);                                                         // reset glass depth
    const camD = 4.6;                                                                // camera distance
    const scale = Math.min(cols * 0.255, rows * 0.2) * zoom * o.scale;               // projection size in stitches
    const ox = cols / 2, oy = rows * 0.47;                                           // screen centre in stitches
    const splat = zoom > 1.05;                                                       // fill neighbours when zoomed so there are no holes
    for (let pi = 0; pi < pts.length; pi++) {                                        // every part (container, leaves, flowers)
    const P = pts[pi].f, col = pts[pi].u, len = P.length;                            // its floats and its colour view
    for (let i = 0; i < len; i += STRIDE) {                                          // every point
      const x = P[i], y = P[i + 1] - ty, z = P[i + 2];                         // position, shifted to the aim height
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;                              // spin
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;                            // tilt
      const d = camD - z2;                                                           // distance from the camera
      if (d < 0.4) continue;                                                         // behind the camera
      const f = scale * camD / d;                                                    // perspective
      const sx = (ox + x1 * f) | 0, syy = (oy - y2 * f) | 0;                         // screen stitch
      if (sx < 0 || syy < 0 || sx >= cols || syy >= rows) continue;                  // off screen
      const idx = syy * cols + sx;                                                   // stitch index
      const c = col[i + 6], kind = c >>> 24;                                         // packed colour and material
      if (kind >= 2) {                                                               // glass: keep only the nearest glass layer
        if (d >= gz[idx]) continue;                                                  // something glassy is already nearer
        const nx = P[i + 3], ny = P[i + 4], nz = P[i + 5];                     // normal
        const nx1 = nx * cy - nz * sy, nz1 = nx * sy + nz * cy;                      // spin it
        const ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;                    // tilt it
        const facing = Math.abs(nz2);                                                // 1 when facing the viewer
        const a = Math.min(0.88, (kind - 2) / 100 + 0.55 * (1 - facing) * (1 - facing)); // clear in the middle, bright at the edges (fresnel)
        const hl = Math.abs(nx1 * HALF[0] + ny2 * HALF[1] + nz2 * HALF[2]);          // highlight strength
        const sp2 = Math.pow(hl, 40) * 230;                                          // a sharp glint
        const r = Math.min(255, (c & 255) + sp2) | 0, g = Math.min(255, ((c >> 8) & 255) + sp2) | 0, b = Math.min(255, ((c >> 16) & 255) + sp2) | 0; // tinted + glint
        gz[idx] = d; gc[idx] = r | (g << 8) | (b << 16); ga[idx] = Math.min(0.92, a + sp2 / 400); // remember the glass
        continue;                                                                    // glass never hides what is behind it
      }                                                                              // end glass
      if (d >= zb[idx]) continue;                                                    // only the closest solid point per stitch
      const nx = P[i + 3], ny = P[i + 4], nz = P[i + 5];                       // normal
      const nx1 = nx * cy - nz * sy, nz1 = nx * sy + nz * cy;                        // spin it
      const ny2 = ny * cp - nz1 * sp, nz2 = ny * sp + nz1 * cp;                      // tilt it
      const l = Math.abs(nx1 * LIGHT[0] + ny2 * LIGHT[1] + nz2 * LIGHT[2]);          // light on both sides of thin petals
      const sh = (0.36 + 0.82 * l) * clamp(1.3 - (d - camD) * 0.22, 0.55, 1.3);      // brightness, dimmer at the back
      let spec = 0;                                                                  // glossy highlight
      if (kind === 1) { const hv = Math.abs(nx1 * HALF[0] + ny2 * HALF[1] + nz2 * HALF[2]); spec = Math.pow(hv, 26) * 150; } // ceramic, tin, ribbon, monstera
      const r = Math.min(255, (c & 255) * sh + spec) | 0;                            // shaded red
      const g = Math.min(255, ((c >> 8) & 255) * sh + spec) | 0;                     // shaded green
      const b = Math.min(255, ((c >> 16) & 255) * sh + spec) | 0;                    // shaded blue
      const pc = r | (g << 8) | (b << 16) | 0xff000000;                              // packed, fully opaque
      zb[idx] = d; cb[idx] = pc;                                                     // remember it
      if (splat) {                                                                   // fill neighbours when zoomed (from the engine)
        if (sx + 1 < cols && d < zb[idx + 1]) { zb[idx + 1] = d; cb[idx + 1] = pc; } // right
        if (syy + 1 < rows && d < zb[idx + cols]) { zb[idx + cols] = d; cb[idx + cols] = pc; } // below
        if (sx + 1 < cols && syy + 1 < rows && d < zb[idx + cols + 1]) { zb[idx + cols + 1] = d; cb[idx + cols + 1] = pc; } // diagonal
      }                                                                              // end splat
    }                                                                                // end this part
    }                                                                                // end points
    buf32.fill(0);                                                                   // clear to transparent so the page shows through
    let A = -1;                                                                      // reassembly progress (-1 = not running)
    if (asm) { A = (now - asm.start) / asm.dur; if (A >= 1) { asm = null; A = -1; } } // advance or finish the intro
    for (let ry = 0; ry < rows; ry++) {                                              // every stitch row
      for (let rx = 0; rx < cols; rx++) {                                            // every stitch
        const idx = ry * cols + rx;                                                  // its index
        let c = cb[idx] & 0xffffff, alpha = cb[idx] ? 1 : 0;                         // solid colour (if any)
        if (glass && gz[idx] < zb[idx]) {                                            // glass in front of it
          const g = gc[idx], a = ga[idx];                                            // glass colour and opacity
          if (alpha) {                                                               // blend glass over the solid stitch
            c = (mix(c & 255, g & 255, a) | 0) | ((mix((c >> 8) & 255, (g >> 8) & 255, a) | 0) << 8) | ((mix((c >> 16) & 255, (g >> 16) & 255, a) | 0) << 16); // per channel
          } else { c = g; alpha = a; }                                               // glass over the page: see-through stitch
        }                                                                            // end glass
        if (!alpha) continue;                                                        // empty stitch
        let r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;                    // unpack
        let px = rx * cell, py = ry * cell;                                          // where it lands, in pixels
        if (A >= 0) {                                                                // the reassembly intro
          const hA = h01(idx), hB = h01(idx + 7.31), hC = h01(idx + 3.77);           // per-stitch randomness
          const q = clamp((A - hA * 0.42) / 0.5, 0, 1);                              // this stitch's own progress (staggered)
          const e = 1 - Math.pow(1 - q, 3);                                          // ease out
          const fx = (asm.x + (hB - 0.5) * asm.w) * dpr, fy = (asm.y + (hC - 0.5) * asm.h) * dpr; // its start: somewhere inside the box
          px = mix(fx, px, e) | 0;                                                   // fly across
          py = (mix(fy, py, e) - Math.sin(Math.PI * q) * rows * cell * 0.12 * hB) | 0; // and arc upwards on the way
          const k = clamp(q * 1.7, 0, 1);                                            // colour shift: box pink → real colour
          r = mix(232, r, k); g = mix(51, g, k); b = mix(107, b, k);                 // start as box-pink stitches
          if (q === 0 && hA > 0.98) continue;                                        // a few stitches wait off-stage for sparkle
        }                                                                            // end reassembly
        const a8 = (alpha * 255) | 0;                                                // stitch opacity 0..255
        for (let yy = 0; yy < cell; yy++) {                                          // paint the stitch pattern
          const yp = py + yy;                                                        // pixel row
          if (yp < 0 || yp >= H) continue;                                           // clip
          const ob = yp * W, mr = yy * cell;                                         // buffer row start, pattern row start
          for (let xx = 0; xx < cell; xx++) {                                        // across
            const xp = px + xx;                                                      // pixel column
            if (xp < 0 || xp >= W) continue;                                         // clip
            const m = mask[mr + xx];                                                 // pattern brightness
            if (m === 0) continue;                                                   // gaps stay clear
            buf32[ob + xp] = (a8 << 24) | (Math.min(255, b * m) << 16) | (Math.min(255, g * m) << 8) | Math.min(255, r * m); // write
          }                                                                          // end across
        }                                                                            // end pattern
      }                                                                              // end stitches
    }                                                                                // end rows
    ctx.putImageData(img, 0, 0);                                                     // show it
    stats.frames++; stats.drawMs += performance.now() - now;                         // count frames and their cost
  }                                                                                  // end of draw

  const active = () => running && visible && !document.hidden;                       // should the loop be ticking?
  function loop(now) {                                                               // the animation loop
    raf = 0;                                                                         // this frame has fired
    if (!active()) return;                                                           // paused: stop scheduling
    raf = requestAnimationFrame(loop);                                               // schedule the next frame first
    if (o.fps < 60 && now - last < 1000 / o.fps - 4) return;                         // frame cap for small previews
    last = now;                                                                      // remember when we drew
    draw(now);                                                                       // draw
  }                                                                                  // end of loop
  function kick() { if (active() && !raf) raf = requestAnimationFrame(loop); }       // (re)start the loop if it should run

  const ro = new ResizeObserver(() => { if (resize()) draw(performance.now()); });   // redraw when the element changes size
  ro.observe(canvas);                                                                // watch the canvas
  const io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; kick(); }, { rootMargin: '60px' }); // pause off screen
  io.observe(canvas);                                                                // watch the canvas
  const onVis = () => kick();                                                        // resume when the tab comes back
  document.addEventListener('visibilitychange', onVis);                              // watch the tab

  let down = false, startX = 0, startY = 0, lastX = 0;                               // pointer state
  const pd = e => { down = true; startX = lastX = e.clientX; startY = e.clientY; };  // finger or mouse pressed
  const pm = e => { if (!down) return; yawDrag += (e.clientX - lastX) * 0.01; lastX = e.clientX; }; // dragging spins it
  const pu = e => { if (down && Math.abs(e.clientX - startX) < 6 && Math.abs(e.clientY - startY) < 6) zoomKick = (performance.now() - t0) / 1000; down = false; }; // a tap zooms in
  const pc = () => { down = false; };                                                // the browser took over (e.g. scrolling)
  if (o.interactive) {                                                               // only big bouquets react to touch
    canvas.style.touchAction = 'pan-y';                                              // vertical swipes still scroll the page
    canvas.style.cursor = 'grab';                                                    // hint that it can be dragged
    canvas.addEventListener('pointerdown', pd);                                      // press
    canvas.addEventListener('pointermove', pm);                                      // drag
    canvas.addEventListener('pointerup', pu);                                        // release
    canvas.addEventListener('pointercancel', pc);                                    // cancelled
  }                                                                                  // end interactive

  return {                                                                           // the public API
    start() { running = true; kick(); },                                             // start animating
    stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },        // stop animating
    set(next) {                                                                      // switch to new settings
      const t = performance.now();                                                   // time the rebuild
      const p = getPoints(next);                                                     // built (or cached) points
      const ms = performance.now() - t;                                              // how long it took
      stats.sets++; stats.lastSetMs = ms; stats.maxSetMs = Math.max(stats.maxSetMs, ms); // record it
      if (p === pts) return;                                                         // same bouquet: nothing to do
      pts = p;                                                                       // swap them in
      if (!active()) draw(performance.now());                                        // paused: still show the change
    },                                                                               // end of set
    assemble({ x, y, w, h, duration = 1900 }) {                                      // fly stitches from a box (CSS px in canvas space) into the bouquet
      if (calm) return;                                                              // reduced motion: just appear
      t0 = performance.now();                                                        // restart the spin and zoom clock
      asm = { x, y, w, h, start: t0, dur: duration };                                // start the intro
      kick();                                                                        // make sure the loop runs
    },                                                                               // end of assemble
    redraw() { draw(performance.now()); },                                           // draw one frame now
    destroy() {                                                                      // clean up everything
      running = false; if (raf) cancelAnimationFrame(raf); raf = 0;                  // stop the loop
      ro.disconnect(); io.disconnect();                                              // stop observing
      document.removeEventListener('visibilitychange', onVis);                       // stop watching the tab
      canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointermove', pm); // remove touch handlers
      canvas.removeEventListener('pointerup', pu); canvas.removeEventListener('pointercancel', pc); // remove touch handlers
    }                                                                                // end of destroy
  };                                                                                 // end of API
}                                                                                    // end of createBouquet
