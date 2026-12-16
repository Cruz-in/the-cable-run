/* =========================================================
   The Cable Run: 3D hero cable (Three.js)

   A Cat 6 cable, cut open: the white jacket, the plastic cross
   that keeps the pairs apart, and the four twisted pairs fanning
   out (T568 colours: orange, green, blue, brown, each twisted with
   its white-striped partner). A fiber strand glows below with
   pulses of light running along it.

   It only loads on wide screens. Phones, and browsers without
   WebGL, keep the drawn SVG scene. With reduced motion turned on,
   the scene is drawn once and stays still.
   ========================================================= */

const frame = document.getElementById('hero-frame');
const canvas = document.getElementById('hero-3d');
const wide = matchMedia('(min-width: 960px)').matches;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ponytail: decided once on load; resizing a phone-width window wider later keeps the drawn scene
if (wide && canvas) {
  // Wait for the rest of the page first, so the 3D never slows down the text
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}

async function start() {
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
  } catch {
    return; // offline or blocked: the drawn scene stays
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return; // no WebGL: the drawn scene stays
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene(); // no background: the SVG sky shows through
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  /* ---------- Light ----------
     The shiny jacket reflects a copy of the dusk sky, so it matches the page.
     Two lights on top: a cool one from above and a warm "sunset" one from below. */
  const sky = gradientTexture(THREE, ['#1e2a52', '#46598f', '#a996bd', '#efbf9d', '#ece5e1']);
  const skyScene = new THREE.Scene();
  skyScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide })));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(skyScene, 0.03).texture;

  const cool = new THREE.DirectionalLight("#ffffff", 2.2);
  cool.position.set(-3, 6, 6);
  const warm = new THREE.DirectionalLight("#ffd2ae", 0.8);
  warm.position.set(5, -3, 6);
  scene.add(cool, warm, new THREE.HemisphereLight('#c9d4ff', '#ffcfae', 0.6));

  // Everything that sways together
  const cable = new THREE.Group();
  const SHIFT_X = 2.3; // moves the whole cable right, leaving room for the paragraph on the left
  cable.position.x = SHIFT_X;
  scene.add(cable);

  /* ---------- The jacket ----------
     A tube that sweeps in from off-screen right and ends in a clean cut near the middle. */
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const jacketPath = new THREE.CatmullRomCurve3([v(8.5, 2.6, -0.6), v(5.2, 2.4, -0.3), v(3.6, 1.7, 0), v(2.2, 1.3, 0.3), v(0.6, 1.3, 0.5)]);
  const JACKET_R = 0.52;
  const jacketMat = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.32, envMapIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
  cable.add(new THREE.Mesh(new THREE.TubeGeometry(jacketPath, 140, JACKET_R, 40, false), jacketMat));

  // The cut end: where the cable ends, and which way it points
  const cutAt = jacketPath.getPointAt(1);
  const outward = jacketPath.getTangentAt(1);         // points out of the cut
  const facing = new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), outward);

  // Inside of the jacket (dark) and the cut edge of the plastic wall (light grey)
  const inside = new THREE.Mesh(new THREE.CircleGeometry(JACKET_R - 0.03, 40), new THREE.MeshStandardMaterial({ color: '#39404d', roughness: 0.9 }));
  inside.position.copy(cutAt).addScaledVector(outward, -0.25);
  inside.quaternion.copy(facing);
  const edge = new THREE.Mesh(new THREE.RingGeometry(JACKET_R - 0.05, JACKET_R, 40), new THREE.MeshStandardMaterial({ color: '#cfd6e2', roughness: 0.6 }));
  edge.position.copy(cutAt);
  edge.quaternion.copy(facing);
  cable.add(inside, edge);

  // The plastic cross (spline) inside Cat 6 that keeps the four pairs apart
  const crossMat = new THREE.MeshStandardMaterial({ color: '#e9ecf1', roughness: 0.5 });
  const cross = new THREE.Group();
  cross.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.5), crossMat), new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.5), crossMat));
  cross.position.copy(cutAt).addScaledVector(outward, 0.05);
  cross.quaternion.copy(facing);
  cable.add(cross);

  /* ---------- The four twisted pairs ----------
     Each pair follows a path out of the cut end. Its two wires wind around that path
     like a spiral staircase. Every pair twists at a different rate (turns per unit of length),
     which is what stops neighbouring pairs from leaking into each other (crosstalk). */
  const WIRE_R = 0.06;
  const pairs = [
    // colour,   corner of the cut it leaves from, where it ends,  turns per unit
    ['#e8742a', [0.2, 0.2],   v(-1.6, 2.3, 0.3),   3.4],
    ['#2f9e44', [-0.2, 0.2],  v(-2.4, 1.6, 0.9),  2.6],
    ['#1c6dd0', [-0.2, -0.2], v(-2.3, 0.8, 1.2),  3.9],
    ['#8b5a2b', [0.2, -0.2],  v(-1.1, 0.45, 0.8), 2.2],
  ];
  const side = new THREE.Vector3().crossVectors(outward, v(0, 1, 0)).normalize(); // across the cut
  const up = new THREE.Vector3().crossVectors(side, outward).normalize();         // up the cut
  const copper = new THREE.MeshStandardMaterial({ color: '#d98a4e', metalness: 1, roughness: 0.3 });

  for (const [colour, [a, b], end, turns] of pairs) {
    const leave = cutAt.clone().addScaledVector(side, a).addScaledVector(up, b);
    const path = new THREE.CatmullRomCurve3([
      leave.clone().addScaledVector(outward, -0.4),                            // starts inside the jacket
      leave.clone().addScaledVector(outward, 0.5),
      leave.clone().lerp(end, 0.6).add(v(0, (end.y - leave.y) * 0.15, 0)),    // bends outward a little
      end,
    ]);
    const solid = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.35, clearcoat: 0.6 });
    const striped = new THREE.MeshPhysicalMaterial({ map: stripeTexture(THREE, colour, path.getLength()), roughness: 0.35, clearcoat: 0.6 });
    cable.add(wire(THREE, path, turns, 0, solid, copper), wire(THREE, path, turns, Math.PI, striped, copper));
  }

  /* ---------- The fiber strand ----------
     A thin glass core with a soft glow around it. The pulses are a bright dash
     painted on the core's texture, slid along it every frame. */
  const fiberPath = new THREE.CatmullRomCurve3([v(9, -1.0, -0.8), v(4.2, -1.4, -0.4), v(1.7, -1.6, 0), v(-1.9, -1.85, 0.2), v(-9, -2.0, 0)]);
  const pulses = pulseTexture(THREE);
  cable.add(
    new THREE.Mesh(new THREE.TubeGeometry(fiberPath, 200, 0.045, 8, false), new THREE.MeshBasicMaterial({ map: pulses })),
    new THREE.Mesh(new THREE.TubeGeometry(fiberPath, 200, 0.16, 12, false),
      new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })),
  );

  /* ---------- Size, motion, and only working while on screen ---------- */
  const fit = () => {
    const { clientWidth: w, clientHeight: h } = frame;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  fit();

  const clock = new THREE.Clock();
  const draw = () => {
    const t = clock.getElapsedTime();
    // Stands still if the visitor asked for less motion or pressed the pause switch
    if (!still && !document.documentElement.classList.contains('paused')) {
      cable.rotation.y = Math.sin(t * 0.25) * 0.06;  // a slow sway
      cable.position.y = Math.sin(t * 0.5) * 0.06;   // and a gentle float
      pulses.offset.x = (t * 0.18) % 1;              // light running along the fiber
    }
    renderer.render(scene, camera);
  };

  new ResizeObserver(() => { fit(); draw(); }).observe(frame);

  if (!still) {
    // Stop animating when the hero is scrolled away, to save battery
    new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null)).observe(frame);
  }
  draw();
  frame.classList.add('has-3d'); // fades the 3D in and the drawn cable out
}

/* ---------- Helpers ---------- */

// One wire of a pair: a tube that spirals around the pair's path, with a copper tip at the end
function wire(THREE, path, turnsPerUnit, phase, material, tipMaterial) {
  const STEPS = 220, OFFSET = 0.062; // OFFSET ≈ wire radius, so the two wires touch
  const frames = path.computeFrenetFrames(STEPS, false);
  const length = path.getLength();
  const points = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const angle = t * length * turnsPerUnit * Math.PI * 2 + phase;
    points.push(path.getPointAt(t)
      .addScaledVector(frames.normals[i], Math.cos(angle) * OFFSET)
      .addScaledVector(frames.binormals[i], Math.sin(angle) * OFFSET));
  }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), STEPS, 0.06, 8, false), material));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), tipMaterial);
  tip.position.copy(points[points.length - 1]);
  group.add(tip);
  return group;
}

// A vertical colour ramp, for the sky reflection
function gradientTexture(THREE, colours) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const ramp = g.createLinearGradient(0, 0, 0, 256);
  colours.forEach((col, i) => ramp.addColorStop(i / (colours.length - 1), col));
  g.fillStyle = ramp;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// White insulation with coloured bands: the "white-orange", "white-green"... wire of each pair
function stripeTexture(THREE, colour, length) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 4;
  const g = c.getContext('2d');
  g.fillStyle = '#f7f7f4';
  g.fillRect(0, 0, 32, 4);
  g.fillStyle = colour;
  g.fillRect(0, 0, 12, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(Math.round(length * 7), 1);
  return tex;
}

// Green glass with bright dashes of light, repeated along the strand
function pulseTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 4;
  const g = c.getContext('2d');
  g.fillStyle = '#22c55e';
  g.fillRect(0, 0, 256, 4);
  const dash = g.createLinearGradient(0, 0, 48, 0);
  dash.addColorStop(0, '#22c55e');
  dash.addColorStop(0.7, '#ffffff');
  dash.addColorStop(1, '#22c55e');
  g.fillStyle = dash;
  g.fillRect(0, 0, 48, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}
