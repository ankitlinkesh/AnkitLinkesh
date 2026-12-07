import * as THREE from 'three';
import gsap from 'gsap';
import { createScreen } from './screen.js';
import { buildScene, PANEL, MONITOR, NECK, TABLE } from './scene.js';

const WORK_DESK_LEFT = -.5;

// The one 3D studio, used by both the intro and the work section.
export function createStage(canvas, logo, assets) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const screen = createScreen(logo, renderer.capabilities.getMaxAnisotropy(), assets);
  const parts = buildScene(renderer, screen.texture);
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .01, 40);

  const cam = { x: 0, y: 0, z: 3, tx: 0, ty: .2, tz: 0 };
  const fx = { parallax: 0, unfold: 0, rise: 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let offset = () => [0, 0];
  let active = false;

  function applyOffset() {
    const [ox, oy] = offset();
    if (ox || oy) camera.setViewOffset(innerWidth, innerHeight, ox, oy, innerWidth, innerHeight);
    else camera.clearViewOffset();
  }

  function draw() {
    if (!active) return;
    const px = pointer.x * fx.parallax, py = pointer.y * fx.parallax;
    pointer.x += (pointer.tx - pointer.x) * .06;
    pointer.y += (pointer.ty - pointer.y) * .06;
    camera.position.set(cam.x + px * .1, cam.y + py * .04, cam.z);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    screen.draw();
    renderer.render(scene, camera);
  }
  const { scene } = parts;

  function syncPanel() {
    const { panel, neckGroup, monitor } = parts;
    panel.position.y = THREE.MathUtils.lerp(.05, PANEL.bottom, fx.rise);
    // The neck stays at hinge height until the panel is upright, so it can't poke through.
    const extend = THREE.MathUtils.smoothstep(fx.unfold, .75, 1);
    neckGroup.scale.y = Math.max(.0001, THREE.MathUtils.lerp(panel.position.y / NECK.h, 1, extend));
    panel.rotation.x = -Math.PI / 2 * (1 - fx.unfold);
    monitor.rotation.y = MONITOR.yaw * fx.unfold;
  }

  // Everything assembled and in place, for arriving at the work section without the intro.
  function setAssembled() {
    const { topHolder, legs, knobs, monitor, foot, contact, panel } = parts;
    gsap.killTweensOf([topHolder.scale, legs.scale, foot.scale, contact.scale, panel.scale, ...knobs.map(k => k.scale), fx]);
    // A shorter desk here, ending before the text column instead of running through it.
    const left = WORK_DESK_LEFT, right = TABLE.w / 2;
    topHolder.scale.set((right - left) / TABLE.w, 1, 1);
    topHolder.position.x = (left + right) / 2;
    legs.scale.y = 1; legs.visible = true;
    knobs.forEach(k => k.scale.setScalar(1));
    monitor.visible = true;
    foot.scale.set(1, 1, 1);
    contact.scale.setScalar(1);
    panel.scale.set(1, 1, 1);
    panel.visible = true;
    fx.rise = 1; fx.unfold = 1;
    syncPanel();
  }

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.tx = e.clientX / innerWidth * 2 - 1;
    pointer.ty = -(e.clientY / innerHeight * 2 - 1);
  });

  const resizeListeners = [];
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    applyOffset();
    resizeListeners.forEach(fn => fn());
  });

  gsap.ticker.add(draw);

  return {
    renderer, scene, camera, parts, screen, cam, fx,
    syncPanel, setAssembled, draw,
    onResize: fn => resizeListeners.push(fn),
    setOffset(fn) { offset = fn; applyOffset(); },
    setActive(on) {
      active = on;
      canvas.style.visibility = on ? 'visible' : 'hidden';
    },
    TABLE
  };
}
