import * as THREE from 'three';

// Stations and paths use the original 375 x 500 frame. Positive z faces the shopper.
// All parts share a single indexed mesh, including the metalwork and glass inserts.
const { PI, sin, cos, abs, sign, min } = Math;
const tau = PI * 2;
export const bell = x => Math.exp(-x * x);
export const finish = {
  panel: 0, turn: 1, gold: 2, silver: 3, black: 4, crystal: 5, rose: 6,
  key: 7, ribs: 8, satin: 9, lacquer: 10, brushed: 11, amber: 12, glass: 13, knurl: 14, reed: 15,
  chrome: 16, onyx: 17, steel: 18, pale: 19, heel: 20, gilt: 21,
  platinum: 22, diamond: 23, pinkCut: 24, sprayer: 25, clearCap: 26, rim: 27, inlay: 28
};

export function assemble(draw) {
  const pos = [], uv = [], loft = [], coat = [], indices = [];
  function vertex(x, y, z, c, w, u, v, material, inner, outer, strength) {
    pos.push(x, -y, z);
    uv.push(x / 375, 1 - y / 500);
    loft.push(c / 375, w / 375, u, v);
    coat.push(finish[material], inner, outer, strength);
    return pos.length / 3 - 1;
  }
  function stitch(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      indices.push(a[i], b[i], b[j], a[i], b[j], a[j]);
    }
  }
  // [row, centre, half width, half depth, depth offset]. 'corner' is a
  // physical radius, independent of how far the shoulder has narrowed.
  function shell(rows, material = 'panel', options = {}) {
    const { corner, exponent = 2, cuts = 48, hard = false, deform,
      band = [.36, .94], strength = 1, phase = 0 } = options;
    function ring([y, c, w, d = w, z = 0], end = false) {
      const ids = [];
      for (let i = 0; i < cuts; i++) {
        let a = i * tau / cuts + phase;
        let u, v;
        if (corner != null) {
          const quadrant = Math.floor(i * 4 / cuts);
          const t = i % (cuts / 4) / (cuts / 4 - 1);
          a = (quadrant + t) * PI / 2;
          const r = min(corner, w * .98, d * .98);
          u = ((quadrant < 2 ? 1 : -1) * (w - r) + r * sin(a)) / w;
          v = ((quadrant === 0 || quadrant === 3 ? 1 : -1) * (d - r) + r * cos(a)) / d;
        } else {
          const n = typeof exponent === 'function' ? exponent(y) : exponent;
          u = sign(sin(a)) * abs(sin(a)) ** (2 / n);
          v = sign(cos(a)) * abs(cos(a)) ** (2 / n);
        }
        const p = [c + u * w, y, z + v * d];
        deform?.(p, a, u, v, y, w, d);
        ids.push(vertex(...p, c, w, u, v, material, ...band, strength));
      }
      if (end) {
        // Use the ring centroid when the sole or another end is raked.
        const centerY = deform ? -ids.reduce((sum,i)=>sum+pos[3*i+1],0)/ids.length : y;
        const center = vertex(c, centerY, z, c, w, 0, 0, material, ...band, strength);
        for (let i = 0; i < cuts; i++) {
          const j = (i + 1) % cuts;
          if (end === 'top') indices.push(center, ids[i], ids[j]);
          else indices.push(center, ids[j], ids[i]);
        }
      }
      return ids;
    }
    const start = indices.length, first = pos.length / 3;
    let previous;
    for (const row of rows) {
      const next = ring(row);
      if (previous) stitch(previous, next);
      previous = next;
    }
    if (hard) splitFaces(start,first);
    ring(rows[0], 'top');
    ring(rows.at(-1), 'bottom');
  }
  // Duplicate only the vertices of cut surfaces to keep their edges crisp.
  function splitFaces(start,first) {
    for (const [array,n] of [[pos,3],[uv,2],[loft,4],[coat,4]]) {
      const shared = array.splice(first*n);
      for (let j = start; j < indices.length; j++) {
        const offset = (indices[j]-first)*n;
        for (let k=0;k<n;k++) array.push(shared[offset+k]);
      }
    }
    for (let j=start;j<indices.length;j++) indices[j]=first+j-start;
  }
  function lathe(c, rows, material = 'turn', options) {
    shell(rows.map(([y, ...r]) => [y, c, ...r]), material, options);
  }
  function box(c, top, bottom, w, d, radius, bevel, material = 'panel', options = {}, z = 0) {
    const b = min(bevel, (bottom - top) * .4, w * .8, d * .8);
    lathe(c, [[top,w-b,d-b,z],[top+b*.3,w-b*.27,d-b*.27,z],[top+b,w,d,z],
      [bottom-b,w,d,z],[bottom-b*.3,w-b*.27,d-b*.27,z],[bottom,w-b,d-b,z]],
      material, { corner: radius, cuts: 28, ...options });
  }
  // Tube paths use [x, y, radius, z]. Parallel transport keeps the section
  // perpendicular through tight bends, even where a handle doubles back.
  function tube(path, material, segments = 32, sides = 12, closed = false) {
    const curve = new THREE.CatmullRomCurve3(path.map(([x,y,,z=0]) => new THREE.Vector3(x,-y,z)), closed);
    const frames = curve.computeFrenetFrames(segments, closed);
    let previous, first;
    for (let i = 0; i <= segments; i++) {
      if (closed && i === segments) { stitch(previous,first); break; }
      const t = i / segments, point = curve.getPointAt(t), ids = [];
      const f = curve.getUtoTmapping(t) * (path.length - (closed ? 0 : 1)), k = Math.floor(f);
      const r = THREE.MathUtils.lerp(path[k % path.length][2], path[(k+1) % path.length][2], f-k);
      for (let j = 0; j < sides; j++) {
        const a = tau * j / sides;
        const p = point.clone().addScaledVector(frames.normals[i], -r*cos(a)).addScaledVector(frames.binormals[i], r*sin(a));
        ids.push(vertex(p.x,-p.y,p.z,point.x,r,sin(a),cos(a),material,0,1,1));
      }
      if (!i) first = ids;
      else stitch(previous, ids);
      previous = ids;
    }
    if (!closed) for (let i = 2; i < sides; i++) {
      indices.push(first[0],first[i-1],first[i],previous[0],previous[i],previous[i-1]);
    }
  }
  function loop(x,y,z,w,h,r,material,cuts=48) {
    tube(Array.from({length:24}, (_,i) => [x+w*sin(i*tau/24),y-h*cos(i*tau/24),r,z]),material,cuts,12,true);
  }
  // Cut diamond. Each facet owns its normals and a separate photo mapping.
  // Interpolate the distance to the perimeter without drawing internal seams.
  function facet(points, kind, tone) {
    const area = (i,j) => points.reduce((sum,p,k)=>{
      const q=points[(k+1)%points.length];
      return sum+p[i]*q[j]-q[i]*p[j];
    },0);
    const exposure=area(3,4)/Math.hypot(area(0,1),area(1,2),area(2,0));
    const center = points[0].map((_,j) => points.reduce((s,p)=>s+p[j],0)/points.length);
    function corner([x,y,z,px,py,u,v,h], distance) {
      pos.push(x,-y,z);
      uv.push(px/375,1-py/500);
      loft.push(u,v,h,distance);
      coat.push(finish.diamond,kind,tone,exposure);
      return pos.length/3-1;
    }
    const ids = points.map(p=>corner(p,0));
    const c = new THREE.Vector3(...center);
    for (let i=0;i<ids.length;i++) {
      const j=(i+1)%ids.length;
      const a=new THREE.Vector3(...points[i]), b=new THREE.Vector3(...points[j]);
      const distance = a.clone().sub(c).cross(b.clone().sub(c)).length()/a.distanceTo(b);
      indices.push(ids[j],ids[i],corner(center,distance));
    }
  }
  // Planar relief, e.g. a monogram or a cut metal ribbon. Bevel the
  // outline in its own plane before projecting the photograph.
  function plate(points, z, depth, material, bevel = 1) {
    const path = new THREE.Shape(points.map(([x,y]) => new THREE.Vector2(x,-y)));
    const mesh = new THREE.ExtrudeGeometry(path,{depth,bevelEnabled: !!bevel,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
    const p = mesh.attributes.position;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), y=-p.getY(i), h=p.getZ(i);
      indices.push(vertex(x,y,z+h,187,150,(x-187)/150,h/depth,material,.4,.88,1));
    }
    mesh.dispose();
  }
  draw({shell,lathe,box,tube,loop,facet,plate});
  const g = new THREE.BufferGeometry();
  for (const [key, values, size] of [['position',pos,3],['uv',uv,2],['loft',loft,4],['coat',coat,4]]) {
    g.setAttribute(key,new THREE.Float32BufferAttribute(values,size));
  }
  g.setIndex(indices);
  g.computeBoundingBox();
  const bounds = g.boundingBox, size = bounds.getSize(new THREE.Vector3());
  // The front shader uses the true top and foot to exclude the source
  // cut-out fringe without moving any of the interior print.
  g.userData.photoLimits = [-bounds.max.y,-bounds.min.y];
  g.translate(-(bounds.min.x+bounds.max.x)/2,-bounds.min.y,0);
  g.scale(.002,.002,.002);
  g.computeVertexNormals();
  return {body:g,w:size.x/500,h:size.y/500};
}
