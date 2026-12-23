// Done.jsx: confetti, YOUR GIFT IS READY, the link, and every way to send it
import React, { useEffect, useRef, useState } from 'react';                          // React
import BigType from './BigType.jsx';                                                 // oversized headline
import Marquee from './Marquee.jsx';                                                 // thin marquee band
import Button from './Button.jsx';                                                   // magnetic buttons
import GiftBox from './GiftBox.jsx';                                                 // the wrapped box
import Petals from './Petals.jsx';                                                   // drifting petals
import { confetti } from '../lib/fx.js';                                             // the celebration

async function copyText(text) {                                                      // copy to the clipboard, with an old-browser fallback
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* fall through to the fallback */ } // modern API
  const ta = document.createElement('textarea');                                     // a hidden text box
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; // off to the side, invisible
  document.body.appendChild(ta); ta.select();                                        // select its text
  let ok = false;                                                                    // did it work?
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }               // the legacy copy command
  document.body.removeChild(ta);                                                     // tidy up
  return ok;                                                                         // result
}                                                                                    // end of copyText

export default function Done({ gift, link, onPreview, onAnother, onEdit, say }) {    // props
  const [copied, setCopied] = useState(0);                                           // copy counter (replays the stitch line)
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'; // native share sheet available?
  const box = useRef(null);                                                          // the link box
  useEffect(() => { const t = setTimeout(() => confetti(170), 180); return () => clearTimeout(t); }, []); // confetti once the wipe has cleared
  const text = `${gift.to}, I built you a bouquet that never wilts 💐 Tap to unwrap it: ${link}`; // the share message
  const wa = `https://wa.me/?text=${encodeURIComponent(text)}`;                      // WhatsApp share link
  const copy = async () => {                                                         // COPY LINK
    const ok = await copyText(link);                                                 // copy it
    if (ok) { setCopied(c => c + 1); say('LINK COPIED ✿'); }                         // success: stitch line + toast
    else { say('COPY FAILED · SELECT THE LINK'); if (box.current) window.getSelection().selectAllChildren(box.current); } // failure: select it for them
  };                                                                                 // end of copy
  const share = async () => {                                                        // SHARE (native sheet)
    try { await navigator.share({ title: 'A bouquet for you', text: `${gift.to}, I built you a bouquet 💐`, url: link }); } // open the sheet
    catch (e) { if (e && e.name !== 'AbortError') say('SHARING FAILED · TRY COPY'); } // cancelled is fine; real errors get a toast
  };                                                                                 // end of share
  return (                                                                           // the screen
    <div className="screen done">                                                    {/* the done screen */}
      <Petals count={10} className="soft" />                                         {/* a few petals */}
      <Marquee text="WRAPPED ✿ READY TO SEND ✿ FLOWERS THAT NEVER WILT ✿" variant="thin" speed={16} /> {/* the thin band */}
      <p className="kicker">DONE <em>· FOR {gift.to.toUpperCase()}</em></p>         {/* who it's for */}
      <BigType text="YOUR GIFT IS READY" className="mega mega-done" accent={['READY']} /> {/* the headline */}
      <div className="done-box"><GiftBox /></div>                                    {/* the wrapped box, wobbling */}
      <p className="label">YOUR GIFT LINK</p>                                        {/* link label */}
      <div className={`linkbox${copied ? ' copied' : ''}`}>                          {/* the link box */}
        <span key={copied} className="stitchrun" aria-hidden="true" />               {/* the stitch line that runs across on copy */}
        <code ref={box} className="link">{link}</code>                               {/* the full link, selectable */}
      </div>                                                                         {/* end link box */}
      <p className="small">{link.length} characters · the whole gift lives inside the link</p> {/* reassurance */}
      <div className="actions">                                                      {/* the buttons */}
        <Button kind="pink" href={wa} target="_blank" rel="noopener noreferrer" className="wide">SEND ON WHATSAPP</Button> {/* WhatsApp */}
        <div className="row2">                                                       {/* two side-by-side */}
          <Button kind="ghost" onClick={copy}>COPY LINK</Button>                     {/* copy */}
          {canShare ? <Button kind="ghost" onClick={share}>SHARE</Button> : <Button kind="ghost" onClick={onPreview}>PREVIEW</Button>} {/* share sheet where it exists */}
        </div>                                                                       {/* end row */}
        <div className="row2">                                                       {/* two more */}
          {canShare ? <Button kind="ghost" onClick={onPreview}>PREVIEW GIFT</Button> : <Button kind="ghost" onClick={onEdit}>← EDIT</Button>} {/* preview */}
          <Button kind="ghost" onClick={onAnother}>MAKE ANOTHER</Button>             {/* start over */}
        </div>                                                                       {/* end row */}
        {canShare ? <Button kind="text" onClick={onEdit}>← edit this gift</Button> : null} {/* edit, when it isn't in the grid */}
      </div>                                                                         {/* end actions */}
    </div>                                                                           // end screen
  );                                                                                 // end of render
}                                                                                    // end of Done
