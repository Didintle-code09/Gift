// Receiver.jsx: From X · Something for Y, a wobbling box, TAP TO UNWRAP → the signature moment
// (shake → ribbon unties → lid flies off → box bursts into stitches → stitches fly up and reassemble into the bouquet)
// → the message types out letter by letter → SEND ONE BACK
import React, { useEffect, useRef, useState } from 'react';                          // React
import Bouquet from './Bouquet.jsx';                                                 // the 3D bouquet
import GiftBox from './GiftBox.jsx';                                                 // the pixel gift box
import BigType from './BigType.jsx';                                                 // oversized headline
import Button from './Button.jsx';                                                   // magnetic buttons
import Petals from './Petals.jsx';                                                   // drifting petals
import { useMagnetic } from '../hooks/useMagnetic.js';                               // the box is a magnetic button too
import { burst, reduced } from '../lib/fx.js';                                       // stitch burst

export default function Receiver({ gift, preview, onSendBack, onBack }) {            // props
  const [stage, setStage] = useState('closed');                                      // closed → opening → open
  const [typed, setTyped] = useState(0);                                             // how many letters of the message are showing
  const bq = useRef(null);                                                           // the bouquet handle
  const stageEl = useRef(null);                                                      // the stage element
  const mag = useMagnetic(0.6);                                                      // magnetic box button
  const letters = Array.from(gift.message || '');                                    // the message as real characters (emoji safe)
  const open = () => { if (stage === 'closed') setStage('opening'); };              // TAP TO UNWRAP
  const onBurst = L => {                                                             // the box just burst: hand its stitches to the bouquet
    const r = stageEl.current.getBoundingClientRect();                               // the stage on screen
    burst(r.left + L.x + L.w / 2, r.top + L.y + L.h / 2, { count: 46, size: Math.max(4, L.cell), speed: 420, up: 220, life: 1.1 }); // the box flies apart
    setStage('open');                                                                // show the bouquet
    if (bq.current) { bq.current.start(); bq.current.assemble({ x: L.x + L.w / 2, y: L.y + L.h / 2, w: L.w, h: L.h, duration: 2000 }); } // stitches fly up and reassemble
  };                                                                                 // end of onBurst
  useEffect(() => {                                                                  // type the message out once the bouquet has formed
    if (stage !== 'open') return;                                                    // not yet
    if (reduced()) { setTyped(letters.length); return; }                             // reduced motion: show it all at once
    let i = 0, timer = 0;                                                            // letter counter, timer id
    const start = setTimeout(function tick() {                                       // wait for the bouquet, then type
      i += 1; setTyped(i);                                                           // one more letter
      if (i < letters.length) timer = setTimeout(tick, letters[i - 1] === ' ' ? 24 : 42); // spaces are quicker
    }, 1500);                                                                        // starts as the bouquet settles
    return () => { clearTimeout(start); clearTimeout(timer); };                      // cleanup
  }, [stage]);                                                                       // eslint-disable-line react-hooks/exhaustive-deps -- runs once per stage
  const finished = stage === 'open' && typed >= letters.length;                      // the whole message is showing
  return (                                                                           // the screen
    <div className={`screen receiver ${stage}`}>                                     {/* the receiver screen */}
      <Petals count={12} className="soft" />                                         {/* petals */}
      {preview ? <Button kind="text" className="back-link" onClick={onBack}>← back to your link</Button> : null} {/* only when the sender previews */}
      <p className="kicker center">FROM {gift.from.toUpperCase()} <em>· SOMETHING FOR {gift.to.toUpperCase()}</em></p> {/* From X · Something for Y */}
      <BigType text={stage === 'closed' ? 'SOMETHING FOR YOU' : `FOR ${gift.to.toUpperCase()}`} className="mega mega-recv center" accent={['YOU', gift.to.toUpperCase()]} /> {/* headline */}
      <div className="recv-stage" ref={stageEl}>                                     {/* the stage: box and bouquet share it */}
        <div className={`recv-bq${stage === 'open' ? ' show' : ''}`}>                {/* the bouquet layer, hidden until the burst */}
          <Bouquet ref={bq} cfg={gift} run={false} opts={{ detail: 132, scale: 1.08, ty: -0.25 }} label={`A bouquet from ${gift.from}`} /> {/* not running until it's unwrapped */}
        </div>                                                                       {/* end bouquet layer */}
        {stage !== 'open' && (                                                       // the box, until it bursts
          <button ref={mag} type="button" className="box-btn" onClick={open} aria-label="Tap to unwrap your gift"> {/* the whole box is the button */}
            <GiftBox opening={stage === 'opening'} onBurst={onBurst} />              {/* the pixel box */}
          </button>                                                                  // end box button
        )}                                                                           {/* end box */}
      </div>                                                                         {/* end stage */}
      {stage === 'closed' && <p className="tap blink">TAP TO UNWRAP</p>}             {/* the blinking call to action */}
      {stage === 'open' && typed > 0 && (                                           // after the burst, once typing starts: the note
        <article className="note note-recv" aria-live="polite">                      {/* the message card */}
          <p className="note-msg">{letters.slice(0, typed).join('')}<span className={`caret${finished ? ' off' : ''}`} aria-hidden="true" /></p> {/* typed so far, with a caret */}
          <p className={`note-from${finished ? ' in' : ''}`}>— {gift.from}</p>      {/* signed when it's done */}
        </article>                                                                   // end card
      )}                                                                             {/* end note */}
      {finished && (                                                                 // the way back
        <div className="actions in">                                                 {/* fades up when the note is done */}
          <Button kind="pink" className="wide" onClick={onSendBack} sparkle>SEND ONE BACK 💐</Button> {/* the builder, names swapped */}
          <p className="small center">drag the bouquet · tap to zoom</p>             {/* gesture hint */}
        </div>                                                                       // end actions
      )}                                                                             {/* end actions */}
    </div>                                                                           // end screen
  );                                                                                 // end of render
}                                                                                    // end of Receiver
