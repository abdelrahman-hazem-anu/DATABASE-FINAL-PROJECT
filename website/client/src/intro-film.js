import * as THREE from 'three';
import { createBottle } from './intro-bottles.js';

const { PI, cos, sin, min, max, abs } = Math;
const mix = (a, b, t) => a + (b - a) * t;
function ease(x, a, b) {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * t * (10 + t * (6 * t - 15));
}

// Hermite keys in viewport heights, degrees and degrees per viewport.
// The little through-velocity at each dock carries the spin into the slow turn.
const turns = [
  [[0, -24, 46], [.9, 24, 46], [1.75, 224, 0], [4.3, 224, 0], [4.9, 360, 0]],
  [[.9, -324, 0], [1.75, -24, 46], [2.65, 24, 46], [3.5, 224, 0], [4.3, 224, 0], [4.9, 360, 0]],
  [[2.65, -324, 0], [3.5, -24, 52], [4.3, 24, 52], [4.9, 360, 0]]
];
function angle(keys, s) {
  if (s <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i], a = keys[i - 1];
    if (s > b[0]) continue;
    const span = b[0] - a[0], u = (s - a[0]) / span;
    return mix(a[1], b[1], u * u * (3 - 2 * u)) + span * u * (1 - u) * mix(a[2], -b[2], u);
  }
  return 360;
}

function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#545968');
  const plane = new THREE.PlaneGeometry();
  function strip(x, y, z, width, height, strength, color) {
    const panel = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color }));
    panel.material.color.multiplyScalar(strength);
    panel.scale.set(width, height, 1);
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  strip(-4, 2, 3, 1, 8, 8, '#fff2df');
  strip(4, .5, 2, .5, 7, 9, '#e2f7ff');
  strip(2, 0, -4, 2, 7, 4, '#fff1e1');
  strip(-3, 0, -3, .5, 6, 10, '#ffffff');
  strip(0, 5, 0, 6, 3, 4, '#fff5df');
  let pmrem;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    return pmrem.fromScene(room, .025);
  } finally {
    pmrem?.dispose();
    plane.dispose();
    room.children.forEach(panel => panel.material.dispose());
  }
}

// Full-screen coordinates keep the light and the motes independent of camera roll.
function atmosphere(scene, uniforms) {
  const background = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: `
      uniform float aspect, rose, blue, lineUp;
      uniform vec2 spot;
      varying vec2 vUv;
      void main() {
        vec2 d = (vUv - spot) * vec2(aspect, 1.);
        float d2 = dot(d, d);
        vec3 navy = vec3(14., 24., 47.) / 255.;
        vec3 hue = mix(vec3(.015,.39,.37), vec3(.59,.19,.24), rose);
        hue = mix(hue, vec3(.076,.22,.63), blue);
        hue = mix(hue, vec3(.21,.23,.32), lineUp);
        vec2 vignette = vUv - .5;
        vec3 color = navy * (1. - .95*dot(vignette,vignette));
        color += hue * (.72*exp(-d2*7.) + .35*exp(-d2*26.));
        color += vec3(.34,.23,.09) * rose * (1.-blue) * exp(-16.*dot(d-vec2(.03,.11),d-vec2(.03,.11)));
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
        gl_FragColor = vec4(color + (grain-.5)*.008, 1.);
      }`
  }));
  background.frustumCulled = false;
  background.renderOrder = -100;
  let seed = 728;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 220 * 3 }, random), 3));
  const dust = new THREE.Points(stars, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, travel, ratio;
      varying float alpha;
      void main() {
        float z = position.z;
        vec2 p = position.xy + vec2(.013*sin(.2*time+z*90.), time*.003 + travel*(.07+.36*z));
        gl_Position = vec4(fract(p)*2.-1., .999, 1.);
        gl_PointSize = (1.6+3.4*z*z)*ratio;
        alpha = (.14+.62*z*z)*(.72+.28*sin(time*.84+z*356.));
      }`,
    fragmentShader: `
      varying float alpha;
      void main() {
        vec2 p = gl_PointCoord - .5;
        gl_FragColor = vec4(1.,.77,.43,alpha*exp(-18.*dot(p,p)));
      }`
  }));
  dust.frustumCulled = false;
  dust.renderOrder = -5;
  scene.add(background, dust);
  return stars;
}

function helix(uniforms) {
  const path = [];
  for (let i = -80; i <= 208; i++) {
    const t = i / 64;
    path.push(new THREE.Vector3(cos(PI * t), -t, sin(PI * t)));
  }
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 352, .0042, 10, false);
  const brass = new THREE.MeshStandardMaterial({
    color: '#edbf70', metalness: .91, roughness: .24,
    emissive: '#93561f', emissiveIntensity: .36, transparent: true, depthWrite: false
  });
  brass.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    // In portrait the feet are close to the centre line. Widen the arc
    // between stations without shifting either end off its disc.
    shader.vertexShader = 'uniform float aspect; varying vec3 vRail;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      gl_Position.x -= .52 * sin(position.y * 3.141593) * (1. - smoothstep(.7,1.2,aspect)) * gl_Position.w;
      vRail = vec3(gl_Position.xy / gl_Position.w, mvPosition.z + 5.);
      gl_Position.z = .998 * gl_Position.w; // always behind the bottles
    `);
    shader.fragmentShader = 'uniform vec2 spot; uniform float aspect, settle; varying vec3 vRail;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Clear of the words whenever there are words to read.
      float nearLight = aspect < 1. ? smoothstep(-.12,.2,vRail.y) :
        smoothstep(.03,.36, vRail.x*sign(spot.x-.5));
      nearLight = mix(1., nearLight, settle);
      float depth = smoothstep(-1.1,.2,vRail.z);
      diffuseColor.a *= .97 * nearLight * (.58+.42*depth);
      #include <opaque_fragment>
    `);
  };
  return new THREE.Mesh(geo, brass);
}

function stand(index, brass, glass) {
  const base = new THREE.Group(), disc = new THREE.Group();
  const radius = index === 0 ? .437 : .347;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, .028, 96), glass);
  plate.position.y = -.014;
  disc.add(plate);
  for (const y of [0, -.028]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, y ? .004 : .002, 8, 96), brass);
    rim.rotation.x = PI / 2;
    rim.position.y = y;
    disc.add(rim);
  }

  // The reflected foot is sampled from a soft mip of the same texture.
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { photo: { value: null }, width: { value: index === 0 ? .365 : .207 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform float width;
      varying vec2 vUv;
      void main() {
        vec2 d = vUv-.5;
        vec2 p = d / vec2(width,.14);
        float contact = .81*exp(-dot(p,p)*1.55);
        vec4 foot = texture2D(photo, vec2(.5+d.x*1.23,.033-d.y*.56), 3.);
        float glow = .31*foot.a*smoothstep(0.,.14,-d.y)*(1.-smoothstep(.13,.32,-d.y));
        gl_FragColor = vec4(mix(vec3(.005,.012,.025),sqrt(foot.rgb),glow*3.),contact+glow);
      }`
  }));
  shadow.rotation.x = -PI / 2;
  shadow.position.y = .002;
  shadow.renderOrder = 2;
  base.add(disc, shadow);
  return { base, disc, shadow };
}

function shelf(brass, glass) {
  const shelf = new THREE.Group();
  const path = new THREE.Shape();
  const radius = 3.4;
  for (const r of [radius + .36, radius - .36]) {
    const points = [];
    for (let i = 0; i <= 80; i++) {
      const t = (i / 40 - 1) * .362 * (r > radius ? 1 : -1);
      const x = r * sin(t), z = r * cos(t) - radius;
      points.push(new THREE.Vector3(x, 0, z));
      if (i === 0 && r > radius) path.moveTo(x, -z);
      else path.lineTo(x, -z);
    }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 80, .008, 8), brass);
    shelf.add(rail);
  }
  const geom = new THREE.ExtrudeGeometry(path, { depth: .046, bevelEnabled: false });
  geom.rotateX(-PI / 2).translate(0, -.046, 0);
  shelf.add(new THREE.Mesh(geom, glass));
  return shelf;
}

export function createFilm(canvas) {
  const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', alpha: true });
  if (!context) throw new Error('WebGL unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), bottles = [];
  let env, disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    bottles.forEach(b => b.dispose());
    const resources = new Set();
    scene.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      if (o.material) resources.add(o.material);
    });
    resources.forEach(r => r.dispose());
    env?.dispose();
    renderer.dispose();
  }
  try {
    return setup();
  } catch (error) {
    dispose();
    throw error;
  }

  function setup() {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const camera = new THREE.PerspectiveCamera(2 * Math.atan(.1) * 180 / PI, 1, .1, 25);
    const world = new THREE.Group();
    scene.add(world);
    scene.fog = new THREE.Fog('#0e182f', 5.1, 7.2);
    const key = new THREE.DirectionalLight('#fff4df', 1.8);
    key.position.set(-3, 5, 4);
    scene.add(new THREE.HemisphereLight('#fff8ee', '#3b5376', 1.15), key);

    const u = {
      aspect: { value: 1 }, ratio: { value: 1 }, time: { value: 0 }, travel: { value: 0 },
      spot: { value: new THREE.Vector2() }, rose: { value: 0 }, blue: { value: 0 }, lineUp: { value: 0 }, settle: { value: 1 }
    };
    const stars = atmosphere(scene, u);
    const rail = helix(u), spindle = new THREE.Group();
    spindle.add(rail);
    const brass = new THREE.MeshStandardMaterial({
      color: '#d3a35b', emissive: '#70451f', emissiveIntensity: .22, metalness: .94, roughness: .21,
      transparent: true, depthWrite: false
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#7895a9', roughness: .085, clearcoat: 1, transparent: true,
      depthWrite: false, opacity: .2, envMapIntensity: 1.25, side: THREE.DoubleSide
    });
    const finale = shelf(brass.clone(), glass.clone());
    const stands = [0, 1, 2].map(i => stand(i, brass.clone(), glass.clone()));
    brass.dispose();
    glass.dispose();
    world.add(spindle, finale);
    ['eros', 'scandal', 'ultra-male'].forEach((kind, i) => {
      const bottle = createBottle(kind, .85);
      bottles.push(bottle);
      stands[i].base.add(bottle.group);
      world.add(stands[i].base);
    });
    const angles = [0, 0, 0], lineup = [-.51, .11, .62];
    let width, height, portrait, scale, radius, floor, finalScale;
    let slow = 0, frames = 0;

    function resolution(ratio) {
      u.ratio.value = ratio;
      renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    }
    function resize(w, h) {
      width = w;
      height = h;
      const aspect = w / h, phone = w <= 600 || h <= 500;
      portrait = h >= w;
      camera.aspect = u.aspect.value = aspect;
      camera.updateProjectionMatrix();
      resolution(min(devicePixelRatio, phone ? 1.5 : 2));
      stars.setDrawRange(0, phone ? 90 : 220);
      scale = portrait ? min(.45, aspect * .94, .535 - 82 / h) : min(h <= 500 ? .60 : .695, aspect * .516);
      radius = portrait ? min(.125 * aspect, aspect * .474 - scale * .445) : .225 * aspect;
      floor = portrait ? .5 - max(66 / h, .078) - scale : -.5 * scale - (h <= 500 ? .01 : 0);
      finalScale = min(portrait ? .36 : .415, aspect * (portrait ? .53 : .375));
    }

    const ready = Promise.all(bottles.map(b => b.ready)).then(async () => {
      if (disposed) return;
      env = studio(renderer);
      scene.environment = env.texture;
      for (let i = 0; i < 3; i++) {
        const group = bottles[i].group;
        stands[i].shadow.material.uniforms.photo.value = group.children[0].material.map;
        group.traverse(obj => {
          const mat = obj.material;
          if (mat?.map) renderer.initTexture(mat.map);
        });
      }
      // Start the same parallel compilation, but own the readiness loop.
      // Three's compileAsync timer keeps polling materials even after disposal.
      renderer.compile(scene, camera);
      while (!disposed && renderer.info.programs.some(p => !p.isReady())) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    });

    function draw(s, time, arrival, exit, dt) {
      if (disposed) return;
      if (dt > 0 && dt < .25) {
        if (dt > .022) slow++;
        if (++frames === 32) {
          if (slow > 18 && u.ratio.value > .8) resolution(max(.8, u.ratio.value * .8));
          frames = slow = 0;
        }
      }
      const a = ease(s, .9, 1.75), b = ease(s, 2.65, 3.5);
      const travel = a + b;
      const gather = ease(s, 4.3, 4.825);
      const glide = sin(PI * travel);
      const pitch = .995 - (portrait ? .21 : .065) * glide * glide;
      const orbit = -.335 * PI * glide * abs(glide);
      const depth = .21 + (portrait ? .25 : .61) * glide * glide;
      const lightX = mix(radius * (1 - 2 * a + 2 * b), 0, gather);
      const endY = portrait ? .1 - finalScale : -.283;
      u.spot.value.set(.5 + lightX / camera.aspect, .5 + mix(floor + .49 * scale, -.09, gather));
      u.rose.value = a;
      u.blue.value = b;
      u.lineUp.value = gather;
      u.settle.value = 1 - ease(glide * glide, .02, .5);
      u.time.value = time;
      u.travel.value = s;
      camera.position.set(0, -travel * pitch, 5 + gather * .42 + exit * .48);
      camera.rotation.z = .045 * glide;
      world.position.y = -exit * .125;

      // The rack and the feet use the same half-turn parameter. A separate
      // pivot lets the camera orbit without reversing a bottle's own turn.
      spindle.scale.set(radius, pitch, depth);
      spindle.position.set(0, floor - .023, -.18);
      rail.rotation.y = -orbit;
      rail.material.opacity = (1 - ease(s, 4.31, 4.73)) * (.22 + .78 * arrival);
      rail.visible = rail.material.opacity > 0;

      const shelfIn = ease(s, 4.47, 4.82);
      finale.visible = shelfIn > 0;
      finale.scale.setScalar(finalScale);
      if (portrait) finale.scale.x *= .77;
      finale.position.set(0, camera.position.y + endY - .145 * (1 - shelfIn), 0);
      finale.rotation.x = .095;
      for (let i = 0; i < 3; i++) {
        const { material } = finale.children[i];
        material.opacity = shelfIn * (i === 2 ? .185 : 1);
      }

      for (let i = 0; i < 3; i++) {
        const { base, disc, shadow } = stands[i];
        const model = bottles[i].group;
        const phase = i * PI + orbit;
        const x = radius * cos(phase), z = depth * sin(phase);
        const finalX = (portrait ? lineup[i] : (i - 1) * .752) * finalScale;
        const finalZ = i === 1 ? 0 : -.084 * finalScale;
        // Fan the two high stations out while still beyond the top edge,
        // then settle all three feet on the same curved plane.
        const spread = i === 2 ? gather : ease(s, 4.3, 4.64);
        const lift = i ? 0 : 1 - arrival;
        const y = floor - i * pitch - (portrait ? .025 : 1.03) * lift;
        const dest = camera.position.y + endY - .095 * finalZ;
        base.position.set(mix(x, finalX, spread), mix(y, dest, gather), mix(z, finalZ, gather));
        // On phones rise within the lit upper half, clear of the copy below.
        base.scale.setScalar(mix(scale, finalScale, gather) * (portrait ? 1 - lift : 1));
        base.rotation.x = mix(portrait ? .13 : .065, .095, gather);
        angles[i] = angle(turns[i], s) - (i ? 0 : 120 * (1 - arrival));
        model.rotation.y = angles[i] * PI / 180;
        const show = i ? 1 : ease(arrival, .04, .93);
        const single = show * (1 - ease(s, 4.35, 4.73));
        disc.visible = single > 0;
        disc.children[0].material.opacity = .16 * single;
        const edge = disc.children[1].material;
        edge.opacity = single;
        shadow.visible = show > 0 && (single > 0 || shelfIn > .8);
        shadow.scale.x = i ? 1 : .36 + .64 * abs(cos(model.rotation.y));
      }
      renderer.render(scene, camera);
    }

    return {
      ready, resize, draw, angles,
      preview() {
        world.visible = false;
        u.spot.value.set(.5 + radius / camera.aspect, .5 + floor + .49 * scale);
        renderer.render(scene, camera);
        world.visible = true;
      },
      dispose
    };
  }
}
