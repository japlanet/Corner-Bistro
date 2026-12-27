import { DEVICES, FAVOURITES, GENS, ITEMS, RECIPE_FOR, deviceMatches, isVessel, reachLevel, unlockLevel } from "./content.ts";
import { CELLS, LOOKS, MAX_GEN_LEVEL, PEOPLE, canMake, ENERGY_CAP, fillOrders, finishCooking, guestsFor, isKnown, menuFor, nearestEmpty, onMenu } from "./engine.ts";
import { PUZZLES, layOut } from "./puzzles.ts";
import { CLUES, fitsAll } from "./riddles.ts";
import type { GameState, Piece } from "./engine.ts";

export const SAVE_KEY = "corner-bistro-save";

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** The equipment on a puzzle board: if that changed, so did the puzzle. */
const gearOf = (b: (Piece | null)[]): string => b.flatMap(c => (c && ITEMS[c.id]?.kind === "device" ? [c.id] : [])).sort().join();
const isWay = (via: string) => ITEMS[via]?.kind === "device";
/** Only text naming things this version knows. */
const knownIds = (list: unknown): string[] => (Array.isArray(list) ? list.filter(i => ITEMS[i]) : []);

/** Before version 2, dough was merged from flour, and milk, eggs, meat and fish came from other stalls. */
const RENAMED: Record<string, string> = { flour3: "dough", flour4: "pastry", "g-dairy": "g-cooler", "g-meat": "g-fish" };
function upgrade(raw: string): GameState {
  const s = JSON.parse(raw.replace(/"(flour3|flour4|g-dairy|g-meat)"/g, (_, id) => `"${RENAMED[id]}"`)) as GameState;
  (s as { v: number }).v = 2;
  // Whatever was paid for a stall still counts wherever its ingredients went.
  const lv = (id: string) => Number(s.genLevel?.[id]) || 1;
  s.genLevel = { ...s.genLevel, "g-coffee": Math.max(lv("g-coffee"), lv("g-cooler")), "g-cooler": Math.max(lv("g-cooler"), lv("g-fish")) };
  // These two stalls got other ingredients, so "only beans" would now mean no milk. Back to a bit of everything.
  if (s.focus) { delete s.focus["g-coffee"]; delete s.focus["g-cooler"]; }
  // Many puzzle boards changed with the recipes, so half-done ones start afresh.
  for (const x of Object.values(s.puzzles ?? {})) if (x) { delete x.board; delete x.past; }
  return s;
}
/** Half-made food that version 3 no longer has, and what went into it. */
const TAKEN_APART: Record<string, string[]> = {
  rolls: ["dough", "egg1"], pizzabase: ["dough", "salad4"], rawfries: ["root4"], rawrings: ["root2"], rawpie: ["pastry", "fruit1"], rawdumplings: ["flour2", "meat2"],
  coatedchicken: ["chick3", "flour2"], stock: ["chick1", "root3"], cheesesauce: ["milk4", "milk1"], chouxdough: ["flour2", "milk3", "egg1"], garlicbutter: ["milk3", "spice3"],
  rawkiev: ["chick3", "flour2", "milk3", "spice3"], eggsroyale: ["buns", "poached", "hollandaise", "smokedsalmon"],
};
/** What a second device cost before version 3, less what it costs now: they arrive earlier, so they are cheaper. */
const CHEAPER: Record<string, number> = { "d-blender": 110, "d-slow": 80, "d-clay": 60, "d-smoker": 60, "d-board": 50, "d-freezer": 40, "d-waffle": 40, "d-steamer": 30, "d-wok": 20, "d-pan": 10, "d-pot": 10 };
/** Every made part of a dish. */
const partsBehind = (id: string): string[] => (ITEMS[id].chain ? [] : RECIPE_FOR[id].inputs.filter(i => !ITEMS[i].chain).flatMap(i => [i, ...partsBehind(i)]));
/** Before version 3 things were put together by hand or on the chef's counter, and popcorn had its own machine. */
function toPrepStation(s: GameState): GameState {
  (s as { v: number }).v = 3;
  // The counter and the popper go. What was in them comes back out, and a second one is paid back.
  const gone: Record<string, number> = { "d-chef": 230, "d-popper": 280 };
  const inside: string[] = [];
  const keep = (p: Piece | null): boolean => {
    if (!p) return true;
    if (p.id in gone) {
      inside.push(...(p.hold ?? []), ...(p.cook ? [p.cook] : []));
      return false;
    }
    if (p.id in TAKEN_APART) {
      inside.push(p.id);
      return false;
    }
    inside.push(...(p.hold ?? []).filter(i => i in TAKEN_APART));
    if (p.hold) p.hold = p.hold.filter(i => !(i in TAKEN_APART));
    if (p.cook && p.cook in TAKEN_APART) {
      inside.push(p.cook);
      delete p.cook;
    }
    return true;
  };
  s.board = s.board.map(p => (keep(p) ? p : null));
  s.storage = s.storage.filter(keep);
  for (const id of (s.extra ?? [])) s.coins += gone[id] ?? CHEAPER[id] ?? 0;
  s.nextUid = 1 + Math.max(0, Number(s.nextUid) || 0, ...[...s.board, ...s.storage].map(p => p?.uid ?? 0));
  for (const id of inside.flatMap(i => TAKEN_APART[i] ?? [i])) {
    const at = nearestEmpty(s.board, 24), piece: Piece = { uid: s.nextUid++, id };
    if (at >= 0) s.board[at] = piece;
    else s.storage.push(piece);
  }
  // Ingredients moved between stalls, and every puzzle has a new board.
  s.focus = {};
  for (const x of Object.values(s.puzzles ?? {})) if (x) { delete x.board; delete x.past; }
  // The menu is longer, so some dishes now come at a later level. Nobody loses one they have made.
  s.kept = (s.seen ?? []).filter(id => ITEMS[id]?.serve && !ITEMS[id].chain && !ITEMS[id].secret && !ITEMS[id].puzzle && unlockLevel(id) > s.level && reachLevel(id) <= s.level);
  s.kept = [...new Set(s.kept.flatMap(id => [id, ...partsBehind(id).filter(i => unlockLevel(i) > s.level)]))];
  // Regulars' recipes changed, so notes about the old ones would mislead. One that now needs later equipment is asked for again when that is here.
  s.secrets = s.secrets ?? {};
  for (const [i, x] of Object.entries(s.secrets)) {
    const fav = FAVOURITES[Number(i)];
    if (!fav || !x || x.step >= fav.steps.length) continue;
    if (unlockLevel(fav.dish) > s.level) delete s.secrets[Number(i)];
    else Object.assign(x, { tries: [], hints: [] });
  }
  return s;
}

/** Before version 4 customers never stopped coming, and served dishes filled a bar. The bar says how much of the level is left. */
function toBatches(s: GameState & { xp?: number }): GameState {
  const { level } = s, bar = 22 + 12 * Math.min(level, 25) + 5 * Math.max(0, Math.min(level, 60) - 25);
  const left = Math.max(1, Math.round(guestsFor(level) * (1 - Math.min(1, (Number(s.xp) || 0) / bar))));
  s.v = 4;
  // Everyone already sitting down stays.
  s.waiting = Math.max(0, left - s.orders.length);
  s.guests = Math.max(guestsFor(level), s.waiting + s.orders.length);
  s.open = true;
  s.energy = ENERGY_CAP;
  s.energyAt = 0;
  delete s.xp;
  return s;
}

const versionOf = (raw: string | null): number => {
  try {
    return Number(JSON.parse(raw ?? "null")?.v) || 0;
  } catch {
    return 0;
  }
};
/** Was this saved before dough needed a bowl? */
export const isOldSave = (raw: string | null): boolean => versionOf(raw) === 1;
/** Was this saved while food was still put together by hand? */
export const isHandSave = (raw: string | null): boolean => versionOf(raw) === 1 || versionOf(raw) === 2;

/** Turn saved text back into a game, or null if it is unusable. Unknown items (from another version) are dropped. Equipment the save did not have yet is supplied, and listed in `added`. */
export function parseSave(raw: string | null, added: string[] = []): GameState | null {
  if (!raw) return null;
  try {
    let s = isOldSave(raw) ? upgrade(raw) : JSON.parse(raw) as GameState;
    if (![2, 3, 4].includes(s?.v) || !Array.isArray(s.board) || s.board.length !== CELLS || !Array.isArray(s.storage)) return null;
    if (![s.coins, s.level, s.served, s.nextUid, s.storageCap, s.tables].every(isNum) || s.level < 1) return null;
    if (!Array.isArray(s.orders) || !Array.isArray(s.seen)) return null;
    if ((s.v as number) === 2) s = toPrepStation(s);
    if (s.v < 4) s = toBatches(s);
    if (![s.guests, s.waiting, s.energy].every(isNum)) return null;
    s.energyAt = isNum(s.energyAt) ? s.energyAt : 0;
    const seated = s.orders.length;
    s.kept = knownIds(s.kept);
    s.visits = s.visits ?? {};
    s.secrets = Object.fromEntries(
      Object.entries(s.secrets ?? {})
        .filter(([i]) => FAVOURITES[Number(i)])
        .map(([i, x]) => [i, { step: Math.min(FAVOURITES[Number(i)].steps.length, x.step || 0), tries: (x.tries ?? []).filter(t => t?.foods?.every(f => ITEMS[f]) && isWay(t.via)), hints: (x.hints ?? []).filter(h => ITEMS[h]) }]),
    );
    // A half-done puzzle is only kept if it still suits the puzzle of that level.
    s.puzzles = Object.fromEntries(
      Object.entries(s.puzzles ?? {}).flatMap(([level, x]) => {
        const p = PUZZLES.find(q => q.level === Number(level));
        if (!p) return [];
        const suits = (b: unknown): boolean => Array.isArray(b) && b.length === p.cells.length && gearOf(b as (Piece | null)[]) === gearOf(layOut(p)) && b.every((c: Piece | null) => !c || (ITEMS[c.id] && (c.hold ?? []).every(h => ITEMS[h])));
        const past = Array.isArray(x?.past) && x.past.every(suits) ? x.past : [];
        return [[level, { ...(x?.done ? { done: true } : {}), ...(suits(x?.board) ? { board: x.board, past } : {}) }]];
      }),
    );
    const known = (p: Piece | null) => !!p && !!ITEMS[p.id];
    const tidy = (p: Piece): Piece => {
      if (isVessel(p.id) && p.hold?.length) return { uid: p.uid, id: p.id, hold: p.hold.filter(i => ITEMS[i]) };
      if (ITEMS[p.id].kind !== "device") return { uid: p.uid, id: p.id };
      const out: Piece = { uid: p.uid, id: p.id, hold: (p.hold ?? []).filter(i => ITEMS[i]) };
      if (p.cook && ITEMS[p.cook]) out.cook = p.cook;
      return out;
    };
    s.board = s.board.map(p => (known(p) ? tidy(p!) : null));
    s.storage = s.storage.filter(known).map(tidy);
    s.orders = s.orders
      .filter(o => Array.isArray(o?.items))
      .map(o => ({ uid: o.uid, person: o.person % PEOPLE, items: o.items.filter(i => ITEMS[i] && onMenu(s, i)), ...(o.riddle ? { riddle: o.riddle.filter(c => CLUES[c]) } : {}) }))
      .filter(o => (o.riddle ? o.riddle.length : o.items.length));
    // A riddle from before a recipe changed may have lost its last answer.
    const menu = menuFor(s);
    s.orders = s.orders.filter(o => !o.riddle || o.items.length || menu.some(d => fitsAll(o.riddle!, d)));
    s.puzzleSeen = isNum(s.puzzleSeen) ? s.puzzleSeen : 1;
    s.looks = (s.looks ?? []).filter(x => LOOKS.some(l => l.id === x));
    s.look = s.looks.includes(s.look) ? s.look : "";
    s.riddleIn = isNum(s.riddleIn) ? s.riddleIn : 1;
    s.seen = knownIds(s.seen);
    s.recent = knownIds(s.recent);
    s.justWon = knownIds(s.justWon);
    s.shopSeen = Array.isArray(s.shopSeen) ? s.shopSeen : [];
    s.extra = knownIds(s.extra);
    s.focus = Object.fromEntries(Object.entries(s.focus ?? {}).filter(([g, c]) => GENS.find(x => x.id === g)?.chains.includes(c)));
    s.nextUid = Math.max(s.nextUid, 1 + Math.max(0, ...[...s.board, ...s.storage].map(p => p?.uid ?? 0), ...s.orders.map(o => o.uid)));
    s.genLevel = Object.fromEntries(Object.entries(s.genLevel ?? {}).map(([k, v]) => [k, Math.min(MAX_GEN_LEVEL, Math.max(1, Math.round(v) || 1))]));
    s.binned = s.binned && known(s.binned) ? s.binned : null;
    // Every fixture the player has earned must exist somewhere.
    for (const f of [...GENS, ...DEVICES]) {
      if (f.level > s.level) continue;
      const missing = (s.extra.includes(f.id) ? 2 : 1) - [...s.board, ...s.storage].filter(p => p?.id === f.id).length;
      if (missing > 0) added.push(f.id);
      for (let n = 0; n < missing; n++) {
        const piece: Piece = { uid: s.nextUid++, id: f.id };
        if (ITEMS[f.id].kind === "device") piece.hold = [];
        const at = nearestEmpty(s.board, 24);
        if (at >= 0) s.board[at] = piece;
        else s.storage.push(piece);
      }
    }
    // Anything that was cooking when the app closed is done.
    for (let i = 0; i < CELLS; i++) if (s.board[i]?.cook) s = finishCooking(s, i).state;
    // Half-filled devices whose recipe has changed give their food back.
    for (let i = 0; i < CELLS; i++) {
      const p = s.board[i];
      if (!p?.hold?.length || deviceMatches(p.id, p.hold, id => canMake(s, id)).length) continue;
      for (const id of p.hold.splice(0)) {
        const at = nearestEmpty(s.board, i), piece: Piece = { uid: s.nextUid++, id };
        if (at >= 0) s.board[at] = piece;
        else s.storage.push(piece);
      }
      if (isVessel(p.id)) delete p.hold;
    }
    // Someone whose order no longer makes sense comes back in with another.
    s.open = s.open !== false;
    if (s.open) {
      s.waiting += seated - s.orders.length;
      if (!s.orders.length && !s.waiting) s.waiting = 1;
      s.guests = Math.max(s.guests, s.waiting + s.orders.length);
    } else {
      s.orders = [];
      s.guests = s.waiting = guestsFor(s.level);
    }
    fillOrders(s, Math.random);
    return s;
  } catch {
    return null;
  }
}
