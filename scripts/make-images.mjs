// Generate public/og-image.png (1200x630) and public/images/meowdoku-board.png
// (solved Level 1 board) from SVG with sharp. Uses the real Level 1 data,
// the site palette, and the same cat artwork as the game board.
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';

const levels = JSON.parse(readFileSync(new URL('../src/data/levels.json', import.meta.url), 'utf8'));
const L = levels[0];
const PALETTE = ['#a9d6ff', '#b9e7c0', '#ffd3e2', '#bfeef2', '#ffedb0', '#e3ccff', '#ffdcb3', '#ffc2dd', '#b8ead9', '#e6f5b8'];

// Cat face inner artwork (same paths as the in-game CAT svg, viewBox 0 0 100 100).
const CAT_INNER = `
<path d="M24 40 L17 13 L43 23 Z" fill="#f3e2c8" stroke="#d9bf9c" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M76 40 L83 13 L57 23 Z" fill="#f3e2c8" stroke="#d9bf9c" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M25 35 L21.5 19 L37 25 Z" fill="#f6a8c1"/>
<path d="M75 35 L78.5 19 L63 25 Z" fill="#f6a8c1"/>
<ellipse cx="50" cy="59" rx="35" ry="31" fill="#f9efdb" stroke="#d9bf9c" stroke-width="2.5"/>
<path d="M38 33 v7 M50 31 v8 M62 33 v7" stroke="#d9bf9c" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="36" cy="57" rx="5.5" ry="8" fill="#33302e"/><ellipse cx="64" cy="57" rx="5.5" ry="8" fill="#33302e"/>
<circle cx="38" cy="53.5" r="2" fill="#fff"/><circle cx="66" cy="53.5" r="2" fill="#fff"/>
<path d="M45 68 Q50 65 55 68 Q52.5 73 50 73 Q47.5 73 45 68 Z" fill="#f28bb4"/>
<path d="M50 73 q-1.5 4.5 -6 3.5 M50 73 q1.5 4.5 6 3.5" stroke="#b08968" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M6 60 L24 63 M8 72 L25 69 M94 60 L76 63 M92 72 L75 69" stroke="#cbb493" stroke-width="2.2" stroke-linecap="round"/>
<ellipse cx="25" cy="70" rx="5" ry="3.4" fill="#ffd3e2" opacity=".8"/><ellipse cx="75" cy="70" rx="5" ry="3.4" fill="#ffd3e2" opacity=".8"/>`;

function boardGroup(size, originX, originY, boardPx, gap) {
  const n = L.size;
  const tile = (boardPx - gap * (n - 1)) / n;
  const sol = new Set(L.solution.map(([r, c]) => r + ',' + c));
  let out = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const x = originX + c * (tile + gap), y = originY + r * (tile + gap);
    out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tile.toFixed(1)}" height="${tile.toFixed(1)}" rx="${Math.max(6, tile * 0.09).toFixed(1)}" fill="${PALETTE[L.regions[r][c] % PALETTE.length]}"/>`;
    if (sol.has(r + ',' + c)) {
      const s = (tile * 0.92) / 100, cx = x + tile * 0.04, cy = y + tile * 0.04;
      out += `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${s.toFixed(3)})">${CAT_INNER}</g>`;
    }
  }
  return out;
}

// --- Solved board image (800x800, white card like the site) ---
const boardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<rect width="800" height="800" fill="#f7e8da"/>
<rect x="70" y="70" width="660" height="660" rx="36" fill="#ffffff"/>
${boardGroup(L.size, 110, 110, 580, 9)}
</svg>`;

// --- OG image (1200x630) ---
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#f7e8da"/>
<rect x="56" y="80" width="500" height="500" rx="32" fill="#ffffff"/>
${boardGroup(L.size, 86, 110, 440, 8)}
<g transform="translate(640 92) scale(2.6)">${CAT_INNER}</g>
<text x="608" y="430" font-family="Nunito, Arial, Helvetica, sans-serif" font-size="92" font-weight="900" fill="#33302e">Meowdoku</text>
<text x="612" y="490" font-family="Nunito, Arial, Helvetica, sans-serif" font-size="36" font-weight="700" fill="#5f5342">The cat logic puzzle</text>
<text x="612" y="540" font-family="Nunito, Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="#5f5342">One cat per row, column &amp; color region.</text>
</svg>`;

mkdirSync(new URL('../public/images', import.meta.url), { recursive: true });
await sharp(Buffer.from(boardSvg)).png().toFile(new URL('../public/images/meowdoku-board.png', import.meta.url).pathname);
await sharp(Buffer.from(ogSvg)).png().toFile(new URL('../public/og-image.png', import.meta.url).pathname);
console.log('wrote public/images/meowdoku-board.png and public/og-image.png');
