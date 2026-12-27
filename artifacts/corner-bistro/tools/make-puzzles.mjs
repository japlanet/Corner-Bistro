// Builds the board puzzles in src/game/puzzle-data.ts.
//
//   node tools/make-puzzles.mjs          makes boards for levels that have none
//   node tools/make-puzzles.mjs 7 12     makes new ones for these levels
// Published boards are otherwise left alone, so half-finished games stay valid.
//
// Each board is made by playing backwards from the finished dish: take things apart, freeze
// some halves, hide some of those behind pieces that thaw earlier, and add a few spares.
// That guarantees an answer. Of many candidates it keeps one where careless merging rarely
// wins, with later levels bigger and less forgiving.
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = path.resolve(import.meta.dirname, "..");
const { CHAINS, ITEMS, PUZZLE_DISHES, RECIPE_FOR, isVessel, partsFor } = await import(path.join(ROOT, "src/game/content.ts"));
const { layOut, luck, solve, thawedBy } = await import(path.join(ROOT, "src/game/puzzles.ts"));

let seed = 20261226;
// Each level starts from its own seed, so it comes out the same whichever process makes it.
const reseed = level => (seed = 20261226 + level * 7919);
const rng = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const any = list => list[Math.floor(rng() * list.length)];
const shuffle = list => list.map(x => [rng(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/** 0 at level 2, 1 at level 20, then rising slowly, with an easier one every fourth level. */
const hardness = level => (level <= 20 ? (level - 2) / 18 : (1 + (level - 20) / 70) * (level % 4 ? 1 : 0.7));

function candidate(level) {
  const dish = PUZZLE_DISHES[level];
  const hard = hardness(level);
  const size = Math.round(8 + hard * 12 + rng() * 2);
  const cols = level < 6 ? 5 : 6;
  const rows = level < 4 ? 5 : level < 12 ? 6 : 7;
  let loose = [dish];
  const frozen = [];
  const devices = new Set();
  let time = 1000;
  while (loose.length + frozen.length < size) {
    const open = loose.filter(id => (RECIPE_FOR[id] && !ITEMS[id].tool) || ITEMS[id].tier > 1);
    if (!open.length) break;
    // The dish first, then its parts, then the raw ingredients.
    const id = loose.includes(dish) ? dish : any(open);
    loose.splice(loose.indexOf(id), 1);
    time--;
    const r = RECIPE_FOR[id];
    const parts = r ? [...partsFor(r)] : Array(2).fill(CHAINS[ITEMS[id].chain].items[ITEMS[id].tier - 2]);
    if (r && isVessel(r.via)) { /* The bowl is one of the parts. */ }
    else if (r && r.via !== "hand") devices.add(r.via);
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
    const thaws = thawedBy({ level, dish }, id);
    // A spare stand would do half the work, or sit there frozen for good.
    if (ITEMS[id].tool && !thaws) continue;
    if (rng() < 0.5 || !thaws) loose.push(id);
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

/** The best board found for a level in a couple of seconds. */
function make(level) {
  reseed(level);
  const hard = hardness(level);
  const aim = 0.3 * Math.max(0, 1 - hard) ** 1.5 + 0.02;
  let best = null, bestScore = Infinity;
  const start = Date.now();
  while (Date.now() < start + 2600) {
    const p = candidate(level);
    if (!p) continue;
    const ice = p.cells.filter(c => c[0] === "*").length, hidden = p.cells.filter(c => c[0] === "?").length;
    // A dish with few parts cannot fill a board with ice: settle for less if nothing has turned up.
    const plain = !best && Date.now() > start + 1000;
    if (plain ? !hidden || ice + hidden < 3 : ice < Math.min(4, 2 + hard * 2) || hidden < Math.min(4, level < 3 ? 1 : 1 + hard * 3)) continue;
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
  return best;
}

if (process.argv[2] === "--part") {
  console.log(JSON.stringify(process.argv.slice(3).map(Number).map(make)));
  process.exit();
}
const { PUZZLE_DATA } = await import(path.join(ROOT, "src/game/puzzle-data.ts"));
const redo = process.argv.slice(2).map(Number);
const out = PUZZLE_DATA.filter(([level]) => !redo.includes(level)).map(([level, cols, cells]) => ({ level, cols, cells: cells.split(" ") }));
const todo = Object.keys(PUZZLE_DISHES).map(Number).filter(l => !out.some(p => p.level === l));
const parts = [0, 1, 2, 3].map(n => todo.filter((_, i) => i % 4 === n)).filter(x => x.length);
const made = await Promise.all(parts.map(levels => new Promise((ok, no) => execFile(process.execPath, [import.meta.filename, "--part", ...levels], (e, text) => (e ? no(e) : ok(JSON.parse(text)))))));
for (const p of made.flat().sort((a, b) => a.level - b.level)) {
  out.push(p);
  console.log(p.level, p.dish, `${p.cols}x${p.cells.length / p.cols}`, "pieces", p.cells.filter(c => c !== ".").length, "frozen", p.ice, "hidden", p.hidden, "moves", p.moves, "careless wins", (p.luck * 100).toFixed(0) + "%");
}
out.sort((a, b) => a.level - b.level);
writeFileSync(path.join(ROOT, "src/game/puzzle-data.ts"), `// Written by tools/make-puzzles.mjs. "." empty, "x" loose, "*x" frozen, "?x" hidden.
export const PUZZLE_DATA: [level: number, cols: number, cells: string][] = [
${out.map(p => `  [${p.level}, ${p.cols}, "${p.cells.join(" ")}"],`).join("\n")}
];
`);
