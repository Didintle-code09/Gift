// Petals.jsx: pixel petals drifting down behind the page (CSS transform animation only)
import React, { useMemo } from 'react';                                              // React

const COLORS = ['#e8336b', '#ff8fb8', '#f6eee6', '#d6387e', '#ff9abc'];              // petal colours

export default function Petals({ count = 16, className = '' }) {                     // how many petals
  const petals = useMemo(() => Array.from({ length: count }, (_, i) => {             // fixed random layout per mount
    const r = k => { const s = Math.sin((i + 1) * 78.233 + k * 12.9898) * 43758.5453; return s - Math.floor(s); }; // repeatable randomness
    return {                                                                         // one petal's style
      left: `${(r(1) * 100).toFixed(1)}%`,                                           // across the page
      '--px': `${2 + Math.round(r(2) * 2)}px`,                                       // pixel size of this petal
      '--c': COLORS[i % COLORS.length],                                              // its colour
      animationDuration: `${(11 + r(3) * 10).toFixed(1)}s`,                          // how long one fall takes
      animationDelay: `${(-r(4) * 20).toFixed(1)}s`,                                 // start part-way, so the sky is full at once
      '--sway': `${Math.round((r(5) - 0.5) * 90)}px`,                                // how far it sways sideways
      '--spin': `${Math.round((r(6) - 0.5) * 720)}deg`                               // how much it spins on the way down
    };                                                                               // end style
  }), [count]);                                                                      // only recompute if the count changes
  return (                                                                           // the petal layer
    <div className={`petals ${className}`} aria-hidden="true">                       {/* decorative */}
      {petals.map((s, i) => <i key={i} className="petal" style={s} />)}              {/* each petal */}
    </div>                                                                           // end layer
  );                                                                                 // end of render
}                                                                                    // end of Petals
