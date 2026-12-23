// BigType.jsx: oversized headline whose letters rise in, lift and recolour on hover, and scatter as pixels on tap
import React, { useRef } from 'react';                                               // React
import { burst } from '../lib/fx.js';                                                // pixel scatter

export default function BigType({ text, as: Tag = 'h1', className = '', accent = [] }) { // text, element, extra class, words to colour pink
  const n = useRef(0);                                                               // running letter index for the stagger
  n.current = 0;                                                                     // restart counting on each render
  const scatter = e => {                                                             // a letter was tapped
    const el = e.target.closest('.ch');                                              // the letter
    if (!el) return;                                                                 // tapped a gap
    const r = el.getBoundingClientRect();                                            // where it is
    burst(r.left + r.width / 2, r.top + r.height / 2, { count: 16, size: Math.max(3, r.height / 9), speed: 260, colors: ['#f6eee6', '#e8336b', '#ff8fb8'] }); // pixels fly off it
    el.classList.remove('scatter');                                                  // restart the scatter animation
    void el.offsetWidth;                                                             // (force the restart)
    el.classList.add('scatter');                                                     // play it
  };                                                                                 // end of scatter
  const words = text.split(' ');                                                     // split into words (lines only break between words)
  return (                                                                           // the headline
    <Tag className={`bigtype ${className}`} aria-label={text} onPointerDown={scatter}> {/* the readable text lives in aria-label */}
      {words.map((w, wi) => (                                                        // each word
        <span className={`w${accent.includes(w) ? ' accent' : ''}`} key={wi} aria-hidden="true"> {/* a word that never breaks */}
          {Array.from(w).map((c, ci) => <span className="ch" key={ci} style={{ '--i': n.current++ }}>{c}</span>)} {/* each letter, with its stagger index */}
        </span>                                                                      // end word
      ))}                                                                            {/* end words */}
    </Tag>                                                                           // end headline
  );                                                                                 // end of render
}                                                                                    // end of BigType
