// Bouquet.jsx: React wrapper around the canvas renderer
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';   // React
import { createBouquet, cfgKey } from '../engine/renderer.js';                       // the renderer

const Bouquet = forwardRef(function Bouquet({ cfg, opts, run = true, className = '', label = 'A spinning cross-stitch bouquet' }, ref) { // props
  const canvas = useRef(null);                                                       // the canvas element
  const bq = useRef(null);                                                           // the live renderer
  useEffect(() => {                                                                  // create once on mount
    bq.current = createBouquet(canvas.current, cfg, opts);                           // make it
    if (run) bq.current.start();                                                     // start spinning if asked
    return () => { bq.current.destroy(); bq.current = null; };                       // clean up on unmount
  }, []);                                                                            // eslint-disable-line react-hooks/exhaustive-deps -- options are fixed per mount
  const key = cfgKey(cfg);                                                           // what the bouquet looks like, as a string
  useEffect(() => { if (bq.current) bq.current.set(cfg); }, [key]);                  // rebuild when the look changes
  useEffect(() => { if (!bq.current) return; if (run) bq.current.start(); else bq.current.stop(); }, [run]); // start / stop
  useImperativeHandle(ref, () => ({                                                  // what parents can call
    assemble: a => bq.current && bq.current.assemble(a),                             // the reassembly intro
    start: () => bq.current && bq.current.start(),                                   // start
    stop: () => bq.current && bq.current.stop()                                      // stop
  }), []);                                                                           // stable handle
  return <canvas ref={canvas} className={`bq ${className}`} role="img" aria-label={label} />; // the drawing surface
});                                                                                  // end of Bouquet

export default Bouquet;                                                              // export it
