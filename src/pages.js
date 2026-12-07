// The monitor's screen for each project: the same sparse black page as the hero, showing the
// one thing about that project worth seeing from across a room. Order matches #work in index.html.
const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';

function label(g, text, x, y, size = 30, align = 'left') {
  g.font = `500 ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'top';
  if ('letterSpacing' in g) g.letterSpacing = `${size * .08}px`;
  g.fillText(text.toUpperCase(), x, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}

function big(g, text, x, y, size, align = 'left') {
  g.font = `500 ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
}

function bar(g, x, y, w, h, solid) {
  if (solid) { g.fillRect(x, y, w, h); return; }
  g.lineWidth = 4;
  g.strokeRect(x + 2, y + 2, w - 4, h - 4);
}

const PAGES = [
  // AutoDriveSim: the real simulator, full bleed.
  (g, W, H, simImage) => {
    if (!simImage) return;
    const scale = Math.max(W / simImage.naturalWidth, H / simImage.naturalHeight);
    const w = simImage.naturalWidth * scale, h = simImage.naturalHeight * scale;
    g.drawImage(simImage, (W - w) / 2, (H - h) / 2, w, h);
  },

  // Thunderbolt HT: cost per task from docs/results/granularity_stage23.json.
  (g, W, H) => {
    const left = W * .06, full = W * .88, scale = full / 451;
    label(g, 'Thunderbolt HT', W * .04, H * .05);
    label(g, 'Cost per task, lower is better', W * .96, H * .05, 30, 'right');
    big(g, '286 ns', left, H * .4, 300);
    bar(g, left, H * .45, 286 * scale, H * .1, true);
    label(g, 'Thunderbolt', left, H * .57, 38);
    big(g, '451 ns', left, H * .79, 120);
    bar(g, left, H * .82, 451 * scale, H * .05, false);
    label(g, 'Taskflow, same run', left, H * .89, 38);
  },

  // N.O.V.A.: the four tiers of the permission gate, from its README's execution model.
  (g, W, H) => {
    const left = W * .06;
    label(g, 'N.O.V.A.', W * .04, H * .05);
    label(g, 'Every tool call, one gate', W * .96, H * .05, 30, 'right');
    const tiers = [
      ['Runs immediately', 'Bounded local reads, whitelisted app actions'],
      ['Waits for you', 'Privacy reads, destructive files, messages'],
      ['Out of reach', 'The planner cannot call these tools at all'],
      ['Blocked', 'Unrestricted shell, always']
    ];
    tiers.forEach(([name, note], i) => {
      const y = H * (.19 + i * .195);
      g.fillRect(left, y, W * .88, 3);
      big(g, name, left, y + 136, 128);
      label(g, note, left, y + 176, 32);
    });
  },

  // LUMOS RAG: results/tenant_leak_20260910T120126Z.json.
  (g, W, H) => {
    const left = W * .06, full = W * .88, scale = full / 67.6;
    label(g, 'LUMOS RAG', W * .04, H * .05);
    label(g, 'Cross-tenant leaks, 500 probes', W * .96, H * .05, 30, 'right');
    big(g, '67.6%', left, H * .4, 300);
    bar(g, left, H * .44, 67.6 * scale, H * .08, false);
    label(g, 'Search, then filter', left, H * .54, 38);
    big(g, '0.0%', left, H * .86, 300);
    g.fillRect(left, H * .89, 6, H * .05);
    label(g, 'Filter inside the search', left + 28, H * .9, 38);
  }
];

export const PAGE_COUNT = PAGES.length;

export function renderPage(i, W, H, simImage) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  PAGES[i](g, W, H, simImage);
  return canvas;
}
