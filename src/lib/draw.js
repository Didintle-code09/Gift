// draw.js: the pixel gift box (with unwrap progress), the stitch burst and confetti
// Everything is drawn as square stitches with a 1px gap, to match the cross-stitch bouquet.

export const INK = '#0b0709';                                                        // page background
export const PINK = '#e8336b';                                                       // brand pink
export const STITCH_COLORS = ['#e8336b', '#ff8fb8', '#f6eee6', '#ff4d82', '#c42459', '#f6c03a', '#9c6ad6']; // confetti + sparkle colours

// The box sprite, 21 x 20. W = ribbon & bow, L = lid, l = lid shadow, P = box, D = box shade, H = box highlight
export const BOX = [                                                                 // one string per row
  '.....WWW.....WWW.....',                                                           // bow loops (top)
  '....W...W...W...W....',                                                           // bow loops
  '....W....W.W....W....',                                                           // bow loops meet
  '.....W...WWW...W.....',                                                           // the knot
  '......WWWWWWWWW......',                                                           // bow base
  'LLLLLLLLLLWLLLLLLLLLL',                                                           // lid
  'LLLLLLLLLLWLLLLLLLLLL',                                                           // lid
  'llllllllllWllllllllll',                                                           // lid shadow
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.HPPPPPPPPWPPPPPPPPP.',                                                           // box
  '.DDDDDDDDDWDDDDDDDDD.',                                                           // box shade
  '.DDDDDDDDDWDDDDDDDDD.'                                                            // box shade
];                                                                                   // end of BOX
export const BOX_W = 21, BOX_H = 20;                                                 // sprite size in stitches
const BOX_COLORS = { W: '#fff1f5', L: '#ff4d82', l: '#b81f52', P: '#e8336b', D: '#c42459', H: '#ff6f98' }; // colour per letter
const PART = { W: 'ribbon', L: 'lid', l: 'lid', P: 'box', D: 'box', H: 'box' };      // which piece each letter belongs to

export const PHASES = { shake: 0.3, untie: 0.5, lid: 0.72 };                          // where each unwrap phase ends (0..1); the burst runs after lid

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));                              // keep x in [a, b]
const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);                            // fast start, soft landing
const rand = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); }; // repeatable 0..1 per cell

export function boxLayout(w, h) {                                                    // where the box sits inside a w x h area (CSS px)
  const cell = Math.max(4, Math.floor(Math.min(w / (BOX_W + 6), h / (BOX_H + 8))));  // the biggest stitch that leaves room to shake
  const bw = cell * BOX_W, bh = cell * BOX_H;                                        // box size
  return { cell, x: Math.round((w - bw) / 2), y: Math.round((h - bh) / 2 + cell * 2), w: bw, h: bh }; // centred, a little low
}                                                                                    // end of boxLayout

function stitch(ctx, x, y, s, color, alpha) {                                        // one square stitch with a 1px gap and a soft highlight
  if (alpha <= 0) return;                                                            // invisible
  ctx.globalAlpha = alpha;                                                           // fade
  ctx.fillStyle = color;                                                             // its colour
  ctx.fillRect(x, y, s - 1, s - 1);                                                  // the stitch, leaving a 1px gap
  if (s >= 6) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 1, y + 1, Math.max(1, (s - 3) >> 1), 1); } // a thread highlight
}                                                                                    // end of stitch

// Draw the box. p = unwrap progress 0..1 (0 = closed). t = seconds, for the idle wobble.
export function drawBox(ctx, w, h, p, t, calm = false) {                             // w, h in CSS px (ctx already scaled for dpr)
  const L = boxLayout(w, h);                                                         // position and stitch size
  const s = L.cell;                                                                  // stitch size
  ctx.clearRect(0, 0, w, h);                                                         // clear the frame
  let ang = 0;                                                                       // box rotation
  if (p === 0 && !calm) {                                                            // idle: a little wobble every few seconds
    const k = t % 3.2;                                                               // position in the 3.2s cycle
    if (k > 2.2) ang = Math.sin((k - 2.2) * Math.PI * 4) * 0.06 * (1 - (k - 2.2));   // a quick wiggle, then rest
  } else if (p > 0 && p < PHASES.shake && !calm) {                                   // unwrap phase 1: three big shakes
    const q = p / PHASES.shake;                                                      // 0..1 through the shakes
    ang = Math.sin(q * Math.PI * 6) * 0.13 * (0.6 + 0.4 * q);                        // three shakes, growing
  }                                                                                  // end of rotation
  const cx = L.x + L.w / 2, cy = L.y + L.h;                                          // rotate around the bottom centre
  ctx.save();                                                                        // keep the transform local
  ctx.translate(cx, cy); ctx.rotate(ang); ctx.translate(-cx, -cy);                   // apply the shake
  const untie = calm ? (p > 0 ? 1 : 0) : easeOut((p - PHASES.shake) / (PHASES.untie - PHASES.shake)); // ribbon progress
  const lid = calm ? (p > 0 ? 1 : 0) : easeOut((p - PHASES.untie + 0.04) / (PHASES.lid - PHASES.untie)); // lid progress
  const burst = calm ? (p > 0 ? 1 : 0) : easeOut((p - PHASES.lid) / (1 - PHASES.lid)); // box burst progress
  for (let gy = 0; gy < BOX_H; gy++) {                                               // every row
    const row = BOX[gy];                                                             // the row string
    for (let gx = 0; gx < BOX_W; gx++) {                                             // every cell
      const ch = row[gx];                                                            // its letter
      if (ch === '.') continue;                                                      // transparent
      let x = L.x + gx * s, y = L.y + gy * s, a = 1;                                 // home position, fully visible
      const part = PART[ch];                                                         // which piece
      const r1 = rand(gx, gy), r2 = rand(gy + 3, gx + 9);                            // per-cell randomness
      if (part === 'ribbon' && untie > 0) {                                          // the ribbon unties outwards
        const dx = gx - 10, dy = gy - 6;                                             // from the knot
        x += (dx * 0.9 + (r1 - 0.5) * 6) * s * untie;                                // slide sideways
        y += (dy * 0.5 - 2 - r2 * 4) * s * untie;                                    // float up a little
        a = 1 - untie;                                                               // fade away
      } else if (part === 'lid' && lid > 0) {                                        // the lid flies up and off
        const spin = (gx - 10) * lid * 0.25;                                         // a slight tilt as it goes
        y -= lid * (h * 0.7) + spin * s;                                             // up and out of frame
        x += lid * s * 3;                                                            // drifts to the side
        a = 1 - lid * 0.9;                                                           // fades as it goes
      } else if (part === 'box' && burst > 0) {                                      // the box bursts into stitches
        const dx = gx - 10 + (r1 - 0.5), dy = gy - 14 + (r2 - 0.5);                  // from the box centre
        x += dx * s * burst * (1.6 + r1 * 2);                                        // outwards
        y += (dy * (1.2 + r2) - 6 * r1) * s * burst;                                 // outwards and upwards
        a = 1 - burst;                                                               // fade into the bouquet
      }                                                                              // end of motion
      if (part === 'lid' && lid === 0 && untie > 0.6) y -= s * 0.3 * Math.sin(untie * Math.PI); // the lid lifts as the ribbon lets go
      stitch(ctx, x, y, s, BOX_COLORS[ch], a);                                       // draw it
    }                                                                                // end cells
  }                                                                                  // end rows
  ctx.restore();                                                                     // undo the shake
  ctx.globalAlpha = 1;                                                               // reset alpha
  return L;                                                                          // where the box was (for the bouquet hand-off)
}                                                                                    // end of drawBox

// ================= PARTICLES (sparkles, pixel scatter, confetti) =================
export function burstParticles(x, y, { count = 14, colors = STITCH_COLORS, speed = 240, size = 5, up = 0, life = 0.8 } = {}) { // a radial burst
  const out = [];                                                                    // the particles
  for (let i = 0; i < count; i++) {                                                  // make each one
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65); // direction and speed
    out.push({                                                                       // one particle
      x, y,                                                                          // start point
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - up,                                 // velocity (optionally biased upwards)
      s: size * (0.6 + Math.random() * 0.8) | 0 || 2,                                // size in px
      c: colors[(Math.random() * colors.length) | 0],                                // colour
      g: 520,                                                                        // gravity
      life: life * (0.7 + Math.random() * 0.6), age: 0                               // lifetime
    });                                                                              // end particle
  }                                                                                  // end loop
  return out;                                                                        // done
}                                                                                    // end of burstParticles

export function confettiParticles(w, h, count = 140) {                               // a confetti shower from two cannons at the bottom corners
  const out = [];                                                                    // the particles
  for (let i = 0; i < count; i++) {                                                  // make each one
    const left = i % 2 === 0;                                                        // which cannon
    const a = (left ? -Math.PI / 2 + 0.15 + Math.random() * 0.55 : -Math.PI / 2 - 0.15 - Math.random() * 0.55); // aim up and inwards
    const v = h * (1.1 + Math.random() * 0.9);                                       // launch speed scales with the screen
    out.push({                                                                       // one piece of confetti
      x: left ? w * 0.08 : w * 0.92, y: h * 0.98,                                    // from the bottom corners
      vx: Math.cos(a) * v * 0.55, vy: Math.sin(a) * v,                               // velocity
      s: 4 + ((Math.random() * 5) | 0),                                              // size
      c: STITCH_COLORS[(Math.random() * STITCH_COLORS.length) | 0],                  // colour
      g: h * 1.2, drag: 0.985,                                                       // gravity and air drag
      wob: Math.random() * 6.28,                                                     // flutter phase
      life: 2.2 + Math.random() * 1.2, age: 0                                        // lifetime
    });                                                                              // end piece
  }                                                                                  // end loop
  return out;                                                                        // done
}                                                                                    // end of confettiParticles

export function stepParticles(list, dt) {                                            // move every particle; returns the ones still alive
  const keep = [];                                                                   // survivors
  for (const p of list) {                                                            // each particle
    p.age += dt;                                                                     // older
    if (p.age >= p.life) continue;                                                   // expired
    if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }                                  // air drag
    p.vy += p.g * dt;                                                                // gravity
    p.x += p.vx * dt; p.y += p.vy * dt;                                              // move
    if (p.wob !== undefined) p.wob += dt * 9;                                        // confetti flutters
    keep.push(p);                                                                    // still alive
  }                                                                                  // end loop
  return keep;                                                                       // done
}                                                                                    // end of stepParticles

export function drawParticles(ctx, list) {                                           // draw every particle as a pixel stitch
  for (const p of list) {                                                            // each particle
    const fade = 1 - Math.pow(p.age / p.life, 3);                                    // fade out near the end
    const sw = p.wob !== undefined ? Math.max(1, Math.abs(Math.cos(p.wob)) * p.s) : p.s; // confetti flips (width shrinks and grows)
    ctx.globalAlpha = fade;                                                          // fade
    ctx.fillStyle = p.c;                                                             // colour
    ctx.fillRect(p.x | 0, p.y | 0, sw | 0 || 1, p.s);                                // a pixel square
  }                                                                                  // end loop
  ctx.globalAlpha = 1;                                                               // reset
}                                                                                    // end of drawParticles
