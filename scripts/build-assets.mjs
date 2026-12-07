// Regenerates public/: the project screenshot, the favicon and the social preview image.
// Run with: node scripts/build-assets.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildLogo, logoSvg, STROKE } from '../src/logo.js';

const out = fileURLToPath(new URL('../public/', import.meta.url));
await mkdir(join(out, 'work'), { recursive: true });

const simSource = join(homedir(), 'projects', 'Openworld-Autonomous-Driving-Sim', 'docs', 'img', 'hero.png');
await sharp(simSource).webp({ quality: 84 }).toFile(join(out, 'work', 'autodrivesim.webp'));

const mark = buildLogo(['A']);
const markLines = mark.lines.map(line => `<polyline points="${line.map(p => p.join(',')).join(' ')}"/>`).join('');
await writeFile(join(out, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-.3 -.3 1.6 1.6"><rect x="-.3" y="-.3" width="1.6" height="1.6" fill="#000"/><g fill="none" stroke="#fff" stroke-width="${STROKE}" stroke-linejoin="miter">${markLines}</g></svg>\n`);

const logo = buildLogo(['ANKIT', 'LINKESH']);
const width = 760, height = width * logo.height / logo.width;
const inner = logoSvg(logo).replace('<svg ', `<svg x="90" y="${(630 - height) / 2}" width="${width}" height="${height}" color="#fff" `);
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#000"/>${inner}</svg>`;
await sharp(Buffer.from(og)).png().toFile(join(out, 'og.png'));

console.log('public/ regenerated');
