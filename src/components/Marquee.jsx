// Marquee.jsx: an endless band of text sliding left or right (transform only, stops for reduced motion)
import React from 'react';                                                           // React

export default function Marquee({ text, reverse = false, variant = 'pink', speed = 18 }) { // text, direction, colour style, seconds per loop
  const run = Array.from({ length: 4 }, () => text).join(' ');                       // repeat so one half is always wider than the screen
  return (                                                                           // the band
    <div className={`marquee marquee-${variant}`} aria-hidden="true">                {/* decorative, so screen readers skip it */}
      <div className={`marquee-track${reverse ? ' rev' : ''}`} style={{ animationDuration: `${speed}s` }}> {/* the sliding track */}
        <span>{run}&nbsp;</span>                                                     {/* first copy */}
        <span>{run}&nbsp;</span>                                                     {/* second copy, so the loop is seamless */}
      </div>                                                                         {/* end track */}
    </div>                                                                           // end band
  );                                                                                 // end of render
}                                                                                    // end of Marquee
