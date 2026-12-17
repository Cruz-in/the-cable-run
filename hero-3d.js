/* =========================================================
   The Cable Field Guide: 3D hero (Three.js)

   A tangle of real network cables, held together by a black zip tie
   and lit like a studio product shot:
   - three Cat 6 patch cables (two white, one orange) with clear RJ-45
     plugs: you can see the 8 wires in T568B order and the gold contacts
   - a black coax cable with a metal F-connector
   - a lime-green OM5 fiber cable with an LC connector
   Each jacket carries the printing real cable has along it.

   It sways a little towards the cursor (or finger). To stay light:
   phones draw fewer pixels and simpler tubes, the cursor is only read
   when it moves, and nothing renders while the hero is off screen.
   Browsers without WebGL just show the studio backdrop. With reduced motion
   turned on, the scene is drawn once and stays still.
   ========================================================= */

const frame = document.getElementById('hero-frame');
const canvas = document.getElementById('hero-3d');
const wide = matchMedia('(min-width: 960px)').matches;   // ponytail: decided once on load
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Start straight away. The page's text is already on screen by the time this module runs, and the
// <link rel="modulepreload"> in index.html has been downloading Three.js alongside everything else.
if (canvas) start();

async function start() {
  let THREE, renderer;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: wide, alpha: true, powerPreference: 'low-power' });
  } catch {
    return; // offline, blocked or no WebGL: the studio backdrop stays, with no cables
  }
  renderer.setPixelRatio(wide ? Math.min(devicePixelRatio, 1.5) : 1); // phones: 1 pixel per CSS pixel, a big saving on 3x screens
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene(); // no background: the charcoal hero shows through
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 15);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- Studio light ----------
     Shiny plastic needs something to reflect. This builds a tiny photo studio (dark walls,
     two soft white light boxes and a warm one) and uses it as the reflection for every material. */
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: '#1d1e22', side: THREE.BackSide })));
  const softbox = (w, h, colour, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  softbox(10, 4, '#ffffff', 0, 9, 3);      // big light above
  softbox(3, 10, '#f2f4ff', -9, 1, 4);     // strip light on the left
  softbox(3, 8, '#ffb070', 9, -2, -2);     // warm light behind on the right
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.04).texture;

  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(-4, 6, 8);
  const rim = new THREE.DirectionalLight('#cfd8ff', 1.4);
  rim.position.set(5, 3, -6);
  const glow = new THREE.PointLight('#ff8a3d', 18, 6, 1.6);   // the warm glow around the knot, like the photo
  scene.add(key, rim, glow);

  // Everything that moves together
  const bundle = new THREE.Group();
  // Wide screens: right of centre, leaving room for the words on the left.
  // Phones: sized and placed to fit between the headline and the paragraph (worked out below, once the
  // cable paths are known).
  const home = wide ? v(3.3, 0.15, 0) : v(0.1, 0.7, 0);
  bundle.position.copy(home);
  bundle.scale.setScalar(wide ? 0.6 : 0.44);
  scene.add(bundle);

  /* ---------- The knot ----------
     Every cable passes through the zip tie at K, side by side, all running along the same
     direction (axis). Around the knot each cable wanders off on its own path to its plug. */
  const K = v(-0.2, -0.7, 0);
  const axis = v(0.35, 1, 0.15).normalize();
  const across = new THREE.Vector3().crossVectors(axis, v(0, 0, 1)).normalize();
  const depth = new THREE.Vector3().crossVectors(axis, across).normalize();
  glow.position.copy(K).add(v(0.4, 0, 1.2));
  bundle.add(glow);
  // Where cable number i sits inside the tie (a small ring of 5 slots)
  const slot = (i, along) => {
    const a = (i / 5) * Math.PI * 2;
    return K.clone()
      .addScaledVector(across, Math.cos(a) * 0.36)
      .addScaledVector(depth, Math.sin(a) * 0.36)
      .addScaledVector(axis, along);
  };

  // Zip tie: a flat nylon band round the bundle, the square head it locks into, and the cut-off tail.
  // A real tie has fine ridges across the strap (the ratchet teeth). A tiny drawn stripe, repeated and
  // used as a bump map, gives the band and tail that texture without loading any image.
  const ridges = (count, alongV) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const tooth = alongV ? g.createLinearGradient(0, 0, 0, 32) : g.createLinearGradient(0, 0, 32, 0);
    tooth.addColorStop(0, '#222'); tooth.addColorStop(0.75, '#ddd'); tooth.addColorStop(1, '#222');   // slope up, sharp drop
    g.fillStyle = tooth; g.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(alongV ? 1 : count, alongV ? count : 1);
    return tex;
  };
  // Black nylon: slightly glossy, not shiny like plastic wrap. It sits right in the warm glow at the knot,
  // so it's very dark: the glow shows only as highlights on the ridges, and the tie still reads as black.
  const nylon = (bumpMap) => new THREE.MeshPhysicalMaterial({
    color: '#040405', roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.4,
    bumpMap, bumpScale: 1.2,
  });
  const tie = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 12, 96), nylon(ridges(140, false)));
  band.scale.set(1, 1, 2.6);                       // flattens the round ring into a band
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.24), nylon(null));
  head.position.set(0.68, 0, 0);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.18), nylon(ridges(24, true)));
  tail.position.set(0.74, -0.62, 0);
  tail.rotation.z = 0.25;
  tie.add(band, head, tail);
  tie.position.copy(K);
  tie.quaternion.setFromUnitVectors(v(0, 0, 1), axis);
  bundle.add(tie);

  /* ---------- The cables ----------
     Each one: where it comes from (off the bottom of the screen), a few points it bends through,
     its slot in the tie, then more bends out to where its plug ends up. */
  const cables = [
    { kind: 'cat6', colour: '#f4f3ef', ink: '#55575c', r: 0.17, slot: 0,
      before: [v(-3.2, -20, 1), v(-3.2, -7, 1), v(-1.6, -3.4, 0.8)],
      after:  [v(0.9, 1.5, -0.6), v(0.2, 2.8, -0.2), v(-1.2, 3.0, 0.6), v(-1.6, 3.9, 0.8)] },
    { kind: 'cat6', colour: '#e8742a', ink: '#5c2408', r: 0.17, slot: 1,
      before: [v(-0.6, -20, -1.2), v(-0.6, -7, -1.2), v(-0.7, -3.6, -0.6)],
      after:  [v(1.1, 1.0, 0.4), v(2.6, 1.6, 0.8), v(3.2, 2.9, 0.2), v(2.3, 3.6, 0.4)] },
    { kind: 'cat6', colour: '#eceae4', ink: '#55575c', r: 0.17, slot: 2,
      before: [v(1.6, -20, 0.4), v(1.6, -7, 0.4), v(0.8, -3.8, 0.6)],
      after:  [v(0.6, 1.2, 1.4), v(-0.6, 0.4, 2.0), v(-0.9, -1.8, 2.2), v(-0.4, -3.2, 2.4)] },
    { kind: 'coax', colour: '#1b1c1f', ink: '#b9bcc4', r: 0.2, slot: 3,
      before: [v(3.6, -20, -1), v(3.6, -7, -1), v(1.9, -3.2, -0.8)],
      after:  [v(0.4, 1.6, -1.2), v(-1.8, 1.8, -0.4), v(-3.0, 0.9, 0.6), v(-3.7, 1.4, 1.0)] },
    { kind: 'fiber', colour: '#9be03c', ink: '#2c4a0c', r: 0.1, slot: 4,
      before: [v(-4.2, -20, 0), v(-4.2, -7, 0), v(-2.4, -3.0, 0.3)],
      after:  [v(1.4, 0.6, 1.0), v(2.8, -0.6, 1.4), v(2.6, -2.0, 1.8), v(1.6, -2.6, 2.2)] },
  ];
  const printText = {
    cat6: 'CAT.6 UTP PATCH CABLE 24AWGx4P TIA/EIA-568-B.2 60°C 30V VW-1',
    coax: 'RG-6/U 18AWG 75 OHM QUAD SHIELD CATV',
    fiber: 'OM5 50/125µm MULTIMODE DUPLEX OFNR',
  };

  /* ---------- Each cable bends on its own ----------
     Every cable has a "swing" (a small 3D offset). The graphics card moves each point of the
     cable by that swing, scaled by how far the point is from the zip tie: points in the tie
     stay put, the ends move the most. So the cables bend like real cables instead of turning
     as one solid block. The plug is moved the same way, in JavaScript. */
  const bend = (d) => Math.pow(Math.min(d / 4, 1.5), 1.5);   // 0 at the tie, growing towards the ends
  const swingers = [];

  // The paths above are rough. untangle() pushes the cables (and plugs) apart wherever two of them
  // would pass through each other, then the real cables are built along the cleaned-up paths.
  const plugSize = { cat6: 0.42, coax: 0.36, fiber: 0.24 };   // roughly the half-width of each plug
  const routes = untangle(THREE, cables.map((c) => ({
    curve: new THREE.CatmullRomCurve3([...c.before, slot(c.slot, -0.9), slot(c.slot, 0.9), ...c.after], false, 'centripetal'),
    r: c.r, plugR: plugSize[c.kind],
  })), K, axis);

  // Phones: make the bundle as big as fits, with every plug inside the screen's sides, its top tucking behind
  // the headline (which sits in front, with a dark halo) and its lowest plug above the paragraph. Measured from the page itself,
  // so it suits any phone. (The cables' tails still run off the bottom, behind the dark fade.)
  const halfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));   // half the screen's height, in scene units
  if (!wide) {
    const W = frame.clientWidth, H = frame.clientHeight;
    const halfW = halfH * (W / H);
    const screenEl = document.getElementById('hero-screen');
    const pageY = (el) => { let y = 0; for (let e = el; e && e !== screenEl; e = e.offsetParent) y += e.offsetTop; return y; };
    const toY = (px) => halfH - (px / H) * 2 * halfH;   // px down the hero to scene units (0 is the middle)
    const title = document.getElementById('hero-title');
    const top = toY(pageY(title));
    const bottom = toY(pageY(document.getElementById('hero-lede')) - 12);
    // The furthest reach of each cable: where its plug starts, and its tip (the longest plug is 1.6 long)
    const xs = [], ys = [];
    for (const { path, plugDir } of routes) {
      const end = path.getPointAt(1), tip = end.clone().addScaledVector(plugDir, 1.6);
      xs.push(end.x, tip.x); ys.push(end.y, tip.y);
    }
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const byWidth = 2 * halfW * 0.86 / (x1 - x0);   // 0.86 leaves room for the plugs' width
    const byHeight = (top - bottom) / (y1 - y0);
    // On a short phone the gap is tiny, so never shrink below 70% of the width that fits: there the lower
    // plugs drop behind the dark fade under the paragraph instead
    const s = Math.min(byWidth, Math.max(byHeight, byWidth * 0.7));
    bundle.scale.setScalar(s);
    home.set(-s * (x0 + x1) / 2, top - s * y1, 0);   // the top lines up with the headline
    bundle.position.copy(home);
  }
  // The bottom edge of the screen, in the bundle's own units: each cable starts growing in from just below it
  const screenBottom = (-halfH - home.y) / bundle.scale.y;

  for (const [i, c] of cables.entries()) {
    const { path, plugDir } = routes[i];
    const length = path.getLength();
    const map = printTexture(THREE, printText[c.kind], c.colour, c.ink);
    map.repeat.set(length / (Math.PI * 2 * c.r * 16), 1); // 16 = the texture's width-to-height ratio, so the letters aren't stretched
    const jacket = new THREE.MeshPhysicalMaterial({
      map,
      roughness: c.kind === 'coax' ? 0.45 : 0.32,
      clearcoat: c.kind === 'coax' ? 0.3 : 0.8,
      clearcoatRoughness: 0.2,
    });
    const swing = { value: new THREE.Vector3() };
    jacket.onBeforeCompile = (shader) => {
      shader.uniforms.uSwing = swing;
      shader.uniforms.uKnot = { value: K };
      shader.vertexShader = 'uniform vec3 uSwing;\nuniform vec3 uKnot;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nfloat bendD = min(distance(position, uKnot) / 4.0, 1.5);\ntransformed += uSwing * pow(bendD, 1.5);');
    };
    const SEGS = wide ? 320 : 140, ROUND = wide ? 20 : 10;   // pieces along the cable, and around it
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, SEGS, c.r, ROUND, false), jacket);
    bundle.add(tube);

    // The plug sits on the end of the cable, pointing the way the cable was heading
    const plug = c.kind === 'cat6' ? rj45(THREE, c.colour) : c.kind === 'coax' ? fConnector(THREE) : lcConnector(THREE);
    plug.position.copy(path.getPointAt(1));
    // Its roll (which way its top faces) comes from the cable's own frame: a "sideways" direction that Three.js
    // works out at every point along the cable to build the tube, and that turns smoothly without twisting.
    // The plug is held the same way while the cable grows in, so it never spins or rolls over.
    const frames = path.computeFrenetFrames(SEGS, false);
    const sideAt = (k) => frames.normals[Math.round(k * SEGS)];
    plug.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(plugDir, v(0, 0, 0), sideAt(1)));
    bundle.add(plug);

    // Each cable gets its own spring: a different stiffness and lean direction, so they move one by one.
    swingers.push({
      path, tube, SEGS, ROUND, sideAt, plugEnd: plug.quaternion.clone(),
      // How far along the cable it first comes on screen: the growing starts just below the bottom edge
      start: firstVisible(path, screenBottom),
      swing: swing.value, plug, plugHome: plug.position.clone(), plugBend: bend(plug.position.distanceTo(K)),
      vel: new THREE.Vector3(), stiff: [9, 22, 13, 30, 7][i],
      // Its own slow idle drift (speed and starting point)
      drift: 0.5 + i * 0.23, phase: i * 1.9,
    });
  }

  /* ---------- Size, motion, and only working while on screen ---------- */
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = frame;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  fit();

  /* Cursor sway: the pointer position is stored (-1 to 1 across the screen) only when it moves.
     Each frame the bundle eases a small step towards it, so the sway stays soft. */
  const aim = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
  let lastTime = performance.now();
  const target = new THREE.Vector3(), force = new THREE.Vector3();
  if (!still) {
    addEventListener('pointermove', (e) => {
      aim.x = (e.clientX / innerWidth) * 2 - 1;
      aim.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /* ---------- Arrival ----------
     When the hero first appears, each cable grows up out of the bottom of the screen along its own
     path, with its plug riding the tip, one cable after another. They never move through each other,
     because each one only ever fills in its own final shape. Then the zip tie closes round them. */
  const STAGGER = 0.35, GROW = 2.4;                // seconds between cables, seconds for each cable to grow
  const glide = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);   // eases in and out: an even pace, gentle start and stop
  const ahead = new THREE.Quaternion(), heading = new THREE.Vector3(), facing = new THREE.Matrix4();
  const ORIGIN = v(0, 0, 0);
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  let arriveStart = null, lastSince = 0;
  const arrive = (t) => {
    if (still) return;                       // less motion: they're simply there
    if (arriveStart === null) arriveStart = t;
    const since = t - arriveStart;
    const turn = 1 - Math.exp(-(since - lastSince) * 25);   // a very light smoothing, just enough to iron out tiny kinks
    lastSince = since;
    swingers.forEach((s, i) => {
      if (s.settled) return;                     // finished and facing its final way: nothing more to do
      const grown = glide(clamp01((since - i * STAGGER) / GROW));
      const k = s.start + (1 - s.start) * grown;   // how far along its path the tip is (0 to 1)
      s.tube.geometry.setDrawRange(0, Math.ceil(k * s.SEGS) * s.ROUND * 6);   // draw the tube only up to the tip
      // The plug leads the cable: it looks a little way ahead along the path, to where the cable is about
      // to go, and points there. So it starts turning into a bend just before the cable does, like the
      // head of a snake. Near the end it turns to its final angle.
      s.plugHome.copy(s.path.getPointAt(k));
      heading.copy(s.path.getPointAt(Math.min(1, k + 0.03))).sub(s.path.getPointAt(Math.max(0, k - 0.005))).normalize();
      // Point the plug along the cable, its top side turned the way the cable's own frame says, so it never spins
      const leadK = Math.min(1, k + 0.03);
      ahead.setFromRotationMatrix(facing.lookAt(heading, ORIGIN, s.sideAt(leadK))).slerp(s.plugEnd, clamp01((grown - 0.8) / 0.2));
      if (grown === 0) s.plug.quaternion.copy(ahead);   // not started yet: start already facing the right way
      else s.plug.quaternion.slerp(ahead, turn);
      s.plugBend = bend(s.plugHome.distanceTo(K));
      s.plug.position.copy(s.plugHome);
      s.settled = grown === 1 && s.plug.quaternion.angleTo(s.plugEnd) < 0.002;
      if (s.settled) s.plug.quaternion.copy(s.plugEnd);
    });
    tie.scale.setScalar(Math.max(0.001, glide(clamp01((since - (swingers.length - 1) * STAGGER - GROW * 0.7) / 1))));
  };

  const clock = new THREE.Clock();
  const draw = () => {
    const t = clock.getElapsedTime();
    arrive(t);
    // Stands still if the visitor asked for less motion or pressed the pause switch
    if (!still && !document.documentElement.classList.contains('paused')) {
      lean.x += (aim.x - lean.x) * 0.05;   // 5% of the way each frame: a slow, smooth follow
      lean.y += (aim.y - lean.y) * 0.05;
      bundle.rotation.y = -0.35 + Math.sin(t * 0.22) * 0.2 + lean.x * 0.15;  // turns slowly
      bundle.rotation.x = Math.sin(t * 0.17) * 0.05;
      bundle.position.y = home.y + Math.sin(t * 0.5) * 0.08;                  // and floats

      const now = performance.now(), dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      for (const s of swingers) {
        // Where the cable wants to rest: leaning a little towards the cursor, each in its own way
        // plus its own slow drift, so even at rest no two cables move together
        // Every cable leans the same way, so neighbours bend together instead of into each other.
        // They still move one by one: each spring has its own stiffness, and its own small drift.
        target.set(
          lean.x * 0.6 + Math.sin(t * s.drift + s.phase) * 0.07,
          -lean.y * 0.4 + Math.sin(t * s.drift * 0.7 + s.phase * 2) * 0.05,
          0,
        );
        // Spring: pull towards the rest spot and lose a little speed (damping)
        // Damping near "critical" (2 x the square root of the stiffness): a push makes one soft swing
        // that settles, instead of flapping back and forth like an inflatable tube man
        force.copy(target).sub(s.swing).multiplyScalar(s.stiff).addScaledVector(s.vel, -1.7 * Math.sqrt(s.stiff));
        s.vel.addScaledVector(force, dt);
        s.swing.addScaledVector(s.vel, dt).clampLength(0, 0.8);   // a limit, so they can never swing into each other
        s.plug.position.copy(s.plugHome).addScaledVector(s.swing, s.plugBend);
      }
    } else {
      bundle.rotation.y = -0.35;
    }
    renderer.render(scene, camera);
  };

  new ResizeObserver(() => { fit(); draw(); }).observe(frame);
  if (!still) {
    // Stop animating when the hero is scrolled away, to save battery
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null)).observe(frame);
  }
  draw();
  frame.classList.add('has-3d'); // fades the 3D in
}

// How far along a cable's path (0 to 1) it first rises above the bottom edge of the screen
function firstVisible(path, bottom) {
  for (let u = 0; u < 1; u += 0.01) if (path.getPointAt(u).y > bottom) return Math.max(0, u - 0.02);
  return 0;
}

/* ---------- Untangling ----------
   Each cable becomes a chain of points about 0.12 apart, plus a few extra points sticking out
   of its end where the plug will be. Then, 30 times over:
   1. any two points on different cables that are closer than their combined thickness are
      pushed apart (half each),
   2. every loose point moves a little towards the middle of its two neighbours, which keeps
      the cable smooth instead of kinked.
   Points under the zip tie band and far below the screen are pinned and never move; near the band they're partly free.
   A final push pass makes sure nothing overlaps at the end. */
function untangle(THREE, cables, K, axis) {
  const GAP = 0.05;                                   // extra air between cables
  const rel = new THREE.Vector3(), push = new THREE.Vector3(), mid = new THREE.Vector3();
  const chains = cables.map(({ curve, r, plugR }) => {
    const pts = curve.getSpacedPoints(Math.ceil(curve.getLength() / 0.12));
    const end = pts.length;                            // where the cable stops and the plug begins
    const dir = curve.getTangentAt(1);
    for (let k = 1; k <= 3; k++) pts.push(pts[end - 1].clone().addScaledVector(dir, k * 0.35));
    const radius = pts.map((_, i) => (i >= end - 1 ? plugR : r));
    // How free each point is to move, 0 to 1. Under the band it's held still (0); from there it loosens
    // gradually over the next 0.6, so the cable eases out of the tie instead of bending at a sharp line.
    const free = pts.map((p) => {
      if (p.y < -6) return 0;
      rel.copy(p).sub(K);
      const along = rel.dot(axis);
      if (rel.addScaledVector(axis, -along).length() >= 0.6) return 1;
      return Math.min(1, Math.max(0, (Math.abs(along) - 0.15) / 0.6));
    });
    const pinned = free.map((f) => f === 0);
    const first = pts.findIndex((p) => p.y >= -6);    // points before this are far below the screen
    return { pts, radius, pinned, free, end, first };
  });

  // Move a point by the push, and its neighbours along the cable by less and less, so a push makes a
  // smooth bulge in the cable rather than a dent at one point (which showed up as a small kink)
  const SPREAD = [0.2, 0.5, 0.8, 1, 0.8, 0.5, 0.2];
  const nudge = (C, i, amount) => SPREAD.forEach((w, k) => {
    const n = i + k - 3;
    if (n >= 0 && n < C.pts.length) C.pts[n].addScaledVector(push, amount * w * C.free[n]);
  });
  const separate = () => {
    for (let a = 0; a < chains.length; a++) for (let b = a + 1; b < chains.length; b++) {
      const A = chains[a], B = chains[b];
      for (let i = A.first; i < A.pts.length; i++) {
        const p = A.pts[i];
        for (let j = B.first; j < B.pts.length; j++) {
          const q = B.pts[j];
          // Quick check first: points more than 1 unit apart on any one axis can't touch
          const dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z;
          if (dx > 1 || dx < -1 || dy > 1 || dy < -1 || dz > 1 || dz < -1) continue;
          const need = A.radius[i] + B.radius[j] + GAP;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= need * need) continue;
          const d = Math.sqrt(d2);
          push.set(dx, dy, dz);
          if (d < 1e-4) push.set(0, 0, 1); else push.divideScalar(d);
          // Split the push between the two points, or give it all to the one that is free to move
          const freeA = !A.pinned[i], freeB = !B.pinned[j];
          const share = (need - d) / ((freeA ? 1 : 0) + (freeB ? 1 : 0) || 1);
          if (freeA) nudge(A, i, share);
          if (freeB) nudge(B, j, -share);
        }
      }
    }
  };
  // Pull each point towards the average of its neighbours, two either side (the nearer ones count more).
  // Looking two points out, not one, irons out lumps that stretch over a few points as well as single dents.
  const smooth = () => {
    for (const C of chains) for (let i = 2; i < C.pts.length - 2; i++) {
      if (C.pinned[i]) continue;
      mid.copy(C.pts[i - 1]).add(C.pts[i + 1]).multiplyScalar(4)
        .add(C.pts[i - 2]).add(C.pts[i + 2]).multiplyScalar(0.1);
      C.pts[i].lerp(mid, 0.3 * C.free[i]);
    }
  };
  for (let it = 0; it < 60; it++) { separate(); smooth(); }
  for (let it = 0; it < 4; it++) separate();

  return chains.map((C) => ({
    path: new THREE.CatmullRomCurve3(C.pts.slice(0, C.end)),
    plugDir: C.pts[C.pts.length - 1].clone().sub(C.pts[C.end - 1]).normalize(),
  }));
}

/* ---------- The plugs ----------
   Each one is built pointing along +Z, with its back (where the cable goes in) at z = 0. */

// Shared shapes for the plugs
// A box with softly rounded edges, like moulded plastic. Centred, its length along Z.
function roundedBox(THREE, w, h, d, r) {
  const x = w / 2 - r, y = h / 2 - r;            // the bevel adds r on every side
  const s = new THREE.Shape();
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3 });
  g.center();
  return g;
}
// A round part made on a lathe: profile is [radius, z] pairs from back to front, spun round the Z axis
function turned(THREE, profile, mat, segs = 48) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), segs);
  g.rotateX(Math.PI / 2);                         // a lathe spins round Y; this turns it to run along Z
  return new THREE.Mesh(g, mat);
}
// A part rotated to lie along Z, then placed
const along = (mesh, z, y = 0, x = 0) => { mesh.rotation.x = Math.PI / 2; mesh.position.set(x, y, z); return mesh; };

// RJ-45 (like the photo of the clear plug): moulded clear plastic with the cable jacket going in at the back,
// the strain-relief wedge that clamps it, the 8 wires in T568B order, 8 gold contact blades sitting in
// ribbed slots and biting down into the wires, and the latch hinged at the front.
function rj45(THREE, jacketColour) {
  const W = 0.72, H = 0.42, L = 1.25;
  const plug = new THREE.Group();
  const clear = new THREE.MeshPhysicalMaterial({
    color: '#eef6fa', transparent: true, opacity: 0.3, roughness: 0.04,
    clearcoat: 1, envMapIntensity: 1.6, depthWrite: false,
  });
  const frosted = clear.clone();                  // the thicker moulded parts look whiter
  frosted.opacity = 0.55; frosted.roughness = 0.2;
  const body = new THREE.Mesh(roundedBox(THREE, W, H, L, 0.035), clear);
  body.position.z = L / 2;
  plug.add(body);

  // The cable jacket runs a third of the way in, and the wedge on top presses down on it
  const jacket = along(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 24),
    new THREE.MeshStandardMaterial({ color: jacketColour, roughness: 0.45 })), 0.21);
  const wedge = new THREE.Mesh(roundedBox(THREE, 0.42, 0.06, 0.2, 0.02), frosted);
  wedge.position.set(0, H / 2 - 0.03, 0.3);
  plug.add(jacket, wedge);

  // T568B, pin 1 to 8
  const order = [['#f4f4f0', '#e8742a'], ['#e8742a'], ['#f4f4f0', '#2f9e44'], ['#2563eb'],
                 ['#f4f4f0', '#2563eb'], ['#2f9e44'], ['#f4f4f0', '#8b5a2b'], ['#8b5a2b']];
  const gold = new THREE.MeshStandardMaterial({ color: '#e7b850', metalness: 1, roughness: 0.18 });
  const pitch = (W - 0.16) / 7;
  const wireStart = 0.4, wireEnd = L - 0.06;
  order.forEach((colours, i) => {
    const x = -W / 2 + 0.08 + i * pitch;
    const mat = new THREE.MeshStandardMaterial({ color: colours[colours.length - 1], roughness: 0.4 });
    if (colours.length === 2) mat.map = bandTexture(THREE, colours[1]);   // white wire with a coloured stripe
    plug.add(along(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, wireEnd - wireStart, 10), mat),
      (wireStart + wireEnd) / 2, 0.02, x));
    // The gold blade: flush with the top, reaching down into its wire
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.3), gold);
    blade.position.set(x, H / 2 - 0.08, L - 0.2);
    plug.add(blade);
  });
  // The plastic ribs between the blades (9 of them, one either side of each)
  for (let i = 0; i <= 8; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.09, 0.4), frosted);
    rib.position.set(-W / 2 + 0.08 + (i - 0.5) * pitch, H / 2 - 0.045, L - 0.22);
    plug.add(rib);
  }

  // The latch: fixed at the front underneath, angling back and away, with a ridged grip at its free end
  const hinge = new THREE.Group();
  hinge.position.set(0, -H / 2, L - 0.12);
  hinge.rotation.x = -0.2;                        // its back end drops away from the body
  const tab = new THREE.Mesh(roundedBox(THREE, 0.3, 0.05, 0.85, 0.015), frosted);
  tab.position.set(0, -0.03, -0.42);
  const grip = new THREE.Mesh(roundedBox(THREE, 0.3, 0.05, 0.07, 0.015), frosted);
  grip.position.set(0, -0.07, -0.8);
  hinge.add(tab, grip);
  plug.add(hinge);
  return plug;
}

// Diamond knurling, the criss-cross grip cut into a metal nut, as a bump map
function knurlTexture(THREE, around, lengthways) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#000'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();   // tiles into a diamond grid
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(around, lengthways);
  return tex;
}

// F-connector (coax): a turned metal body with a ridged crimp sleeve at the back, a diamond-knurled
// coupling nut, and a hollow front with the white insulation inside and the copper centre wire poking out
function fConnector(THREE) {
  const plug = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#cfd3d8', metalness: 1, roughness: 0.28, side: THREE.DoubleSide });
  // Sleeve, collar and front nose in one turned piece (the nose is a tube: out, over the lip, and back in)
  plug.add(turned(THREE, [[0.19, 0], [0.22, 0.03], [0.22, 0.48], [0.26, 0.5], [0.26, 0.57],
    [0.2, 0.57], [0.2, 1.0], [0.2, 1.22], [0.185, 1.25], [0.165, 1.25], [0.165, 1.02]], steel));
  // Ridges round the crimp sleeve
  for (let z = 0.09; z < 0.45; z += 0.07) {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.016, 8, 40), steel);   // a torus already circles the Z axis
    ridge.position.z = z;
    plug.add(ridge);
  }
  // The coupling nut: chamfered at both ends, knurled all round
  const knurled = steel.clone();
  knurled.bumpMap = knurlTexture(THREE, 34, 7);
  knurled.bumpScale = 2;
  plug.add(turned(THREE, [[0.26, 0.57], [0.31, 0.59], [0.33, 0.63], [0.33, 0.94], [0.31, 0.98], [0.26, 1.0]], knurled));
  // Inside the nose: the white insulation, and the copper centre wire through it
  plug.add(along(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 32),
    new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.5 })), 1.17));
  const copper = new THREE.MeshStandardMaterial({ color: '#d98a4e', metalness: 1, roughness: 0.25 });
  plug.add(along(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 12), copper), 1.36));
  return plug;
}

// LC connector (fiber): a ribbed, tapered lime boot, a metal crimp ring, the moulded housing with its
// latch lever and ridged thumb grip, and the white ceramic ferrule whose polished tip holds the glass
function lcConnector(THREE) {
  const plug = new THREE.Group();
  const lime = new THREE.MeshPhysicalMaterial({ color: '#9be03c', roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide });
  // The boot gets wider towards the housing, with ribs so it can flex
  const boot = [];
  for (let i = 0; i <= 9; i++) boot.push([0.105 + i * 0.006 + (i % 2 ? 0.014 : 0), i * 0.055]);
  boot.push([0.165, 0.55], [0.165, 0.62]);
  plug.add(turned(THREE, boot, lime));
  const metal = new THREE.MeshStandardMaterial({ color: '#d4d7db', metalness: 1, roughness: 0.25 });
  plug.add(along(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 32), metal), 0.645));
  const housing = new THREE.Mesh(roundedBox(THREE, 0.3, 0.3, 0.6, 0.03), lime);
  housing.position.z = 0.97;
  plug.add(housing);
  // The latch lever: fixed at the front, angled up and back, ridged where your thumb presses
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.15, 1.2);
  hinge.rotation.x = 0.28;                        // its back end lifts off the housing
  const lever = new THREE.Mesh(roundedBox(THREE, 0.13, 0.04, 0.55, 0.012), lime);
  lever.position.set(0, 0.02, -0.27);
  hinge.add(lever);
  for (let k = 0; k < 3; k++) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.025), lime);
    ridge.position.set(0, 0.05, -0.42 - k * 0.05);
    hinge.add(ridge);
  }
  plug.add(hinge);
  // Metal collar, then the ceramic ferrule with a domed, polished end, and the glass in its centre
  plug.add(along(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 24), metal), 1.3));
  plug.add(turned(THREE, [[0, 1.27], [0.062, 1.27], [0.062, 1.55], [0.05, 1.59], [0.02, 1.6], [0, 1.6]],
    new THREE.MeshPhysicalMaterial({ color: '#f5f2ea', roughness: 0.22, clearcoat: 0.5 }), 32));
  plug.add(along(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 12),
    new THREE.MeshPhysicalMaterial({ color: '#e6fbff', roughness: 0, clearcoat: 1, envMapIntensity: 2 })), 1.602));
  return plug;
}

/* ---------- Textures, drawn on small canvases ---------- */

// The printing along a jacket. The canvas runs along the cable (left to right = along its length);
// its height wraps round the cable, so the text sits on one side, like real cable printing.
function printTexture(THREE, text, base, ink) {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = ink;
  g.font = '600 30px "Archivo", Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(text, 60, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// White insulation with a coloured stripe: the "white-orange", "white-green"... wires
function bandTexture(THREE, colour) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f0';
  g.fillRect(0, 0, 4, 32);
  g.fillStyle = colour;
  g.fillRect(0, 0, 4, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  return tex;
}
