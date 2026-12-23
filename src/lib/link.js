// link.js: puts the whole gift into the URL hash and reads it back
// Format: #<payload>, payload = base64url(UTF-8(JSON.stringify(gift))), gift = { v, to, fr, m, bk, bc, lv, f, b, bb }
// Every field is validated; anything broken returns null so the app can fall back to the landing page.
import { BASKETS, BASKET_COLORS, LEAVES, FLOWERS, PALETTES } from '../engine/geometry.js'; // the allowed option ids

export const VERSION = 1;                                                            // the link format version
export const LIMITS = { to: 24, fr: 24, m: 160 };                                    // max characters per text field

export const chars = s => Array.from(s || '').length;                                // length in real characters (emoji count as one)
const cut = (s, max) => Array.from(s).slice(0, max).join('');                        // trim to max real characters
const clean = (s, keepNewlines) => String(s).replace(keepNewlines ? /[\u0000-\u0009\u000b-\u001f\u007f]/g : /[\u0000-\u001f\u007f]/g, ''); // strip control characters

function toB64Url(str) {                                                             // UTF-8 safe base64url encode
  const bytes = new TextEncoder().encode(str);                                       // the text as UTF-8 bytes (emoji survive)
  let bin = '';                                                                      // a "binary string", one char per byte
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);       // build it
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');       // base64 → base64url, no padding
}                                                                                    // end of toB64Url

function fromB64Url(b64) {                                                           // base64url decode back to text (throws on junk)
  if (!/^[A-Za-z0-9_-]+$/.test(b64)) throw new Error('bad characters');              // only base64url characters allowed
  const s = b64.replace(/-/g, '+').replace(/_/g, '/');                               // base64url → base64
  const bin = atob(s + '==='.slice((s.length + 3) % 4));                             // re-pad and decode
  const bytes = new Uint8Array(bin.length);                                          // room for the bytes
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);                 // copy them
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);                    // strict UTF-8 (throws on broken bytes)
}                                                                                    // end of fromB64Url

export function toWire(g) {                                                          // app gift → compact link object
  return {                                                                           // short keys keep the link small
    v: VERSION,                                                                      // format version
    to: cut(clean(g.to).trim(), LIMITS.to),                                          // who it's for
    fr: cut(clean(g.from).trim(), LIMITS.fr),                                        // who it's from
    m: cut(clean(g.message || '', true).trim(), LIMITS.m),                           // the message
    bk: g.basket,                                                                    // container id
    bc: g.basketColor,                                                               // container colour id
    lv: g.leaves,                                                                    // leaf style id
    f: g.flowers,                                                                    // 1–3 flower ids
    b: g.palette,                                                                    // palette id
    bb: g.baby ? 1 : 0                                                               // baby's breath on (1) or off (0)
  };                                                                                 // end of wire object
}                                                                                    // end of toWire

export function validate(w) {                                                        // link object → app gift, or null if anything is wrong
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;                  // must be a plain object
  if (w.v !== VERSION) return null;                                                  // unknown version
  const str = (x, max, nl) => (typeof x === 'string' && chars(x) <= max ? clean(x, nl).trim() : null); // a valid string, or null
  const to = str(w.to, LIMITS.to), fr = str(w.fr, LIMITS.fr), m = str(w.m, LIMITS.m, true); // the texts
  if (!to || !fr || m === null) return null;                                         // names are required, message may be empty
  if (!BASKETS.includes(w.bk)) return null;                                          // container must exist
  if (!Object.prototype.hasOwnProperty.call(BASKET_COLORS, w.bc)) return null;      // container colour must exist
  if (!LEAVES.includes(w.lv)) return null;                                           // leaf style must exist
  if (!Array.isArray(w.f) || w.f.length < 1 || w.f.length > 3) return null;          // 1–3 flowers
  if (w.f.some(x => !FLOWERS.includes(x)) || new Set(w.f).size !== w.f.length) return null; // known and not repeated
  if (!Object.prototype.hasOwnProperty.call(PALETTES, w.b)) return null;            // palette must exist
  if (w.bb !== 0 && w.bb !== 1) return null;                                         // baby's breath is 0 or 1
  return { to, from: fr, message: m, basket: w.bk, basketColor: w.bc, leaves: w.lv, flowers: w.f.slice(), palette: w.b, baby: w.bb === 1 }; // the app's gift shape
}                                                                                    // end of validate

export function encodeGift(g) { return toB64Url(JSON.stringify(toWire(g))); }       // app gift → payload string

export function decodeGift(payload) {                                                // payload string → app gift, or null
  try {                                                                              // any failure means a broken link
    if (!payload || payload.length > 4000) return null;                              // empty or absurdly long
    return validate(JSON.parse(fromB64Url(payload)));                                // decode, parse, validate
  } catch (e) {                                                                      // bad base64, bad UTF-8 or bad JSON
    return null;                                                                     // broken link
  }                                                                                  // end of try
}                                                                                    // end of decodeGift

export function baseUrl() { return location.href.split('#')[0]; }                    // this page's address without the hash (works on file:// too)
export function giftUrl(g) { return baseUrl() + '#' + encodeGift(g); }              // the full shareable link
export function readHash() {                                                         // what the current hash holds
  const raw = location.hash.replace(/^#/, '');                                       // the payload (or nothing)
  if (!raw) return { kind: 'empty' };                                                // no hash at all
  const gift = decodeGift(raw);                                                      // try to read it
  return gift ? { kind: 'gift', gift } : { kind: 'broken' };                         // a gift, or a broken link
}                                                                                    // end of readHash
export function clearHash() {                                                        // remove the hash without reloading
  try { history.replaceState(null, '', baseUrl()); }                                 // clean: no history entry, no '#' left
  catch (e) { location.hash = ''; }                                                  // file:// in some browsers refuses replaceState
}                                                                                    // end of clearHash
