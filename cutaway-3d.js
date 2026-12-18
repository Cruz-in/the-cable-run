/* =========================================================
   The Cable Field Guide: 3D cable cut-aways (Three.js)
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
   (end = TIP: never moves; less than TIP: sticks out past the cut end from the start).
   cross: build it as a plus-shaped cross this thick, instead of a round layer.
   make: build it yourself, in place (used for parts that never move, like twisted wires).
   tipPin: mark it at its tip, from underneath, instead of on the top of its step. */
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
      { r: 0.06, inner: 0, end: TIP, tex: pulses, perUnit: 0.25, glow: true, tipPin: true,
        mat: new THREE.MeshStandardMaterial({ color: '#06150c', emissive: '#6dffa4', emissiveIntensity: 2.6, emissiveMap: pulses }) },
      { r: 0.17, inner: 0.06, end: TIP,
        mat: new THREE.MeshPhysicalMaterial({ color: '#dff3ff', transparent: true, opacity: 0.28, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false }) },
      { r: 0.3, inner: 0.17, end: -2.3,
        mat: new THREE.MeshPhysicalMaterial({ color: '#f1eee6', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 }) },
      { r: 0.42, inner: 0.3, end: -1.1, tex: yarn, perUnit: 2,
        mat: new THREE.MeshStandardMaterial({ map: yarn, bumpMap: yarn, bumpScale: 4, roughness: 0.85 }) },
      { r: 0.55, inner: 0.42, end: 0.4, tex: print, perUnit: 1 / (Math.PI * 2 * 0.55 * 4),
        mat: new THREE.MeshPhysicalMaterial({ map: print, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2 }) },
    ];
  },

  // Cat 6 UTP: four twisted pairs around a plastic cross (the spline), in a jacket. Drawn bigger than the
  // real wires (about 1 mm each) so you can see them, but in proportion to each other.
  ethernet: (THREE) => {
    const print = printTexture(THREE, '#2a5cb0', '#d8e2f5', 'CAT 6  UTP  23AWG  4PR  CMR');
    // The pairs. Each twists at a different rate (lay length: how far along the cable one full twist takes),
    // so neighbouring pairs never line up and leak into each other (crosstalk).
    const PAIRS = [['#e8742a', 0.9], ['#2f9e4f', 1.05], ['#2f62d0', 1.2], ['#7a4a26', 1.4]];
    const SPREAD = 0.27, OFFSET = 0.075, WIRE = 0.068;
    // Where wire w of pair k is at a point x along the cable
    const wireAt = (k, w, x) => {
      const a = Math.PI / 4 + (k * Math.PI) / 2;               // pairs sit between the spline's arms
      const turn = w * Math.PI + ((x - TIP) / PAIRS[k][1]) * Math.PI * 2;
      return new THREE.Vector3(x, SPREAD * Math.cos(a) + OFFSET * Math.cos(turn), SPREAD * Math.sin(a) + OFFSET * Math.sin(turn));
    };
    const copper = new THREE.MeshPhysicalMaterial({ color: '#e0915a', metalness: 1, roughness: 0.2, clearcoat: 0.3 });
    return [
      { r: 0.34, end: TIP - 0.25, tipPin: true, make: () => {
        // The bare copper at the cut end of each of the 8 wires
        const g = new THREE.Group();
        const geo = new THREE.CylinderGeometry(0.035, 0.035, 0.27, 12).rotateZ(Math.PI / 2);
        PAIRS.forEach((_, k) => [0, 1].forEach((w) => {
          const end = new THREE.Mesh(geo, copper);
          end.position.copy(wireAt(k, w, TIP)).setX(TIP - 0.115);
          g.add(end);
        }));
        return g;
      } },
      { r: 0.4, cross: 0.05, end: -1.8,   // its arms reach almost to the jacket
        mat: new THREE.MeshPhysicalMaterial({ color: '#ece9e0', roughness: 0.4, clearcoat: 0.4 }) },
      { r: 0.34, end: TIP, make: (SEG) => {
        // Each wire is a tube following a corkscrew (a helix) around its partner
        const g = new THREE.Group();
        PAIRS.forEach(([colour], k) => [0, 1].forEach((w) => {
          const points = [];
          for (let x = TIP; x <= FAR; x += 0.05) points.push(wireAt(k, w, x));
          const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length, WIRE, SEG > 40 ? 10 : 6);
          // Wire 0 is the solid colour; its partner is white with a stripe of the same colour
          const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.5, side: THREE.DoubleSide,
            ...(w ? { map: stripeTexture(THREE, colour) } : { color: colour }) });
          g.add(new THREE.Mesh(tube, mat));
        }));
        return g;
      } },
      { r: 0.53, inner: 0.43, end: 0, tex: print, perUnit: 1 / (Math.PI * 2 * 0.53 * 4),
        mat: new THREE.MeshPhysicalMaterial({ map: print, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25 }) },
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
    stage.classList.add('no-3d');   // offline, blocked or no WebGL: show the flat drawing instead
    return;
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
    // Parts that never move are built in place, once
    if (L.make) {
      cable.add(L.make(SEG));
      continue;
    }
    // The side of the layer, built 1 unit long along x: a tube (open at both ends for the hollow layers),
    // or two flat boxes crossed like a plus sign
    const shapes = L.cross
      ? [new THREE.BoxGeometry(1, L.r * 2, L.cross), new THREE.BoxGeometry(1, L.cross, L.r * 2)]
      : [new THREE.CylinderGeometry(L.r, L.r, 1, SEG, 1, L.inner > 0).rotateZ(Math.PI / 2)];   // built upright; lay it along x
    L.sides = shapes.map((shape) => cable.add(new THREE.Mesh(shape, L.mat)).children.at(-1));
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
    L.from = from;
    if (!L.sides) return;   // built in place: nothing to stretch
    const length = FAR - from;
    for (const side of L.sides) {
      side.scale.x = length;
      side.position.x = (from + FAR) / 2;
    }
    if (L.face) L.face.position.x = from;
    if (L.flare) L.flare.position.x = from - 0.05;
    // Keep the pattern the same size whatever the length (it stays fixed to the right end)
    if (L.tex) L.tex.repeat.y = length * L.perUnit;
  };
  // The layers that get pulled back, outermost first (they peel in this order)
  const peelers = layers.filter((L) => L.end > TIP).reverse();

  /* ---------- Numbered markers ----------
     Each marker points at the top of its layer's uncovered step, and fades in as that step appears.
     The top edge of a round cable stays the top edge however it rolls, so markers follow the slide
     and tilt but not the roll. */
  const pins = [...stage.querySelectorAll('.xsec-pins li')];

  /* ---------- The key, one part at a time ----------
     While the picture is pinned, a caption under the cable shows only the part you're looking at:
     the outside first (the jacket), then one layer further in with each stretch of scrolling.
     It copies its text from the full key below the picture, which screen readers still read whole.
     The number sits in the caption and on the marker; the current part's marker glows (CSS: .now).
     Every part is built into the caption at once, stacked in the same spot, so the caption is always as
     tall as the longest part and the page never jumps as they swap. */
  const keyItems = [...stage.closest('figure').querySelectorAll('.key--numbered li')];
  const parts = [];
  if (!still && keyItems.length) {
    const now = document.createElement('div');
    now.className = 'xsec-now';
    now.setAttribute('aria-hidden', 'true');
    for (const item of keyItems) {
      const part = document.createElement('p');
      part.innerHTML = item.innerHTML;            // our own markup from the page, not user input
      const dot = part.querySelector('.dot');
      part.style.setProperty('--dot', dot.style.getPropertyValue('--dot'));   // the part's colour, for the bar beside it
      const name = part.querySelector('strong');
      name.textContent = name.textContent.replace(/:$/, '');
      name.prepend(dot);   // the number badge sits beside the part's name
      now.append(part);
      parts.push(part);
    }
    stage.append(now);
  }
  let shownPart = -1;
  const showPart = (i) => {
    if (!parts.length || i === shownPart) return;
    shownPart = i;
    parts.forEach((part, k) => part.classList.toggle('on', k === i));
    pins.forEach((pin, k) => pin.classList.toggle('now', k === i));
  };
  const spot = new THREE.Vector3();
  const view = { w: 1, h: 1 };
  const placePins = (shown) => {
    holder.updateMatrixWorld();
    layers.forEach((L, i) => {
      // The step runs from this layer's left end to where the next layer outside it starts covering it
      // (the outermost: a short way). Some layers are marked at their tip, from underneath, so their
      // marker doesn't sit on top of the next one's (a fiber's core inside its cladding, the copper ends).
      const atTip = Boolean(L.tipPin);   // must be true/false: toggle(name, undefined) flips the class every frame
      const covers = layers.slice(i + 1).map((O) => O.from).filter((from) => from > L.from + 0.3);
      const stepEnd = atTip ? L.from + 0.1 : covers.length ? Math.min(...covers) : L.from + 1.2;
      pins[i].classList.toggle('below', atTip);
      spot.set((L.from + stepEnd) / 2, atTip ? -L.r : L.r, 0).applyMatrix4(holder.matrixWorld).project(camera);
      pins[i].style.translate = `${((spot.x + 1) / 2) * view.w}px ${((1 - spot.y) / 2) * view.h}px`;
      pins[i].style.opacity = shown[i];
      pins[i].x = ((spot.x + 1) / 2) * view.w;
    });
    // Two markers on the same side closer than a ring's width would overlap (Cat 6's spline and pairs,
    // a fiber's cladding and coating), so the one further right is lifted onto a longer line
    const size = pins[0].offsetWidth + 8;
    const lifted = [];
    pins.map((pin, i) => ({ pin, i })).filter(({ i }) => shown[i] > 0.05)
      .sort((a, b) => a.pin.x - b.pin.x)
      .forEach(({ pin }) => {
        const below = pin.classList.contains('below');
        const clash = lifted.some((o) => o.below === below && Math.abs(o.x - pin.x) < size && o.lift === 0);
        const lift = clash ? size : 0;
        pin.style.setProperty('--lift', `${lift}px`);
        lifted.push({ x: pin.x, below, lift });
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
    // Room to scroll while the picture stays pinned: about one screen (the stage includes the caption under it)
    if (!still) track.style.height = `${stage.offsetHeight + innerHeight * 0.9}px`;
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

    // 2. Then strip, outermost layer first, in step with the caption: the caption moves one part further
    //    in at each step (from 40% to 90% of the scroll), and a layer is pulled back just before the step
    //    that moves inside it, so the part the caption names is always uncovered when you read it.
    //    Layers that never peel sit at their own end (a coax conductor already sticks out a little).
    const steps = layers.length - 1;
    const stepLen = 0.5 / steps;
    for (const L of layers) if (!peelers.includes(L)) setFrom(L, L.end);
    peelers.forEach((L) => {
      const into = steps - layers.indexOf(L) + 1;               // the caption step that moves inside this layer
      const start = 0.4 + (into - 1) * stepLen - 0.85 * stepLen;
      const peel = ease(clamp01((p - start) / (0.75 * stepLen)));
      setFrom(L, TIP + (L.end - TIP) * peel);
    });

    // A layer's marker shows once the nearest layer outside it that gets stripped has pulled back far
    // enough to uncover it. The outermost layer, and anything sticking out past the cut end, shows as the
    // cable slides in. (Layers that never move, like a fiber's clear cladding, don't hide anything.)
    const shown = layers.map((L, i) => {
      const cover = layers.slice(i + 1).find((O) => O.end > TIP);
      return !cover || L.end < TIP ? clamp01(p / 0.4) : clamp01((cover.from - TIP) / 0.6);
    });

    if (!still && !document.documentElement.classList.contains('paused')) {
      cable.rotation.x = t * 0.14;                          // a slow roll, so the surfaces catch the light
      holder.rotation.y = 0.5 + Math.sin(t * 0.2) * 0.06;   // and a gentle turn
      for (const L of layers) if (L.glow) L.tex.offset.y = -t * 0.22;   // pulses of light run along the fiber's core
    }
    renderer.render(scene, camera);

    // Which part the caption describes: the outermost while the cable slides in, then the rest of the
    // scroll (to 90%, so the last part shows before the picture moves on) is split evenly, one step further
    // in each time (Cat 6: jacket, pairs, spline, copper)
    const step = p < 0.4 ? 0 : Math.min(steps, 1 + Math.floor(((p - 0.4) / 0.5) * steps));
    const current = steps - step;
    showPart(current);
    // A marker appears once you reach its part, so the cable gains numbers as you go in
    placePins(shown.map((n, i) => (i >= current ? n : 0).toFixed(2)));
  };

  fit();
  new ResizeObserver(() => { fit(); draw(); }).observe(stage);
  if (!still) {
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null)).observe(stage);
  }
  draw();
  if (!still) {
    track.classList.add('scrub');
    stage.closest('figure').classList.add('key-live');   // the full key hides visually; the caption takes over
  }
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

// A white wire with a stripe of its partner's colour running along it
function stripeTexture(THREE, colour) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 64;   // on a tube: width runs along the wire, height wraps round it
  const g = c.getContext('2d');
  g.fillStyle = '#f4f3ef';
  g.fillRect(0, 0, 4, 64);
  g.fillStyle = colour;
  g.fillRect(0, 20, 4, 24);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
