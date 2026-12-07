import '@fontsource/barlow/400.css';
import '@fontsource/barlow-condensed/500.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { buildLogo, logoSvg } from './logo.js';
import { LOGO_PLACE, SCREEN_ASPECT } from './screen.js';
import { renderPage, PAGE_COUNT } from './pages.js';
import { createStage } from './stage.js';
import { runIntro } from './intro.js';
import { setupWork } from './work.js';

gsap.registerPlugin(ScrollTrigger);
// Stay on the wall clock: a slow machine gets a choppier intro, never a longer one.
gsap.ticker.lagSmoothing(0);
history.scrollRestoration = 'manual';

const SEEN_KEY = 'intro-seen';
const SIM_IMAGE = `${import.meta.env.BASE_URL}work/autodrivesim.webp`;
const ASSET_TIMEOUT_MS = 8000;

const $ = id => document.getElementById(id);
const canvas = $('stage'), site = $('site'), hero = $('hero'), logoEl = $('logo'), counter = $('counter'), skipBtn = $('skip'), statusEl = $('status');

const logo = buildLogo(['ANKIT', 'LINKESH']);
logoEl.setAttribute('aria-label', 'Ankit Linkesh');
logoEl.innerHTML = logoSvg(logo);
$('footer-logo').innerHTML = logoSvg(logo);

const storage = {
  get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, value); } catch { /* private window: replay the intro next time */ } },
  remove(key) { try { sessionStorage.removeItem(key); } catch { /* nothing stored */ } }
};

// The hero name sits exactly where the monitor showed it, so the cut to HTML is invisible.
function placeLogo() {
  const vw = innerWidth, screenH = vw / SCREEN_ASPECT, w = LOGO_PLACE.w * vw, h = w * logo.height / logo.width;
  const rect = { x: LOGO_PLACE.x * vw, y: innerHeight / 2 - screenH / 2 + LOGO_PLACE.cy * screenH - h / 2, w };
  site.style.setProperty('--logo-x', `${rect.x}px`);
  site.style.setProperty('--logo-y', `${rect.y}px`);
  site.style.setProperty('--logo-w', `${rect.w}px`);
  return rect;
}
placeLogo();
addEventListener('resize', placeLogo);

$('replay').addEventListener('click', () => {
  storage.remove(SEEN_KEY);
  location.href = location.pathname;
});

function hasWebGL() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

// Real progress for the intro's loading line: the fonts, then the images the first screen shows.
function loadAssets() {
  const assets = { progress: 0, simImage: null, ready: null };
  const jobs = [
    Promise.all([
      document.fonts.load('500 30px "Barlow Condensed"'),
      document.fonts.load('400 18px "Barlow"')
    ]),
    new Promise(resolve => {
      const image = new Image();
      image.onload = () => { assets.simImage = image; resolve(); };
      image.onerror = resolve;
      image.src = SIM_IMAGE;
    })
  ];
  let done = 0;
  const allDone = Promise.all(jobs.map(job => job.catch(() => {}).then(() => {
    done++;
    assets.progress = Math.max(assets.progress, done / jobs.length);
  })));
  // A stalled download must not trap anyone behind the intro.
  const timeout = new Promise(resolve => setTimeout(resolve, ASSET_TIMEOUT_MS));
  assets.ready = Promise.race([allDone, timeout]).then(() => { assets.progress = 1; });
  return assets;
}

let lenis = null;
function startScrolling(motion) {
  document.body.classList.add('is-site');
  if (motion) {
    lenis = new Lenis();
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
  }
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else target.scrollIntoView();
    target.focus({ preventScroll: true });
  }));
}

function setupScrollMotion() {
  gsap.to('#logo', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.meta-scroll', { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '12% top', scrub: true } });

  // The statement lights up word by word as it crosses the screen.
  const statement = document.querySelector('.statement');
  statement.innerHTML = statement.textContent.split(' ').map(word => `<span>${word}</span>`).join(' ');
  gsap.fromTo('.statement span', { opacity: .14 }, {
    opacity: 1, stagger: .05, ease: 'none',
    scrollTrigger: { trigger: statement, start: 'top 82%', end: 'bottom 45%', scrub: true }
  });

  gsap.utils.toArray('.project h2').forEach(title => gsap.fromTo(title,
    { clipPath: 'inset(0 100% -10% 0)' },
    { clipPath: 'inset(0 0% -10% 0)', duration: .9, ease: 'expo.out', scrollTrigger: { trigger: title, start: 'top 80%' } }));

  gsap.utils.toArray('.facts > div').forEach(fact => gsap.fromTo(fact,
    { borderTopColor: 'rgba(28,28,27,0)' },
    { borderTopColor: 'rgba(28,28,27,.28)', duration: .6, scrollTrigger: { trigger: fact, start: 'top 88%' } }));

  gsap.utils.toArray('.also li').forEach((row, i) => gsap.fromTo(row,
    { '--rule': 0 },
    { '--rule': 1, duration: 1, delay: i * .05, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 90%' } }));

  // The name is cut one last time at the bottom of the page, by the scroll itself.
  const strokes = gsap.utils.toArray('#footer-logo polyline');
  strokes.forEach(stroke => {
    stroke.setAttribute('pathLength', '1');
    stroke.style.strokeDasharray = '1';
  });
  gsap.fromTo(strokes, { strokeDashoffset: 1 }, {
    strokeDashoffset: 0, stagger: .06, ease: 'none',
    scrollTrigger: { trigger: '#footer-logo', start: 'top 95%', end: 'bottom bottom', scrub: .5 }
  });
}

function showStaticVisuals(simImage) {
  document.documentElement.classList.add('no-stage');
  document.querySelectorAll('.project').forEach((project, i) => {
    if (i >= PAGE_COUNT) return;
    const page = renderPage(i, 1600, 1000, simImage);
    page.setAttribute('role', 'img');
    page.setAttribute('aria-label', project.dataset.visual);
    project.querySelector('.project-visual').append(page);
  });
}

function showSiteWithoutIntro() {
  skipBtn.remove(); counter.remove();
  statusEl.textContent = 'Loaded';
  site.style.visibility = 'visible';
  gsap.set('.meta', { opacity: 1 });
}

function jumpToHash() {
  const target = location.hash && document.querySelector(location.hash);
  if (target) target.scrollIntoView();
}

const whenIdle = fn => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 800 }) : setTimeout(fn, 300));

async function start() {
  const params = new URLSearchParams(location.search);
  const devStatic = import.meta.env.DEV && params.has('static');
  const devIntro = import.meta.env.DEV && params.has('seek');
  const assets = loadAssets();

  // Reduced motion or no WebGL: the whole site, no 3D, no scroll effects.
  if (devStatic || matchMedia('(prefers-reduced-motion: reduce)').matches || !hasWebGL()) {
    canvas.remove();
    await assets.ready;
    showStaticVisuals(assets.simImage);
    showSiteWithoutIntro();
    hero.style.background = '#000';
    startScrolling(false);
    jumpToHash();
    return;
  }

  // A deep link or a second visit this session goes straight to the page.
  if (!devIntro && (location.hash || storage.get(SEEN_KEY))) {
    showSiteWithoutIntro();
    startScrolling(true);
    setupScrollMotion();
    jumpToHash();
    await assets.ready;
    whenIdle(() => {
      const stage = createStage(canvas, logo, assets);
      setupWork(stage);
      ScrollTrigger.refresh();
    });
    return;
  }

  scrollTo(0, 0);
  const stage = createStage(canvas, logo, assets);
  stage.setActive(true);
  stage.renderer.compile(stage.scene, stage.camera);

  gsap.set(hero, { backgroundColor: 'rgba(0,0,0,0)' });
  runIntro(stage, {
    assets, counter, skipBtn,
    onHandoff(skipped) {
      statusEl.textContent = 'Loaded';
      skipBtn.remove(); counter.remove();
      storage.set(SEEN_KEY, '1');

      const matched = placeLogo();
      site.style.visibility = 'visible';

      // On wide screens the two rects are identical. On phones the name then grows to fill the width.
      const final = logoEl.getBoundingClientRect();
      gsap.fromTo(logoEl,
        { x: matched.x - final.left, y: matched.y - final.top, scale: matched.w / final.width, opacity: skipped ? 0 : 1 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: .8, ease: 'expo.out', clearProps: 'x,y,scale' });

      gsap.to('.meta', { opacity: 1, duration: .5, stagger: .07, delay: .25, ease: 'power1.out' });

      gsap.to(hero, {
        backgroundColor: 'rgba(0,0,0,1)', duration: skipped ? .3 : .25, ease: 'none',
        onComplete: () => {
          stage.setActive(false);
          startScrolling(true);
          site.focus({ preventScroll: true });
          // Everything below the hero is laid out now that scrolling is unlocked.
          gsap.delayedCall(.85, async () => {
            setupScrollMotion();
            await assets.ready; // Skipping can get here before the screenshots have arrived.
            setupWork(stage);
            ScrollTrigger.refresh();
          });
        }
      });
    }
  });
  if (import.meta.env.DEV) window.__stage = stage;
}

start();
