/* ===================================================================
   3D showroom (three.js)
   - Showroom: one curved glass shelf ("rail") per house, stacked one
     above the other. The bottle in the middle is large and lit; the
     ones beside it turn away, shrink and fade. Drag, swipe, use the
     arrows or the keyboard; the pill bar under it changes house.
   - BottleStage3D: the product page bottle on a glass pedestal.
   The bottles are the product photos (/bottles/<slug>.png) cropped to
   the bottle; a product without a photo gets a drawn bottle in its colour.
   =================================================================== */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { money } from './api.js';
import { photoSlug, productAvailability, houseShort, Bottle, shapeOf } from './ui.jsx';
import { go } from './app.jsx';
import { hasModel, loadModel, shadeModel, shadeReflection } from './bottle-models.js';

const R = 4.2;      // shelf radius
const STEP = 0.44;  // angle between two bottles (radians)
const GAP = 4.8;    // height between two shelves
const H = 2.15;     // world height of a full photo

const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = x => x * x * (3 - 2 * x);

/* ---------- textures ---------- */
const bottleCache = new Map();
/** Loads a product's photo and finds the bottle inside it (the non-transparent box). */
function acquireBottle(p) {
  const slug = photoSlug(p.name);
  let entry = bottleCache.get(slug);
  if (!entry) {
    entry = { slug, refs: 0, info: null };
    const fromPhoto = () => new Promise(resolve => {
      const img = new Image();
      const finish = (image, name) => {
        img.onload = img.onerror = null;
        if (entry.refs && image) entry.info = cropped(image, name);
        resolve(entry.info);
      };
      img.onload = () => finish(img, p.name);
      img.onerror = () => finish(entry.refs ? drawnBottle(p.accent_hex) : null);
      img.src = `/bottles/${slug}.png`;
    });
    // Unknown products and failed HD pairs keep the PNG-based fallback.
    entry.ready = hasModel(slug) ? loadModel(slug).then(info => {
      if (entry.refs) entry.info = info;
      else { info.body.dispose(); info.tex.dispose(); info.rear.dispose(); }
      return entry.info;
    }, fromPhoto) : fromPhoto();
    bottleCache.set(slug, entry);
  }
  entry.refs++;
  return entry;
}
/** Drops one user of a cached bottle; the last one frees its GPU textures and geometry. */
function releaseBottle(entry) {
  if (!entry || --entry.refs) return;
  bottleCache.delete(entry.slug);
  const { info } = entry;
  if (!info) return; // still loading: the image callback will skip the work
  info.body?.dispose();
  info.portrait?.dispose();
  for (const texture of new Set([info.tex, info.shape, info.rear])) texture?.dispose();
}
// Signed distance to the liquid / solid insert, in fractions of the crop height.
// Negative = outer glass. A white label and a clear wall can have identical RGBA,
// so restrict the colour test to the exposed borders of these particular flacons.
// u, v run from the top left of the trimmed photo.
function glassProfile(name, aspect) {
  const cavity = (u, v, left, right, bottom, bevel = 0) => {
    const side = Math.min(u - left, right - u) * aspect;
    return Math.min(side, bottom - v, (side + bottom - v - bevel) * .707);
  };
  switch (name) {
    case 'Sì': return (u, v) => v < .4 ? 1 : cavity(u, v, .109, .891, .87, .047);
    case 'Libre': return (u, v) => {
      const inset = .045 * Math.sin(Math.PI * clamp((v - .34) / .58, 0, 1));
      return v < .32 ? 1 : cavity(u, v, .134 + inset, .946 - inset, .87, .025);
    };
    case 'Miss Dior': return (u, v) => v < .2 ? (.098 - Math.abs(u - .5)) * aspect
      : v < .45 ? 1 : cavity(u, v, .078, .928, .89, .03);
    case 'Lost Cherry': return (u, v) => v < .27 ? (.217 - Math.abs(u - .5)) * aspect
      : v < .37 ? 1 : cavity(u, v, .128, .875, .895, .028);
    case 'Bright Crystal': return (u, v) => v < .35 ? (.161 - Math.abs(u - .5)) * aspect
      : v < .475 ? 1 : cavity(u, v, .122 + .22 * (v - .47), .878 - .22 * (v - .47), .91);
    case 'Chance Eau Tendre': return (u, v) => v < .212 ? (.084 - Math.abs(u - .5)) * aspect : 1;
    case 'Coco Mademoiselle':
    case 'Chanel N°5': return (u, v) => v < .15 ? (.127 - Math.abs(u - .5)) * aspect
      : v < .3 ? 1 : cavity(u, v, .049, .951, .92 + .108 * (u - .5) ** 2);
    case 'Le Beau': return (u, v) => {
      const inset = .234 * ease(clamp((v - .38) / .23, 0, 1));
      return cavity(u, v, inset, 1 - inset, .934);
    };
    case "J'adore": return (u, v) => v < .104 ? -.06 : .949 - v;
    case 'Olympéa': return (u, v) => .837 - v;
    case 'Invictus': return (u, v) => .85 - v;
    case 'My Way': return (u, v) => .852 - v;
    case 'Stronger With You': return (u, v) => v < .37 ? 1 : cavity(u, v, .106, .893, .873, .056);
    case 'Versace Pour Homme': return (u, v) => v < .31 ? 1 : cavity(u, v, .079, .925, .89, .024);
    case 'Y': return (u, v) => {
      const inset = .14 * ease(clamp((v - .52) / .19, 0, 1));
      return cavity(u, v, inset, 1 - inset, .895, .03);
    };
    case 'Sauvage': return (u, v) => .896 - v;
    case 'Dior Homme Intense': return (u, v) => v < .34 ? 1 : cavity(u, v, .09, .903, .91);
    default: return null;
  }
}

// Unprinted areas immediately above and below each graphic give two intact
// cross sections of the material, including the studio highlights. Coordinates
// refer to the original 375 x 500 photos, before cropping. A fifth value sets
// how much ink is still visible through a translucent insert.
const prints = {
  '9PM': [[135,168,249,353], [136,392,244,457]],
  '9PM Rebel': [[136,164,238,370], [133,389,242,450]],
  'Supremacy Silver': [[188,202,293,327], [88,383,286,457]],
  'Supremacy Noir': [[188,202,293,327], [88,373,289,457]],
  '1 Million': [[166,47,211,106], [122,144,251,347], [120,375,252,455]],
  Invictus: [[120,23,255,52], [170,50,206,158]],
  Phantom: [[100,153,275,336]],
  'Tobacco Vanille': [[98,205,273,387]], 'Oud Wood': [[98,205,273,387]],
  'Ombré Leather': [[73,310,300,452]],
  '212 VIP Men': [[128,147,244,375], [131,436,244,457]],
  'Bad Boy': [[93,219,117,260]], 'Good Girl': [[158,218,179,260]],
  'Very Good Girl': [[165,213,185,249]],
  'Le Beau': [[134,355,238,470]],
  'Turathi Blue': [[123,213,255,311], [149,382,225,418]],
  'Lady Million': [[82,102,242,217], [121,246,155,294]],
  'Olympéa': [[132,162,241,213]],
  'Lost Cherry': [[109,199,268,377,.055]],
  'Noir Extreme': [[122,369,257,451]], 'CH Men': [[207,347,286,441]],
  Scandal: [[111,280,266,352]],
  Sauvage: [[107,207,266,268], [140,383,232,426]],
  'Dior Homme Intense': [[111,380,266,427]],
  'Miss Dior': [[84,250,292,369]],
  Fahrenheit: [[119,217,255,270], [149,391,228,433]],
  'Bleu de Chanel': [[104,222,276,330]],
  'Coco Mademoiselle': [[109,191,266,359,.09]],
  'Chanel N°5': [[114,193,262,346,.08]],
  'Allure Homme Sport': [[47,174,330,311], [138,57,235,93]],
  'Chance Eau Tendre': [[106,272,269,352], [118,414,259,443]],
  Y: [[135,196,285,267]],
  "La Nuit de L'Homme": [[62,246,314,357]],
  'Black Opium': [[145,96,229,126], [87,207,292,411], [31,299,343,324]],
  MYSLF: [[132,169,241,355], [147,459,227,478]],
  'Acqua di Giò': [[107,199,270,356], [114,420,264,462]],
  'Stronger With You': [[106,238,265,341], [110,436,268,471]],
  'Sì': [[137,258,227,337,.1], [119,432,253,460,.08]],
  'My Way': [[87,286,284,347], [108,430,268,461], [179,18,197,54]],
  'Armani Code': [[139,378,235,444]],
  Eros: [[87,217,288,417]], 'Eros Flame': [[88,215,288,418]],
  'Dylan Blue': [[140,262,234,365]],
  'Bright Crystal': [[103,280,269,351]],
  'Versace Pour Homme': [[128,253,244,363,.09], [144,97,224,129]],
};

function unprintedBack(name, tex, im) {
  const boxes = prints[name];
  if ((!boxes && name !== 'Libre') || im.width !== 375 || im.height !== 500) return tex;
  // The front is already on its canvas. Reuse the detached ImageData as
  // scratch storage, then keep just a half-resolution back in the cache.
  const { width, height, data } = im;
  const at = (x, y) => 4 * (y * width + x);
  for (const [x0, y0, x1, y1, ink = 0] of boxes || []) {
    const across = name === 'Dior Homme Intense' || name === 'Noir Extreme'
      || name === 'Miss Dior' || (name === 'Allure Homme Sport' && y0 < 100)
      || (name === 'Invictus' && y0 === 50) || (name === 'Fahrenheit' && y0 > 380);
    for (let x = x0; x < x1; x++) {
      const a = at(x, y0), b = at(x, y1);
      for (let y = y0 + 1; y < y1; y++) {
        const k = at(x, y), t = (y - y0) / (y1 - y0);
        const s = (x - x0) / (x1 - x0);
        let feather = ease(clamp(Math.min(x - x0, x1 - x, y - y0, y1 - y) / 5, 0, 1));
        if (name === 'Lady Million' && y0 < 150) {
          const offset = x + .34 * (y - y0);
          feather *= ease(clamp(Math.min(offset - 114, 249 - offset) / 7, 0, 1));
        }
        for (let c = 0; c < 4; c++) {
          let fill = data[a + c] * (1 - t) + data[b + c] * t;
          if (across) fill = data[at(x0, y) + c] * (1 - s) + data[at(x1, y) + c] * s;
          // The embossed plaques have no plain vertical strip to copy.
          // Interpolate clean points on the same metal or glass instead.
          if (name === 'Lady Million' && y0 < 150) {
            fill = data[at(109, 196) + c] * (1 - s) + data[at(223, 131) + c] * s;
          }
          if (name === 'Le Beau') {
            // Behind the gold leaf the blue insert ends in a curved heel.
            const bottom = 449 - 11 * (2 * s - 1) ** 4;
            const glass = ease(clamp((y - bottom + 9) / 10, 0, 1));
            const liquid = data[a + c] * (c === 3 ? 1 : 1 - .28 * t);
            fill = liquid * (1 - glass) + (c === 3 ? 58 : data[b + c]) * glass;
          }
          if (!across && (name === 'Turathi Blue' || name === 'Allure Homme Sport')) {
            // Average three samples so fine grain doesn't become vertical lines.
            fill = (fill + (data[a - 12 + c] + data[a + 12 + c]) * (1 - t)
              + (data[b - 12 + c] + data[b + 12 + c]) * t) / 3;
          }
          if (name === 'Eros' || name === 'Eros Flame') {
            const light = (.29 * s + .71 * t);
            const blue = name === 'Eros';
            fill = data[at(blue ? 100 : 153, 232) + c] * (1 - light) + data[at(blue ? 118 : 108, 363) + c] * light;
          }
          if (name === 'Olympéa') fill = data[at(185, 164) + c] * (1 - t) + data[b + c] * t;
          // Repeat the glitter or leather grain instead of stretching it.
          if (name === 'Black Opium' && y0 > 200) fill = data[at(x, 145 + y % 54) + c];
          if (name === 'CH Men') fill = data[at(x, y - 112) + c];
          data[k + c] += (fill - data[k + c]) * feather * (1 - ink);
        }
      }
    }
  }
  if (name === 'Libre') {
    // The gold monogram crosses both clear margins. Continue the liquid
    // downwards and taper its lower corners, leaving the outer glass clear.
    for (let y = 277; y < 446; y++) for (let x = 66; x < 306; x++) {
      const k = at(x, y), a = at(x, 272);
      const d = Math.min(x - 114, 279 - x, 423 - y, x - y + 289, 682 - x - y);
      const amount = ease(clamp((y - 277) / 14, 0, 1));
      for (let c = 0; c < 4; c++) {
        const base = c === 3 ? 58 + 197 * ease(clamp((d + 2) / 5, 0, 1)) : data[a + c];
        data[k + c] += (base - data[k + c]) * amount;
      }
    }
  }
  const tmp = document.createElement('canvas');
  tmp.width = width; tmp.height = height;
  tmp.getContext('2d').putImageData(im, 0, 0);
  const back = canvasTex(Math.ceil(width / 2), Math.ceil(height / 2),
    (ctx, w, h) => ctx.drawImage(tmp, 0, 0, w, h));
  back.repeat.copy(tex.repeat); back.offset.copy(tex.offset);
  return back;
}

function cropped(img, name) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const im = x.getImageData(0, 0, w, h), a = im.data, N = w * h;

  // The bottle's shape. Clear glass is nearly invisible in a cut-out photo (only its
  // outline strokes remain), so small gaps are closed first: a closing (grow, then
  // shrink back) joins clear walls and a glass base to the bottle, while large gaps,
  // like the arch of a stiletto, stay open. Then anything not reachable from the
  // border through empty pixels is bottle.
  const solid = new Uint8Array(N); for (let k = 0; k < N; k++) solid[k] = a[k * 4 + 3] > 24 ? 1 : 0;
  const dist = src => {                      // chamfer distance to the nearest pixel where src is 1
    const d = new Float32Array(N), D2 = Math.SQRT2;
    for (let k = 0; k < N; k++) d[k] = src[k] ? 0 : 1e9;
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
      const k = Y * w + X; if (!d[k]) continue; let v = d[k];
      if (X > 0) v = Math.min(v, d[k - 1] + 1);
      if (Y > 0) { v = Math.min(v, d[k - w] + 1); if (X > 0) v = Math.min(v, d[k - w - 1] + D2); if (X < w - 1) v = Math.min(v, d[k - w + 1] + D2); }
      d[k] = v;
    }
    for (let Y = h - 1; Y >= 0; Y--) for (let X = w - 1; X >= 0; X--) {
      const k = Y * w + X; if (!d[k]) continue; let v = d[k];
      if (X < w - 1) v = Math.min(v, d[k + 1] + 1);
      if (Y < h - 1) { v = Math.min(v, d[k + w] + 1); if (X < w - 1) v = Math.min(v, d[k + w + 1] + D2); if (X > 0) v = Math.min(v, d[k + w - 1] + D2); }
      d[k] = v;
    }
    return d;
  };
  const r = Math.max(4, Math.round(Math.max(w, h) * .032));
  const grown = dist(solid), notGrown = new Uint8Array(N);
  for (let k = 0; k < N; k++) notGrown[k] = grown[k] > r ? 1 : 0;
  const back = dist(notGrown), closed = new Uint8Array(N);
  for (let k = 0; k < N; k++) closed[k] = solid[k] || back[k] > r ? 1 : 0;

  const out = new Uint8Array(N), stack = [];
  const push = k => { if (!out[k] && !closed[k]) { out[k] = 1; stack.push(k); } };
  for (let X = 0; X < w; X++) { push(X); push((h - 1) * w + X); }
  for (let Y = 0; Y < h; Y++) { push(Y * w); push(Y * w + w - 1); }
  while (stack.length) {
    const k = stack.pop(), X = k % w;
    if (X > 0) push(k - 1); if (X < w - 1) push(k + 1); if (k >= w) push(k - w); if (k < N - w) push(k + w);
  }
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  // Closing near a canvas boundary can reach into the transparent padding.
  // A closed silhouette must still fit inside the original cut-out's bounds.
  for (let k = 0; k < N; k++) if (solid[k]) { const X = k % w, Y = (k - X) / w; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
  if (x1 < 0) { x0 = 0; x1 = w - 1; y0 = 0; y1 = h - 1; out.fill(0); }

  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const profile = glassProfile(name, cw / ch);
  const trophy = name === 'Invictus';
  const ring = name?.startsWith('Supremacy ');
  // Restore only known missing transparent bases. Cut out the white studio
  // background inside the trophy handles *after* closing the silhouette.
  const GLASS = [169, 189, 210];
  const has = new Uint8Array(N);
  for (let k = 0; k < N; k++) {
    const i = k * 4;
    const u = (k % w - x0 + .5) / cw, v = (Math.floor(k / w) - y0 + .5) / ch;
    if (u < 0 || u > 1 || v < 0 || v > 1) { a[i + 3] = 0; continue; }
    if (v > .81) {
      if ((name === 'Sì' && v > .839) || (name === 'Libre' && u > .077 && u < .985)
        || (trophy && v > .869 && u > .242 && u < .788)) out[k] = 0;
    }
    const low = Math.min(a[i], a[i + 1], a[i + 2]);
    if (trophy && v > .036 && v < .475 && Math.abs(u - .5) > .365 && low > 245) out[k] = 1;
    if (ring && v < .27 && (v < .14 || Math.abs(u - .5) > .144) && low > 245) out[k] = 1;
    if (out[k]) { a[i + 3] = 0; continue; }
    has[k] = 1;
    const al = a[i + 3] / 255;
    const d = profile ? profile(u, v) : 1;
    const high = Math.max(a[i], a[i + 1], a[i + 2]);
    const pale = ease(clamp((low - 130) / 78, 0, 1)) * ease(clamp((90 - high + low) / 53, 0, 1));
    const glass = ease(clamp(.5 - d * 120, 0, 1)) * pale;
    // Store sqrt(coverage) so both the portrait (map * shape) and the
    // revolving mesh use the same coverage. Preserve ink and coloured pixels.
    const gm = Math.min(1, al / .08);
    for (let c = 0; c < 3; c++) a[i + c] = a[i + c] * gm + GLASS[c] * (1 - gm);
    a[i + 3] = 255 * Math.sqrt((.045 + .955 * al * al) * (1 - .934 * glass));
  }
  // spread the edge colours a few pixels outward, so filtering never pulls in black
  for (let pass = 0; pass < 4; pass++) {
    const add = [];
    for (let k = 0; k < N; k++) {
      if (has[k]) continue;
      const X = k % w; let r = 0, g = 0, b = 0, n = 0;
      for (const q of [X > 0 ? k - 1 : -1, X < w - 1 ? k + 1 : -1, k - w, k + w]) {
        if (q >= 0 && q < N && has[q]) { r += a[q * 4]; g += a[q * 4 + 1]; b += a[q * 4 + 2]; n++; }
      }
      if (n) add.push(k, r / n, g / n, b / n);
    }
    for (let i = 0; i < add.length; i += 4) { const k = add[i]; a[k * 4] = add[i + 1]; a[k * 4 + 1] = add[i + 2]; a[k * 4 + 2] = add[i + 3]; has[k] = 1; }
  }
  x.putImageData(im, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.repeat.set((x1 - x0 + 1) / w, (y1 - y0 + 1) / h);
  tex.offset.set(x0 / w, 1 - (y1 + 1) / h);
  const shape = tex.clone(); shape.channel = 1;       // same picture at the true uvs: outline and reflection

  // the shape as a grid mask (MW x MH samples over the crop), for the 3D body
  const scale = Math.min(Math.max(200 / ch, 24 / cw), 400 / Math.max(cw, ch));
  const MW = Math.max(1, Math.round(cw * scale)), MH = Math.max(1, Math.round(ch * scale));
  const mask = new Uint8Array(MW * MH);
  const tint = new Float32Array(mask.length * 4);
  let samples = 0, clear = 0;
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const X = x0 + Math.min(cw - 1, Math.floor((i + .5) * cw / MW)), Y = y0 + Math.min(ch - 1, Math.floor((j + .5) * ch / MH));
    if (out[Y * w + X]) continue;
    const k = j * MW + i, pixel = (Y * w + X) * 4;
    mask[k] = 1;
    samples++;
    if (a[pixel + 3] < 81) clear++; // squared alpha below 0.10
    for (let c = 0; c < 4; c++) tint[4 * k + c] = a[pixel + c] / 255;
  }
  const info = { tex, shape, w: cw / h, h: ch / h, mask, MW, MH, name, profile };
  // Ignore sparse gaps filled around opaque silhouettes and openwork.
  info.clearGlass = !!profile || ring || clear > samples * .10;
  info.field = distanceField(info);
  // Closing can bridge a narrow air gap. On the stiletto and the openwork
  // stopper the unfilled photo distinguishes these gaps from clear glass.
  const heel = name?.endsWith('Good Girl');
  if (heel || name === 'Scandal') {
    const open = mask.slice();
    for (let k = 0; k < mask.length; k++) {
      if ((heel || k < MW * MH * .31) && tint[k * 4 + 3] < .24) {
        open[k] = 0;
        tint.fill(0, 4 * k, 4 * k + 4);
      }
    }
    const detail = { ...info, mask: open };
    detail.field = distanceField(detail);
    info.body = roundedBody(detail, tint);
  } else if (trophy) info.body = trophyCup(info);
  else if (name === 'Lady Million') info.body = cutGem(info, tint);
  else info.body = roundedBody(info, tint);
  delete info.field.din;
  info.rear = unprintedBack(name, tex, im);
  return info;
}

/* A solid bottle grown from the photo's outline, shaped like a real flacon: flat front
   and back with the photo on them, and rounded sides. Each point's thickness comes
   from its distance to the edge, so thin parts (a heel, a neck) stay thin and gaps in
   the shape stay open. Near the edge the colour is taken from just inside it, so the
   sides read as a smooth band of the bottle's own colour.
   The geometry spans x -w/2..w/2, y 0..h, front facing +z. */
function distanceField(info) {
  const { mask, MW, MH } = info;
  const D = Math.SQRT2;
  const chamfer = inside => {
    const d = new Float32Array(MW * MH);
    for (let k = 0; k < d.length; k++) d[k] = mask[k] === inside ? 1e9 : 0;
    const at = (i, j) => (i < 0 || j < 0 || i >= MW || j >= MH ? (inside ? 0 : 1e9) : d[j * MW + i]);
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
      const k = j * MW + i; if (!d[k]) continue;
      d[k] = Math.min(d[k], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + D, at(i + 1, j - 1) + D);
    }
    for (let j = MH - 1; j >= 0; j--) for (let i = MW - 1; i >= 0; i--) {
      const k = j * MW + i; if (!d[k]) continue;
      d[k] = Math.min(d[k], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + D, at(i - 1, j + 1) + D);
    }
    return d;
  };
  // signed distance in samples (> 0 inside), blurred so the sides curve smoothly; the halves
  // meet a little inside the photo's edge, so there is never a gap along it
  const din = chamfer(1), dout = chamfer(0), sd = new Float32Array(MW * MH), tmp = new Float32Array(MW * MH);
  for (let k = 0; k < sd.length; k++) sd[k] = (mask[k] ? din[k] - .5 : -(Math.min(dout[k], 6) - .5)) - 1.2;
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
      let t = 0, n = 0; for (let o = -2; o <= 2; o++) { const q = i + o; if (q >= 0 && q < MW) { t += sd[j * MW + q]; n++; } }
      tmp[j * MW + i] = t / n;
    }
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
      let t = 0, n = 0; for (let o = -2; o <= 2; o++) { const q = j + o; if (q >= 0 && q < MH) { t += tmp[q * MW + i]; n++; } }
      sd[j * MW + i] = t / n;
    }
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= MW || j >= MH ? -3 : sd[j * MW + i]);
  let maxd = 1; for (const v of sd) if (v > maxd) maxd = v;

  return { at, maxd, din };
}

// Keep the original projection, including its rim sampling, for the still portrait.
function portraitGeometry({ mask, MW, MH, w, h, clearGlass, field: { at, maxd } }) {
  const GW = Math.ceil(MW / 2), GH = Math.ceil(MH / 2), unit = h / MH;
  const R = Math.max(3, maxd * .34);          // width of the rounded rim, in samples
  const DEPTH = maxd * .4 * unit;            // half the thickness of the widest part
  const PULL = 2.5;                         // only the very rim takes its colour from a little inside
  const sdAt = (mi, mj) => (at(mi - 1, mj - 1) + at(mi, mj - 1) + at(mi - 1, mj) + at(mi, mj)) / 4;
  const zOf = v => { const t = Math.min(1, Math.abs(v) / R); return Math.sign(v) * DEPTH * Math.sqrt(1 - (1 - t) * (1 - t)); };
  const cellIn = (ci, cj) => {
    for (let dj = -1; dj <= 2; dj++) for (let di = -1; di <= 2; di++) {
      const i = ci * 2 + di, j = cj * 2 + dj;
      if (i >= 0 && j >= 0 && i < MW && j < MH && mask[j * MW + i]) return true;
    }
    return false;
  };
  const pos = [], uv = [], uv1 = [], idx = [], bidx = [], id = new Int32Array((GW + 1) * (GH + 1)).fill(-1);
  const vert = (gi, gj) => {
    const k = gj * (GW + 1) + gi;
    if (id[k] < 0) {
      let mi = gi * 2, mj = gj * 2;
      const u = Math.min(1, mi / MW), v = 1 - Math.min(1, mj / MH), sdv = sdAt(mi, mj);
      const z = zOf(clearGlass ? Math.max(0, sdv) : sdv);
      id[k] = pos.length / 3;
      pos.push((u - .5) * w, v * h, z, (u - .5) * w, v * h, -z);   // front and back vertex side by side
      if (sdv < PULL && !clearGlass) {
        // a wide, averaged gradient gives a steady inward direction
        let gx = 0, gy = 0;
        for (let o = -2; o <= 2; o++) { gx += at(mi + 4, mj + o) - at(mi - 5, mj + o); gy += at(mi + o, mj + 4) - at(mi + o, mj - 5); }
        const L = Math.hypot(gx, gy);
        if (L > 1e-4) { const k2 = PULL - sdv; mi += gx / L * k2; mj += gy / L * k2; }
      }
      const pu = Math.min(1, Math.max(0, mi / MW)), pv = 1 - Math.min(1, Math.max(0, mj / MH));
      uv.push(pu, pv, pu, pv); uv1.push(u, v, u, v);   // the back shows the photo as through glass: no seam
    }
    return id[k];
  };
  for (let cj = 0; cj < GH; cj++) for (let ci = 0; ci < GW; ci++) {
    if (!cellIn(ci, cj)) continue;
    const a = vert(ci, cj), b = vert(ci + 1, cj), c = vert(ci, cj + 1), e = vert(ci + 1, cj + 1);
    idx.push(a, c, b, b, c, e);                                       // front faces +z
    bidx.push(a + 1, b + 1, c + 1, b + 1, e + 1, c + 1);              // back faces -z
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
  g.setIndex([...idx, ...bidx]); g.computeVertexNormals();
  g.addGroup(0, idx.length, 0); g.addGroup(idx.length, bidx.length, 1);   // front half, back half
  return g;
}
// Estimate curvature from changes in body width below the shoulders. Ignore
// the cap and the last few rows where even square bottles have bevelled feet.
function bodyRoundness({ mask, MW, MH, name }) {
  const widths = [];
  for (let y = Math.floor(MH * .49); y < MH * .96; y++) {
    let width = 0;
    for (let x = 0; x < MW; x++) width += mask[y * MW + x];
    widths.push(width);
  }
  widths.sort((a, b) => a - b);
  const wide = widths[Math.floor(widths.length * .95)];
  const variation = 1 - widths[Math.floor(widths.length * .08)] / Math.max(1, wide);
  // A cylinder seen straight on has parallel walls too.
  if (name === 'Scandal') return .88;
  if (name === 'Sauvage' || name === 'Fahrenheit') return .7;
  return ease(clamp((variation - .035) / .19, 0, 1));
}

// A single palette per horizontal slice. Never sample a magnified strip of
// pixels near the silhouette. Prefer pigment over white reflections and
// discount the centre (typically a label) and the outer clear shell.
function wallPalette({ MW, MH, mask, profile, name }, tint) {
  const raw = new Float32Array(4 * MH), rows = new Float32Array(raw.length);
  for (let y = 0; y < MH; y++) {
    const v = (y + .5) / MH;
    let weight = 0, solid = 0, count = 0;
    for (let x = 0; x < MW; x++) {
      const k = y * MW + x;
      if (!mask[k]) continue;
      const u = (x + .5) / MW, a = tint[k * 4 + 3];
      const d = profile ? profile(u, v) : 1;
      const r = tint[k * 4], g = tint[k * 4 + 1], b = tint[k * 4 + 2];
      const high = Math.max(r, g, b), chroma = high - Math.min(r, g, b);
      const ink = d < 0 ? .035 : .18 + .82 * ease(clamp(Math.abs(u - .5) * 4, 0, 1));
      // Phantom's arms are chrome, outside its P.
      const label = name === 'Phantom' && v > .31 && v < .73 && Math.abs(u - .5) < .36 ? .015 : 1;
      const w = ink * a * a * (.25 + chroma * 3 + .5 * (1 - high)) * label;
      for (let c = 0; c < 3; c++) raw[4 * y + c] += tint[4 * k + c] * w;
      weight += w;
      if (d >= 0 && a > .58) solid++;
      count++;
    }
    for (let c = 0; c < 3; c++) raw[4 * y + c] /= weight || 1;
    raw[4 * y + 3] = ease(clamp(solid / Math.max(1, count * .34), 0, 1));
  }
  // Where a large label spans most of the photo, infer the unprinted
  // side from the two visible bands of material above and below the ink.
  const labelBand = {
    'Tobacco Vanille': [.405, .802], 'Oud Wood': [.407, .803], 'Ombré Leather': [.626, .94],
    'Lost Cherry': [.393, .784], 'Noir Extreme': [.746, .94], '212 VIP Men': [.295, .742],
    'Black Opium': [.444, .808], 'Allure Homme Sport': [.333, .646], 'Acqua di Giò': [.385, .923],
    "La Nuit de L'Homme": [.473, .736], 'Bleu de Chanel': [.412, .717], 'Y': [.38, .551],
    'Coco Mademoiselle': [.363, .746], 'Chanel N°5': [.376, .717], 'Chance Eau Tendre': [.51, .85],
    'Bright Crystal': [.532, .824], 'Fahrenheit': [.402, .562],
    'CH Men': [.704, .927], 'My Way': [.525, .74], 'Stronger With You': [.431, .757],
    'Sauvage': [.414, .65], 'Scandal': [.534, .738], 'Eros Flame': [.68, .937],
    'Eros': [.68, .917], 'Supremacy Noir': [.422, .936], 'Supremacy Silver': [.422, .936],
  }[name];
  if (labelBand) {
    const [start, end] = labelBand.map(t => Math.floor(t * MH));
    for (let j = start + 1; j < end; j++) {
      const t = (j - start) / (end - start);
      for (let c = 0; c < 3; c++) raw[4 * j + c] = raw[4 * start + c] * (1 - t) + raw[4 * end + c] * t;
    }
  }
  // These shoulders, embossed reliefs and jewellery produce alternating
  // bright and dark scanlines. Fit one gentle gradient to each material,
  // leaving opacity, the stopper joints and intentional sailor stripes alone.
  const zones = {
    '1 Million': [[.015, .98]],
    'Bad Boy': [[.015, .956]],
    'Good Girl': [[.23, .84]],
    'Very Good Girl': [[.18, .98]],
    'Le Beau': [[.224, .93]],
    'Miss Dior': [[.006, .34], [.433, .897]],
    Libre: [[.372, .87]],
    Eros: [[.302, .995]], 'Eros Flame': [[.306, .995]],
    'Dylan Blue': [[.292, .99]],
    'Bright Crystal': [[.004, .35], [.416, .924]],
  }[name];
  for (const [from, to] of zones || []) {
    const lo = Math.round(from * MH), hi = Math.round(to * MH);
    for (let c = 0; c < 3; c++) {
      let start = 0, end = 0;
      for (let y = lo; y < hi; y++) {
        const t = (y + .5 - lo) / (hi - lo);
        start += raw[4 * y + c] * (1 - t);
        end += raw[4 * y + c] * t;
      }
      for (let y = lo; y < hi; y++) {
        const t = ease((y - lo) / (hi - lo));
        raw[4 * y + c] = 2 * (start * (1 - t) + end * t) / (hi - lo);
      }
    }
  }
  const radius = 2;
  for (let y = 0; y < MH; y++) {
    let sum = 0;
    for (let j = Math.max(0, y - radius); j <= Math.min(y + radius, MH - 1); j++) {
      const weight = radius + 1 - Math.abs(j - y);
      for (let c = 0; c < 4; c++) rows[4 * y + c] += weight * raw[4 * j + c];
      sum += weight;
    }
    for (let c = 0; c < 4; c++) rows[4 * y + c] /= sum;
  }
  return rows;
}

// Lady Million is a tilted, cut jewel. Trace the corners of its girdle and
// crown in the 345 x 312 trimmed photo. Duplicate the triangle vertices for
// hard normals, with identical positions and projected UVs along every join.
function cutGem({ w, h, MW, MH, field }, tint) {
  const girdle = [[116, 1], [231, 6], [307, 27], [344, 68], [335, 155], [294, 276],
    [248, 311], [77, 295], [31, 259], [1, 203], [21, 115], [85, 17]];
  const crown = [[117, 14], [220, 15], [250, 32], [305, 72], [320, 138], [273, 223],
    [227, 251], [122, 256], [31, 235], [21, 202], [51, 115], [93, 25]];
  const pos = [], uv = [], wall = [], surface = [];
  // Sample alternating bright and deep gold facets, away from the lettering.
  const gold = [[.27, .66], [.42, .52], [.69, .56], [.8, .34], [.2, .72], [.73, .49]];
  function triangle(a, b, c, sign, tone, bevel) {
    const [u, v] = gold[tone % gold.length];
    const k = 4 * (Math.floor(v * MH) * MW + Math.floor(u * MW));
    for (const point of sign > 0 ? [a, c, b] : [a, b, c]) {
      const [x, y, z] = point;
      pos.push((x / 345 - .5) * w, (1 - y / 312) * h, sign * z * w / 345);
      uv.push(x / 345, 1 - y / 312);
      // A gradient across each polished plane, using its sampled gold.
      const light = point === a ? 1.26 : point === b ? .73 : .98;
      wall.push(tint[k] * light, tint[k + 1] * light, tint[k + 2] * light, 1);
      surface.push(sign * z / 100, bevel ? -2 : -1);
    }
  }
  for (const sign of [1, -1]) {
    const outer = girdle.map(([x, y]) => [x, y, 0]);
    const inner = crown.map(([x, y], i) => [x, y, [50, 50, 57, 60, 82, 82, 72, 72, 59, 58, 80, 55][i]]);
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      triangle([164, 130, 96], inner[i], inner[j], sign, i, false);
      triangle(inner[i], outer[i], outer[j], sign, i + 2, true);
      triangle(inner[i], outer[j], inner[j], sign, i + 5, true);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 4));
  g.setAttribute('surface', new THREE.Float32BufferAttribute(surface, 2));
  g.userData.frontScale = field.maxd * .4 / (MW * 96 / 345);
  g.computeVertexNormals();
  return g;
}

// Revolve a section through the centre of the trophy. Radii and heights
// are measured in pixels of the original photo. The two handles are
// separate tubular sweeps attached only at their ends, in the same draw.
function trophyCup({ w, h, MW, field }) {
  const section = [
    [0, 15], [51, 17], [66, 21], [73, 33], [81, 45], [90, 49],
    [116, 50], [122, 54], [123, 60], [123, 76], [122, 80],
    [121, 127], [122, 131], [122, 151], [120, 156], [119, 159],
    [118, 228], [116, 284], [113, 318], [105, 348], [94, 370],
    [80, 389], [66, 401], [58, 409], [58, 416], [65, 419],
    [78, 420], [84, 423], [85, 428], [85, 471], [82, 477], [72, 481], [0, 483],
  ];
  const pos = [], uv = [], surface = [], wall = [], indices = [];
  const vertex = (x, y, z, part) => {
    pos.push(x * w / 316, (483 - y) * h / 468, z * w / 316);
    uv.push(clamp(.5 + x / 316, 0, 1), (483 - y) / 468);
    surface.push(z / 122, part);
    wall.push(1, 1, 1, 1);
    return pos.length / 3 - 1;
  };
  const segments = 64;
  let previous;
  for (const [r, y] of section) {
    const ring = [];
    for (let i = 0; i < segments; i++) {
      const a = i * 2 * Math.PI / segments;
      ring.push(!r && i ? ring[0] : vertex(r * Math.sin(a), y, r * Math.cos(a), 2));
    }
    if (previous) for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      if (previous[i] !== previous[j]) indices.push(previous[i], ring[i], previous[j]);
      if (r) indices.push(previous[j], ring[i], ring[j]);
    }
    previous = ring;
  }
  for (const side of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([
      [103, 63], [115, 49], [121, 28], [147, 27], [150, 39], [148, 111],
      [142, 181], [134, 221], [124, 248], [109, 271],
    ].map(([x, y]) => new THREE.Vector3(side * x, -y, 0)));
    const tube = new THREE.TubeGeometry(path, 48, 6, 12, false);
    const p = tube.attributes.position, offset = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      const y = -p.getY(i);
      const thickness = 1.48 + .42 * ease(clamp((y - 160) / 100, 0, 1));
      vertex(p.getX(i), y, p.getZ(i) * thickness, 3);
    }
    // Weld the duplicate UV column. End caps lie inside the silver lip
    // and the bowl, so the handle has a continuous highlight all around.
    const weld = i => offset + (i % 13 === 12 ? i - 12 : i);
    for (const i of tube.index.array) indices.push(weld(i));
    for (const i of [0, 48 * 13]) {
      for (let j = 1; j < 11; j++) {
        const a = offset + i;
        indices.push(a, a + j + (i ? 1 : 0), a + j + (i ? 0 : 1));
      }
    }
    tube.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 4));
  g.setAttribute('surface', new THREE.Float32BufferAttribute(surface, 2));
  g.userData.frontScale = field.maxd * .4 * 316 / (MW * 122);
  g.computeVertexNormals();
  return g;
}

// Clip the grid to the zero contour. Each cut edge gets ONE vertex shared
// by both faces, so even at 90 degrees the normals and shading are continuous.
function roundedBody(info, tint) {
  const { MW, MH, w, h, name, profile, field: { at, maxd, din } } = info;
  const ring = name?.startsWith('Supremacy ');
  const sphere = name?.startsWith('9PM') || name === 'Stronger With You';
  const round = bodyRoundness(info);
  const disc = name === 'Chance Eau Tendre' || name === 'Olympéa';
  const depth = maxd * (disc ? .49 : .4 + .42 * round);
  const radius = Math.max(3, maxd * (.34 + .63 * round));
  const palette = wallPalette(info, tint);
  // A narrow rim overlaps the insert sooner in projection than a wide one.
  const rimExposure = name === 'Coco Mademoiselle' || name === 'Chanel N°5' ? .42
    : name === 'Miss Dior' || name === 'Stronger With You' ? .68 : 1;

  const cols = Math.ceil(MW / 2) + 1, rows = Math.ceil(MH / 2) + 1;
  const values = new Float32Array(cols * rows);
  const ids = new Int32Array(values.length).fill(-1), cuts = new Map();
  const pos = [], uv = [], glass = [], surface = [], indices = [], opposite = [];
  const X = k => Math.min(MW, (k % cols) * 2);
  const Y = k => Math.min(MH, Math.floor(k / cols) * 2);
  for (let k = 0; k < values.length; k++) {
    const x = X(k), y = Y(k);
    const d = (at(x - 1, y - 1) + at(x, y - 1) + at(x - 1, y) + at(x, y)) / 4;
    // Undo the portrait inset. Keep a negative border around the crop.
    const inside = x && y && x < MW && y < MH;
    const center = y * MW + x;
    const raw = inside ? (din[center] + din[center - 1] + din[center - MW] + din[center - MW - 1]) / 4 : 0;
    values[k] = inside ? Math.max(d + 1.35, Math.min(.85, raw - .45)) : -.35;
    if (inside && ring && y < .3 * MH) {
      values[k] = raw - .48;
    }
  }
  // Limit the depth of each separate horizontal span. A heel beside a
  // broad body gets its own radius, even when both occupy the same row.
  const limits = new Float32Array(values.length);
  for (let i = 0; i < values.length;) {
    if (values[i] <= 0) { i++; continue; }
    const start = i;
    while (values[i] > 0) i++;
    const halfWidth = i - start;
    limits.fill(Math.min(1, Math.sqrt(halfWidth / depth)), start, i);
  }
  function add(x, y, z) {
    const u = x / MW, v = 1 - y / MH;
    const id = pos.length / 3;
    pos.push((u - .5) * w, v * h, z * h / MH);
    // Project along local Z on both faces, independent of depth or curvature.
    uv.push(u, v);
    const p = 4 * Math.min(MH - 1, Math.floor(y));
    const margin = profile ? profile(u, 1 - v) : 1;
    // A narrow polished lip surrounds the coloured core. Keep it translucent
    // when it faces the viewer, even at the very outside of the contour.
    const exposure = rimExposure + (1 - rimExposure) * ease(clamp((v - .68) / .13, 0, 1));
    const lip = ease(clamp((.004 - margin) * 90, 0, 1)) * exposure;
    glass.push(palette[p], palette[p + 1], palette[p + 2], palette[p + 3]);
    surface.push(z / depth, lip);
    return id;
  }
  function vertex(k) {
    if (ids[k] >= 0) return ids[k];
    const d = values[k], t = Math.min(1, d / radius);
    const u = X(k) / MW, v = Y(k) / MH;
    let z = depth * limits[k] * Math.sqrt(t * (2 - t));
    if (sphere && v < .207) {
      const r = MH * .103;
      const ball = Math.sqrt(Math.max(0, r * r - ((u - .5) * MW) ** 2 - ((v - .103) * MH) ** 2));
      z = Math.max(ball, z * ease(clamp((v - .145) * 16, 0, 1)));
    }
    if (ring && v < .35) {
      const stem = Math.sqrt(Math.max(0, (.144 * MW) ** 2 - ((u - .5) * MW) ** 2));
      z = Math.min(z, 3 + stem * ease(clamp((v - .14) * 40, 0, 1)));
    }
    if (name === 'Phantom') {
      const body = v < .18 ? .24 : v < .257 ? .145 : v < .735 ? .265 : .205;
      z = Math.min(z, body * MW);
    }
    if (profile) {
      // Round off the liquid *inside* the clear contour. The same welded
      // mesh continues out to the very thin glass edge, without a second pass.
      // Where a clear base extends below the liquid, taper horizontally
      // toward its edges but keep enough depth in the middle to stand on.
      const insert = profile(u, v);
      const foot = ease(clamp((v - .77) * 14, 0, 1));
      const support = Math.min(1, (.44 - Math.abs(u - .5)) * 6) * foot;
      const inside = clamp(Math.max(insert * MH / Math.max(3, radius * .55), .24 * support), 0, 1);
      z = Math.min(z, depth * Math.sqrt(.014 + .986 * inside * (2 - inside)));
      if (name === "J'adore" && v < .104) z = Math.min(8, Math.sqrt(d * 7));
    }
    const id = add(X(k), Y(k), z);
    opposite[id] = add(X(k), Y(k), -z);
    return ids[k] = id;
  }
  function cut(a, b) {
    const key = Math.min(a, b) * values.length + Math.max(a, b);
    if (cuts.has(key)) return cuts.get(key);
    const t = values[a] / (values[a] - values[b]);
    const id = add(X(a) + t * (X(b) - X(a)), Y(a) + t * (Y(b) - Y(a)), 0);
    cuts.set(key, id);
    opposite[id] = id;
    return id;
  }
  function face(a, b, c) {
    indices.push(a, b, c, opposite[a], opposite[c], opposite[b]);
  }
  function clip(a, b, c) {
    if (values[a] <= 0 && values[b] <= 0 && values[c] <= 0) return;
    if (values[a] > 0 && values[b] > 0 && values[c] > 0) {
      face(vertex(a), vertex(b), vertex(c));
      return;
    }
    const polygon = [];
    for (const next of [b, c, a]) {
      if (values[a] > 0) polygon.push(vertex(a));
      if ((values[a] > 0) !== (values[next] > 0)) polygon.push(cut(a, next));
      a = next;
    }
    face(polygon[0], polygon[1], polygon[2]);
    if (polygon.length === 4) face(polygon[0], polygon[2], polygon[3]);
  }
  for (let y = 0; y < rows - 1; y++) for (let x = 0; x < cols - 1; x++) {
    const a = y * cols + x, b = a + cols;
    clip(a, b, a + 1);
    clip(a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(indices);
  g.userData.frontScale = maxd * .4 / depth;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('wall', new THREE.Uint8BufferAttribute(glass.map(v => Math.round(clamp(v, 0, 1) * 255)), 4, true));
  g.setAttribute('surface', new THREE.Float32BufferAttribute(surface, 2));
  // Squared depth is nearly linear across an elliptical rim. Smoothing that
  // quantity keeps the rounded ends from tapering to points at the weld.
  const positions = g.attributes.position.array;
  const total = new Float32Array(pos.length / 3), count = new Uint16Array(total.length);
  for (let pass = 0; pass < 3; pass++) {
    total.fill(0); count.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const z = positions[3 * a + 2] ** 2 + positions[3 * b + 2] ** 2 + positions[3 * c + 2] ** 2;
      total[a] += z; total[b] += z; total[c] += z;
      count[a]++; count[b]++; count[c]++;
    }
    for (let i = 0; i < total.length; i++) {
      if (opposite[i] === i) continue;
      const z = positions[3 * i + 2];
      positions[3 * i + 2] = Math.sign(z) * Math.sqrt(.5 * z * z + total[i] / (6 * count[i]));
    }
  }
  g.computeVertexNormals();
  // Smooth lighting across the irregular triangles at the contour.
  const normals = g.attributes.normal.array, sums = new Float32Array(normals.length);
  for (let pass = 0; pass < 3; pass++) {
    sums.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3 * indices[i], b = 3 * indices[i + 1], c = 3 * indices[i + 2];
      for (let j = 0; j < 3; j++) {
        const s = normals[a + j] + normals[b + j] + normals[c + j];
        sums[a + j] += s; sums[b + j] += s; sums[c + j] += s;
      }
    }
    normals.set(sums);
    g.normalizeNormals();
  }
  return g;
}

// Both meshes use the same glass response. Opacity rises only in grazing
// reflections, leaving the backdrop visible through the rest of a clear wall.
const glassFinish = `
  float grazing = 1.0 - saturate(dot(normal, geometryViewDir));
  float fresnel = grazing * grazing * grazing;
  float reflection = min(1.0, max3(totalSpecular + clearcoatSpecularIndirect));
  float glint = min(.72, fresnel * .68 + reflection * .45);
  float clearArea = 1.0 - smoothstep(.14, .74, coverage);
  diffuseColor.a += opacity * clearArea * glint * (1.0 - coverage);
  outgoingLight += vec3(.83, .92, 1.0) * glint * clearArea;
  #include <opaque_fragment>
`;

// View-space softboxes reflect across the circular cup and each handle.
// The silver band follows the actual lip instead of averaging rows of print.
function shadeTrophy(shader) {
  const vars = 'varying vec4 vCup;\n';
  shader.vertexShader = vars + 'attribute vec2 surface;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vec3 eye = normalize(-modelViewMatrix[3].xyz);
    vCup = vec4(483.0 - 468.0 * uv.y, surface.y, dot(normalize(modelViewMatrix[2].xyz), eye), normal.z);
  `);
  shader.fragmentShader = vars + shader.fragmentShader
    .replace('#include <map_fragment>', `
      vec4 photo = texture2D(map, vMapUv);
      float y = vCup.x;
      bool handle = vCup.y > 2.5;
      float turned = 1.0 - smoothstep(.48, .99, abs(vCup.z));
      // Do not project the handle or the dark lip across the far half
      // of the bowl as it rotates past the edge of the photograph.
      float wrap = (1.0 - smoothstep(.35, .8, vCup.w * sign(vCup.z)))
        * (1.0 - smoothstep(.90, .999, abs(vCup.z)));
      float blend = handle ? 1.0 : max(max(turned, wrap), .65 * (1.0 - smoothstep(.0, .25, photo.a)));
      float metal = 1.0 - smoothstep(155.0, 159.0, y);
      float base = smoothstep(397.0, 420.0, y);
      float coverage = handle ? 1.0 : mix(max(.045, photo.a * photo.a), mix(.95, .095, base), blend);
      diffuseColor.rgb *= photo.rgb;
      diffuseColor.a *= coverage;
    `)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= photo.rgb;')
    .replace('#include <opaque_fragment>', `
      float x = normal.x;
      float grazingCup = 1.0 - saturate(dot(normal, geometryViewDir));
      float softbox = 1.0 - smoothstep(.03, .34, abs(x - .46));
      float dark = smoothstep(.48, .82, -x);
      float rimLight = smoothstep(.48, .92, grazingCup);
      float silver = .38 + .55 * softbox - .33 * dark + .38 * rimLight + .23 * normal.y;
      silver *= 1.0 - .65 * (1.0 - smoothstep(.0, .042, abs(y - 156.0) / 100.0));
      vec3 chrome = vec3(1.0, .935, .91) * max(.018, silver);
      vec3 bowl = vec3(.61, .69, .81) * (.88 + .26 * softbox - .54 * dark - .3 * grazingCup);
      bowl += vec3(.35 * rimLight);
      vec3 studio = mix(bowl, chrome, metal);
      if (handle) {
        float gleam = 1.0 - smoothstep(.05, .48, abs(x - .24));
        studio = vec3(1.0, .91, .84) * (.035 + 1.05 * gleam + .45 * rimLight + .13 * abs(normal.y));
      }
      outgoingLight = mix(mix(totalDiffuse + totalEmissiveRadiance, outgoingLight, .36),
        studio * (emissive.r * 2.0) + .24 * totalSpecular, blend);
      ${glassFinish}
    `);
}

function shadeGlass(shader) {
  const varyings = 'varying vec4 vWall; varying vec4 vSurface;\n';
  shader.vertexShader = varyings + 'attribute vec4 wall; attribute vec2 surface;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vWall = wall;
    vec3 axis = normalize(modelViewMatrix[2].xyz);
    vec3 eye = normalize(-modelViewMatrix[3].xyz);
    vSurface = vec4(normal.z, surface, dot(axis, eye));
  `);
  shader.fragmentShader = varyings + shader.fragmentShader
    .replace('#include <map_fragment>', `
      vec4 photo = texture2D(map, vMapUv);
      float facing = abs(vSurface.w);
      float side = 1.0 - smoothstep(.13, .49, facing);
      float turned = 1.0 - smoothstep(.73, .99, facing);
      float rim = 1.0 - smoothstep(.22, .68, vSurface.x * sign(vSurface.w));
      float wallMix = mix(rim * turned, 1.0, side);
      bool gem = vSurface.z < 0.0;
      if (gem) wallMix = vSurface.z < -1.5 ? 1.0 - smoothstep(.82, 1.0, facing) : 1.0 - smoothstep(.23, .66, facing);
      // At an oblique angle the near wall overlaps the liquid. Blend in
      // the transmitted colour there instead of punching a clear slit
      // through the centre of the bottle. The exposed cap stays clear.
      float overlap = (1.0 - smoothstep(.48, .84, facing)) * (1.0 - smoothstep(.60, .72, vMapUv.y));
      float border = max(0.0, vSurface.z);
      wallMix = max(wallMix, overlap * smoothstep(.0, .28, border) * (1.0 - smoothstep(.38, .93, photo.a)));
      float lip = border * (1.0 - max(side, .36 * overlap));
      float wallAlpha = mix(.06, .98, vWall.a * (1.0 - lip));
      vec3 tint = sRGBTransferEOTF(vWall).rgb;
      vec3 pigment = mix(photo.rgb, tint * (.86 - .34 * lip), wallMix);
      float coverage = mix(max(.045, photo.a * photo.a), wallAlpha, wallMix);
      diffuseColor.rgb *= pigment;
      diffuseColor.a *= coverage;
    `)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= pigment;')
    .replace('#include <opaque_fragment>', `
      float sheen = .22 + .28 * max3(pigment);
      outgoingLight = mix(totalDiffuse + totalEmissiveRadiance, outgoingLight, sheen);
      // Broad studio lighting across the depth of the side. Use position
      // instead of amplifying little changes of normal at the welded rim.
      float z = vSurface.y;
      float strip = 1.0 - smoothstep(.0, .23, abs(z - .64));
      float edge = smoothstep(.56, .98, abs(z));
      vec3 wallLight = tint * (.86 + .32 * z - .49 * edge) + vec3(.006 + .095 * strip + .03 * edge);
      if (gem) {
        float gleam = .58 + .54 * normal.y + .36 * normal.x + .45 * normal.z;
        wallLight = tint * gleam + vec3(.18, .09, .018) * strip;
      }
      // Limit sharp studio reflections on the gold inscription. At the
      // profile use the smooth highlight, avoiding dots from the mesh rim.
      if (gem) outgoingLight = min(outgoingLight, pigment * 1.25 + .09);
      outgoingLight = mix(outgoingLight, wallLight * (emissive.r * 2.0) * (1.0 - .5 * lip), (gem ? .62 : .78 + .22 * side) * wallMix);
      ${glassFinish}
    `);
}

// alphaMap normally reads the green channel; the shape lives in the texture's alpha
const alphaFromA = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', '#ifdef USE_ALPHAMAP\n\tdiffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).a;\n#endif'); };
function clearGlassAlpha(sh) {
  sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `
    float shapeAlpha = texture2D(alphaMap, vAlphaMapUv).a;
    float coverage = shapeAlpha * shapeAlpha;
    diffuseColor.a *= shapeAlpha;
  `).replace('#include <opaque_fragment>', glassFinish);
}
function drawnBottle(hex = '#1E3157') {
  const c = document.createElement('canvas'); c.width = 300; c.height = 400;
  const x = c.getContext('2d');
  x.fillStyle = '#1a2438'; x.beginPath(); x.roundRect(110, 20, 80, 70, 10); x.fill();
  x.fillStyle = '#c4b9a2'; x.fillRect(128, 88, 44, 30);
  x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.roundRect(50, 115, 200, 275, 26); x.fill();
  x.fillStyle = hex; x.globalAlpha = .88; x.beginPath(); x.roundRect(50, 175, 200, 215, [0, 0, 26, 26]); x.fill();
  x.globalAlpha = .35; x.fillStyle = '#fff'; x.fillRect(80, 130, 16, 240);
  return c;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// reflection fade: opaque where the bottle meets the glass, gone a third of the way down
const fadeTexture = () => canvasTex(4, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, '#fff'); g.addColorStop(0.38, '#000'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const glowTexture = () => canvasTex(256, 256, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,236,196,.9)'); g.addColorStop(.35, 'rgba(233,203,143,.32)'); g.addColorStop(1, 'rgba(233,203,143,0)');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const shadowTexture = () => canvasTex(128, 64, (x, w, h) => {
  const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.setTransform(1, 0, 0, .5, 0, h / 4); x.fillStyle = g; x.fillRect(0, 0, w, h * 2);
});
function labelTexture(title) {
  return canvasTex(2048, 420, (x, w) => {
    let size = 300;
    x.font = `italic 300 ${size}px "Fraunces Variable", Georgia, serif`;
    const m = x.measureText(title).width;
    if (m > 1900) { size = Math.floor(size * 1900 / m); x.font = `italic 300 ${size}px "Fraunces Variable", Georgia, serif`; }
    x.textAlign = 'center'; x.fillStyle = '#f6f0e4';
    x.fillText(title, w / 2, 330);
  });
}

/* ---------- shared scene bits ---------- */
function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  scene.environment = env.texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight('#fdf3dc', '#0b1326', 1.1));
  const key = new THREE.DirectionalLight('#fff1d6', 2.4); key.position.set(3, 6, 6); scene.add(key);
  return { renderer, scene, env };
}
const glassMaterial = () => new THREE.MeshPhysicalMaterial({
  color: '#dce8ff', roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .04,
  transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6,
});
const brassMaterial = () => new THREE.MeshStandardMaterial({ color: '#d4ae63', metalness: 1, roughness: .26 });

/** One bottle: the photo, its reflection under the glass and a soft shadow. Origin = where it stands. */
function makeBottle(p, shared, height = H) {
  const group = new THREE.Group();
  // glossy glass skin over the photo: env reflections and a clear coat slide over it as it turns;
  // the photo also glows a little by itself, so its colours stay true on the shaded side
  const mat = new THREE.MeshPhysicalMaterial({
    transparent: true, opacity: 0, alphaTest: .012, roughness: .2, metalness: 0,
    clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .6, specularIntensity: .6,
    emissive: '#ffffff', emissiveIntensity: .5, color: '#808080',
  });
  const rmat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0, alphaMap: shared.fade });
  const smat = new THREE.MeshBasicMaterial({ map: shared.shadow, transparent: true, depthWrite: false, opacity: 0 });
  const main = new THREE.Mesh(shared.plane, mat); main.renderOrder = 3; main.visible = false;
  const refl = new THREE.Mesh(shared.plane, rmat); refl.renderOrder = 1; refl.visible = false;
  const shadow = new THREE.Mesh(shared.flat, smat); shadow.renderOrder = 2; shadow.position.y = .004;
  group.add(refl, shadow, main);
  const o = { p, group, main, refl, shadow, mat, rmat, smat, ready: 0, size: null };
  o.entry = acquireBottle(p);
  o.entry.ready.then(info => {
    if (o.dead || !info) return;
    mat.map = mat.emissiveMap = info.tex; rmat.map = info.tex;
    mat.onBeforeCompile = info.model ? shadeModel(info) : info.name === 'Invictus' ? shadeTrophy : shadeGlass;
    if (info.model) {
      mat.emissiveMap = null;
      const diamond = info.name === 'lady-million';
      o.grounded = diamond;
      mat.customProgramCacheKey = () => diamond ? 'diamond' : 'bottle-sculpture';
      rmat.onBeforeCompile = shadeReflection(info);
      rmat.customProgramCacheKey = () => diamond ? 'diamond-reflection' : 'bottle-reflection';
      main.geometry = refl.geometry = info.body;
      main.scale.setScalar(height); refl.scale.set(height, -height, height);
    } else if (info.rear !== info.tex) {
      // Use the actual eye direction, including the offset of the outer
      // bottles on the curved shelf. At the changeover the shader is 100%
      // wall colour, so neither photo contributes and there is no seam.
      main.onBeforeRender = refl.onBeforeRender = function (renderer, scene, camera) {
        if (o.portraitActive) return;
        const m = this.matrixWorld.elements, eye = camera.matrixWorld.elements;
        const facing = m[8] * (eye[12] - m[12]) + m[9] * (eye[13] - m[13]) + m[10] * (eye[14] - m[14]);
        this.material.map = facing < 0 ? info.rear : info.tex;
        if (this === main) mat.emissiveMap = mat.map;
      };
    }
    mat.needsUpdate = rmat.needsUpdate = true;
    const w = info.w * height, h = info.h * height;
    if (info.model) { /* set up above */ } else if (info.mask) {
      main.geometry = refl.geometry = info.body;
      o.setAngle = angle => {
        const turn = Math.abs(Math.sin(angle));
        const enabled = turn < .025 && Math.cos(angle) > 0;
        if (enabled && !o.portrait) {
          o.portrait = info.portrait ??= portraitGeometry(info);
          const front = mat.clone();
          front.map = front.emissiveMap = info.tex;
          front.alphaMap = info.shape;
          const back = front.clone();
          front.onBeforeCompile = back.onBeforeCompile = info.clearGlass ? clearGlassAlpha : alphaFromA;
          back.polygonOffset = true; back.polygonOffsetFactor = 1; back.polygonOffsetUnits = 2;
          o.faces = [front, back];
        }
        if (enabled) for (const face of o.faces) {
          face.opacity = mat.opacity; face.color.copy(mat.color); face.emissiveIntensity = mat.emissiveIntensity;
        }
        // Match the portrait's apparent size as the bottle rotates away.
        const scale = info.body.userData.frontScale;
        const amount = ease(clamp((turn - .04) / .43, 0, 1));
        main.scale.z = refl.scale.z = height * (enabled ? 1 : scale + (1 - scale) * amount);
        if (o.portraitActive === enabled) return;
        o.portraitActive = enabled;
        main.material = enabled ? o.faces : mat;
        main.geometry = refl.geometry = enabled ? o.portrait : info.body;
        rmat.map = enabled ? info.shape : info.tex;
        rmat.needsUpdate = true;
      };
      main.scale.setScalar(height); refl.scale.set(height, -height, height);
    } else { main.scale.set(w, h, 1); refl.scale.set(w, -h, 1); }
    shadow.scale.set(w * 1.25, w * .42, 1);
    if (o.grounded) {
      // The contact facet of the tilted diamond sits forward of its axis.
      shadow.position.z = .078 * height;
      shadow.scale.set(w * .94, w * .41, 1);
    }
    main.visible = refl.visible = true;
    o.size = { w, h };
  });
  return o;
}
function disposeBottle(o) {
  if (o.dead) return;
  o.dead = true;
  o.mat.dispose(); o.rmat.dispose(); o.smat.dispose();
  o.faces?.forEach(face => face.dispose());
  releaseBottle(o.entry);
}

function sharedBits(track) {
  return {
    plane: track(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0)),
    flat: track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    fade: track(fadeTexture()),
    shadow: track(shadowTexture()),
    glow: track(glowTexture()),
  };
}
/** Curved shelf: a ring sector lying flat, its top at y = 0, centred on the shelf's circle. */
function shelfGeometry(a0, a1, r0, r1, depth) {
  const s = new THREE.Shape(), n = 48;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const P = [r1 * Math.sin(a), -r1 * Math.cos(a)]; i ? s.lineTo(...P) : s.moveTo(...P); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; s.lineTo(r0 * Math.sin(a), -r0 * Math.cos(a)); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2, curveSegments: 48 });
  g.rotateX(-Math.PI / 2); g.translate(0, -depth, 0);
  return g;
}
function arcCurve(a0, a1, r, y) {
  const pts = [];
  for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; pts.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a))); }
  return new THREE.CatmullRomCurve3(pts);
}
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}
/** Run fn every frame while the element is on screen and the tab is visible. */
function loopWhileVisible(el, fn) {
  let raf = 0, on = false, seen = true, first = true, last = performance.now();
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    fn(dt);
    first = false;
    if (el.closest('.film-held')) on = false;
    else raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const want = seen && !document.hidden && (first || !el.closest('.film-held'));
    if (want && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!want && on) { on = false; cancelAnimationFrame(raf); }
  };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
  io.observe(el);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('film-hold', sync);
  sync();
  return () => {
    io.disconnect();
    document.removeEventListener('visibilitychange', sync);
    document.removeEventListener('film-hold', sync);
    cancelAnimationFrame(raf);
  };
}

/* ===================================================================
   Showroom engine
   =================================================================== */
function createShowroom({ canvas, host, rails, start, onChange, onOpen, onHover }) {
  const disposables = [];
  const track = o => (disposables.push(o), o);
  const { renderer, scene, env } = makeRenderer(canvas);
  track(env);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const shared = sharedBits(track);
  const glass = track(glassMaterial());
  const brass = track(brassMaterial());
  let still = !!motion?.matches;

  const railObjs = rails.map((rail, b) => {
    const g = new THREE.Group(); g.position.y = -b * GAP; scene.add(g);
    const pivot = new THREE.Group(); pivot.position.z = -R; g.add(pivot);
    const n = rail.items.length, a0 = -.62 * STEP, a1 = (n - 1 + .62) * STEP;
    const shelf = new THREE.Mesh(track(shelfGeometry(a0, a1, R - .62, R + .62, .07)), glass); shelf.renderOrder = 2;
    const front = new THREE.Mesh(track(new THREE.TubeGeometry(arcCurve(a0, a1, R + .64, -.035), 80, .026, 10)), brass);
    const back = new THREE.Mesh(track(new THREE.TubeGeometry(arcCurve(a0, a1, R - .64, -.035), 80, .016, 8)), brass);
    pivot.add(shelf, front, back);
    for (const a of [a0, a1]) for (const r of [R + .64, R - .64]) {
      const cap = new THREE.Mesh(track(new THREE.SphereGeometry(r > R ? .045 : .03, 16, 12)), brass);
      cap.position.set(r * Math.sin(a), -.035, r * Math.cos(a)); pivot.add(cap);
    }
    const bottles = [];
    function load() {
      if (bottles.length) return;
      rail.items.forEach((p, k) => {
        const o = makeBottle(p, shared);
        const th = k * STEP;
        o.th = th; o.group.position.set(R * Math.sin(th), 0, R * Math.cos(th)); o.group.rotation.y = th;
        pivot.add(o.group);
        bottles.push(o);
      });
    }
    if (!b) load();
    // the house name on the back wall, and a warm light behind the middle bottle
    const label = new THREE.Mesh(track(new THREE.PlaneGeometry(10, 10 * 420 / 2048)),
      track(new THREE.MeshBasicMaterial({ map: track(labelTexture(houseShort(rail.house.name))), transparent: true, opacity: .2, depthWrite: false, toneMapped: false })));
    label.position.set(0, 3.35, -3.4); label.renderOrder = 0;
    const glow = new THREE.Mesh(track(new THREE.PlaneGeometry(5.2, 5.2)),
      track(new THREE.MeshBasicMaterial({ map: shared.glow, transparent: true, opacity: .34, depthWrite: false, blending: THREE.AdditiveBlending })));
    glow.position.set(0, 1.15, -1.2); glow.renderOrder = 0;
    g.add(label, glow);
    return { g, pivot, bottles, load, label, glow, pos: start[b] ?? 0, target: start[b] ?? 0, n };
  });

  let brand = 0, camY = 0, aspect = 1, dist = 7.6;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let t = 0;
  const cur = () => railObjs[brand];
  const emit = () => onChange({ brand, item: Math.round(cur().target) });

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect;
    dist = aspect < 1.1 ? 9.4 : aspect < 1.6 ? 8.4 : 7.6;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // While covered, load the first shelf only. Its first visible frame
  // should already have the decoded bottles at full opacity.
  if (host.closest('.film-held')) {
    railObjs[0].bottles.forEach(o => o.entry.ready.then(() => {
      if (!o.dead && host.closest('.film-held')) o.ready = 1;
    }));
  }
  const changeMotion = () => { still = motion.matches; };
  motion?.addListener?.(changeMotion);
  let drag = null;
  const stopLoop = loopWhileVisible(host, dt => {
    t += dt;
    const k = still ? 1 : 1 - Math.exp(-dt * 8);
    camY += (-brand * GAP - camY) * (still ? 1 : 1 - Math.exp(-dt * 4.2));
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 3)); mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 3));
    const mx = still ? 0 : mouse.sx, my = still ? 0 : mouse.sy;
    camera.position.set(mx * .5, camY + .75 - my * .3, dist);
    camera.lookAt(mx * .12, camY + .95, -.6);
    const held = !!host.closest('.film-held');
    railObjs.forEach((r, b) => {
      r.g.visible = Math.abs(b * GAP + camY) < GAP * 1.5;
      if (!held && (r.g.visible || Math.abs(b - brand) <= 1)) r.load();
      if (!r.g.visible) return;
      if (!(drag && b === brand)) r.pos += (r.target - r.pos) * k;
      // only the shelf in front of the camera shows its name and light
      const near = clamp(1 - Math.abs(b * GAP + camY) / (GAP * .55), 0, 1);
      r.label.material.opacity = .2 * near; r.glow.material.opacity = .34 * near;
      r.pivot.rotation.y = -r.pos * STEP;
      r.bottles.forEach((o, i) => {
        if (o.main.visible && o.ready < 1) o.ready = Math.min(1, o.ready + dt * 2.2);
        const d = Math.abs(i - r.pos), f = ease(clamp(1 - d, 0, 1));
        o.group.scale.setScalar(1 + .3 * f);
        const fade = clamp(1 - (d - .35) * .42, .2, 1) * (still ? (o.main.visible ? 1 : 0) : ease(o.ready));
        o.mat.opacity = fade; o.rmat.opacity = fade * .3; o.smat.opacity = fade * .55;
        const lit = .48 + .52 * clamp(1 - d * .9, 0, 1);
        o.mat.color.setScalar(lit * .5); o.mat.emissiveIntensity = .5 * lit;
        const bob = still ? 0 : Math.sin(t * 1.4 + i) * .04 * f;
        o.main.position.y = o.grounded ? 0 : .02 + bob;
        o.refl.position.y = o.grounded ? -.004 : -.075 - bob;
        // the bottle in front turns all the way round; one you leave finishes its turn and faces front
        o.spin ??= 0;
        if (still) o.spin = 0;
        else if (f > .5) o.spin += dt * .55;
        else { const goal = Math.ceil(o.spin / (Math.PI * 2) - .001) * Math.PI * 2; o.spin = Math.min(goal, o.spin + dt * 1.1); }
        if (still) {
          // Face the camera even on the curved ends of the rail.
          const angle = o.th + r.pivot.rotation.y;
          o.group.rotation.y = Math.atan2(-R * Math.sin(angle), dist + R * (1 - Math.cos(angle))) - r.pivot.rotation.y;
        } else o.group.rotation.y = o.th + o.spin + mx * .14 * f;
        o.setAngle?.(o.group.rotation.y + r.pivot.rotation.y);
      });
    });
    renderer.render(scene, camera);
  });

  /* ----- input ----- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hit = e => {
    const r = host.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const meshes = cur().bottles.filter(o => o.main.visible).map(o => o.main);
    const h = ray.intersectObjects(meshes, false)[0];
    return h ? cur().bottles.findIndex(o => o.main === h.object) : -1;
  };
  const pxPer = () => host.clientWidth * .47 / Math.max(aspect, .6);
  const down = e => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, pos: cur().pos, moved: false, lx: e.clientX, lt: performance.now(), v: 0, id: e.pointerId };
  };
  const move = e => {
    const r = host.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (!drag) { if (e.pointerType === 'mouse') onHover(hit(e) >= 0); return; }
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; host.setPointerCapture?.(drag.id); host.classList.add('dragging'); }
    if (!drag.moved) return;
    const c = cur();
    let p = drag.pos - dx / pxPer();
    if (p < 0) p *= .35; if (p > c.n - 1) p = c.n - 1 + (p - c.n + 1) * .35;
    c.pos = c.target = p;
    const now = performance.now(), dtt = Math.max(1, now - drag.lt);
    drag.v = drag.v * .6 + (-(e.clientX - drag.lx) / pxPer() / (dtt / 1000)) * .4; drag.lx = e.clientX; drag.lt = now;
  };
  const up = e => {
    if (!drag) return;
    const d = drag; drag = null; host.classList.remove('dragging');
    const c = cur();
    if (!d.moved) {
      const i = hit(e);
      if (i >= 0) { if (i === Math.round(c.target)) onOpen(c.bottles[i].p); else { c.target = i; emit(); } }
      return;
    }
    c.target = clamp(Math.round(c.pos + clamp(d.v, -6, 6) * .16), 0, c.n - 1); emit();
  };
  const leave = () => { mouse.x = mouse.y = 0; onHover(false); };
  let wheelAcc = 0, wheelAt = 0;
  const wheel = e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) return;
    e.preventDefault();
    const now = performance.now(); if (now - wheelAt > 300) wheelAcc = 0; wheelAt = now;
    wheelAcc += e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
    if (Math.abs(wheelAcc) > 70) { api.step(Math.sign(wheelAcc)); wheelAcc = 0; }
  };
  host.addEventListener('pointerdown', down);
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up);
  const cancelDrag = () => { drag = null; host.classList.remove('dragging'); };
  host.addEventListener('pointercancel', cancelDrag);
  host.addEventListener('pointerleave', leave);
  host.addEventListener('wheel', wheel, { passive: false });

  const api = {
    setBrand(b) { brand = clamp(b, 0, railObjs.length - 1); cur().load(); emit(); },
    setItem(i) { const c = cur(); c.target = clamp(i, 0, c.n - 1); emit(); },
    step(d) { api.setItem(Math.round(cur().target) + d); },
    open() { const c = cur(); onOpen(c.bottles[Math.round(c.target)].p); },
    dispose() {
      motion?.removeListener?.(changeMotion);
      stopLoop(); ro.disconnect();
      host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerup', up); host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointercancel', cancelDrag);
      host.removeEventListener('wheel', wheel);
      railObjs.forEach(r => r.bottles.forEach(disposeBottle));
      disposables.forEach(d => d.dispose?.());
      renderer.dispose();
    },
  };
  return api;
}

/* ===================================================================
   <Showroom>: the canvas plus its glass overlays
   =================================================================== */
export function Showroom({ products, houses }) {
  const host = useRef(null), canvas = useRef(null), eng = useRef(null);
  const [ok, setOk] = useState(webglOK);
  const rails = useMemo(() => {
    const by = new Map();
    for (const p of products) { if (!by.has(p.supplier_id)) by.set(p.supplier_id, []); by.get(p.supplier_id).push(p); }
    return houses.filter(h => by.has(h.supplier_id)).map(h => ({ house: h, items: by.get(h.supplier_id) }));
  }, [products, houses]);
  const start = useMemo(() => rails.map(r => Math.floor((r.items.length - 1) / 2)), [rails]);
  const [sel, setSel] = useState({ brand: 0, item: start[0] ?? 0 });
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (!ok || !rails.length) return;
    let e = null, gone = false;
    // The film signals its first successful frame and its release. Check
    // the DOM too, in case the showroom module or fonts arrived later.
    const startWhenReady = () => {
      if (gone || e) return;
      if (host.current.closest('.film-held') && !document.querySelector('.film-stage[data-ready]')) {
        document.addEventListener('film-hold', startWhenReady);
        return;
      }
      document.removeEventListener('film-hold', startWhenReady);
      try {
        e = createShowroom({
          canvas: canvas.current, host: host.current, rails, start,
          onChange: setSel, onHover: setHover, onOpen: p => go(`/p/${p.product_id}`),
        });
      } catch { setOk(false); return; }
      eng.current = e;
      setSel({ brand: 0, item: start[0] ?? 0 });
    };
    document.fonts.load('italic 300 100px "Fraunces Variable"').then(startWhenReady, startWhenReady);
    return () => {
      gone = true;
      document.removeEventListener('film-hold', startWhenReady);
      e?.dispose();
      eng.current = null;
    };
  }, [ok, rails, start]);

  if (!ok || !rails.length) return null;
  const rail = rails[sel.brand] || rails[0];
  const p = rail.items[sel.item] || rail.items[0];
  const onKey = e => {
    const E = eng.current; if (!E) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); E.step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); E.step(-1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); E.setBrand(sel.brand + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); E.setBrand(sel.brand - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); E.open(); }
  };

  return (
    <section className="showroom" aria-label="3D showroom, one shelf per house">
      <div ref={host} className={'sr-stage' + (hover ? ' hovering' : '')} tabIndex={0} onKeyDown={onKey}
        aria-label={`${houseShort(rail.house.name)} shelf. ${p.name}, ${sel.item + 1} of ${rail.items.length}. Left and right arrows browse, up and down change house, Enter opens it.`}>
        <canvas ref={canvas} />
      </div>

      <header className="sr-head">
        <span className="sr-eyebrow">Shelf {String(sel.brand + 1).padStart(2, '0')} / {String(rails.length).padStart(2, '0')} · {rail.house.city}, {rail.house.country}</span>
      </header>

      <button type="button" className="sr-arrow glass prev" aria-label="Previous fragrance" disabled={sel.item === 0} onClick={() => eng.current?.step(-1)}><ChevronLeft size={20} /></button>
      <button type="button" className="sr-arrow glass next" aria-label="Next fragrance" disabled={sel.item >= rail.items.length - 1} onClick={() => eng.current?.step(1)}><ChevronRight size={20} /></button>

      <aside className="sr-card glass" aria-live="polite" key={p.product_id} style={{ '--tint': p.accent_hex }}>
        <span className="sr-house">{p.house}</span>
        <h3>{p.name}</h3>
        <span className="sr-meta">{p.audience} · {p.family} · {p.concentration}</span>
        <p className="sr-desc">{p.description}</p>
        <div className="sr-buy">
          <span className="sr-price">from {money(p.from_price)}</span>
          {productAvailability(p)}
        </div>
        <button type="button" className="glass-close sr-open" onClick={() => go(`/p/${p.product_id}`)}>View fragrance <ArrowRight size={15} /></button>
        <ol className="sr-dots" aria-label="Position on the shelf">
          {rail.items.map((it, i) => <li key={it.product_id}><button type="button" className={i === sel.item ? 'on' : ''} aria-label={it.name} aria-current={i === sel.item || undefined} onClick={() => eng.current?.setItem(i)} /></li>)}
        </ol>
      </aside>

      <nav className="sr-pills glass" aria-label="Choose a house">
        {rails.map((r, b) => (
          <button type="button" key={r.house.supplier_id} className={b === sel.brand ? 'on' : ''} aria-pressed={b === sel.brand} onClick={() => eng.current?.setBrand(b)}>
            {houseShort(r.house.name)}
          </button>
        ))}
      </nav>
    </section>
  );
}

/* ===================================================================
   BottleStage3D: product page bottle on a turning glass pedestal
   =================================================================== */
function createStage({ canvas, host, p }) {
  const disposables = [];
  const track = o => (disposables.push(o), o);
  const { renderer, scene, env } = makeRenderer(canvas); track(env);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const shared = sharedBits(track);
  const glass = track(glassMaterial()); glass.opacity = .26;
  const brass = track(brassMaterial());
  let still = !!motion?.matches;

  const stand = new THREE.Group(); scene.add(stand);
  const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(1.35, 1.42, .2, 72)), glass); disc.position.y = -.1; disc.renderOrder = 2;
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(1.4, .028, 12, 96)), brass); ring.rotation.x = Math.PI / 2; ring.position.y = -.2;
  const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.36, .016, 10, 96)), brass); ring2.rotation.x = Math.PI / 2; ring2.position.y = 0;
  stand.add(disc, ring, ring2);
  const o = makeBottle(p, shared, 2.35);
  stand.add(o.group);
  const glow = new THREE.Mesh(track(new THREE.PlaneGeometry(5.5, 5.5)),
    track(new THREE.MeshBasicMaterial({ map: shared.glow, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending })));
  glow.position.set(0, 1.3, -1.6); scene.add(glow);

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let t = 0, spin = 0, spinV = 0, grab = null;
  let dirty = true;
  const changeMotion = () => {
    still = motion.matches;
    if (still) {
      spin = spinV = mouse.x = mouse.y = mouse.sx = mouse.sy = 0;
    }
    dirty = true;
  };
  motion?.addListener?.(changeMotion);
  const onContextRestored = () => { dirty = true; };
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  const stop = loopWhileVisible(host, dt => {
    // Reduced motion only needs a frame after loading, resizing or dragging.
    if (still && !dirty && stand.rotation.y === spin && o.ready === 1) return;
    dirty = false;
    t += dt;
    if (!grab) mouse.sx += (mouse.x - mouse.sx) * (1 - Math.exp(-dt * 3));
    mouse.sy += (mouse.y - mouse.sy) * (1 - Math.exp(-dt * 3));
    if (o.main.visible && o.ready < 1) o.ready = still ? 1 : Math.min(1, o.ready + dt * 2);
    const a = still ? (o.main.visible ? 1 : 0) : ease(o.ready);
    o.mat.opacity = a; o.rmat.opacity = a * .32; o.smat.opacity = a * .6;
    const bob = still ? 0 : Math.sin(t * 1.2) * .06;
    o.main.position.y = o.grounded ? 0 : .04 + bob;
    o.refl.position.y = o.grounded ? -.004 : -.21 - bob;
    if (!still && !grab) spin += dt * .5;                      // a full turn about every 12 s
    // While held, the pointer alone sets the angle. Only coast after release.
    spinV *= Math.exp(-dt * 3);
    if (!grab && !still) spin += spinV * dt;
    stand.rotation.y = spin + mouse.sx * .3;
    o.setAngle?.(stand.rotation.y);
    const fit = camera.aspect < .9 ? 9 : 7.8; // far enough back that the front brass ring stays in frame
    camera.position.set(mouse.sx * .4, 1.55 - mouse.sy * .35, fit);
    camera.lookAt(0, 1.3, 0);
    renderer.render(scene, camera);
  });
  // drag (or swipe) sideways to turn the bottle by hand; it keeps a little momentum
  host.style.touchAction = 'pan-y';
  const down = e => { if (e.button === 0) { spinV = 0; grab = { x: e.clientX, t: performance.now() }; host.setPointerCapture?.(e.pointerId); host.classList.add('dragging'); } };
  const move = e => {
    const r = host.getBoundingClientRect();
    if (grab) {
      const dx = e.clientX - grab.x, now = performance.now();
      spin += dx * .012; spinV = dx * .012 / Math.max(.008, (now - grab.t) / 1000);
      grab.x = e.clientX; grab.t = now; return;
    }
    if (!still && e.pointerType === 'mouse') { mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1; }
  };
  const up = () => { grab = null; host.classList.remove('dragging'); spinV = Math.max(-8, Math.min(8, spinV)); };
  const leave = () => { mouse.x = mouse.y = 0; };
  host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move);
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('pointerleave', leave);
  return () => {
    motion?.removeListener?.(changeMotion);
    stop(); ro.disconnect();
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    host.removeEventListener('pointerdown', down); host.removeEventListener('pointermove', move);
    host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up); host.removeEventListener('pointerleave', leave);
    disposeBottle(o);
    disposables.forEach(d => d.dispose?.()); renderer.dispose();
  };
}

export function BottleStage3D({ p }) {
  const host = useRef(null), canvas = useRef(null);
  const [ok, setOk] = useState(webglOK);
  useEffect(() => {
    if (!ok) return;
    try { return createStage({ canvas: canvas.current, host: host.current, p }); } catch { setOk(false); }
  }, [ok, p.product_id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ok) return <Bottle hex={p.accent_hex} shape={shapeOf(p)} size={300} label={p.name} photo={p.name} />;
  return <div ref={host} className="stage3d" role="img" aria-label={`${p.name} bottle`}><canvas ref={canvas} /></div>;
}
