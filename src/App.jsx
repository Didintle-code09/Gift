// App.jsx: which screen is showing, the gift being built, transitions, toasts and the fx overlay
import React, { useCallback, useEffect, useRef, useState } from 'react';            // React
import Landing from './components/Landing.jsx';                                      // screen 0
import Builder from './components/Builder.jsx';                                      // steps 1–5
import Done from './components/Done.jsx';                                            // step 6
import Receiver from './components/Receiver.jsx';                                    // the receiver
import Wipe from './components/Wipe.jsx';                                            // pixel-grid transitions
import { mountFx } from './lib/fx.js';                                               // sparkles and confetti overlay
import { readHash, clearHash, giftUrl, encodeGift } from './lib/link.js';            // the link
import { stats } from './engine/renderer.js';                                        // render timings (for testing)

export const EMPTY = {                                                               // a fresh gift
  basket: 'woven', basketColor: 'natural', leaves: 'classic',                        // container, its colour, leaves
  flowers: ['lily'], palette: 'stargazer', baby: false,                              // flowers, palette, filler
  to: '', from: '', message: ''                                                      // the note
};                                                                                   // end of EMPTY

function initial() {                                                                 // what to show on first load
  const h = readHash();                                                              // what the link holds
  if (h.kind === 'gift') return { view: 'receiver', gift: h.gift, broken: false };   // a real gift: unwrap it
  if (h.kind === 'broken') { clearHash(); return { view: 'landing', gift: null, broken: true }; } // a broken link: back to the landing page
  return { view: 'landing', gift: null, broken: false };                             // nothing: the landing page
}                                                                                    // end of initial

export default function App() {                                                      // the app
  const [boot] = useState(initial);                                                  // decided once on load
  const [view, setView] = useState(boot.view);                                       // landing | builder | done | receiver
  const [gift, setGift] = useState(EMPTY);                                           // the gift being built
  const [step, setStep] = useState(1);                                               // builder step 1–5
  const [received, setReceived] = useState(boot.gift);                               // the gift being opened
  const [preview, setPreview] = useState(false);                                     // is the sender previewing their own gift?
  const [toast, setToast] = useState({ msg: '', n: 0 });                             // the toast message
  const wipe = useRef(null);                                                         // the wipe controller
  const fx = useRef(null);                                                           // the fx overlay canvas
  const link = useRef('');                                                           // the last link made

  const say = useCallback(msg => setToast(t => ({ msg, n: t.n + 1 })), []);          // show a toast
  useEffect(() => { if (!toast.msg) return; const t = setTimeout(() => setToast(s => ({ ...s, msg: '' })), 2200); return () => clearTimeout(t); }, [toast.n]); // hide it after a moment
  useEffect(() => mountFx(fx.current), []);                                          // attach the fx overlay
  useEffect(() => { if (boot.broken) say('THAT LINK WAS BROKEN · BUILD ONE INSTEAD'); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once
  useEffect(() => { window.__gifted = { stats }; }, []);                             // expose render timings to the test suite
  useEffect(() => { document.documentElement.dataset.view = view; }, [view]);        // let CSS (and tests) know the screen
  const firstRun = useRef(true);                                                     // skip the clear on first load (keeps the broken-link toast)
  useEffect(() => { if (firstRun.current) { firstRun.current = false; return; } setToast(t => (t.msg ? { ...t, msg: '' } : t)); }, [view, step]); // a new screen or step clears any old toast

  const go = useCallback((next, before) => {                                         // change screen behind a pixel wipe
    const swap = () => { if (before) before(); setView(next); };                    // the change itself
    if (wipe.current) wipe.current.run(swap); else swap();                           // wipe if we can
  }, []);                                                                            // stable

  useEffect(() => {                                                                  // a gift link pasted or opened while the app is running
    const onHash = () => {                                                           // the hash changed
      const h = readHash();                                                          // read it
      if (h.kind === 'gift') { const own = location.href === link.current; go('receiver', () => { setReceived(h.gift); setPreview(own); }); } // open it
      else if (h.kind === 'broken') { clearHash(); say('THAT LINK WAS BROKEN'); go('landing'); } // broken: home
    };                                                                               // end of onHash
    window.addEventListener('hashchange', onHash);                                   // listen
    return () => window.removeEventListener('hashchange', onHash);                   // cleanup
  }, [go, say]);                                                                     // stable deps

  const finish = () => {                                                             // review finished: make the link
    link.current = giftUrl(gift);                                                    // the full link
    go('done');                                                                      // to the done screen
  };                                                                                 // end of finish
  const fresh = patch => { clearHash(); setGift({ ...EMPTY, ...patch }); setStep(1); setPreview(false); }; // start a new gift

  return (                                                                           // the app shell
    <div className="app">                                                            {/* centred column, max 440px */}
      {view === 'landing' && <Landing onBuild={() => go('builder', () => setStep(1))} />} {/* screen 0 */}
      {view === 'builder' && <Builder gift={gift} setGift={setGift} step={step} setStep={setStep} onFinish={finish} say={say} />} {/* steps 1–5 */}
      {view === 'done' && <Done gift={gift} link={link.current} say={say}              // step 6
        onPreview={() => { location.hash = encodeGift(gift); }}                     // open the gift as the receiver would
        onAnother={() => go('builder', () => fresh({}))}                             // start over
        onEdit={() => go('builder', () => setStep(5))} />}                           {/* back to the review */}
      {view === 'receiver' && received && <Receiver key={JSON.stringify(received)} gift={received} preview={preview} // the receiver
        onBack={() => go('done', () => clearHash())}                                 // sender preview: back to the link
        onSendBack={() => go('builder', () => fresh({ to: received.from, from: received.to }))} />} {/* reply with the names swapped */}
      <canvas ref={fx} className="fx" aria-hidden="true" />                          {/* sparkles and confetti */}
      <Wipe ref={wipe} />                                                            {/* pixel-grid transitions */}
      <div className={`toast${toast.msg ? ' show' : ''}`} role="status" aria-live="polite">{toast.msg}</div> {/* the toast */}
    </div>                                                                           // end shell
  );                                                                                 // end of render
}                                                                                    // end of App
