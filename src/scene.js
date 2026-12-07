import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PANEL = { w: .66, h: .417, depth: .026, screenW: .648, screenH: .405, bottom: .135, z: .024 };
export const MONITOR = { x: 0, z: .02, yaw: .12 };
export const NECK = { w: .165, h: .3, d: .018 };
export const TABLE = { w: 3.6, d: .7, h: .026 };

function canvasTexture(size, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  paint(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Soft studio: an even grey room with a few large softboxes for the metals to reflect.
function studioEnvironment(renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(.62, .62, .62), side: THREE.BackSide })));
  const box = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(10, 6, -6, 7, 4, 5);
  box(4, 9, 8, 2, 3, 3);
  box(12, 2, 0, -2, 9, 1.4);
  box(2, 12, -9, 0, -3, .05);
  box(2, 12, 3, 0, 9.5, .08);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(env, .03).texture;
  pmrem.dispose();
  return texture;
}

export function buildScene(renderer, screenTexture) {
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  scene.environmentIntensity = .85;

  // A seamless backdrop, locked to the frame so it reads as an endless studio wall.
  scene.background = canvasTexture(512, (g, s) => {
    const grad = g.createRadialGradient(s * .55, s * .4, 0, s * .5, s * .5, s * .78);
    grad.addColorStop(0, '#e9e9e7');
    grad.addColorStop(1, '#dcdcda');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });

  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(-2.2, 3.4, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .5, far: 9 });
  key.shadow.radius = 9;
  key.shadow.blurSamples = 22;
  key.shadow.bias = -.0004;
  scene.add(key);

  // Fine horizontal streaks, so the aluminium breaks up highlights like a brushed finish.
  const brushed = canvasTexture(512, (g, s) => {
    g.fillStyle = '#9a9a9a';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) {
      const v = 120 + Math.random() * 90;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, s, 1);
    }
  });
  brushed.colorSpace = THREE.NoColorSpace;
  const alu = new THREE.MeshStandardMaterial({ color: 0xc4c4c2, metalness: .92, roughness: .85, roughnessMap: brushed });
  // The neck's front catches the panel's shadow at the top and the table's bounce lower down.
  const aluFront = new THREE.MeshStandardMaterial({
    metalness: .5, roughness: .8, roughnessMap: brushed,
    map: canvasTexture(256, (g, s) => {
      const grad = g.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#5f5f5e');
      grad.addColorStop(.42, '#8d8d8b');
      grad.addColorStop(.62, '#c9c9c7');
      grad.addColorStop(.8, '#b5b5b3');
      grad.addColorStop(1, '#7a7a78');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    })
  });
  const shell = new THREE.MeshStandardMaterial({ color: 0xf1f1ef, metalness: .15, roughness: .34 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .3, envMapIntensity: .25 });
  const gun = new THREE.MeshStandardMaterial({ color: 0x626261, metalness: .92, roughness: .38 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e6e6, metalness: 1, roughness: .12 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x191918, roughness: .5 });

  // ---- Table ----
  const table = new THREE.Group();
  const topMap = canvasTexture(1024, (g, s) => {
    g.fillStyle = '#a8a39c';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = 140 + Math.random() * 45, a = Math.random() * .05;
      g.fillStyle = `rgba(${v},${v - 4},${v - 9},${a})`;
      const r = 6 + Math.random() * 60;
      g.beginPath(); g.arc(Math.random() * s, Math.random() * s, r, 0, 7); g.fill();
    }
  });
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE.w, TABLE.h, TABLE.d),
    [edge, edge, new THREE.MeshStandardMaterial({ map: topMap, roughness: .4, metalness: .1 }), edge, edge, edge]
  );
  top.position.y = -TABLE.h / 2;
  top.castShadow = top.receiveShadow = true;
  const topHolder = new THREE.Group();
  topHolder.add(top);
  table.add(topHolder);

  // ---- Legs: a steel frame hung off the underside, with clamp blocks and knobs. ----
  const legs = new THREE.Group();
  const knobs = [];
  const LEG_Z = .1;
  const post = (x, z) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(.046, 1.4, .046, 3, .006), gun);
    m.position.set(x, -.7 - TABLE.h - .03, z);
    m.castShadow = true;
    legs.add(m);
  };
  post(-.2, LEG_Z); post(.34, LEG_Z);
  const rail = new THREE.Mesh(new RoundedBoxGeometry(.6, .03, .05, 3, .006), gun);
  rail.position.set(.07, -.075, LEG_Z);
  rail.castShadow = true;
  legs.add(rail);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .03, 20), gun);
  cap.position.set(.34, -.045, LEG_Z);
  legs.add(cap);

  const knob = (x, big) => {
    const g = new THREE.Group();
    const block = new THREE.Mesh(new RoundedBoxGeometry(.066, .13, .066, 3, .008), gun);
    block.castShadow = true;
    const r = big ? .028 : .02;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .03, 40), gun);
    stem.rotation.x = Math.PI / 2; stem.position.z = .046;
    const face = new THREE.Mesh(new THREE.CylinderGeometry(r * .86, r, .006, 40), chrome);
    face.rotation.x = Math.PI / 2; face.position.z = .064;
    g.add(block, stem, face);
    g.position.set(x, -.27, LEG_Z);
    legs.add(g);
    knobs.push(g);
  };
  knob(-.2, false); knob(.34, true);
  table.add(legs);

  // ---- Monitor ----
  const monitor = new THREE.Group();
  monitor.position.set(MONITOR.x, 0, MONITOR.z);

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(.52, .42),
    new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, color: 0x000000,
      alphaMap: canvasTexture(256, (g, s) => {
        const grad = g.createRadialGradient(s / 2, s / 2, s * .12, s / 2, s / 2, s * .5);
        grad.addColorStop(0, '#6a6a6a');
        grad.addColorStop(1, '#000');
        g.fillStyle = grad; g.fillRect(0, 0, s, s);
      })
    })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = .0008;
  monitor.add(contact);

  const foot = new THREE.Mesh(new RoundedBoxGeometry(.27, .007, .2, 2, .002), shell);
  foot.position.y = .0045;
  foot.castShadow = foot.receiveShadow = true;
  monitor.add(foot);

  const neckGroup = new THREE.Group();
  const neck = new THREE.Mesh(new THREE.BoxGeometry(NECK.w, NECK.h, NECK.d), [alu, alu, alu, alu, aluFront, alu]);
  neck.position.y = NECK.h / 2;
  neck.castShadow = true;
  neckGroup.add(neck);
  neckGroup.position.y = .008;
  monitor.add(neckGroup);

  // Origin at the bottom edge of the panel: that edge is the hinge it unfolds from.
  const panel = new THREE.Group();
  panel.position.set(0, PANEL.bottom, PANEL.z);
  const body = new THREE.Mesh(new RoundedBoxGeometry(PANEL.w, PANEL.h, PANEL.depth, 3, .003), shell);
  body.position.y = PANEL.h / 2;
  body.castShadow = true;
  const front = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w - .001, PANEL.h - .001), glass);
  front.position.set(0, PANEL.h / 2, PANEL.depth / 2 + .0003);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(PANEL.screenW, PANEL.screenH),
    new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
  );
  screen.position.set(0, PANEL.h / 2, PANEL.depth / 2 + .0006);
  panel.add(body, front, screen);
  monitor.add(panel);
  table.add(monitor);

  scene.add(table);
  return { scene, topHolder, legs, knobs, monitor, foot, neckGroup, panel, contact };
}

// Where the middle of the screen ends up, and which way it faces, once the monitor is assembled.
export function screenRestPose() {
  const normal = new THREE.Vector3(Math.sin(MONITOR.yaw), 0, Math.cos(MONITOR.yaw));
  const z = PANEL.z + PANEL.depth / 2 + .0006;
  const center = new THREE.Vector3(
    MONITOR.x + Math.sin(MONITOR.yaw) * z,
    PANEL.bottom + PANEL.h / 2,
    MONITOR.z + Math.cos(MONITOR.yaw) * z
  );
  return { center, normal };
}
