import * as THREE from 'three';

// Work in the photographer's 750 x 1000 coordinates until the last step.
const { sin, cos, abs, PI, exp } = Math;
const bell = x => exp(-x * x);
const base = 965;

function outline(image) {
  const c = document.createElement('canvas');
  c.width = 750; c.height = 1000;
  const g = c.getContext('2d');
  g.drawImage(image, 0, 0, c.width, c.height);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const rows = [];
  for (let y = 0; y < c.height; y++) {
    const offset = y * c.width;
    let l = 0, r = c.width;
    while (l < r && data[4 * (offset + l) + 3] < 96) l++;
    while (r > l && data[4 * (offset + r - 1) + 3] < 96) r--;
    if (l < r) rows[y] = [(l + r) / 2, (r - l) / 2];
  }
  // Limit the kernel to this piece so that a projecting collar doesn't
  // pull the shoulder or the neck out of shape.
  return (y, start, end, blur) => {
    let x = 0, w = 0, sum = 0;
    y = Math.max(start, Math.min(end, y));
    for (let i = Math.max(start, Math.floor(y - blur)); i <= Math.min(end, y + blur); i++) {
      if (!rows[i]) continue;
      const k = bell((i - y) * 1.6 / blur);
      x += rows[i][0] * k; w += rows[i][1] * k; sum += k;
    }
    if (!sum) throw new Error('Empty bottle outline');
    return [x / sum, w / sum];
  };
}

// The front is the photograph. The rest of each bottle is painted from the
// same photograph, so glass, ribs and relief match it from every side:
// - EROS   carries its own Greek key border round the sides and the back
// - SCANDAL repeats its real ribs and glass foot round the body
// - ULTRA  keeps its satin falloff toward the outline, with wrapped bands
// - LATHE  parts are round, so they look like the photo from anywhere
// Photo colours are display-referred: they go in after tone mapping.
function coat(shader) {
  const varying = 'varying vec4 vBottle; varying vec4 vLoft;\n';
  shader.vertexShader = 'attribute vec4 loft;\n' + varying + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    vec3 eye = isOrthographic ? vec3(0.,0.,1.) : normalize(-modelViewMatrix[3].xyz);
    vBottle = vec4(normal.x, normal.z, dot(normalize(modelViewMatrix[2].xyz), eye), position.z);
    vLoft = loft;
  `);
  shader.fragmentShader = varying + shader.fragmentShader
    .replace('#include <clipping_planes_pars_fragment>', `
    #include <clipping_planes_pars_fragment>
    vec3 shot(sampler2D photo, float x, float row) {
      return texture2D(photo, vec2(x / 750., 1. - row / 1000.)).rgb;
    }
    vec3 paint(sampler2D photo, vec3 n, float ndv) {
      float row = 1000. * (1. - vMapUv.y), x = 750. * vMapUv.x;
      float centre = vLoft.x, width = vLoft.y, u = vLoft.z, turn = vLoft.w;
      vec3 color = vec3(0.);
      #ifdef EROS
        float y = clamp(row, 309., 957.);
        // Sides: the upright border of the front, mirrored on the centre line.
        float z = min(abs(vBottle.w) / SCALE, 100.) / 100.;
        vec3 side = shot(photo, 166. - 108. * z, y) * (.62 + .50 * z);
        // Back: the whole border again, round a plain panel of the same glass.
        float bx = clamp(x, 47., 703.);
        vec3 back = shot(photo, bx, y);
        float p = smoothstep(169.,174.,bx) * (1. - smoothstep(576.,581.,bx)) * smoothstep(427.,432.,y) * (1. - smoothstep(833.,838.,y));
        float t = (y - 430.) / 406., dx = (bx - 375.) / 130.;
        vec3 panel = mix(vec3(.002,.022,.028), vec3(.006,.168,.172), smoothstep(-.05,.9,t))
          * (.72 + .5 * exp(-dx * dx));
        back = mix(back, panel, p);
        color = mix(back, side, smoothstep(.35,.75,abs(vBottle.x)));
        color = mix(shot(photo, clamp(x, 60., 690.), 301.), color, smoothstep(300.,311.,row));
        // One soft streak slides over the flat faces as they turn.
        float slide = (abs(vBottle.x) > .5 ? vBottle.w / SCALE / 100. : u) - 2.6 * n.x;
        color *= .80 + .34 * ndv + .75 * exp(-slide * slide * 7.);
      #endif
      #ifdef SCANDAL
        // Walk back and forth over the ribs of the photo's deeper, right side.
        float f = .44 + .25 * cos((turn - .72) * 2.35);
        float sx = centre + f * width;
        // Seen from above, the foot's top line sags in the middle. Level it.
        float sag = (row - 861.) / 60.;
        row += (7. - 18. * f * f) * exp(-sag * sag);
        float bare = clamp((row - 566.) / 140., 0., 1.);
        color = bare > 0. && bare < 1.
          ? mix(shot(photo, sx, 566.), shot(photo, sx, 706.), bare) : shot(photo, sx, min(row, 958.));
        float edge = 1. - ndv;
        color *= 1.06 - .72 * edge * edge * edge;
        color *= mix(1., .84 + .22 * cos(turn * 14.), smoothstep(520.,600.,row) * (1. - smoothstep(840.,960.,row)));
      #endif
      #ifdef ULTRA
        // Satin glass: bright where it faces us, nearly black at the outline.
        // It darkens past the hip, as in the photo, then opens up on the side.
        float hip = (min(turn, 3.1416 - turn) - .98) / .34;
        float lit = smoothstep(.16, 1.02, ndv) * (1. - .42 * exp(-hip * hip));
        float low = smoothstep(690., 880., row);
        vec3 core = mix(vec3(.060,.130,.285), vec3(.040,.155,.345), low);
        color = mix(vec3(.004,.007,.028), core, pow(lit, 1.7));
        color *= .55 + .45 * smoothstep(217.,340.,row);
        color *= 1. - .62 * smoothstep(890.,962.,row);
        // The bands are slightly closer together as the waist narrows.
        float v = row - 348.;
        float stripe = v * (.01746 + .00000355*v);
        float aa = min(.19, .012 + .60*fwidth(stripe));
        float band = 1. - smoothstep(.215-aa,.215+aa,abs(fract(stripe+.5)-.5));
        band *= step(-.49,stripe) * step(stripe,6.49);
        color = mix(color, vec3(.004,.005,.011) + .010*lit*lit, band);
      #endif
      #ifdef LATHE
        color = shot(photo, centre + width * .93 * clamp(n.x, -1., 1.), row);
      #endif
      return color;
    }
  `)
    .replace('#include <map_fragment>', `
      vec4 photo = texture2D(map, vMapUv);
      float face = smoothstep(.08,.57,vBottle.y) * smoothstep(.12,.80,vBottle.z)
                 * smoothstep(.45,.97,photo.a);
      #if defined(SCANDAL) || defined(ULTRA)
        // The outline is baked into the photo as a dark edge. It belongs there
        // only while we look straight at it, so leave it out as the body turns.
        #ifdef SCANDAL
          float reach = mix(.74, 1.2, smoothstep(.84,.985,vBottle.z));
          float soft = .20;
        #else
          float reach = mix(.92, 1.4, smoothstep(.80,.985,vBottle.z));
          float soft = .40;
        #endif
        face = smoothstep(.10,.50,vBottle.y) * smoothstep(.20,.62,vBottle.z)
             * smoothstep(.45,.97,photo.a) * (1.-smoothstep(reach-soft,reach,abs(vLoft.z)));
      #endif
      #ifdef EROS
        face = smoothstep(.45,.85,vBottle.y) * step(0.,vBottle.z) * smoothstep(.45,.97,photo.a);
      #endif
    `)
    .replace('#include <emissivemap_fragment>', `
      totalEmissiveRadiance *= diffuseColor.rgb;
    `)
    .replace('#include <tonemapping_fragment>', `
      #include <tonemapping_fragment>
      vec3 glint = min(vec3(.8), max(vec3(0.),outgoingLight-totalDiffuse-totalEmissiveRadiance));
      #if defined(EROS) || defined(SCANDAL) || defined(ULTRA) || defined(LATHE)
        float ndv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        vec3 made = paint(map, normal, ndv);
        float rim = pow(1. - ndv, 4.);
        made += made * rim * .9;
        gl_FragColor.rgb = mix(made, photo.rgb, face) + glint * GLINT;
      #else
        gl_FragColor.rgb = mix(gl_FragColor.rgb, photo.rgb + glint*.085, face*.974);
      #endif
    `);
}

const finishes = {
  eros: ['#096068', .10, .21], scandal: ['#f29a9e', .08, .17], ultra: ['#25467c', .12, .29],
  gold: ['#f9cf84', .94, .18], silver: ['#c8d0db', .93, .22], blue: ['#046681', .73, .23]
};

// Rings are welded in azimuth. Duplicate only the rims of the two end
// faces so each is flat and the sides keep their smooth normals.
function solid(segments, rings, vertex) {
  const pos = [], uv = [], lofts = [], indices = [];
  // The loft attribute: centre and half width of this row in the photo,
  // position across it (-1 to 1) and angle away from the front.
  function push(x, y, z, centre = x, width = 0, u = 0, turn = 0) {
    pos.push(x - 375, base - y, z);
    uv.push(x / 750, 1 - y / 1000);
    lofts.push(centre, width, u, turn);
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segments; j++) {
      vertex(i, j * 2 * PI / segments, push);
      if (!i) continue;
      const a = i * segments + j, b = i * segments + (j + 1) % segments;
      indices.push(a - segments, a, b, a - segments, b, b - segments);
    }
  }
  for (const i of [0, rings - 1]) {
    const start = pos.length / 3;
    for (let j = 0; j < segments; j++) vertex(i, j * 2 * PI / segments, push);
    const center = start + segments;
    let x = 0, y = 0, z = 0;
    for (let j = start; j < center; j++) {
      x += pos[j * 3]; y += pos[j * 3 + 1]; z += pos[j * 3 + 2];
    }
    push(375 + x / segments, base - y / segments, z / segments, lofts[start * 4], lofts[start * 4 + 1]);
    for (let j = 0; j < segments; j++) {
      const a = start + j, b = start + (j + 1) % segments;
      if (i === 0) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('loft', new THREE.Float32BufferAttribute(lofts, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Each station gives photo row, depth/width, superellipse exponent, and
// sampling pitch. Spend more rings where the shoulder or foot turns.
function loft(at, part, segments, profile, start, end, blur) {
  const rows = [];
  for (let i = 0; i < profile.length; i++) {
    const [y, depth = 1, n = 2, pitch = 3] = profile[i];
    const [next, d = 1, m = 2] = profile[i + 1] || [y];
    const count = Math.max(1, Math.ceil((next - y) / pitch));
    for (let j = 0; j < count; j++) {
      const t = j / count, h = y + t * (next - y);
      const [cx, w] = at(h, start, end, blur);
      rows.push({ y: h, cx, w, depth: depth + t * (d - depth), n: n + t * (m - n) });
    }
  }
  return solid(segments, rows.length, (i, a, push) => {
    const { y, cx, w, depth, n } = rows[i];
    const r = (abs(sin(a)) ** n + abs(cos(a)) ** n) ** (-1 / n);
    const u = r * sin(a), v = r * cos(a);
    let x = u * w, z = v * w * depth;
    if (part === 'eros' && y < 305) {
      // Its broad, shallow shoulder widens much faster than it deepens.
      z = v * (83 + (y - 288));
    } else if (part === 'scandal') {
      const label = bell((y - 628) / 57) * Math.max(0, v);
      const rib = (1 - label) * (1 - .32 * bell((y - 920) / 60));
      const flute = 1 - .036 * rib * ((1 - cos(14 * a)) / 2) ** 3;
      x *= flute; z *= flute;
    } else if (part === 'ultra') {
      const chest = 14 * bell((y - 391) / 68) * bell((abs(u) - .40) / .37);
      const hips = 12 * bell((y - 859) / 89) * bell((abs(u) - .43) / .36);
      z += v ** 3 * (hips + (v > 0 ? chest : .38 * chest));
    } else if (part === 'crown') {
      z *= 1 + .06 * sin(7 * a + y * .08) + .04 * cos(11 * a);
    }
    push(cx + x, y, z, cx, w, u, Math.min(a, 2 * PI - a));
  });
}

// Follow each leg through the knee and ankle in the image plane. Offset
// their axes through the depth so both shoes survive the profile view.
function leg(path, depth, count) {
  const axis = new THREE.CatmullRomCurve3(path.map(([x, y, r]) => new THREE.Vector3(x, y, r)));
  const stations = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const { x, y, z: radius } = axis.getPoint(t);
    const tangent = axis.getTangent(t);
    const angle = Math.atan2(-tangent.x, tangent.y);
    return { x, y, radius, angle, z: depth * (1 - .55 * t) };
  });
  return solid(24, count, (i, a, push) => {
    const { x, y, z, radius, angle } = stations[i];
    const side = radius * sin(a);
    push(x + side * cos(angle), y + side * sin(angle), z + radius * cos(a));
  });
}

export function createBottle(kind, envIntensity = .85) {
  const group = new THREE.Group(), image = new Image(), resources = new Set();
  let disposed = false;
  image.src = '/intro/' + kind + '.webp';
  const ready = Promise.resolve().then(() => image.decode()).then(() => {
    if (disposed) return;
    const at = outline(image);
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    resources.add(texture);
    const materials = new Map();
    const scale = 1 / (base - (kind === 'eros' ? 32 : 30));
    function add(geometry, finish, lathe = false) {
      const key = finish + lathe;
      geometry.scale(scale, scale, scale);
      if (!materials.has(key)) {
        const [color, metalness, roughness] = finishes[finish];
        const mat = new THREE.MeshPhysicalMaterial({
          color, metalness, roughness, envMapIntensity: envIntensity,
          clearcoat: .75, clearcoatRoughness: .115, map: texture,
          emissive: '#ffffff', emissiveIntensity: metalness > .5 ? .055 : .23
        });
        const glass = metalness < .5;
        if (glass) mat.defines[finish.toUpperCase()] = 1;
        if (lathe) mat.defines.LATHE = 1;
        mat.defines.SCALE = scale.toFixed(8);
        mat.defines.GLINT = { eros: '.03', scandal: '.07', ultra: '.035' }[finish] || '.06';
        mat.onBeforeCompile = coat;
        resources.add(mat);
        materials.set(key, mat);
      }
      resources.add(geometry);
      group.add(new THREE.Mesh(geometry, materials.get(key)));
    }
    if (kind === 'eros') {
      add(loft(at, 'eros', 112, [
        [288, 1, 3, 2], [294, .50, 7, 2], [305, .30, 13, 2],
        [315, .30, 15, 56], [949, .30, 15, 3], [965, .28, 13]
      ], 287, 964, 3), 'eros');
      add(loft(at, 'neck', 64, [[267], [290]], 272, 286, 2), 'gold', true);
      add(loft(at, 'cap', 72, [[83], [97, 1, 2, 36], [254], [271]], 83, 270, 2), 'blue', true);
      add(loft(at, 'band', 72, [[69], [85]], 70, 84, 2), 'gold', true);
      add(loft(at, 'crown', 64, [[32], [71]], 33, 67, 3), 'gold');
    } else if (kind === 'scandal') {
      add(loft(at, 'scandal', 140, [
        [477, .79, 2.4, 4], [502, .68, 2.7, 7], [590, .62, 3.1, 14],
        [849, .62, 3.1, 5], [875, .62, 3.1, 16], [944, .62, 3.1, 3], [965, .61, 3]
      ], 480, 964, 4), 'scandal');
      add(loft(at, 'collar', 72, [[328], [379, 1, 2, 6], [432], [482]], 330, 478, 2), 'gold', true);
      add(leg([[442,30,1],[442,40,7],[416,80,12],[391,115,10],[357,168,17],
        [327,212,20],[312,239,18],[322,266,17],[356,339,19]], 24, 68), 'gold');
      add(leg([[550,113,1],[544,126,9],[514,141,16],[482,153,11],[424,185,21],
        [377,211,22],[337,237,16],[344,262,16],[388,339,18]], -25, 68), 'gold');
      add(leg([[417,78,8],[433,88,7],[459,84,1]], 26, 16), 'gold');
      add(leg([[510,141,7],[511,159,6],[537,165,1]], -26, 16), 'gold');
    } else {
      add(loft(at, 'ultra', 104, [
        [214, 1, 2, 5], [254, .91, 2, 4], [308, .52, 2.1, 7],
        [383, .52, 2.15, 10], [670, .62, 2, 9], [935, .62, 2.05, 3], [965, .61, 2]
      ], 215, 964, 4), 'ultra');
      add(loft(at, 'pump', 64, [[30], [44, 1, 2, 22], [92], [218]], 33, 218, 2), 'silver');
      const ring = new THREE.TorusGeometry(31, 4, 10, 44);
      ring.translate(-3, base - 155, 58);
      const { position, uv } = ring.attributes;
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, (375 + position.getX(i)) / 750, 1 - (base - position.getY(i)) / 1000);
      }
      ring.setAttribute('loft', new THREE.Float32BufferAttribute(new Float32Array(position.count * 4), 4));
      add(ring, 'silver');
    }
  });
  return {
    group, ready,
    dispose() {
      disposed = true;
      for (const item of resources) item.dispose();
      resources.clear();
      group.clear();
    }
  };
}
