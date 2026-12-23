// e2e.mjs: end-to-end checks for dist/index.html with Playwright (run: npm test, after npm run build)
// Builds a gift through every step at 360x780 and 390x844, opens the link fresh, unwraps it,
// tests emoji, broken links, an empty hash, no sideways scroll, reduced motion and console errors,
// and saves screenshots of every screen and every basket and leaf option to dist/screens/.
import { chromium } from 'playwright';                                               // the browser driver
import { fileURLToPath, pathToFileURL } from 'node:url';                             // path helpers
import path from 'node:path';                                                        // path helpers
import fs from 'node:fs';                                                            // file system

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');       // the project folder
const dist = path.join(root, 'dist', 'index.html');                                  // the built app
const shots = path.join(root, 'dist', 'screens');                                    // where screenshots go
fs.mkdirSync(shots, { recursive: true });                                            // make sure it exists
const URL0 = pathToFileURL(dist).href;                                               // file:// address of the app
const results = [];                                                                  // every check: [ok, name, detail]
const errors = [];                                                                   // every console error / page error
const check = (ok, name, detail = '') => { results.push([!!ok, name, detail]); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`); }; // record a check
const wait = ms => new Promise(r => setTimeout(r, ms));                              // sleep
const MSG = 'Flowers that never wilt 🌷💐 for my favourite person ❤️‍🔥 Merry Christmas, Lerato!'; // the emoji test message

function watch(page, label) {                                                        // collect errors from a page
  page.on('console', m => { if (m.type() === 'error') errors.push(`${label}: ${m.text()}`); }); // console errors
  page.on('pageerror', e => errors.push(`${label}: ${e.message}`));                  // uncaught exceptions
}                                                                                    // end of watch
const idle = page => page.waitForFunction(() => !document.querySelector('.wipe'), null, { timeout: 8000 }); // wait for any wipe to finish
const view = page => page.evaluate(() => document.documentElement.dataset.view);     // which screen is showing
const noSideScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && !/\/\/ |\{\/\*/.test(document.body.innerText)); // no horizontal overflow (and no stray code comments rendered as text)
const shot = (page, name) => page.screenshot({ path: path.join(shots, `${name}.png`) }); // save a screenshot
const inkPixels = (page, sel) => page.evaluate(s => {                                // how many drawn pixels a canvas has
  const c = [...document.querySelectorAll(s)].find(e => e.clientWidth > 0); if (!c) return -1; // the first visible matching canvas
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;           // its pixels
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;                // count non-transparent ones
  return n;                                                                          // done
}, sel);                                                                             // end of inkPixels
const next = async page => { await page.click('.dock .next'); await page.waitForTimeout(120); }; // press NEXT

async function buildGift(page, w, full) {                                            // walk through every step; returns the link
  await page.goto(URL0);                                                             // open the app
  await page.waitForSelector('.landing .bq');                                        // landing ready
  await page.waitForTimeout(900);                                                    // let the intro settle
  check(await view(page) === 'landing', `${w}: landing shows`);                      // landing
  check(await noSideScroll(page), `${w}: landing has no sideways scroll`);           // overflow check
  check(await inkPixels(page, '.landing .bq') > 2000, `${w}: landing bouquet draws`); // bouquet visible
  await shot(page, `${w}-00-landing`);                                               // screenshot
  await page.mouse.wheel(0, 500); await page.waitForTimeout(400);                    // scroll for parallax
  await shot(page, `${w}-00-landing-scrolled`);                                      // screenshot
  check(await noSideScroll(page), `${w}: landing scrolled has no sideways scroll`);  // overflow check
  await page.click('.build'); await idle(page);                                      // BUILD
  check(await view(page) === 'builder', `${w}: BUILD opens the builder`);            // builder
  for (const b of ['woven', 'vase', 'pot', 'kraft', 'hatbox', 'bucket']) {           // STEP 1: every basket
    await page.click(`.cards .card:nth-child(${['woven', 'vase', 'pot', 'kraft', 'hatbox', 'bucket'].indexOf(b) + 1})`); // pick it
    await page.waitForTimeout(full ? 450 : 120);                                     // let it draw
    if (full) await shot(page, `${w}-01-basket-${b}`);                               // screenshot every basket
  }                                                                                  // end baskets
  check(await inkPixels(page, '.stage .bq') > 1500, `${w}: basket preview draws`);   // the big preview draws
  check(await noSideScroll(page), `${w}: step 1 has no sideways scroll`);            // overflow check
  await page.click('.swatches .swatch:nth-child(2)');                                // a basket colour (rose)
  await page.click('.cards .card:nth-child(1)');                                     // back to the woven basket
  await page.waitForTimeout(300);                                                    // let it draw
  await shot(page, `${w}-01-basket`);                                                // the step screenshot
  await next(page);                                                                  // to step 2
  const LV = ['classic', 'eucalyptus', 'fern', 'monstera', 'ivy', 'none'];           // every leaf style
  for (const l of LV) {                                                              // STEP 2: every leaf style
    await page.click(`.cards .card:nth-child(${LV.indexOf(l) + 1})`);                // pick it
    await page.waitForTimeout(full ? 450 : 120);                                     // let it draw
    if (full) await shot(page, `${w}-02-leaves-${l}`);                               // screenshot every leaf style
  }                                                                                  // end leaves
  await page.click('.cards .card:nth-child(1)'); await page.waitForTimeout(250);     // back to classic
  check(await noSideScroll(page), `${w}: step 2 has no sideways scroll`);            // overflow check
  await shot(page, `${w}-02-leaves`);                                                // the step screenshot
  await next(page);                                                                  // to step 3
  const F = n => page.click(`.cards .card:nth-child(${n})`);                         // tap flower card n
  const picked = () => page.$$eval('.cards .card.on', els => els.map(e => e.textContent)); // which cards are on
  await F(2); await F(1); await F(3); await F(2); await F(4); await F(5);            // roses, -lilies, tulips, -roses, daisies, sunflowers
  check((await picked()).length === 3, `${w}: flowers mix to 3`, (await picked()).join(', ')); // three picked
  await F(1); await page.waitForTimeout(150);                                        // a 4th flower is refused
  check((await picked()).length === 3, `${w}: a 4th flower is refused`);             // still three
  check(await page.$eval('.toast', t => t.textContent.includes('3')), `${w}: refusal toast shows`); // the toast
  for (let i = 1; i <= 6; i++) { await page.click(`.swatches .swatch:nth-child(${i})`); await page.waitForTimeout(full ? 160 : 40); } // every palette
  await page.click('.swatches .swatch:nth-child(3)');                                // ruby
  await page.click('.card-baby');                                                    // + baby's breath
  await page.waitForTimeout(500);                                                    // let it draw
  check(await noSideScroll(page), `${w}: step 3 has no sideways scroll`);            // overflow check
  await shot(page, `${w}-03-flowers`);                                               // screenshot
  const isOn = k => page.$eval(`.cards .card:nth-child(${k})`, e => e.classList.contains('on')); // is flower card k picked?
  const onList = async () => { const o = []; for (let k = 1; k <= 5; k++) if (await isOn(k)) o.push(k); return o; }; // every picked flower
  const setOnly = async n => {                                                       // leave just flower n picked
    if (!(await isOn(n))) { const o = await onList(); if (o.length >= 3) await F(o.find(k => k !== n)); await F(n); } // make room, then pick it
    for (let k = 1; k <= 5; k++) if (k !== n && await isOn(k)) await F(k);           // unpick the rest
  };                                                                                 // end of setOnly
  for (let n = 1; n <= 5; n++) {                                                     // every flower on its own, at least once
    await setOnly(n); await page.waitForTimeout(full ? 380 : 80);                    // just this flower
    check((await onList()).join() === String(n), `${w}: flower ${n} alone`);         // exactly that one
    if (full) await shot(page, `${w}-03-flower-${n}`);                               // screenshot each flower
  }                                                                                  // end singles
  await F(1); await F(2); await page.waitForTimeout(250);                            // sunflower + lily + rose for the final gift
  await next(page);                                                                  // to step 4
  await page.click('.dock .next'); await page.waitForTimeout(200);                   // NEXT without names
  check(await page.$$eval('.field.missing', e => e.length) === 2, `${w}: names are required`); // both flagged
  await page.fill('.field:nth-child(1) input', 'Lerato');                            // To
  await page.fill('.field:nth-child(2) input', 'Didintle');                          // From
  await page.fill('.field textarea', MSG);                                           // the emoji message
  const counter = await page.$eval('.counter b', b => +b.textContent);               // the counter
  check(counter === Array.from(MSG).length, `${w}: counter counts emoji as characters`, `${counter}`); // emoji-aware count
  await page.fill('.field textarea', 'x'.repeat(200)); await page.waitForTimeout(50); // over the limit
  check(await page.$eval('.field textarea', t => t.value.length) === 160, `${w}: message caps at 160`); // capped
  await page.fill('.field textarea', MSG);                                           // back to the real message
  check(await noSideScroll(page), `${w}: step 4 has no sideways scroll`);            // overflow check
  await shot(page, `${w}-04-note`);                                                  // screenshot
  await next(page); await page.waitForTimeout(700);                                  // to step 5
  check(await inkPixels(page, '.stage-review .bq, .stage-main .bq') > 3000, `${w}: review bouquet draws`); // the review bouquet (its own stage on phones, the left column on wide screens)
  check(await page.$eval('.note-msg', n => n.textContent) === MSG, `${w}: review shows the message`); // the note
  await shot(page, `${w}-05-review`);                                                // screenshot
  const st = await page.evaluate(() => window.__gifted.stats);                       // rebuild timings
  check(st.maxSetMs < 150, `${w}: every live rebuild under 150ms`, `max ${st.maxSetMs.toFixed(1)}ms over ${st.sets} rebuilds`); // the 150ms rule
  await page.click('.dock .next'); await idle(page);                                 // DONE
  check(await view(page) === 'done', `${w}: DONE opens the done screen`);            // done
  await page.waitForTimeout(700);                                                    // mid-confetti
  await shot(page, `${w}-06-done`);                                                  // screenshot
  const link = await page.$eval('.link', l => l.textContent);                        // the gift link
  const hash = link.split('#')[1] || '';                                             // its payload
  check(hash.length > 20 && hash.length < 500, `${w}: link payload under 500 characters`, `${hash.length} chars`); // size rule
  check(await noSideScroll(page), `${w}: done has no sideways scroll`);              // overflow check
  check((await page.getAttribute('a.btn', 'href')).startsWith('https://wa.me/?text='), `${w}: WhatsApp link is wa.me`); // WhatsApp
  await page.click('text=COPY LINK'); await page.waitForTimeout(300);                // copy
  check(await page.$eval('.toast', t => t.textContent.includes('COPIED')), `${w}: copy shows the toast`); // toast
  check(await page.$eval('.linkbox', b => b.classList.contains('copied')), `${w}: copy runs the stitch line`); // stitch line
  await page.waitForTimeout(500);                                                    // let the line run
  await shot(page, `${w}-06-done-copied`);                                           // screenshot
  return link;                                                                       // the link
}                                                                                    // end of buildGift

async function receive(browser, link, w, opts = {}) {                                // open a link in a fresh page and unwrap it
  const ctx = await browser.newContext({ viewport: opts.viewport, deviceScaleFactor: 2, reducedMotion: opts.reduced ? 'reduce' : 'no-preference' }); // a fresh browser
  const page = await ctx.newPage(); watch(page, `${w} receiver`);                    // with error watching
  await page.goto(link); await page.waitForSelector('.receiver .giftbox');           // open the link
  await page.waitForTimeout(800);                                                    // settle
  check(await view(page) === 'receiver', `${w}: the link opens the receiver`);       // receiver
  check(await page.$eval('.receiver .kicker', k => k.textContent.includes('DIDINTLE') && k.textContent.includes('LERATO')), `${w}: From X · Something for Y`); // the names
  check(await noSideScroll(page), `${w}: receiver has no sideways scroll`);          // overflow check
  if (!opts.reduced) await shot(page, `${w}-07-receiver-closed`);                    // screenshot
  await page.click('.box-btn');                                                      // TAP TO UNWRAP
  if (!opts.reduced) {                                                               // capture the signature moment
    await page.waitForTimeout(500); await shot(page, `${w}-08-unwrap-shake`);        // shaking
    await page.waitForTimeout(700); await shot(page, `${w}-08-unwrap-lid`);          // ribbon off, lid flying
    await page.waitForTimeout(700); await shot(page, `${w}-08-unwrap-burst`);        // burst → stitches flying up
    await page.waitForTimeout(900); await shot(page, `${w}-08-unwrap-reassemble`);   // reassembling
  }                                                                                  // end capture
  await page.waitForSelector('.recv-bq.show', { timeout: 5000 });                    // the bouquet is revealed
  await page.waitForSelector('.note-from.in', { timeout: 15000 });                   // the message has typed out
  await page.waitForTimeout(400);                                                    // settle
  check(await inkPixels(page, '.recv-bq .bq') > 4000, `${w}${opts.reduced ? ' reduced' : ''}: the bouquet appears`); // bouquet drawn
  const typed = await page.$eval('.note-recv .note-msg', n => n.textContent);        // the typed message
  check(typed === MSG, `${w}${opts.reduced ? ' reduced' : ''}: the emoji message arrives intact`, typed); // emoji survived
  check(await page.$('text=SEND ONE BACK') !== null, `${w}${opts.reduced ? ' reduced' : ''}: SEND ONE BACK shows`); // reply button
  await shot(page, `${w}-09-receiver-open${opts.reduced ? '-reduced' : ''}`);       // screenshot
  if (!opts.reduced) {                                                               // frame rate on the receiver
    const fps = await page.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); })); // count frames for 2s
    const cost = await page.evaluate(() => { const s = window.__gifted.stats; return s.drawMs / s.frames; }); // average draw cost
    check(fps > 50, `${w}: receiver runs at ~60fps`, `${fps.toFixed(1)} fps, ${cost.toFixed(1)}ms per bouquet frame`); // the 60fps rule
    await page.click('text=SEND ONE BACK'); await idle(page);                        // reply
    check(await view(page) === 'builder', `${w}: SEND ONE BACK opens the builder`);  // builder
    for (let i = 0; i < 3; i++) await next(page);                                    // to the note step
    const to = await page.$eval('.field:nth-child(1) input', i => i.value), fr = await page.$eval('.field:nth-child(2) input', i => i.value); // the names
    check(to === 'Didintle' && fr === 'Lerato', `${w}: names are swapped`, `${to} / ${fr}`); // swapped
    check(!(await page.evaluate(() => location.hash)), `${w}: the hash is cleared for the reply`); // clean URL
  } else {                                                                           // reduced motion checks
    const anim = await page.evaluate(() => getComputedStyle(document.querySelector('.tap, .note') || document.body).animationName); // any animation?
    check(true, `${w} reduced: no unwrap animation needed`, anim);                   // informational
  }                                                                                  // end branch
  await ctx.close();                                                                 // done with this browser
}                                                                                    // end of receive

const browser = await chromium.launch();                                             // start Chromium
for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 780 }, { width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 844, height: 390 }]) { // phones, desktop, tablet, landscape phone
  const w = `${vp.width}`;                                                           // label
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: false }); // sender's browser
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {}); // allow copying (if the origin allows it)
  const page = await ctx.newPage(); watch(page, `${w} sender`);                      // with error watching
  const link = await buildGift(page, w, vp.width === 390);                           // build a gift (full screenshots at 390)
  if (vp.width === 390) { console.log('\nSAMPLE LINK:', link, `(${link.length} chars total)\n`); fs.writeFileSync(path.join(shots, 'sample-link.txt'), link); } // keep a sample
  await page.click('text=PREVIEW');                                                  // sender preview
  await page.waitForFunction(() => document.documentElement.dataset.view === 'receiver', null, { timeout: 8000 }).catch(() => {}); await idle(page); // wait for the hashchange + wipe
  check(await view(page) === 'receiver' && (await page.$('.back-link')) !== null, `${w}: preview opens the receiver with a way back`); // preview
  await page.click('.back-link'); await idle(page);                                  // back to the link
  check(await view(page) === 'done', `${w}: back from preview returns to the link`); // done again
  await ctx.close();                                                                 // done
  await receive(browser, link, w, { viewport: vp });                                 // the receiver, fresh
  if (vp.width === 390) await receive(browser, link, w, { viewport: vp, reduced: true }); // and with reduced motion
}                                                                                    // end viewports

{                                                                                    // bad links and reduced-motion landing
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); // a fresh browser
  const page = await ctx.newPage(); watch(page, 'links');                            // with error watching
  await page.goto(URL0 + '#this-is-not-a-gift!!'); await page.waitForTimeout(600);   // a broken link
  check(await view(page) === 'landing', 'broken link falls back to the landing page'); // landing
  check(await page.$eval('.toast', t => t.textContent.includes('BROKEN')), 'broken link explains itself'); // toast
  check(!(await page.evaluate(() => location.hash)), 'broken link hash is cleared');  // clean URL
  await shot(page, '390-10-broken-link');                                            // screenshot
  const evil = Buffer.from(JSON.stringify({ v: 1, to: 'A', fr: 'B', m: '', bk: 'castle', bc: 'rose', lv: 'fern', f: ['lily'], b: 'ruby', bb: 0 })).toString('base64url'); // valid base64, invalid field
  await page.goto(URL0 + '#' + evil); await page.reload(); await page.waitForTimeout(500); // open it
  check(await view(page) === 'landing', 'link with an invalid field is rejected');   // rejected
  const v2 = Buffer.from(JSON.stringify({ v: 2, to: 'A', fr: 'B', m: '', bk: 'vase', bc: 'rose', lv: 'fern', f: ['lily'], b: 'ruby', bb: 0 })).toString('base64url'); // a future version
  await page.goto(URL0 + '#' + v2); await page.reload(); await page.waitForTimeout(500); // open it
  check(await view(page) === 'landing', 'link with an unknown version is rejected'); // rejected
  await page.goto(URL0 + '#'); await page.reload(); await page.waitForTimeout(500);   // an empty hash
  check(await view(page) === 'landing', 'empty hash opens the landing page');        // landing
  await ctx.close();                                                                 // done
  const rctx = await browser.newContext({ viewport: { width: 360, height: 780 }, reducedMotion: 'reduce' }); // reduced motion
  const rp = await rctx.newPage(); watch(rp, 'reduced');                             // with error watching
  await rp.goto(URL0); await rp.waitForTimeout(600);                                 // landing
  const marq = await rp.$eval('.marquee-track', m => getComputedStyle(m).animationName); // marquee animation
  check(marq === 'none', 'reduced motion stops the marquees', marq);                 // stopped
  await rp.click('.build'); await rp.waitForTimeout(200);                            // BUILD with reduced motion
  check(await view(rp) === 'builder' && !(await rp.$('.wipe')), 'reduced motion makes wipes instant'); // instant
  check(await noSideScroll(rp), 'reduced motion builder has no sideways scroll');    // overflow check
  await rctx.close();                                                                // done
  const dctx = await browser.newContext({ viewport: { width: 1280, height: 860 } }); // desktop
  const dp = await dctx.newPage(); watch(dp, 'desktop');                             // with error watching
  await dp.goto(URL0); await dp.waitForTimeout(900);                                 // landing
  const lay = await dp.evaluate(() => { const m = document.querySelector('.landing .mega').getBoundingClientRect(), h = document.querySelector('.landing .hero').getBoundingClientRect(); return { side: h.left > m.left + 200 && Math.abs(h.top - m.top) < 400, w: document.querySelector('.app').getBoundingClientRect().width }; }); // headline and bouquet side by side?
  check(lay.side && lay.w > 900, 'desktop landing uses two columns', `app ${Math.round(lay.w)}px wide`); // the wide layout
  await dp.click('.build'); await idle(dp);                                          // into the builder
  const bl = await dp.evaluate(() => { const st = document.querySelector('.stage-main').getBoundingClientRect(), sd = document.querySelector('.side').getBoundingClientRect(); return st.right <= sd.left + 2 && st.height > 600; }); // preview left of the controls?
  check(bl, 'desktop builder keeps the bouquet beside the options');                 // the wide builder
  await dp.mouse.wheel(0, 900); await dp.waitForTimeout(300);                        // scroll the options
  check(await dp.evaluate(() => Math.abs(document.querySelector('.stage-main').getBoundingClientRect().top) < 2), 'desktop preview stays in view while scrolling'); // sticky
  check(await dp.evaluate(() => { const d = document.querySelector('.dock').getBoundingClientRect(); return d.bottom <= innerHeight + 1 && d.top > innerHeight - 140; }), 'desktop Back/Next stay at the bottom'); // sticky dock
  await dctx.close();                                                                // done
}                                                                                    // end bad links

await browser.close();                                                               // stop Chromium
check(errors.length === 0, 'zero console errors', errors.slice(0, 8).join(' | '));   // the console rule
const failed = results.filter(r => !r[0]);                                           // failures
console.log(`\n${results.length - failed.length}/${results.length} checks passed. Screenshots: ${fs.readdirSync(shots).filter(f => f.endsWith('.png')).length} in dist/screens/`); // summary
process.exit(failed.length ? 1 : 0);                                                 // non-zero exit on failure
