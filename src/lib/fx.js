// fx.js: one full-screen overlay canvas for sparkles, pixel scatter and confetti
// Any component can call burst() or confetti(); the loop only runs while particles are alive.
import { burstParticles, confettiParticles, stepParticles, drawParticles } from './draw.js'; // particle helpers

let canvas = null, ctx = null, list = [], raf = 0, last = 0, dpr = 1;               // overlay state
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; // less motion?

function size() {                                                                    // match the overlay to the viewport
  if (!canvas) return;                                                               // not mounted
  dpr = Math.min(1.5, window.devicePixelRatio || 1);                                 // capped pixel ratio
  canvas.width = Math.floor(innerWidth * dpr); canvas.height = Math.floor(innerHeight * dpr); // real pixels
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);                                            // draw in CSS px
  ctx.imageSmoothingEnabled = false;                                                 // crisp pixels
}                                                                                    // end of size

export function mountFx(el) {                                                        // attach the overlay canvas (called once by App)
  canvas = el; ctx = el.getContext('2d');                                            // keep it
  size();                                                                            // size it
  window.addEventListener('resize', size);                                           // keep it sized
  return () => { window.removeEventListener('resize', size); canvas = null; ctx = null; list = []; }; // cleanup
}                                                                                    // end of mountFx

function tick(now) {                                                                 // one overlay frame
  raf = 0;                                                                           // this frame fired
  if (!ctx) return;                                                                  // unmounted
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);                           // seconds since last frame (capped)
  last = now;                                                                        // remember
  list = stepParticles(list, dt);                                                    // move
  ctx.clearRect(0, 0, innerWidth, innerHeight);                                      // clear
  drawParticles(ctx, list);                                                          // draw
  if (list.length) raf = requestAnimationFrame(tick);                                // keep going while anything is alive
}                                                                                    // end of tick
function run() { if (!raf && ctx) { last = performance.now(); raf = requestAnimationFrame(tick); } } // start the loop if idle

export function burst(x, y, opts) {                                                  // sparkles / pixel scatter at a screen point
  if (reduced() || !ctx) return;                                                     // no confetti-style motion when reduced
  list = list.concat(burstParticles(x, y, opts));                                    // add them
  run();                                                                             // animate
}                                                                                    // end of burst

export function burstFrom(el, opts) {                                                // burst from the centre of an element
  if (!el) return;                                                                   // nothing to burst from
  const r = el.getBoundingClientRect();                                              // where it is
  burst(r.left + r.width / 2, r.top + r.height / 2, opts);                           // burst there
}                                                                                    // end of burstFrom

export function confetti(count = 160) {                                              // a celebration
  if (reduced() || !ctx) return;                                                     // no confetti for reduced motion
  list = list.concat(confettiParticles(innerWidth, innerHeight, count));             // add it
  run();                                                                             // animate
}                                                                                    // end of confetti
