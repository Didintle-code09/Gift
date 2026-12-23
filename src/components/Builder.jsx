// Builder.jsx: steps 1–5 (basket, leaves, flowers, note, review) with one big live bouquet on top
import React, { useEffect, useState } from 'react';                                  // React
import Bouquet from './Bouquet.jsx';                                                 // the live 3D bouquet
import ChoiceCard from './ChoiceCard.jsx';                                           // pickable cards
import Button from './Button.jsx';                                                   // magnetic buttons
import BigType from './BigType.jsx';                                                 // oversized headlines
import { PanelIn } from './Wipe.jsx';                                                // mask-wipe for step panels
import { useMagnetic } from '../hooks/useMagnetic.js';                               // magnetic swatches and pips
import { burstFrom } from '../lib/fx.js';                                            // sparkles
import { chars, LIMITS } from '../lib/link.js';                                      // character counting and limits
import { BASKETS, BASKET_NAMES, BASKET_COLORS, LEAVES, LEAF_NAMES, FLOWERS, FLOWER_NAMES, PALETTE_DOTS } from '../engine/geometry.js'; // options
import thumbLily from '../../design/thumb-lily.png';                                 // lily thumbnail
import thumbRose from '../../design/thumb-rose.png';                                 // rose thumbnail
import thumbTulip from '../../design/thumb-tulip.png';                               // tulip thumbnail
import thumbDaisy from '../../design/thumb-daisy.png';                               // daisy thumbnail
import thumbSun from '../../design/thumb-sunflower.png';                             // sunflower thumbnail

const THUMBS = { lily: thumbLily, rose: thumbRose, tulip: thumbTulip, daisy: thumbDaisy, sunflower: thumbSun }; // id → image
const PIPS = ['BASKET', 'LEAVES', 'FLOWERS', 'NOTE', 'DONE'];                        // the five progress labels
const TITLES = ['PICK THE BASKET', 'PICK THE LEAVES', 'PICK THE FLOWERS', 'WRITE THE NOTE', 'LOOKS LOVELY']; // step headlines
const SUBS = [                                                                       // one line under each headline
  'Start with something to hold it all. Every one is stitched in 3D.',               // step 1
  'Greenery first. It frames the flowers.',                                          // step 2
  'Mix up to 3 kinds. Then pick a colour.',                                          // step 3
  'Who is it for? Keep it short and sweet.',                                         // step 4
  'Spin it, zoom it, check the note. Then wrap it.'                                  // step 5
];                                                                                   // end of SUBS
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;                                     // colour array → CSS
const MINI = { detail: 50, interactive: false, autoZoom: false, fps: 30, spin: 0.55, ty: -0.66, scale: 1.55 }; // small card previews: cheap and close up

function Swatch({ color, on, label, onPick }) {                                      // one magnetic colour swatch
  const mag = useMagnetic(0.5);                                                      // magnetic ref
  return <button ref={mag} type="button" className={`swatch${on ? ' on' : ''}`} style={{ '--sw': color }} aria-label={label} aria-pressed={on} onClick={e => { onPick(); burstFrom(e.currentTarget, { count: 8, size: 3, speed: 140 }); }} />; // the swatch
}                                                                                    // end of Swatch

function Pip({ i, step, label, onGo }) {                                             // one progress pip
  const mag = useMagnetic(0.4);                                                      // magnetic ref
  const state = i + 1 < step ? 'done' : i + 1 === step ? 'now' : 'todo';             // done, current or still to do
  return (                                                                           // the pip
    <button ref={mag} type="button" className={`pip ${state}`} disabled={i + 1 >= step} onClick={() => onGo(i + 1)} aria-label={`Step ${i + 1}: ${label}`} aria-current={state === 'now' ? 'step' : undefined}> {/* tap a finished step to go back */}
      <i /><span>{label}</span>                                                       {/* the pixel bar and its label */}
    </button>                                                                        // end pip
  );                                                                                 // end of render
}                                                                                    // end of Pip

export default function Builder({ gift, setGift, step, setStep, onFinish, say }) {   // props: gift state, current step, finish action, toast
  const [dir, setDir] = useState(1);                                                 // which way the panel wipe goes
  const [shake, setShake] = useState({});                                            // card id → shake counter
  const [tried, setTried] = useState(false);                                         // tried to continue with missing names
  const set = patch => setGift(g => ({ ...g, ...patch }));                           // update part of the gift
  const go = s => { setDir(s > step ? 1 : -1); setStep(s); window.scrollTo(0, 0); }; // change step (with direction)
  useEffect(() => { setTried(false); }, [step]);                                     // forget the warning on a new step
  const nudge = id => setShake(s => ({ ...s, [id]: (s[id] || 0) + 1 }));             // shake one card

  const preview = {                                                                  // what the big bouquet shows: it grows as you build
    basket: gift.basket, basketColor: gift.basketColor,                              // always the container
    leaves: step >= 2 ? gift.leaves : 'none',                                        // leaves from step 2
    flowers: step >= 3 ? gift.flowers : [],                                          // flowers from step 3
    palette: gift.palette, baby: step >= 3 && gift.baby                              // palette and filler
  };                                                                                 // end preview

  const toggleFlower = f => {                                                        // pick or unpick a flower type
    const has = gift.flowers.includes(f);                                            // already picked?
    if (has && gift.flowers.length === 1) { nudge(f); say('KEEP AT LEAST ONE FLOWER'); return; } // never empty
    if (!has && gift.flowers.length >= 3) { nudge(f); say('MIX UP TO 3 KINDS'); return; } // never more than three
    set({ flowers: has ? gift.flowers.filter(x => x !== f) : gift.flowers.concat(f) }); // toggle it
  };                                                                                 // end of toggleFlower

  const namesOk = gift.to.trim() && gift.from.trim();                                // both names filled in?
  const next = () => {                                                               // NEXT / DONE pressed
    if (step === 4 && !namesOk) { setTried(true); say('ADD BOTH NAMES FIRST'); return; } // names are required
    if (step === 5) { onFinish(); return; }                                          // review done: wrap it
    go(step + 1);                                                                    // next step
  };                                                                                 // end of next
  const limit = (v, max) => Array.from(v).slice(0, max).join('');                    // cap text at max real characters (emoji safe)
  const count = chars(gift.message);                                                 // message length so far

  return (                                                                           // the builder
    <div className={`screen builder step-${step}`}>                                  {/* the builder screen */}
      <div className={`stage stage-main${step > 3 ? ' later' : ''}`}>                {/* the big live preview: steps 1–3 on phones, every step on wide screens */}
        <Bouquet cfg={preview} opts={{ autoZoom: false, detail: 128 }} label="Your bouquet so far" /> {/* rebuilds instantly as you pick */}
        <span className="stage-tag">{['the basket…', '…the leaves…', '…and the flowers', 'your bouquet', 'all yours'][step - 1]}</span> {/* it's being built */}
      </div>                                                                         {/* end stage */}
      <div className="side">                                                         {/* the controls column (a plain flow on phones) */}
      <nav className="pips" aria-label="Progress">                                   {/* five pixel pips */}
        {PIPS.map((p, i) => <Pip key={p} i={i} step={step} label={p} onGo={go} />)}  {/* each pip */}
      </nav>                                                                         {/* end pips */}
      <PanelIn k={step} dir={dir} className="panel">                                 {/* the step's options, wiping in */}
        <p className="kicker">STEP 0{step} <em>/ 05</em></p>                          {/* step number */}
        <BigType as="h2" text={TITLES[step - 1]} className="step-title" accent={['BASKET', 'LEAVES', 'FLOWERS', 'NOTE', 'LOVELY']} /> {/* oversized step headline */}
        <p className="sub">{SUBS[step - 1]}</p>                                       {/* one-line help */}

        {step === 1 && (<>                                                           {/* STEP 1: baskets */}
          <div className="cards cards-3">                                            {/* six containers */}
            {BASKETS.map(b => (                                                      // each container
              <ChoiceCard key={b} selected={gift.basket === b} onSelect={() => set({ basket: b })} label={BASKET_NAMES[b]}> {/* card */}
                <Bouquet cfg={{ basket: b, basketColor: gift.basketColor, leaves: 'none', flowers: [] }} opts={MINI} label={BASKET_NAMES[b]} /> {/* live 3D mini preview */}
              </ChoiceCard>                                                          // end card
            ))}                                                                      {/* end containers */}
          </div>                                                                     {/* end cards */}
          <p className="label">{gift.basket === 'vase' ? 'GLASS TINT' : gift.basket === 'kraft' ? 'RIBBON' : gift.basket === 'bucket' ? 'TIN TINT' : 'COLOUR'}</p> {/* what the colour changes */}
          <div className="swatches">                                                 {/* container colours */}
            {Object.entries(BASKET_COLORS).map(([id, c]) => <Swatch key={id} color={rgb(c)} on={gift.basketColor === id} label={`${id} colour`} onPick={() => set({ basketColor: id })} />)} {/* each colour */}
          </div>                                                                     {/* end swatches */}
        </>)}                                                                        {/* end step 1 */}

        {step === 2 && (                                                             // STEP 2: leaves
          <div className="cards cards-3">                                            {/* six leaf styles */}
            {LEAVES.map(l => (                                                       // each style
              <ChoiceCard key={l} selected={gift.leaves === l} onSelect={() => set({ leaves: l })} label={LEAF_NAMES[l]}> {/* card */}
                <Bouquet cfg={{ basket: gift.basket, basketColor: gift.basketColor, leaves: l, flowers: [] }} opts={{ ...MINI, ty: -0.45, scale: 1.3 }} label={LEAF_NAMES[l]} /> {/* live 3D mini preview */}
              </ChoiceCard>                                                          // end card
            ))}                                                                      {/* end styles */}
          </div>                                                                     // end cards
        )}                                                                           {/* end step 2 */}

        {step === 3 && (<>                                                           {/* STEP 3: flowers */}
          <p className="label">FLOWERS <em>· MIX UP TO 3 · {gift.flowers.length}/3</em></p> {/* the rule and the count */}
          <div className="cards cards-3">                                            {/* five flowers + baby's breath */}
            {FLOWERS.map(f => (                                                      // each flower
              <ChoiceCard key={f} selected={gift.flowers.includes(f)} shake={shake[f]} onSelect={() => toggleFlower(f)} label={FLOWER_NAMES[f]}> {/* card */}
                <img src={THUMBS[f]} alt="" width="160" height="160" draggable="false" /> {/* the cross-stitch thumbnail */}
              </ChoiceCard>                                                          // end card
            ))}                                                                      {/* end flowers */}
            <ChoiceCard selected={gift.baby} onSelect={() => set({ baby: !gift.baby })} label="+ Baby's breath" className="card-baby"> {/* the filler toggle */}
              <span className="baby-art" aria-hidden="true">{Array.from({ length: 25 }, (_, i) => <i key={i} />)}</span> {/* a little pixel puff */}
            </ChoiceCard>                                                            {/* end toggle */}
          </div>                                                                     {/* end cards */}
          <p className="label">COLOUR</p>                                            {/* palette */}
          <div className="swatches">                                                 {/* six palettes */}
            {Object.entries(PALETTE_DOTS).map(([id, c]) => <Swatch key={id} color={c} on={gift.palette === id} label={`${id} palette`} onPick={() => set({ palette: id })} />)} {/* each palette */}
          </div>                                                                     {/* end swatches */}
        </>)}                                                                        {/* end step 3 */}

        {step === 4 && (                                                             // STEP 4: the note
          <div className="form">                                                     {/* the fields */}
            <label className={`field${tried && !gift.to.trim() ? ' missing' : ''}`}> {/* To */}
              <span>TO</span>                                                         {/* label */}
              <input value={gift.to} onChange={e => set({ to: limit(e.target.value, LIMITS.to) })} placeholder="Your person" autoComplete="off" enterKeyHint="next" /> {/* input */}
            </label>                                                                 {/* end To */}
            <label className={`field${tried && !gift.from.trim() ? ' missing' : ''}`}> {/* From */}
              <span>FROM</span>                                                       {/* label */}
              <input value={gift.from} onChange={e => set({ from: limit(e.target.value, LIMITS.fr) })} placeholder="You" autoComplete="off" enterKeyHint="next" /> {/* input */}
            </label>                                                                 {/* end From */}
            <label className="field">                                                {/* Message */}
              <span>MESSAGE <em>(emoji ok)</em></span>                                {/* label */}
              <textarea value={gift.message} onChange={e => set({ message: limit(e.target.value, LIMITS.m) })} rows={4} placeholder="Flowers that never wilt, just like…" /> {/* input */}
            </label>                                                                 {/* end Message */}
            <p className={`counter${count >= LIMITS.m ? ' full' : ''}`} aria-live="polite"><b key={count}>{String(count).padStart(3, '0')}</b> / {LIMITS.m}</p> {/* the counter ticks on every change */}
          </div>                                                                     // end fields
        )}                                                                           {/* end step 4 */}

        {step === 5 && (<>                                                           {/* STEP 5: review */}
          <div className="stage stage-review">                                       {/* the finished bouquet */}
            <Bouquet cfg={gift} opts={{ detail: 132, scale: 1.1, ty: -0.22 }} label="Your finished bouquet" /> {/* auto-zooms every 11s */}
          </div>                                                                     {/* end stage */}
          <article className="note">                                                 {/* the message card */}
            <p className="note-to">FOR {gift.to.toUpperCase()}</p>                   {/* who it's for */}
            <p className="note-msg">{gift.message || '…'}</p>                        {/* the message */}
            <p className="note-from">— {gift.from}</p>                               {/* who it's from */}
          </article>                                                                 {/* end card */}
        </>)}                                                                        {/* end step 5 */}
      </PanelIn>                                                                     {/* end panel */}

      <footer className="dock">                                                      {/* Back and Next, pinned to the bottom */}
        <Button kind="ghost" onClick={() => go(step - 1)} disabled={step === 1} aria-label="Back">←</Button> {/* back */}
        <Button kind="pink" className={`next${step === 5 ? ' done' : ''}${step === 4 && !namesOk ? ' dim' : ''}`} onClick={next} sparkle={step === 5} strength={step === 5 ? 1.3 : 1}>{step === 5 ? 'DONE 🎁' : 'NEXT →'}</Button> {/* next / done */}
      </footer>                                                                      {/* end dock */}
      </div>                                                                         {/* end side */}
    </div>                                                                           // end builder
  );                                                                                 // end of render
}                                                                                    // end of Builder
