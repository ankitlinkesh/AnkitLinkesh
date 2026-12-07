// A custom heavy, chamfered logotype drawn from thick centre lines, so the 3D screen and the
// HTML site render exactly the same shape. Letter height is 1.
export const STROKE = .26;

const L = .13, R = .87, T = .13, B = .87;

const GLYPHS = {
  A: { w: 1, lines: [[[L, 1], [L, .4], [.4, T], [R, T], [R, 1]], [[L, .63], [R, .63]]] },
  E: { w: 1, lines: [[[1, T], [.36, T], [L, .34], [L, .66], [.36, B], [1, B]], [[L, .5], [.9, .5]]] },
  H: { w: 1, lines: [[[L, 0], [L, 1]], [[R, 0], [R, 1]], [[L, .5], [R, .5]]] },
  I: { w: .26, lines: [[[L, 0], [L, 1]]] },
  K: { w: 1, lines: [[[L, 0], [L, 1]], [[R, 0], [R, .24], [.62, .5], [L, .5]], [[.62, .5], [R, .76], [R, 1]]] },
  L: { w: 1, lines: [[[L, 0], [L, B], [1, B]]] },
  N: { w: 1, lines: [[[L, 1], [L, T], [.6, T], [R, .4], [R, 1]]] },
  S: { w: 1, lines: [[[1, T], [.32, T], [L, .3], [L, .38], [.26, .5], [.74, .5], [R, .62], [R, .7], [.68, B], [0, B]]] },
  T: { w: 1, lines: [[[0, T], [1, T]], [[.5, T], [.5, 1]]] }
};

const LETTER_GAP = .1, ROW_GAP = .16;

export function buildLogo(rows) {
  const lines = [];
  let width = 0;
  rows.forEach((row, r) => {
    const top = r * (1 + ROW_GAP);
    let x = 0;
    for (const ch of row) {
      const glyph = GLYPHS[ch];
      for (const line of glyph.lines) lines.push(line.map(([px, py]) => [x + px, top + py]));
      x += glyph.w + LETTER_GAP;
    }
    width = Math.max(width, x - LETTER_GAP);
  });
  return { lines, width, height: rows.length + (rows.length - 1) * ROW_GAP };
}

export function logoSvg(logo) {
  const paths = logo.lines
    .map(line => `<polyline points="${line.map(p => p.join(',')).join(' ')}"/>`)
    .join('');
  return `<svg viewBox="0 0 ${logo.width} ${logo.height}" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linejoin="miter" stroke-miterlimit="8">${paths}</svg>`;
}
