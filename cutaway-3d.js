/* =========================================================
   The Cable Run: 3D cable cut-aways (Three.js)
   Used twice: the coax section and the fiber section.

   Driven by scrolling:
   1. As the section scrolls into view, the whole cable slides in from the
      right edge of the screen, still in one piece (you see its cut end).
   2. Then it strips itself one layer at a time, from the outside in, like a
      cable being prepared for a connector.
   Numbered markers appear on each layer as it is uncovered, matching the
   numbered key under the picture.

   Each cable is just a list of layers (below). Everything else is shared.
   It only starts when its section comes near the screen, draws only while it
   is visible, and phones draw fewer pixels. Without WebGL the flat drawing
   stays. With reduced motion it skips straight to the stripped cable, still.
   ========================================================= */

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 960px)').matches;   // ponytail: decided once on load
const TIP = -3.5;    // where a cable's cut end is before anything is pulled back
const FAR = 16;      // where every layer's right end is: well off the screen

/* ---------- The cables, inner layer first ----------
   r: outside radius. inner: inside radius (0 = solid). end: where its left end ends up once stripped
   (layers with end = TIP never move). clear: you can see through it to the layer inside. */
const CABLES = {
  // RG-6 coax, radii to scale (about 6.9 mm across)
  coax: (THREE) => {
    const braid = braidTexture(THREE), foil = crinkleTexture(THREE), print = printTexture(THREE, '#1c1d20', '#a3a7ae', 'RG-6/U  18 AWG  75 OHM  QUAD SHIELD  CATV');
    return [
      // The conductor sticks out a little even before stripping, as it does on a freshly cut cable
      { r: 0.1, inner: 0, end: TIP - 0.18, mat: new THREE.MeshPhysicalMaterial({ color: '#e0915a', metalness: 1, roughness: 0.18, clearcoat: 0.3 }) },
      { r: 0.44, inner: 0, end: -2.65, mat: new THREE.MeshPhysicalMaterial({ color: '#f7f6f1', roughness: 0.72, sheen: 0.6, sheenColor: '#ffffff', sheenRoughness: 0.6 }) },
      { r: 0.47, inner: 0.44, end: -1.5, tex: foil, perUnit: 1,
        mat: new THREE.MeshStandardMaterial({ color: '#dde2e8', metalness: 0.6, roughness: 0.24, envMapIntensity: 1.8, bumpMap: foil, bumpScale: 2.5 }) },
      { r: 0.53, inner: 0.47, end: -0.5, tex: braid, perUnit: 3,
        mat: new THREE.MeshStandardMaterial({ map: braid, bumpMap: braid, bumpScale: 3, metalness: 1, roughness: 0.32, envMapIntensity: 1.6 }) },
      { r: 0.63, inner: 0.53, end: 0.8, tex: print, perUnit: 1 / (Math.PI * 2 * 0.63 * 4),
        mat: new THREE.MeshPhysicalMaterial({ map: print, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2 }) },
    ];
  },

  // Single-mode fiber patch cable. NOT to scale: the glass is drawn far thicker than it really is,
  // or it would be invisible next to the jacket. Core and cladding are one strand of glass, so they
  // end together; you see the glowing core through the clear cladding.
  fiber: (THREE) => {
    const pulses = pulseTexture(THREE), yarn = yarnTexture(THREE), print = printTexture(THREE, '#f2c230', '#5a4208', 'SM 9/125  OS2  SIMPLEX  OFNR');
    return [
      { r: 0.06, inner: 0, end: TIP, tex: pulses, perUnit: 0.25, glow: true,
        mat: new THREE.MeshStandardMaterial({ color: '#06150c', emissive: '#6dffa4', emissiveIntensity: 2.6, emissiveMap: pulses }) },
      { r: 0.17, inner: 0.06, end: TIP, clear: true,
        mat: new THREE.MeshPhysicalMaterial({ color: '#dff3ff', transparent: true, opacity: 0.28, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false }) },
      { r: 0.3, inner: 0.17, end: -2.3,
        mat: new THREE.MeshPhysicalMaterial({ color: '#f1eee6', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 }) },
      { r: 0.42, inner: 0.3, end: -1.1, tex: yarn, perUnit: 2,
        mat: new THREE.MeshStandardMaterial({ map: yarn, bumpMap: yarn, bumpScale: 4, roughness: 0.85 }) },
      { r: 0.55, inner: 0.42, end: 0.4, tex: print, perUnit: 1 / (Math.PI * 2 * 0.55 * 4),
        mat: new THREE.MeshPhysicalMaterial({ map: print, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 }) },
    ];
  },
};

// Start each cut-away only when its section is close, so the page loads without them
for (const stage of document.querySelectorAll('.xsec-stage[data-cable]')) {
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    near.disconnect();
    start(stage);
  }, { rootMargin: '600px 0px' });
  near.observe(stage);
}

async function start(stage) {
  const canvas = stage.querySelector('.xsec-3d');
  const track = stage.parentElement;   // the taller box the picture pins inside while you scroll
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
     Metal, glass and shiny plastic look real when they reflect real-looking light. This builds a small
     studio (grey walls, a big light box above, strip lights either side, a warm bounce from below) and
     every material reflects it. Three lamps on top give the shapes their highlights and shading. */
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
     The cable lies along the x axis, coming in from the right. Each layer is built 1 unit long and
     stretched every frame, so its left end ("from") can slide back as the layer is pulled off. */
  const holder = new THREE.Group();   // slides the cable in and tilts it towards you; markers follow this
  const cable = new THREE.Group();    // rolls slowly around the cable's own axis, so the surfaces catch the light
  holder.add(cable);
  scene.add(holder);
  holder.rotation.set(0.16, 0.5, 0);

  const SEG = wide ? 96 : 40;
  const layers = CABLES[stage.dataset.cable](THREE);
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
    // Light glowing out of the cut end of a fiber's core
    if (L.glow) {
      L.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(THREE), color: '#7dffaa', blending: THREE.AdditiveBlending, depthWrite: false }));
      L.flare.scale.setScalar(0.9);
      cable.add(L.flare);
    }
  }
  // Put layer L's left end at x = from
  const setFrom = (L, from) => {
    const length = FAR - from;
    L.side.scale.y = length;
    L.side.position.x = (from + FAR) / 2;
    if (L.face) L.face.position.x = from;
    if (L.flare) L.flare.position.x = from - 0.05;
    // Keep the pattern the same size whatever the length (it stays fixed to the right end)
    if (L.tex) L.tex.repeat.y = length * L.perUnit;
    L.from = from;
  };
  // The layers that get pulled back, outermost first (they peel in this order)
  const peelers = layers.filter((L) => L.end !== TIP && L !== layers[0]).reverse();

  /* ---------- Numbered markers ----------
     Each marker points at the top of its layer's uncovered step, and fades in as that step appears.
     The top edge of a round cable stays the top edge however it rolls, so markers follow the slide
     and tilt but not the roll. */
  const pins = [...stage.querySelectorAll('.xsec-pins li')];
  const spot = new THREE.Vector3();
  const view = { w: 1, h: 1 };
  const placePins = (shown) => {
    holder.updateMatrixWorld();
    layers.forEach((L, i) => {
      // The step runs from this layer's left end to the next layer's left end (the outermost: a short way).
      // A layer that ends together with the next one (a fiber's core inside its cladding) is marked at its
      // tip, from underneath, so its marker doesn't sit on top of the next one's.
      const next = layers[i + 1];
      const atTip = next && next.from - L.from <= 0.3;
      const stepEnd = !next ? L.from + 1.2 : atTip ? L.from + 0.1 : next.from;
      pins[i].classList.toggle('below', atTip);
      spot.set((L.from + stepEnd) / 2, atTip ? -L.r : L.r, 0).applyMatrix4(holder.matrixWorld).project(camera);
      pins[i].style.translate = `${((spot.x + 1) / 2) * view.w}px ${((1 - spot.y) / 2) * view.h}px`;
      pins[i].style.opacity = shown[i];
    });
  };

  /* ---------- Size ----------
     The canvas reaches from the card's left edge to the right edge of the screen, so the cable can
     come in from off screen. The camera still centres the cut end on the card, using a "view offset":
     the picture is drawn as if the canvas were centred on the card, and only the part we need is kept. */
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
    // Room to scroll while the picture stays pinned: about one screen
    if (!still) track.style.height = `${h + innerHeight * 0.9}px`;
  };

  /* ---------- Scroll ----------
     progress goes from 0 (the top of the picture is coming up from the bottom of the screen)
     to 1 (you've scrolled all the way through the pinned stretch and the picture starts moving on).
     The slide-in happens on the way up; the stripping happens while the picture is pinned. */
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => 1 - Math.pow(1 - n, 3);   // fast start, soft stop
  const progress = () => {
    if (still) return 1;
    const start = innerHeight * 0.85;                        // track's top here: begin
    const pinAt = parseFloat(getComputedStyle(stage).top);   // where the picture pins
    const { top, height } = track.getBoundingClientRect();
    return clamp01((start - top) / (start - pinAt + height - stage.offsetHeight));
  };

  const clock = new THREE.Clock();
  let p = still ? 1 : 0;   // what's shown: follows the scroll slowly, so it glides instead of jumping with each flick
  const draw = () => {
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;
    p += (progress() - p) * (1 - Math.exp(-dt * 4));   // 4 = how quickly it catches up (lower is slower)

    // 1. Slide in from the right over the first 40% of the scroll
    holder.position.x = 14 * (1 - ease(clamp01(p / 0.4)));

    // 2. Then strip, outermost layer first, each starting a little after the last.
    //    Layers that never peel sit at their own end (a coax conductor already sticks out a little).
    for (const L of layers) if (!peelers.includes(L)) setFrom(L, L.end);
    const gap = 0.36 / Math.max(1, peelers.length - 1);
    peelers.forEach((L, order) => {
      const peel = ease(clamp01((p - 0.4 - order * gap) / 0.22));
      setFrom(L, TIP + (L.end - TIP) * peel);
    });

    // A layer's marker shows once the layer outside it has pulled back far enough to uncover it.
    // Through a clear layer you can see what's inside as soon as the clear layer itself shows.
    const shown = new Array(layers.length);
    for (let i = layers.length - 1; i >= 0; i--) {
      const outside = layers[i + 1];
      if (!outside) shown[i] = clamp01(p / 0.4);
      else if (outside.clear) shown[i] = shown[i + 1];
      else shown[i] = clamp01((outside.from - layers[i].from) / 0.6);
    }

    if (!still && !document.documentElement.classList.contains('paused')) {
      cable.rotation.x = t * 0.14;                          // a slow roll, so the surfaces catch the light
      holder.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.06;   // and a gentle turn
      for (const L of layers) if (L.glow) L.tex.offset.y = -t * 0.22;   // pulses of light run along the fiber's core
    }
    renderer.render(scene, camera);
    placePins(shown.map((n) => n.toFixed(2)));
  };

  fit();
  new ResizeObserver(() => { fit(); draw(); }).observe(stage);
  if (!still) {
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null)).observe(stage);
  }
  draw();
  if (!still) track.classList.add('scrub');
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
  return repeating(THREE, c, 6, true);
}

// Foil shield: soft random lumps, used as bumps so the foil looks crinkled
function crinkleTexture(THREE) {
  const c = noiseCanvas(128, 100, 80);
  const g = c.getContext('2d');
  g.filter = 'blur(2px)';
  g.drawImage(c, 0, 0);
  return repeating(THREE, c, 3, false);
}

// Aramid yarn: lots of fine golden threads running along the cable
function yarnTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#b8902f';
  g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 700; i++) {
    const shade = 150 + Math.random() * 90;
    g.strokeStyle = `rgb(${shade + 20}, ${shade}, ${shade * 0.45})`;
    g.lineWidth = 0.6 + Math.random() * 1.2;
    const x = Math.random() * 256;
    g.beginPath();
    g.moveTo(x, -4);
    g.bezierCurveTo(x + Math.random() * 6 - 3, 20, x + Math.random() * 6 - 3, 44, x + Math.random() * 4 - 2, 68);
    g.stroke();
  }
  return repeating(THREE, c, 2, true);
}

// The fiber's core: glass with bright dashes of light, slid along it to look like pulses
function pulseTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5a5a5a';
  g.fillRect(0, 0, 4, 256);
  const dash = g.createLinearGradient(0, 0, 0, 60);
  dash.addColorStop(0, '#5a5a5a');
  dash.addColorStop(0.6, '#ffffff');
  dash.addColorStop(1, '#5a5a5a');
  g.fillStyle = dash;
  g.fillRect(0, 0, 4, 60);
  return repeating(THREE, c, 1, true);
}

// A soft round glow, for light coming out of the fiber's cut end
function glowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255, 255, 255, 1)');
  r.addColorStop(0.25, 'rgba(255, 255, 255, 0.45)');
  r.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Jacket printing, running along one side of the cable
function printTexture(THREE, base, ink, text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 2048;   // 512 px round the cable, so small letters stay sharp
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  g.save();
  g.translate(256, 1980);
  g.rotate(-Math.PI / 2);
  g.fillStyle = ink;
  g.font = '600 30px "Archivo", Arial, sans-serif';   // about a sixteenth of the way round: real print size
  g.textBaseline = 'middle';
  g.fillText(`${text}  `, 0, 0);
  g.restore();
  return repeating(THREE, c, 1, true);
}

// Small helpers for the textures above
function noiseCanvas(size, base, spread) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const px = g.createImageData(size, size);
  for (let i = 0; i < px.data.length; i += 4) {
    px.data[i] = px.data[i + 1] = px.data[i + 2] = base + Math.random() * spread;
    px.data[i + 3] = 255;
  }
  g.putImageData(px, 0, 0);
  return c;
}
function repeating(THREE, canvas, around, colour) {
  const tex = new THREE.CanvasTexture(canvas);
  if (colour) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.x = around;
  tex.anisotropy = 4;
  return tex;
}
