// Button.jsx: the one button used everywhere: magnetic, presses down 2px, optional pixel sparkle on tap
import React from 'react';                                                           // React
import { useMagnetic } from '../hooks/useMagnetic.js';                               // the magnetic pull
import { burst } from '../lib/fx.js';                                                // pixel sparkles

export default function Button({ kind = 'pink', className = '', href, onClick, sparkle = false, strength = 1, children, ...rest }) { // props
  const mag = useMagnetic(strength);                                                 // magnetic ref
  const cls = `btn btn-${kind} ${className}`;                                        // classes: base + variant + extras
  const click = e => {                                                               // tap handler
    if (sparkle) burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, { count: 12, size: 4, speed: 200 }); // little sparkle where it was pressed
    if (onClick) onClick(e);                                                         // the caller's action
  };                                                                                 // end of click
  if (href) return <a ref={mag} className={cls} href={href} onClick={click} {...rest}>{children}</a>; // a link styled as a button
  return <button ref={mag} type="button" className={cls} onClick={click} {...rest}>{children}</button>; // a real button
}                                                                                    // end of Button
