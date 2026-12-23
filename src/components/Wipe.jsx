// Wipe.jsx: transitions. A full-screen pixel-grid wipe between screens, and the PanelIn mask reveal for step panels.
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';    // React
import { reduced } from '../lib/fx.js';                                              // reduced motion check

const STEP = 16, CELL_MS = 230;                                                      // delay between diagonals, and one cell's animation time
const COLORS = ['#e8336b', '#e8336b', '#ff8fb8', '#c42459', '#f6eee6'];              // mostly pink, a few cream stitches

const Wipe = forwardRef(function Wipe(_, ref) {                                      // the full-screen pixel wipe
  const [phase, setPhase] = useState('idle');                                        // idle | cover | reveal
  const [grid, setGrid] = useState({ cols: 0, rows: 0 });                            // the cell grid for this screen size
  const busy = useRef(false);                                                        // a wipe is running
  useImperativeHandle(ref, () => ({                                                  // what App calls
    run(swap) {                                                                      // cover the screen, swap content, uncover
      if (reduced() || busy.current) { swap(); return; }                             // instant for reduced motion (or if one is already running)
      busy.current = true;                                                           // lock
      const cols = innerWidth < 600 ? 8 : 14;                                        // cells across
      const size = innerWidth / cols;                                                // cell size in px
      const rows = Math.ceil(innerHeight / size);                                    // cells down
      setGrid({ cols, rows });                                                       // build the grid
      setPhase('cover');                                                             // start covering
      const total = (cols + rows) * STEP + CELL_MS;                                  // how long the cover takes
      setTimeout(() => {                                                             // fully covered
        swap();                                                                      // change the screen underneath
        window.scrollTo(0, 0);                                                       // new screens start at the top
        requestAnimationFrame(() => setPhase('reveal'));                             // then uncover
        setTimeout(() => { setPhase('idle'); busy.current = false; }, total + 40);   // done
      }, total);                                                                     // wait for the cover
    }                                                                                // end of run
  }), []);                                                                           // stable handle
  if (phase === 'idle') return null;                                                 // nothing on screen between wipes
  const cells = [];                                                                  // the cells
  for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) {          // every cell
    const d = (c + r) * STEP;                                                        // diagonal stagger
    cells.push(<i key={r * grid.cols + c} style={{ '--d': `${d}ms`, background: COLORS[(c * 7 + r * 3) % COLORS.length] }} />); // one stitch
  }                                                                                  // end loop
  return (                                                                           // the overlay
    <div className={`wipe ${phase}`} style={{ gridTemplateColumns: `repeat(${grid.cols}, 1fr)`, '--cell': `${CELL_MS}ms` }} aria-hidden="true"> {/* grid of stitches */}
      {cells}                                                                        {/* the stitches */}
    </div>                                                                           // end overlay
  );                                                                                 // end of render
});                                                                                  // end of Wipe

export default Wipe;                                                                 // export the wipe

export function PanelIn({ k, dir = 1, children, className = '' }) {                  // a panel that mask-wipes in whenever k changes
  return (                                                                           // keyed wrapper so React remounts (and replays) it
    <section key={k} className={`panel-in ${dir < 0 ? 'back' : ''} ${className}`}>  {/* clip-path mask animation */}
      <span className="stitchline" aria-hidden="true" />                             {/* a stitch line drawing across */}
      {children}                                                                     {/* the panel content */}
    </section>                                                                       // end panel
  );                                                                                 // end of render
}                                                                                    // end of PanelIn
