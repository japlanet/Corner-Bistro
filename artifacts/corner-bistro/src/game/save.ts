import { DEVICES, FAVOURITES, GENS, ITEMS, deviceMatches, isVessel, unlockLevel } from "./content.ts";
import { CELLS, LOOKS, MAX_GEN_LEVEL, PEOPLE, canMake, fillOrders, finishCooking, isKnown, menuFor, nearestEmpty } from "./engine.ts";
import { PUZZLES, layOut } from "./puzzles.ts";
import { CLUES, fitsAll } from "./riddles.ts";
import type { GameState, Piece } from "./engine.ts";

export const SAVE_KEY = "corner-bistro-save";

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** The equipment on a puzzle board: if that changed, so did the puzzle. */
const gearOf = (b: (Piece | null)[]): string => b.flatMap(c => (c && ITEMS[c.id]?.kind === "device" ? [c.id] : [])).sort().join();
const isWay = (via: string) => via === "hand" || ITEMS[via]?.kind === "device";
/** Only text naming things this version knows. */
const knownIds = (list: unknown): string[] => (Array.isArray(list) ? list.filter(i => ITEMS[i]) : []);

/** Before version 2, dough was merged from flour, and milk, eggs, meat and fish came from other stalls. */
const RENAMED: Record<string, string> = { flour3: "dough", flour4: "pastry", "g-dairy": "g-cooler", "g-meat": "g-fish" };
function upgrade(raw: string): GameState {
  const s = JSON.parse(raw.replace(/"(flour3|flour4|g-dairy|g-meat)"/g, (_, id) => `"${RENAMED[id]}"`)) as GameState;
  s.v = 2;
  // Whatever was paid for a stall still counts wherever its ingredients went.
  const lv = (id: string) => Number(s.genLevel?.[id]) || 1;
  s.genLevel = { ...s.genLevel, "g-coffee": Math.max(lv("g-coffee"), lv("g-cooler")), "g-cooler": Math.max(lv("g-cooler"), lv("g-fish")) };
  // These two stalls got other ingredients, so "only beans" would now mean no milk. Back to a bit of everything.
  if (s.focus) { delete s.focus["g-coffee"]; delete s.focus["g-cooler"]; }
  // Many puzzle boards changed with the recipes, so half-done ones start afresh.
  for (const x of Object.values(s.puzzles ?? {})) if (x) { delete x.board; delete x.past; }
  return s;
}
/** Was this saved before dough needed a bowl? */
export function isOldSave(raw: string | null): boolean {
  try {
    return JSON.parse(raw ?? "null")?.v === 1;
  } catch {
    return false;
  }
}

/** Turn saved text back into a game, or null if it is unusable. Unknown items (from another version) are dropped. Equipment the save did not have yet is supplied, and listed in `added`. */
export function parseSave(raw: string | null, added: string[] = []): GameState | null {
  if (!raw) return null;
  try {
    let s = isOldSave(raw) ? upgrade(raw) : JSON.parse(raw) as GameState;
    if (s?.v !== 2 || !Array.isArray(s.board) || s.board.length !== CELLS || !Array.isArray(s.storage)) return null;
    if (![s.coins, s.xp, s.level, s.served, s.nextUid, s.storageCap, s.tables].every(isNum) || s.level < 1) return null;
    if (!Array.isArray(s.orders) || !Array.isArray(s.seen)) return null;
    s.visits = s.visits ?? {};
    s.secrets = Object.fromEntries(
      Object.entries(s.secrets ?? {})
        .filter(([i]) => FAVOURITES[Number(i)])
        .map(([i, x]) => [i, { step: Math.min(FAVOURITES[Number(i)].steps.length, x.step || 0), tries: (x.tries ?? []).filter(t => t?.foods?.every(f => ITEMS[f]) && isWay(t.via)), hints: (x.hints ?? []).filter(h => ITEMS[h] || h === "hand") }]),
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
      .map(o => ({ uid: o.uid, person: o.person % PEOPLE, items: o.items.filter(i => ITEMS[i]?.serve && isKnown(s, i) && unlockLevel(i) <= s.level), ...(o.riddle ? { riddle: o.riddle.filter(c => CLUES[c]) } : {}) }))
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
    fillOrders(s, Math.random);
    return s;
  } catch {
    return null;
  }
}
