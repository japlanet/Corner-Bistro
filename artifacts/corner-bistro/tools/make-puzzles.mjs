// Builds the board puzzles in src/game/puzzle-data.ts.
//
//   node tools/make-puzzles.mjs
//
// Each board is made by playing backwards from the finished dish: take things apart, freeze
// some halves, hide some of those behind pieces that thaw earlier, and add a few spares.
// That guarantees an answer. Of many candidates it keeps one where careless merging rarely
// wins, with later levels bigger and less forgiving.
import { writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = path.resolve(import.meta.dirname, "..");
const { CHAINS, ITEMS, PUZZLE_DISHES, RECIPE_FOR } = await import(path.join(ROOT, "src/game/content.ts"));
const { layOut, luck, solve } = await import(path.join(ROOT, "src/game/puzzles.ts"));

let seed = 20261226;
const rng = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const any = list => list[Math.floor(rng() * list.length)];
const shuffle = list => list.map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

function candidate(level) {
  const dish = PUZZLE_DISHES[level];
  const hard = (level - 2) / 18;
  const size = Math.round(8 + hard * 12 + rng() * 2);
  const cols = level < 6 ? 5 : 6;
  const rows = level < 4 ? 5 : level < 12 ? 6 : 7;
  let loose = [dish];
  const frozen = [];
  const devices = new Set();
  let time = 1000;
  while (loose.length + frozen.length < size) {
    const open = loose.filter(id => RECIPE_FOR[id] || ITEMS[id].tier > 1);
    if (!open.length) break;
    // The dish first, then its parts, then the raw ingredients.
    const id = loose.includes(dish) ? dish : any(open);
    loose.splice(loose.indexOf(id), 1);
    time--;
    const r = RECIPE_FOR[id];
    const parts = r ? [...r.inputs] : Array(2).fill(CHAINS[ITEMS[id].chain].items[ITEMS[id].tier - 2]);
    if (r && r.via !== "hand") devices.add(r.via);
    else if (rng() < 0.62) frozen.push({ id: parts.splice(Math.floor(rng() * 2), 1)[0], time });
    loose.push(...parts);
  }
  // Dishes that need a device must not be left whole with nothing to do; that is fine, but the goal itself must go.
  if (loose.includes(dish)) return null;
  const spares = Math.round(rng() * (1 + hard * 3));
  for (let i = 0; i < spares; i++) {
    const c = CHAINS[ITEMS[any([...loose, ...frozen.map(f => f.id)].filter(x => ITEMS[x].chain)) ?? "bean1"].chain];
    if (!c) return null;
    const id = c.items[Math.floor(rng() * Math.min(3, c.items.length))];
    if (rng() < 0.5) loose.push(id);
    else frozen.push({ id, time: 2000 });
  }
  const cells = Array(cols * rows).fill(".");
  if (loose.length + frozen.length + devices.size > cells.length - 5) return null;
  // Frozen pieces grow outwards from the first to thaw; later ones may be hidden behind earlier ones.
  frozen.sort((a, b) => a.time - b.time);
  const near = i => [i % cols ? i - 1 : -1, i % cols < cols - 1 ? i + 1 : -1, i - cols, i + cols].filter(n => n >= 0 && n < cells.length);
  const at = [];
  for (const f of frozen) {
    const grown = at.flatMap(near).filter(i => cells[i] === ".");
    const i = grown.length && rng() < 0.85 ? any(grown) : any(cells.flatMap((c, n) => (c === "." ? [n] : [])));
    const behind = near(i).some(n => at.includes(n) && frozen[at.indexOf(n)].time < f.time);
    cells[i] = (behind && rng() < 0.4 + hard * 0.35 ? "?" : "*") + f.id;
    at.push(i);
  }
  const free = shuffle(cells.flatMap((c, n) => (c === "." ? [n] : [])));
  for (const id of [...devices, ...loose]) cells[free.pop()] = id;
  return { level, dish, cols, cells };
}

const out = [];
for (const level of Object.keys(PUZZLE_DISHES).map(Number)) {
  const hard = (level - 2) / 18;
  const aim = 0.3 * (1 - hard) ** 1.5 + 0.02;
  let best = null, bestScore = Infinity;
  const stop = Date.now() + 2200;
  while (Date.now() < stop) {
    const p = candidate(level);
    if (!p) continue;
    const ice = p.cells.filter(c => c[0] === "*").length, hidden = p.cells.filter(c => c[0] === "?").length;
    if (ice < 2 + hard * 2 || hidden < (level < 3 ? 1 : 1 + hard * 3)) continue;
    const l = luck(p, 60, rng);
    let score = Math.abs(l - aim) * 10 - (hidden + ice) * 0.08;
    if (score > bestScore) continue;
    const l2 = luck(p, 600, rng);
    if (!l2 && level < 12) continue;
    score = Math.abs(l2 - aim) * 10 - (hidden + ice) * 0.08;
    if (score > bestScore) continue;
    const answer = solve(p, layOut(p));
    if (!Array.isArray(answer)) continue;
    [best, bestScore] = [{ ...p, luck: l2, moves: answer.length, ice, hidden }, score];
  }
  if (!best) throw new Error("no board for level " + level);
  out.push(best);
  console.log(level, best.dish, `${best.cols}x${best.cells.length / best.cols}`, "pieces", best.cells.filter(c => c !== ".").length, "frozen", best.ice, "hidden", best.hidden, "moves", best.moves, "careless wins", (best.luck * 100).toFixed(0) + "%");
}
writeFileSync(path.join(ROOT, "src/game/puzzle-data.ts"), `// Written by tools/make-puzzles.mjs. "." empty, "x" loose, "*x" frozen, "?x" hidden.
export const PUZZLE_DATA: [level: number, cols: number, cells: string][] = [
${out.map(p => `  [${p.level}, ${p.cols}, "${p.cells.join(" ")}"],`).join("\n")}
];
`);
