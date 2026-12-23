// ChoiceCard.jsx: a pickable card that pops and tilts when chosen, sparkles, and shakes when refused
import React, { useEffect, useRef } from 'react';                                    // React
import { useMagnetic } from '../hooks/useMagnetic.js';                               // magnetic pull
import { burstFrom } from '../lib/fx.js';                                            // pixel sparkles

export default function ChoiceCard({ selected, onSelect, label, sub, shake = 0, children, className = '' }) { // props
  const mag = useMagnetic(0.45);                                                     // a gentler pull for cards
  const el = useRef(null);                                                           // the card element
  const was = useRef(selected);                                                      // was it selected last render?
  const setRef = node => { el.current = node; mag(node); };                          // share the element with the magnet
  useEffect(() => {                                                                  // react to being chosen
    if (selected && !was.current && el.current) {                                    // it just became selected
      el.current.classList.remove('pop'); void el.current.offsetWidth; el.current.classList.add('pop'); // replay the pop + tilt
      burstFrom(el.current, { count: 14, size: 4, speed: 180, up: 60 });             // sparkles
    }                                                                                // end if
    was.current = selected;                                                          // remember
  }, [selected]);                                                                    // only when selection changes
  useEffect(() => {                                                                  // a refusal shake (e.g. a 4th flower)
    if (!shake || !el.current) return;                                               // nothing to do
    el.current.classList.remove('nope'); void el.current.offsetWidth; el.current.classList.add('nope'); // replay the shake
  }, [shake]);                                                                       // each new shake value replays it
  return (                                                                           // the card
    <button ref={setRef} type="button" className={`card${selected ? ' on' : ''} ${className}`} aria-pressed={selected} onClick={onSelect}> {/* a toggle button */}
      <span className="card-art">{children}</span>                                   {/* the preview (canvas or thumbnail) */}
      <span className="card-label">{label}</span>                                    {/* the name */}
      {sub ? <span className="card-sub">{sub}</span> : null}                         {/* an optional second line */}
      <span className="card-tick" aria-hidden="true" />                              {/* the pixel tick shown when chosen */}
    </button>                                                                        // end card
  );                                                                                 // end of render
}                                                                                    // end of ChoiceCard
