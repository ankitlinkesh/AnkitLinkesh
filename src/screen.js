import * as THREE from 'three';
import gsap from 'gsap';
import { STROKE } from './logo.js';
import { renderPage } from './pages.js';

// What the monitor displays. Fractions of the screen, shared with the HTML hero for the handoff.
export const SCREEN_ASPECT = 1.6;
export const LOGO_PLACE = { x: .06, cy: .6, w: .5 };

const W = 2048, H = W / SCREEN_ASPECT;
const SCRAMBLE = 'ABCDEFGHKLNRST0123456789/';
const BLOCKS = [
  { x: .04, y: .05, lines: ['ANKIT LINKESH'] },
  { x: .36, y: .05, lines: ['PORTFOLIO', '© 2026'] },
  { x: .7, y: .05, lines: ['WORK', 'ABOUT', 'CONTACT'] }
];

const polylineLength = line => line.reduce((sum, p, i) => i ? sum + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0, 0);

export function createScreen(logo, maxAnisotropy, assets) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const state = { on: 0, text: 0, logo: 0, textFade: 1, page: -1, from: -1, wipe: 1 };
  const lengths = logo.lines.map(polylineLength);
  const pages = [];
  const pageCanvas = i => (pages[i] ||= renderPage(i, W, H, assets.simImage));
  let last = '';
  let wipeTween = null;

  // Project screens swap with the same bar of light that woke the panel in the intro.
  function drawPages() {
    if (state.from >= 0) ctx.drawImage(pageCanvas(state.from), 0, 0);
    const edge = state.wipe * H;
    ctx.drawImage(pageCanvas(state.page), 0, 0, W, edge, 0, 0, W, edge);
    if (state.wipe < 1) {
      const band = H * .12, glow = ctx.createLinearGradient(0, edge - band, 0, edge + band);
      glow.addColorStop(0, 'rgba(255,255,255,0)');
      glow.addColorStop(.5, 'rgba(255,255,255,.55)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, edge - band, W, band * 2);
    }
    texture.needsUpdate = true;
  }

  function show(i, instant = false) {
    if (state.page === i) return;
    wipeTween?.kill();
    state.from = state.page;
    state.page = i;
    state.wipe = instant ? 1 : 0;
    if (!instant) wipeTween = gsap.to(state, { wipe: 1, duration: .55, ease: 'power2.inOut' });
  }

  function draw() {
    // Wipe is compared exactly: .9996 and 1 must not round together, or the glow never clears.
    const key = `${state.on.toFixed(3)}|${state.text.toFixed(3)}|${state.logo.toFixed(3)}|${state.textFade.toFixed(3)}|${state.page}|${state.from}|${state.wipe}`;
    if (key === last) return;
    last = key;

    if (state.page >= 0) { drawPages(); return; }

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Backlight: one soft bar of light rolls down the panel as it wakes.
    if (state.on > 0 && state.on < 1) {
      const y = state.on * H * 1.3 - H * .15, band = H * .32;
      const glow = ctx.createLinearGradient(0, y - band, 0, y + band);
      glow.addColorStop(0, 'rgba(255,255,255,0)');
      glow.addColorStop(.5, `rgba(255,255,255,${.3 * Math.sin(state.on * Math.PI)})`);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, y - band, W, band * 2);
    }

    if (state.text > 0 && state.textFade > 0) {
      ctx.fillStyle = '#fff';
      ctx.globalAlpha = state.textFade;
      ctx.font = '500 30px "Barlow Condensed", "Arial Narrow", sans-serif';
      ctx.textBaseline = 'top';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px';
      BLOCKS.forEach((block, b) => {
        const local = Math.min(1, Math.max(0, state.text * 1.5 - b * .25));
        block.lines.forEach((line, l) => {
          const shown = Math.floor(local * (line.length + 2));
          let out = line.slice(0, shown);
          // The next two characters flicker before they settle.
          for (let i = shown; i < Math.min(shown + 2, line.length) && local > 0; i++) {
            out += SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
          }
          ctx.fillText(out, block.x * W, block.y * H + l * 36);
        });
      });
      ctx.globalAlpha = 1;
    }

    if (state.logo > 0) {
      const scale = LOGO_PLACE.w * W / logo.width;
      const ox = LOGO_PLACE.x * W, oy = LOGO_PLACE.cy * H - logo.height * scale / 2;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = STROKE;
      ctx.lineJoin = 'miter';
      ctx.miterLimit = 8;
      const n = logo.lines.length;
      logo.lines.forEach((line, i) => {
        // Each stroke cuts in along its length, one after another across the name.
        const reveal = Math.min(1, (state.logo - i / n * .6) / .4);
        if (reveal <= 0) return;
        ctx.setLineDash(reveal >= 1 ? [] : [lengths[i] * reveal, lengths[i]]);
        ctx.beginPath();
        line.forEach(([x, y], p) => (p ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      });
      ctx.restore();
    }
    texture.needsUpdate = true;
  }

  draw();
  return { texture, state, draw, show };
}
