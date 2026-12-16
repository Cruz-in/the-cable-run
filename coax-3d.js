/* =========================================================
   The Cable Run: 3D coax cut-away (Three.js)

   An RG-6 coax cable, driven by scrolling:
   1. As the coax section scrolls into view, the whole cable slides in from
      the right edge of the screen, still in one piece (you see its cut end).
   2. Then it strips itself one layer at a time, like a cable being prepared
      for a connector: the jacket pulls back, then the braided shield, then
      the foil, then the dielectric, leaving the copper centre conductor.
   Numbered markers appear on each layer as it is uncovered, matching the
   numbered key under the picture.

   It only starts when the section comes near the screen, draws only while it
   is visible, and phones draw fewer pixels. Without WebGL the flat drawing
   stays. With reduced motion it skips straight to the stripped cable, still.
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
  }, { rootMargin: '600px 0px' });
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
  renderer.toneMappingExposure = 1.35;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  /* ---------- Light: a bright photo studio ----------
     Metal and shiny plastic look real when they reflect real-looking light. This builds a small studio
     (grey walls, a big light box above, strip lights either side, a warm bounce from below) and every
     material reflects it. Three lamps on top give the shapes their highlights and shading. */
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: '#34363c', side: THREE.BackSide })));
  for (const [w, h, colour, x, y, z] of [
    [12, 5, '#ffffff', 0, 9, 2],       // big soft box above
    [3, 12, '#ffffff', -9, 1, 5],      // strip light, front left
    [3, 12, '#dfe6ff', 9, 2, 4],       // strip light, right
    [10, 3, '#ffd2a8', 0, -9, 3],      // warm bounce from below
  ]) {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }));
    box.position.set(x, y, z);
    box.lookAt(0, 0, 0);
    studio.add(box);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.03).texture;

  const key = new THREE.DirectionalLight('#ffffff', 3.4);    // main light, above and in front
  key.position.set(-3, 6, 7);
  const fill = new THREE.DirectionalLight('#dfe6ff', 1.2);   // softer light from the other side
  fill.position.set(5, 1, 6);
  const rim = new THREE.DirectionalLight('#ffffff', 2.2);    // from behind, outlines the top edge
  rim.position.set(0, 4, -6);
  scene.add(key, fill, rim, new THREE.HemisphereLight('#ffffff', '#4a3a30', 0.6));

  /* ---------- The layers ----------
     The cable lies along the x axis, coming in from the right. Every layer's right end is far off
     screen; its left end ("from") moves when the layer is pulled back. Each layer is built 1 unit
     long and stretched to its length every frame. Radii are to scale for RG-6 (about 6.9 mm across). */
  const holder = new THREE.Group();   // slides the cable in and tilts it towards you; markers follow this
  const cable = new THREE.Group();    // rolls slowly around the cable's own axis, so the metal glints
  holder.add(cable);
  scene.add(holder);
  holder.rotation.set(0.16, 0.5, 0);

  const SEG = wide ? 96 : 40;
  const TIP = -3.5;    // where the cable's cut end is before anything is pulled back
  const FAR = 16;      // right ends, well off the screen

  // [radius, inner radius (0 = solid), where its left end ends up, material]
  const tex = { braid: braidTexture(THREE), print: printTexture(THREE), foil: crinkleTexture(THREE) };
  const layers = [
    // The conductor sticks out a little even before stripping, as it does on a freshly cut cable
    { r: 0.1, inner: 0, end: TIP - 0.18, mat: new THREE.MeshPhysicalMaterial({ color: '#e0915a', metalness: 1, roughness: 0.18, clearcoat: 0.3 }) },
    { r: 0.44, inner: 0, end: -2.65, mat: new THREE.MeshPhysicalMaterial({ color: '#f7f6f1', roughness: 0.72, sheen: 0.6, sheenColor: '#ffffff', sheenRoughness: 0.6 }) },
    { r: 0.47, inner: 0.44, end: -1.5, mat: new THREE.MeshStandardMaterial({ color: '#dde2e8', metalness: 0.6, roughness: 0.24, envMapIntensity: 1.8, bumpMap: tex.foil, bumpScale: 2.5 }), tex: tex.foil, perUnit: 1 },
    { r: 0.53, inner: 0.47, end: -0.5, mat: new THREE.MeshStandardMaterial({ map: tex.braid, bumpMap: tex.braid, bumpScale: 3, metalness: 1, roughness: 0.32, envMapIntensity: 1.6 }), tex: tex.braid, perUnit: 3 },
    { r: 0.63, inner: 0.53, end: 0.8, mat: new THREE.MeshPhysicalMaterial({ map: tex.print, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2 }), tex: tex.print, perUnit: 1 / (Math.PI * 2 * 0.63 * 4) },   // 4 = the print canvas's length-to-width ratio
  ];
  for (const L of layers) {
    // The side of the layer: a tube (open at both ends for the hollow layers)
    L.side = new THREE.Mesh(new THREE.CylinderGeometry(L.r, L.r, 1, SEG, 1, L.inner > 0), L.mat);
    L.side.rotation.z = Math.PI / 2;           // cylinders are built upright; lay it along x
    cable.add(L.side);
    // The cut face at its left end: a ring the thickness of the layer, so it looks solid when cut
    if (L.inner > 0) {
      L.face = new THREE.Mesh(new THREE.RingGeometry(L.inner, L.r, SEG), L.mat);
      L.face.rotation.y = -Math.PI / 2;        // face left, out of the cut
      cable.add(L.face);
    }
  }
  // Put layer L's left end at x = from
  const setFrom = (L, from) => {
    const length = FAR - from;
    L.side.scale.y = length;
    L.side.position.x = (from + FAR) / 2;
    if (L.face) L.face.position.x = from;
    // Keep the pattern the same size whatever the length (it stays fixed to the right end)
    if (L.tex) L.tex.repeat.y = length * L.perUnit;
    L.from = from;
  };

  /* ---------- Numbered markers ----------
     Each marker points at the top of its layer's uncovered step, and fades in as that step appears.
     The top edge of a round cable stays the top edge however it rolls, so markers follow the slide
     and tilt but not the roll. */
  const pins = [...stage.querySelectorAll('.xsec-pins li')];
  const spot = new THREE.Vector3();
  const placePins = (shown) => {
    holder.updateMatrixWorld();
    layers.forEach((L, i) => {
      // The step runs from this layer's left end to the next layer's left end (the jacket: a short way)
      const stepEnd = i < layers.length - 1 ? layers[i + 1].from : L.from + 1.4;
      spot.set((L.from + stepEnd) / 2, L.r, 0).applyMatrix4(holder.matrixWorld).project(camera);
      pins[i].style.translate = `${((spot.x + 1) / 2) * view.w}px ${((1 - spot.y) / 2) * view.h}px`;
      pins[i].style.opacity = shown[i];
    });
  };

  /* ---------- Size ----------
     The canvas reaches from the card's left edge to the right edge of the screen, so the cable can
     come in from off screen. The camera still centres the cut end on the card, using a "view offset":
     the picture is drawn as if the canvas were centred on the card, and only the part we need is kept. */
  const view = { w: 1, h: 1 };
  const fit = () => {
    const box = stage.getBoundingClientRect();
    const cardW = box.width;
    const canvasW = Math.max(cardW, document.documentElement.clientWidth - box.left);
    const h = Math.round(cardW * 0.62);
    canvas.style.width = `${canvasW}px`;
    canvas.style.height = `${h}px`;
    renderer.setSize(canvasW, h, false);
    // A virtual picture, centred on the card, wide enough to cover the whole canvas
    const fullW = 2 * (canvasW - cardW / 2);
    camera.aspect = fullW / h;
    camera.setViewOffset(fullW, h, fullW / 2 - cardW / 2, 0, canvasW, h);
    // Narrow cards: step the camera back so the stripped end still fits
    camera.position.set(-0.6, 1.1, 7.6 * Math.max(1, 1.5 / (cardW / h)));
    camera.lookAt(-0.9, 0, 0);
    camera.updateProjectionMatrix();
    Object.assign(view, { w: canvasW, h });   // projected points come out relative to the canvas
  };

  /* ---------- Scroll ----------
     progress goes from 0 (the middle of the picture is just coming up from the bottom of the screen)
     to 1 (the middle of the picture is a third of the way down the screen). */
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => 1 - Math.pow(1 - n, 3);   // fast start, soft stop
  const progress = () => {
    if (still) return 1;
    const { top, height } = stage.getBoundingClientRect();
    return clamp01((innerHeight - (top + height / 2)) / (innerHeight * 0.65));
  };

  const clock = new THREE.Clock();
  const draw = () => {
    const t = clock.getElapsedTime();
    const p = progress();

    // 1. Slide in from the right over the first 40% of the scroll
    holder.position.x = 14 * (1 - ease(clamp01(p / 0.4)));

    // 2. Then strip: jacket first, then braid, foil, dielectric, each starting a little after the last
    const shown = [];
    for (let i = 0; i < layers.length; i++) {
      const L = layers[i];
      if (i === 0) { setFrom(L, L.end); shown.push(0); continue; }      // the conductor never moves
      const order = layers.length - 1 - i;                              // jacket = 0, braid = 1 ...
      const peel = ease(clamp01((p - 0.4 - order * 0.12) / 0.22));
      setFrom(L, TIP + (L.end - TIP) * peel);
      shown.push(0);
    }
    // A layer's marker shows once the layer outside it has pulled back far enough to uncover it
    for (let i = 0; i < layers.length; i++) {
      const outside = layers[i + 1];
      const uncovered = outside ? (outside.from - layers[i].from) / 0.6 : clamp01(p / 0.4);
      shown[i] = clamp01(uncovered).toFixed(2);
    }

    if (!still && !document.documentElement.classList.contains('paused')) {
      cable.rotation.x = t * 0.22;                          // a slow roll, so the braid and foil catch the light
      holder.rotation.y = 0.5 + Math.sin(t * 0.3) * 0.06;   // and a gentle turn
    }
    renderer.render(scene, camera);
    placePins(shown);
  };

  fit();
  new ResizeObserver(() => { fit(); draw(); }).observe(stage);
  if (!still) {
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null)).observe(stage);
  }
  draw();
  stage.classList.add('has-3d');   // swaps the flat drawing for the 3D cable and shows the markers
}

/* ---------- Textures, drawn on small canvases ----------
   On a cylinder, a texture's width wraps round the cable and its height runs along it. */

// Braided shield: bundles of fine strands woven over and under at opposite angles
function braidTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#5a3417';
  g.fillRect(0, 0, 128, 128);
  // Each diamond is one crossing: a bundle of strands going one way, lit along the middle
  for (const [x, y, flip] of [[0, 0, 1], [64, 64, 1], [64, 0, -1], [0, 64, -1]]) {
    g.save();
    g.translate(x + 32, y + 32);
    g.rotate((flip * Math.PI) / 4);
    for (let s = -21; s <= 21; s += 3.5) {
      const lit = g.createLinearGradient(0, -25, 0, 25);
      lit.addColorStop(0, '#7a4520');
      lit.addColorStop(0.5, '#f6be86');
      lit.addColorStop(1, '#7a4520');
      g.fillStyle = lit;
      g.fillRect(s - 1.2, -25, 2.4, 50);
    }
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.x = 6;
  tex.anisotropy = 4;
  return tex;
}

// Foil shield: soft random lumps, used as bumps so the foil looks crinkled
function crinkleTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const px = g.createImageData(128, 128);
  for (let i = 0; i < px.data.length; i += 4) {
    px.data[i] = px.data[i + 1] = px.data[i + 2] = 100 + Math.random() * 80;
    px.data[i + 3] = 255;
  }
  g.putImageData(px, 0, 0);
  g.filter = 'blur(2px)';
  g.drawImage(c, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.x = 3;
  return tex;
}

// Jacket: black plastic with its printing running along one side
function printTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 2048;   // 512 px round the cable, so small letters stay sharp
  const g = c.getContext('2d');
  g.fillStyle = '#1c1d20';
  g.fillRect(0, 0, c.width, c.height);
  g.save();
  g.translate(256, 1980);
  g.rotate(-Math.PI / 2);
  g.fillStyle = '#a3a7ae';
  g.font = '600 30px "Archivo", Arial, sans-serif';   // about a sixteenth of the way round: real print size
  g.textBaseline = 'middle';
  g.fillText('RG-6/U  18 AWG  75 OHM  QUAD SHIELD  CATV  ', 0, 0);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
