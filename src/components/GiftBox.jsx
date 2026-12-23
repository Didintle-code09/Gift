// GiftBox.jsx: the pixel gift box. Idles with a wobble; when opening it shakes 3 times,
// the ribbon unties, the lid flies off and the box bursts into stitches (which the bouquet then reassembles from)
import React, { useEffect, useRef } from 'react';                                    // React
import { drawBox, boxLayout, PHASES } from '../lib/draw.js';                         // the box drawing
import { reduced } from '../lib/fx.js';                                              // reduced motion check

export default function GiftBox({ opening = false, onBurst, onDone, className = '', duration = 2100 }) { // props
  const canvas = useRef(null);                                                       // the canvas
  const cb = useRef({ onBurst, onDone });                                            // latest callbacks without restarting the loop
  cb.current = { onBurst, onDone };                                                  // keep them fresh
  const openAt = useRef(0);                                                          // when opening started (0 = closed)
  useEffect(() => { if (opening && !openAt.current) openAt.current = performance.now(); }, [opening]); // start the unwrap clock
  useEffect(() => {                                                                  // the draw loop
    const cv = canvas.current, ctx = cv.getContext('2d');                            // canvas and context
    const calm = reduced();                                                          // less motion?
    let raf = 0, w = 0, h = 0, burstSent = false, doneSent = false, visible = true;  // loop state
    const t0 = performance.now();                                                    // idle clock start
    const size = () => {                                                             // match the element size
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);                       // capped pixel ratio
      w = cv.clientWidth; h = cv.clientHeight;                                       // CSS size
      cv.width = Math.max(1, Math.floor(w * dpr)); cv.height = Math.max(1, Math.floor(h * dpr)); // real pixels
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);                                        // draw in CSS px
    };                                                                               // end of size
    const ro = new ResizeObserver(size); ro.observe(cv);                             // keep it sized
    const io = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }); // pause off screen
    io.observe(cv);                                                                  // watch it
    size();                                                                          // size now
    function frame(now) {                                                            // one frame
      raf = 0;                                                                       // fired
      if (!visible || document.hidden) return;                                       // paused
      const dur = calm ? 350 : duration;                                             // reduced motion: a quick change
      const p = openAt.current ? Math.min(1, (now - openAt.current) / dur) : 0;      // unwrap progress
      const L = drawBox(ctx, w, h, p, (now - t0) / 1000, calm);                      // draw (returns the box rectangle)
      if (p >= PHASES.lid && !burstSent) { burstSent = true; if (cb.current.onBurst) cb.current.onBurst(L); } // the burst starts: hand over to the bouquet
      if (p >= 1 && !doneSent) { doneSent = true; if (cb.current.onDone) cb.current.onDone(); return; } // finished: stop drawing
      raf = requestAnimationFrame(frame);                                            // next frame
    }                                                                                // end of frame
    const onVis = () => { if (!raf) raf = requestAnimationFrame(frame); };           // resume when the tab returns
    document.addEventListener('visibilitychange', onVis);                            // watch the tab
    raf = requestAnimationFrame(frame);                                              // start
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis); }; // cleanup
  }, [duration]);                                                                    // restart only if the duration changes
  return <canvas ref={canvas} className={`giftbox ${className}`} aria-hidden="true" />; // the drawing surface
}                                                                                    // end of GiftBox

export { boxLayout };                                                                // re-export, so the receiver can line the bouquet up with the box
