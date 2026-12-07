import * as THREE from 'three';
import gsap from 'gsap';
import { screenRestPose, PANEL } from './scene.js';

const LINE_MIN_SECONDS = 1.3;
const expoInOut = gsap.parseEase('expo.inOut');

// The loading line, the assembly, the name on the screen, and the push through the glass.
// `assets.progress` is real: the line can't finish before the site's assets have arrived.
export function runIntro(stage, { assets, counter, skipBtn, onHandoff }) {
  const { camera, parts, screen, cam, fx, TABLE } = stage;
  const { topHolder, legs, knobs, monitor, foot, neckGroup, panel, contact } = parts;

  const frame = () => Math.max(1, 1.25 / camera.aspect);
  const orbit = (az, dist, y) => ({ x: Math.sin(az) * dist * frame(), y, z: Math.cos(az) * dist * frame() });
  const LINE = { ...orbit(0, 3.3, 0), tx: 0, ty: .2, tz: 0 };
  const OPEN = { ...orbit(-.3, 2.8, .45), tx: 0, ty: .1, tz: 0 };
  const HERO = { ...orbit(-.55, 1.95, .17), tx: 0, ty: .2, tz: 0 };

  // Straight on to the screen, at the distance where its width exactly fills the viewport.
  function pushIn() {
    const { center, normal } = screenRestPose();
    const d = (PANEL.screenW / 2) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    const p = center.clone().addScaledVector(normal, d);
    return { x: p.x, y: p.y, z: p.z, tx: center.x, ty: center.y, tz: center.z };
  }

  Object.assign(cam, LINE);

  // Starting pose: nothing but a hairline where the table's front edge will be.
  topHolder.scale.set(.0001, .15, 1);
  topHolder.position.x = -TABLE.w / 2;
  legs.scale.y = .0001; legs.visible = false;
  knobs.forEach(k => k.scale.setScalar(.0001));
  monitor.visible = false;
  foot.scale.set(.0001, 1, .0001);
  contact.scale.setScalar(.0001);
  neckGroup.scale.y = .0001;
  panel.scale.set(.0001, 1, 1);
  panel.rotation.x = -Math.PI / 2;
  panel.position.y = .05;
  panel.visible = false;
  monitor.rotation.y = 0;

  const line = { k: 0 };
  const tip = new THREE.Vector3();
  function syncLine() {
    topHolder.scale.x = Math.max(.0001, line.k);
    topHolder.position.x = -TABLE.w / 2 + TABLE.w / 2 * line.k;
    counter.textContent = String(Math.round(line.k * 100)).padStart(3, '0');
    tip.set(-TABLE.w / 2 + TABLE.w * line.k, 0, TABLE.d / 2).project(camera);
    const x = (tip.x + 1) / 2 * innerWidth, y = (1 - tip.y) / 2 * innerHeight;
    counter.style.transform = `translate(${Math.min(x + 10, innerWidth - 40)}px, ${y - 24}px)`;
  }

  const tl = gsap.timeline({ paused: true, onComplete: () => handoff(false) });

  // 1. The camera lifts, the line opens into a table, and the steel drops out beneath it.
  tl.addLabel('table', 0)
    .to(topHolder.scale, { y: 1, duration: .55, ease: 'expo.out' }, 'table')
    .to(cam, { ...OPEN, duration: 1.15, ease: 'power3.inOut' }, 'table')
    .set(legs, { visible: true }, 'table+=.05')
    .set(monitor, { visible: true }, 'table+=.05')
    .to(legs.scale, { y: 1, duration: .75, ease: 'expo.out' }, 'table+=.1');
  knobs.forEach((k, i) => tl.to(k.scale, { x: 1, y: 1, z: 1, duration: .45, ease: 'back.out(2)' }, `table+=${.5 + i * .08}`));

  // 2. The monitor is built up: foot, panel lying flat, then it rises and unfolds.
  tl.addLabel('monitor', .75)
    .to(foot.scale, { x: 1, z: 1, duration: .4, ease: 'expo.out' }, 'monitor')
    .to(contact.scale, { x: 1, y: 1, z: 1, duration: .4, ease: 'expo.out' }, 'monitor')
    .set(panel, { visible: true }, 'monitor+=.12')
    .to(panel.scale, { x: 1, duration: .5, ease: 'expo.out' }, 'monitor+=.12')
    .to(fx, { rise: 1, duration: 1, ease: 'expo.inOut', onUpdate: stage.syncPanel }, 'monitor+=.35')
    .to(fx, { unfold: 1, duration: 1.05, ease: 'back.inOut(1.1)', onUpdate: stage.syncPanel }, 'monitor+=.35')
    .to(cam, { ...HERO, duration: 1.5, ease: 'power2.inOut' }, 'monitor')
    .to(fx, { parallax: 1, duration: .8, ease: 'power1.out' }, 'monitor+=1');

  // 3. The screen wakes and writes the name. This pose is the reference shot.
  tl.addLabel('screen', 2.1)
    .to(screen.state, { on: 1, duration: .6, ease: 'power1.inOut' }, 'screen')
    .to(screen.state, { text: 1, duration: .55, ease: 'none' }, 'screen+=.15')
    .to(screen.state, { logo: 1, duration: .85, ease: 'power2.inOut' }, 'screen+=.25')
    .to(cam, { x: `+=${.035 * frame()}`, duration: 1.9, ease: 'sine.inOut' }, 'screen');

  // 4. Hold on it, then push through the glass until the screen is the page.
  tl.addLabel('push', 4)
    .to(fx, { parallax: 0, duration: .5, ease: 'power1.in' }, 'push')
    .to(skipBtn, { autoAlpha: 0, duration: .3 }, 'push+=.5')
    .to(screen.state, { textFade: 0, duration: .4, ease: 'power1.in' }, 'push+=.1')
    .to(cam, { ...pushIn(), duration: 1.4, ease: 'expo.inOut' }, 'push');

  // The line waits on whichever is slower: its own minimum draw time or the real downloads.
  let lineStart = 0;
  function lineTick(time) {
    if (!lineStart) { lineStart = time; gsap.set(counter, { opacity: 1 }); }
    const k = Math.min(expoInOut(Math.min((time - lineStart) / LINE_MIN_SECONDS, 1)), assets.progress);
    line.k = Math.max(line.k, k);
    syncLine();
    if (line.k >= .92) gsap.to(counter, { opacity: 0, duration: .2, overwrite: true });
    if (line.k >= .999) {
      gsap.ticker.remove(lineTick);
      line.k = 1;
      syncLine();
      tl.play();
    }
  }
  gsap.ticker.add(lineTick);

  let handedOff = false;
  function handoff(skipped) {
    if (handedOff) return;
    handedOff = true;
    gsap.ticker.remove(lineTick);
    tl.kill();
    removeEventListener('keydown', onKey);
    onHandoff(skipped);
  }
  const onKey = e => { if (e.key === 'Escape') handoff(true); };
  addEventListener('keydown', onKey);
  skipBtn.addEventListener('click', () => handoff(true));

  if (import.meta.env.DEV) {
    window.__intro = { tl, stage };
    const seek = new URLSearchParams(location.search).get('seek');
    if (seek !== null) {
      gsap.ticker.remove(lineTick);
      line.k = 1;
      syncLine();
      tl.pause(+seek);
      stage.syncPanel();
    }
  }
}
