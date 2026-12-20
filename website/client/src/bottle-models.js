import * as THREE from 'three';
import { assemble } from './bottle-mesh.js';
import { sculptures } from './bottle-sculptures.js';
import { details } from './bottle-details.js';
import { relief } from './bottle-relief.js';
import { glass } from './bottle-glass.js';
import { classics } from './bottle-classics.js';
export { finishBottle as shadeModel, shadeReflection } from './bottle-finish.js';

// One mesh and one material per bottle. Only the offline photo tools need
// the measured silhouettes now that every bottle has its own construction.
const catalogue = { ...sculptures, ...details, ...relief, ...glass, ...classics };
export const hasModel = slug => Object.hasOwn(catalogue, slug);

async function decode(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function texture(image) {
  const t = new THREE.Texture(image);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export async function loadModel(slug) {
  // Wait for both decodes before allocating any geometry or GPU resources.
  // Either failure rejects into acquireBottle's original PNG fallback.
  const path = '/bottles/hd/' + slug;
  const [front, back] = await Promise.all([decode(path+'.webp'), decode(path+'-back.webp')]);
  const mesh = assemble(catalogue[slug]);
  return { model:true, name:slug, ...mesh, tex:texture(front), rear:texture(back) };
}
