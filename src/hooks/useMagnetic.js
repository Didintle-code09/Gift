// useMagnetic.js: buttons pull towards the cursor or finger within about 60px, then spring back
// One shared pointer listener serves every magnetic element. Reads happen in the event, writes in rAF,
// and the pull uses the CSS `translate` property so it never fights the `transform` used by press and pop animations.
import { useCallback, useRef } from 'react';                                         // React hooks

const items = new Set();                                                             // every live magnetic element
let raf = 0, listening = false;                                                      // loop and listener state
const RANGE = 60;                                                                    // how far outside the button the pull reaches (px)
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; // less motion?

function onMove(e) {                                                                 // the pointer moved somewhere on the page
  if (calm()) return;                                                                // no magnet for reduced motion
  for (const it of items) {                                                          // check every magnetic element
    const r = it.el.getBoundingClientRect();                                         // where it is (includes the current pull)
    const cx = r.left + r.width / 2 - it.x, cy = r.top + r.height / 2 - it.y;        // its resting centre
    const dx = e.clientX - cx, dy = e.clientY - cy;                                  // pointer offset from the centre
    const ex = Math.max(0, Math.abs(dx) - r.width / 2), ey = Math.max(0, Math.abs(dy) - r.height / 2); // distance outside the edges
    const out = Math.hypot(ex, ey);                                                  // distance from the button's edge
    if (out < RANGE) {                                                               // inside the magnetic field
      const pull = (1 - out / RANGE) * it.strength;                                  // stronger when closer
      const max = Math.min(14, r.height * 0.3);                                      // never drift too far
      it.tx = Math.max(-max, Math.min(max, dx * pull * 0.22));                       // target x
      it.ty = Math.max(-max, Math.min(max, dy * pull * 0.3));                        // target y
    } else { it.tx = 0; it.ty = 0; }                                                 // outside: go home
  }                                                                                  // end loop
  if (!raf) raf = requestAnimationFrame(step);                                       // animate towards the targets
}                                                                                    // end of onMove

function onLeave() { for (const it of items) { it.tx = 0; it.ty = 0; } if (!raf) raf = requestAnimationFrame(step); } // pointer left: all spring home

function step() {                                                                    // one spring frame
  raf = 0;                                                                           // this frame fired
  let moving = false;                                                                // does anything still need to move?
  for (const it of items) {                                                          // each element
    it.vx = (it.vx + (it.tx - it.x) * 0.2) * 0.72;                                   // spring towards the target, with damping
    it.vy = (it.vy + (it.ty - it.y) * 0.2) * 0.72;                                   // same for y
    it.x += it.vx; it.y += it.vy;                                                    // move
    if (Math.abs(it.tx - it.x) > 0.05 || Math.abs(it.vx) > 0.05 || Math.abs(it.ty - it.y) > 0.05 || Math.abs(it.vy) > 0.05) moving = true; // still settling
    else { it.x = it.tx; it.y = it.ty; }                                             // snap when close enough
    it.el.style.translate = `${it.x.toFixed(2)}px ${it.y.toFixed(2)}px`;             // write (transform-only, no layout)
  }                                                                                  // end loop
  if (moving) raf = requestAnimationFrame(step);                                     // keep going until settled
}                                                                                    // end of step

function listen() {                                                                  // add the shared listeners once
  if (listening) return;                                                             // already listening
  listening = true;                                                                  // remember
  window.addEventListener('pointermove', onMove, { passive: true });                 // mouse and finger moves
  window.addEventListener('pointerdown', onMove, { passive: true });                 // a finger landing near a button also pulls it
  document.addEventListener('pointerleave', onLeave);                                // the mouse left the window
  window.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') onLeave(); }, { passive: true }); // a finger lifting lets go
}                                                                                    // end of listen

export function useMagnetic(strength = 1) {                                          // returns a ref callback for any element
  const item = useRef(null);                                                         // this element's spring state
  return useCallback(el => {                                                         // React calls this with the element (or null)
    if (item.current) { items.delete(item.current); item.current = null; }           // forget the old element
    if (!el) return;                                                                 // unmounting
    item.current = { el, strength, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };         // fresh spring state
    items.add(item.current);                                                         // join the shared set
    listen();                                                                        // make sure the listener exists
  }, [strength]);                                                                    // a new strength makes a new callback
}                                                                                    // end of useMagnetic
