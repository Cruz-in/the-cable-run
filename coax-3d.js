/* =========================================================
   The Cable Run: 3D coax cut-away (Three.js)

   An RG-6 coax cable runs in from the right edge of its card and is
   stripped back one layer at a time, like a cable prepared for a connector:
   5 jacket -> 4 braided shield -> 3 foil shield -> 2 dielectric -> 1 centre conductor.
   Numbered markers sit on each layer and match the numbered key under it.

   It only starts when the coax section comes near the screen, draws only
   while it is visible, and phones draw fewer pixels. Without WebGL the flat
   cross-section drawing stays. With reduced motion it is drawn once, still.
   ========================================================= */

const stage = document.getElementById('coax-stage');
const canvas = document.getElementById('coax-3d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 960px)').matches;   // ponytail: decided once on load

if (canvas) {
  // Start only when the section is close, so the page loads without it
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    start();
  }, { rootMargin: '400px 0px' });
  near.observe(stage);
}

async function start() {
  let THREE, renderer;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: wide, alpha: true, powerPreference: 'low-power' });
  } catch {
    return; // offline, blocked or no WebGL: the flat drawing stays
  }
  renderer.setPixelRatio(wide ? Math.min(devicePixelRatio, 1.5) : 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- Studio light (the same idea as the hero) ----------
     A tiny dark room with soft light boxes, used as the reflection for the metal layers. */
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: '#1d1e22', side: THREE.BackSide })));
  for (const [w, h, colour, x, y, z] of [[10, 4, '#ffffff', 0, 9, 3], [3, 10, '#f2f4ff', -9, 1, 4], [3, 8, '#ffb070', 9, -2, -2]]) {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }));
    box.position.set(x, y, z);
    box.lookAt(0, 0, 0);
    studio.add(box);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.04).texture;
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(-3, 5, 6);
  scene.add(key);

  /* ---------- The layers ----------
     The cable lies along the x axis and comes in from the right (x = 12, off the card).
     Each layer is a cylinder that starts under the layer outside it and sticks out a step further left,
     so its cut end shows as a ring. Radii are to scale for RG-6 (about 6.9 mm across). */
  const holder = new THREE.Group();   // tilts the cable towards the viewer; markers follow this
  const cable = new THREE.Group();    // rolls slowly around the cable's own axis, so the metal glints
  holder.add(cable);
  scene.add(holder);
  holder.rotation.set(0.18, 0.55, 0);

  const SEG = wide ? 64 : 32;
  const layer = (r, from, to, material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, to - from, SEG, 1, false), material);
    mesh.rotation.z = Math.PI / 2;           // cylinders are built upright; lay it along x
    mesh.position.x = (from + to) / 2;
    cable.add(mesh);
  };

  // [number, radius, where its exposed step starts and ends]
  const L = {
    core:   { r: 0.1,  from: -3.5,  to: -2.6 },
    diel:   { r: 0.44, from: -2.65, to: -1.45 },
    foil:   { r: 0.47, from: -1.5,  to: -0.45 },
    braid:  { r: 0.53, from: -0.5,  to: 0.85 },
    jacket: { r: 0.63, from: 0.8,   to: 12 },
  };
  layer(L.core.r, L.core.from, 0, new THREE.MeshStandardMaterial({ color: '#d98a4e', metalness: 1, roughness: 0.25 }));
  layer(L.diel.r, L.diel.from, 0.9, new THREE.MeshPhysicalMaterial({ color: '#f4f2ec', roughness: 0.6, clearcoat: 0.2 }));
  layer(L.foil.r, L.foil.from, 0.9, new THREE.MeshStandardMaterial({
    color: '#d4d9e0', metalness: 0.55, roughness: 0.28, envMapIntensity: 2, bumpMap: crinkleTexture(THREE), bumpScale: 2,
  }));
  layer(L.braid.r, L.braid.from, 0.9, new THREE.MeshStandardMaterial({
    map: braidTexture(THREE, L.braid.to - L.braid.from), metalness: 1, roughness: 0.38, envMapIntensity: 1.8,
  }));
  layer(L.jacket.r, L.jacket.from, L.jacket.to, new THREE.MeshPhysicalMaterial({
    map: printTexture(THREE, L.jacket.to - L.jacket.from, L.jacket.r), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25,
  }));

  /* ---------- Numbered markers ----------
     Each marker points at the top of its layer's exposed step. The top edge of a round cable stays
     the top edge however the cable rolls, so the markers follow the tilt but not the roll. */
  const pins = [...stage.querySelectorAll('.xsec-pins li')];
  const anchors = [L.core, L.diel, L.foil, L.braid, { r: L.jacket.r, from: 0.8, to: 2.2 }]
    .map(({ r, from, to }) => v((from + to) / 2, r, 0));
  const spot = new THREE.Vector3();
  const placePins = () => {
    holder.updateMatrixWorld();
    const { clientWidth: w, clientHeight: h } = canvas;
    anchors.forEach((a, i) => {
      spot.copy(a).applyMatrix4(holder.matrixWorld).project(camera);
      pins[i].style.translate = `${((spot.x + 1) / 2) * w}px ${((1 - spot.y) / 2) * h}px`;
    });
  };

  /* ---------- Size, motion, and only working while on screen ---------- */
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow cards: step the camera back so the stripped end still fits
    camera.position.set(-0.6, 1.1, 7.6 * Math.max(1, 1.5 / camera.aspect));
    camera.lookAt(-0.9, 0, 0);
    camera.updateProjectionMatrix();
  };

  const clock = new THREE.Clock();
  const draw = () => {
    const t = clock.getElapsedTime();
    if (!still && !document.documentElement.classList.contains('paused')) {
      cable.rotation.x = t * 0.25;                          // a slow roll, so the braid and foil catch the light
      holder.rotation.y = 0.55 + Math.sin(t * 0.3) * 0.08;  // and a gentle turn
    }
    renderer.render(scene, camera);
    placePins();
  };

  fit();
  new ResizeObserver(() => { fit(); draw(); }).observe(canvas);
  if (!still) {
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null)).observe(stage);
  }
  draw();
  stage.classList.add('has-3d');   // swaps the flat drawing for the 3D cable and shows the markers
}

/* ---------- Textures, drawn on small canvases ---------- */

// Braided shield: strands woven over and under at opposite angles
function braidTexture(THREE, length) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#6e4220';
  g.fillRect(0, 0, 64, 64);
  // Each diamond is one crossing: a bundle of strands going one way, lit on top
  for (const [x, y, flip] of [[0, 0, 1], [32, 32, 1], [32, 0, -1], [0, 32, -1]]) {
    g.save();
    g.translate(x + 16, y + 16);
    g.rotate((flip * Math.PI) / 4);
    for (let s = -10; s <= 10; s += 4) {
      const lit = g.createLinearGradient(0, -12, 0, 12);
      lit.addColorStop(0, '#8a5225');
      lit.addColorStop(0.5, '#f0b27a');
      lit.addColorStop(1, '#8a5225');
      g.fillStyle = lit;
      g.fillRect(s - 1.4, -12, 2.8, 24);
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, length * 3);   // the cylinder's texture runs round it (x) and along it (y)
  return tex;
}

// Foil shield: random light and dark speckles, used as bumps so the foil looks crinkled
function crinkleTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const px = g.createImageData(128, 128);
  for (let i = 0; i < px.data.length; i += 4) {
    const n = 110 + Math.random() * 60;
    px.data[i] = px.data[i + 1] = px.data[i + 2] = n;
    px.data[i + 3] = 255;
  }
  g.putImageData(px, 0, 0);
  g.filter = 'blur(1.5px)';
  g.drawImage(c, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

// Jacket: black plastic with its printing running along one side
function printTexture(THREE, length, r) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 2048;   // tall: the canvas runs along the cylinder (its v direction)
  const g = c.getContext('2d');
  g.fillStyle = '#1b1c1f';
  g.fillRect(0, 0, c.width, c.height);
  g.save();
  g.translate(64, 60);
  g.rotate(Math.PI / 2);
  g.fillStyle = '#9da1a9';
  g.font = '600 26px "Archivo", Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('RG-6/U  18 AWG  75 OHM  QUAD SHIELD  CATV  ', 0, 0);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.repeat.set(1, length / (Math.PI * 2 * r * 16));   // 16 = the canvas's height-to-width ratio
  return tex;
}
