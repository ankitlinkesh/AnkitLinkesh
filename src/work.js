import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const narrow = () => innerWidth <= 900 || innerWidth <= innerHeight;

// One viewpoint per project, so each screen gets its own look at the same desk.
const SHOTS = [
  { az: -.55, dist: 2.25, y: .17, ty: .22 },
  { az: .42, dist: 1.85, y: .32, ty: .3 },
  { az: -.12, dist: 1.6, y: .26, ty: .33 },
  { az: .82, dist: 2.1, y: .1, ty: .26 }
];

export function setupWork(stage) {
  const { camera, cam, screen, fx } = stage;
  const projects = gsap.utils.toArray('.project');

  // Far enough back on portrait screens that the whole panel fits across the width.
  const shot = ({ az, dist, y, ty }) => {
    const fit = Math.max(dist, .95 / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
    return { x: Math.sin(az) * fit, y, z: Math.cos(az) * fit, tx: 0, ty, tz: 0 };
  };

  stage.setAssembled();
  fx.parallax = 1;
  screen.show(0, true);
  Object.assign(cam, shot(SHOTS[0]));

  // Slide the picture: right of the text on wide screens, above it on narrow ones.
  stage.setOffset(() => (narrow() ? [0, innerHeight * .24] : [-innerWidth * .2, 0]));

  ScrollTrigger.create({
    trigger: '#work', start: 'top bottom', end: 'bottom top',
    onToggle: self => stage.setActive(self.isActive)
  });
  stage.setActive(ScrollTrigger.isInViewport(document.getElementById('work')));

  projects.forEach((project, i) => ScrollTrigger.create({
    trigger: project, start: 'top 55%', end: 'bottom 55%',
    onToggle: self => { if (self.isActive) screen.show(i); }
  }));

  const path = gsap.timeline({
    scrollTrigger: {
      trigger: projects[0], start: 'center center',
      endTrigger: projects[projects.length - 1], end: 'center center',
      scrub: .7, invalidateOnRefresh: true
    }
  });
  SHOTS.slice(1).forEach(s => path.to(cam, { ...shot(s), duration: 1, ease: 'sine.inOut' }));
  stage.onResize(() => ScrollTrigger.refresh());
}
