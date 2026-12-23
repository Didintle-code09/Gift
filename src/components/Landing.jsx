// Landing.jsx: oversized headline, spinning bouquet with parallax, two marquees, drifting petals, big magnetic BUILD
import React, { useEffect, useRef } from 'react';                                    // React
import BigType from './BigType.jsx';                                                 // interactive headline
import Marquee from './Marquee.jsx';                                                 // marquee bands
import Petals from './Petals.jsx';                                                   // drifting pixel petals
import Bouquet from './Bouquet.jsx';                                                 // the 3D bouquet
import Button from './Button.jsx';                                                   // magnetic button
import { reduced } from '../lib/fx.js';                                              // reduced motion check

const HERO = { basket: 'woven', basketColor: 'rose', leaves: 'classic', flowers: ['lily', 'rose'], palette: 'stargazer', baby: true }; // the showcase bouquet

export default function Landing({ onBuild }) {                                       // props: what BUILD does
  const root = useRef(null);                                                         // the landing element (holds the parallax variables)
  useEffect(() => {                                                                  // parallax: scroll + pointer + tilt
    if (reduced()) return;                                                           // no parallax for reduced motion
    const el = root.current;                                                         // the element
    let raf = 0, sy = 0, mx = 0, my = 0, cx = 0, cyy = 0;                            // targets and smoothed values
    const write = () => {                                                            // one smoothing frame
      raf = 0;                                                                       // fired
      cx += (mx - cx) * 0.12; cyy += (my - cyy) * 0.12;                              // ease towards the pointer
      el.style.setProperty('--sy', sy.toFixed(1));                                   // scroll position
      el.style.setProperty('--mx', cx.toFixed(3)); el.style.setProperty('--my', cyy.toFixed(3)); // pointer / tilt
      if (Math.abs(mx - cx) > 0.002 || Math.abs(my - cyy) > 0.002) raf = requestAnimationFrame(write); // keep easing
    };                                                                               // end of write
    const ask = () => { if (!raf) raf = requestAnimationFrame(write); };            // schedule a write
    const onScroll = () => { sy = window.scrollY; ask(); };                          // page scrolled
    const onPointer = e => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; ask(); }; // pointer moved (-1..1)
    const onTilt = e => { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 30)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); ask(); }; // phone tilted
    window.addEventListener('scroll', onScroll, { passive: true });                  // listen for scroll
    window.addEventListener('pointermove', onPointer, { passive: true });            // listen for the pointer
    window.addEventListener('deviceorientation', onTilt, { passive: true });         // listen for tilt (where allowed)
    return () => {                                                                   // cleanup
      cancelAnimationFrame(raf);                                                     // stop easing
      window.removeEventListener('scroll', onScroll); window.removeEventListener('pointermove', onPointer); window.removeEventListener('deviceorientation', onTilt); // unlisten
    };                                                                               // end cleanup
  }, []);                                                                            // once
  return (                                                                           // the page
    <div className="screen landing" ref={root}>                                      {/* the landing screen */}
      <div className="para para-back" aria-hidden="true"><Petals count={18} /></div> {/* far petals: move the most */}
      <header className="topbar">                                                    {/* brand bar */}
        <span className="logo">GIFTED<b>✿</b></span>                                 {/* wordmark */}
        <span className="by">MORATAMOTHO DEVS</span>                                 {/* studio */}
      </header>                                                                      {/* end brand bar */}
      <BigType text="BUILD A BOUQUET FOR YOUR LOVED ONE" className="mega" accent={['BOUQUET', 'LOVED']} /> {/* the headline is the design */}
      <div className="hero para para-mid">                                           {/* the bouquet, on its own parallax layer */}
        <div className="hero-glow" aria-hidden="true" />                             {/* a soft pink stitch-grid glow behind it */}
        <Bouquet cfg={HERO} opts={{ detail: 132, scale: 1.1, ty: -0.22 }} label="A spinning cross-stitch bouquet of lilies and roses in a woven basket" /> {/* drag to spin, tap to zoom */}
        <span className="hint">drag · tap to zoom</span>                             {/* gesture hint */}
      </div>                                                                         {/* end hero */}
      <Marquee text="BUILD A BOUQUET ✿ FOR YOUR PERSON ✿ FLOWERS THAT NEVER WILT ✿" variant="pink" speed={22} /> {/* band one, sliding left */}
      <div className="cta">                                                          {/* the call to action */}
        <Button kind="pink" className="build pulse" onClick={onBuild} sparkle strength={1.3}>BUILD ✿</Button> {/* the heartbeat button */}
        <p className="lede">Pick a basket, leaves and flowers. Write a note. Send <b>one link</b>.</p> {/* how it works, in one line */}
      </div>                                                                         {/* end cta */}
      <Marquee text="LILIES ✿ ROSES ✿ TULIPS ✿ DAISIES ✿ SUNFLOWERS ✿" variant="cream" reverse speed={26} /> {/* band two, sliding right */}
      <ol className="how">                                                           {/* the steps, as an editorial list */}
        <li><b>01</b> basket</li><li><b>02</b> leaves</li><li><b>03</b> flowers</li><li><b>04</b> note</li><li><b>05</b> one link</li> {/* five steps */}
      </ol>                                                                          {/* end list */}
      <footer className="foot">no app · no account · works offline · moratamothodevs.co.za</footer> {/* footer */}
    </div>                                                                           // end landing
  );                                                                                 // end of render
}                                                                                    // end of Landing
