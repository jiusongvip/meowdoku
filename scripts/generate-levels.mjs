// Meowdoku puzzle generator: unique-solution Queens / 1-Star-Battle puzzles.
// Rules: exactly 1 cat per row, column and colored region; no two cats touch (incl. diagonal).
// Method: pick a valid placement -> grow contiguous regions -> repair loop:
// find an alternate solution, reassign one of its cat cells to a neighbouring
// region that already holds another alternate cat (killing that solution),
// keeping regions contiguous and the seed solution valid. Retry until unique.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 1. Valid placement: permutation (1 per row/col), no diagonal adjacency between consecutive rows.
function pickPlacement(n, tries = 5000) {
  for (let t = 0; t < tries; t++) {
    const perm = shuffle(Array.from({ length: n }, (_, i) => i));
    let ok = true;
    for (let r = 0; r < n - 1; r++) if (Math.abs(perm[r] - perm[r + 1]) <= 1) { ok = false; break; }
    if (ok) return perm; // perm[row] = col
  }
  return null;
}

// 2. Grow N contiguous colored regions from the cat cells by randomized neighbor expansion.
function growRegions(n, perm) {
  const regions = Array.from({ length: n }, () => Array(n).fill(-1));
  const cells = Array.from({ length: n }, () => []);
  for (let r = 0; r < n; r++) { regions[r][perm[r]] = r; cells[r].push([r, perm[r]]); }
  let remaining = n * n - n;
  let guard = 0;
  while (remaining > 0 && guard++ < 20000) {
    const id = Math.floor(Math.random() * n);
    const frontier = [];
    for (const [r, c] of cells[id]) {
      for (const [dr, dc] of DIRS) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && regions[nr][nc] === -1) frontier.push([nr, nc]);
      }
    }
    if (!frontier.length) continue;
    const [fr, fc] = frontier[Math.floor(Math.random() * frontier.length)];
    regions[fr][fc] = id; cells[id].push([fr, fc]); remaining--;
  }
  return remaining === 0 ? regions : null;
}

// Backtracking solver: returns up to `cap` solutions (each a perm array, perm[row]=col).
function findSolutions(n, regions, cap = 2) {
  const sols = [];
  const colUsed = new Array(n).fill(false);
  const regUsed = new Array(n).fill(false);
  const placed = new Array(n).fill(-1);
  (function bt(row) {
    if (sols.length >= cap) return;
    if (row === n) { sols.push([...placed]); return; }
    for (let c = 0; c < n; c++) {
      if (colUsed[c] || regUsed[regions[row][c]]) continue;
      if (row > 0 && Math.abs(placed[row - 1] - c) <= 1) continue; // no-touch: adjacent rows suffice
      colUsed[c] = true; regUsed[regions[row][c]] = true; placed[row] = c;
      bt(row + 1);
      colUsed[c] = false; regUsed[regions[row][c]] = false; placed[row] = -1;
      if (sols.length >= cap) return;
    }
  })(0);
  return sols;
}

function countSolutions(n, regions, cap = 2) { return findSolutions(n, regions, cap).length; }

// Is region `id` still contiguous if cell `skip` is removed?
function regionConnected(n, regions, id, skip) {
  let total = 0, start = null;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (regions[r][c] === id && !(skip[0] === r && skip[1] === c)) { total++; if (!start) start = [r, c]; }
  }
  if (total === 0) return false;
  const seen = new Set([start.join(',')]);
  const q = [start];
  while (q.length) {
    const [r, c] = q.pop();
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      if (regions[nr][nc] !== id || (skip[0] === nr && skip[1] === nc)) continue;
      const k = nr + ',' + nc;
      if (!seen.has(k)) { seen.add(k); q.push([nr, nc]); }
    }
  }
  return seen.size === total;
}

// 3. Repair loop: eliminate alternate solutions one at a time.
function repair(n, regions, seed) {
  const seedCats = new Set(seed.map((c, r) => r + ',' + c));
  for (let iter = 0; iter < 300; iter++) {
    const sols = findSolutions(n, regions, 2);
    if (sols.length <= 1) return true;
    const alt = sols.find((s) => s.some((c, r) => c !== seed[r])) || sols[0];
    const altCats = new Set(alt.map((c, r) => r + ',' + c));
    let moved = false;
    const cands = shuffle(alt.map((c, r) => [r, c]).filter(([r, c]) => !seedCats.has(r + ',' + c)));
    for (const [r, c] of cands) {
      const old = regions[r][c];
      const neigh = new Set();
      for (const [dr, dc] of DIRS) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && regions[nr][nc] !== old) neigh.add(regions[nr][nc]);
      }
      for (const nid of neigh) {
        let hasAltCat = false;
        for (let rr = 0; rr < n && !hasAltCat; rr++) for (let cc = 0; cc < n; cc++) {
          if (regions[rr][cc] === nid && altCats.has(rr + ',' + cc) && !(rr === r && cc === c)) { hasAltCat = true; break; }
        }
        if (!hasAltCat) continue;
        if (!regionConnected(n, regions, old, [r, c])) continue;
        regions[r][c] = nid; moved = true; break;
      }
      if (moved) break;
    }
    if (!moved) return false;
  }
  return countSolutions(n, regions, 2) === 1;
}

function generateLevel(n, maxAttempts = 5000) {
  for (let a = 0; a < maxAttempts; a++) {
    const perm = pickPlacement(n);
    if (!perm) continue;
    const regions = growRegions(n, perm);
    if (!regions) continue;
    if (repair(n, regions, perm)) return { regions, solution: perm.map((c, r) => [r, c]) };
  }
  throw new Error(`Failed to generate unique ${n}x${n} puzzle after ${maxAttempts} attempts`);
}

const plan = [
  ...Array.from({ length: 20 }, () => 5),
  ...Array.from({ length: 20 }, () => 6),
  ...Array.from({ length: 15 }, () => 7),
  ...Array.from({ length: 5 }, () => 8),
];

const levels = [];
const t0 = Date.now();
for (let i = 0; i < plan.length; i++) {
  const n = plan[i];
  const { regions, solution } = generateLevel(n);
  // Independent final verification: exactly one solution, and it equals the stored one.
  const sols = findSolutions(n, regions, 2);
  if (sols.length !== 1) throw new Error(`Level ${i + 1} verification failed: ${sols.length} solutions`);
  if (sols[0].some((c, r) => c !== solution[r][1])) throw new Error(`Level ${i + 1}: solver solution != stored solution`);
  // Levels 1-20 get exactly 1 given (locked) cat taken from the solution;
  // a given from the unique solution can never create a second solution.
  const given = i < 20 ? [solution[Math.floor(Math.random() * solution.length)]] : [];
  levels.push({ level: i + 1, size: n, regions, solution, given });
  console.log(`Level ${i + 1} (${n}x${n}) OK — unique solution verified`);
}
const out = new URL('../src/data/levels.json', import.meta.url).pathname;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(levels));
console.log(`\nAll ${levels.length} levels generated and verified unique-solution in ${((Date.now() - t0) / 1000).toFixed(1)}s -> src/data/levels.json`);
