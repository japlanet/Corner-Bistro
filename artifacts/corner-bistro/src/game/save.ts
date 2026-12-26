import { DEVICES, GENS, ITEMS, REGULARS } from "./content.ts";
import { CELLS, MAX_GEN_LEVEL, PEOPLE, fillOrders, finishCooking, isKnown, nearestEmpty } from "./engine.ts";
import { PUZZLES } from "./puzzles.ts";
import { CLUES } from "./riddles.ts";
import type { GameState, Piece } from "./engine.ts";

export const SAVE_KEY = "corner-bistro-save";

const isNum = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;

/** Turn saved text back into a game, or null if it is unusable. Unknown items (from another version) are dropped. */
export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    let s = JSON.parse(raw) as GameState;
    if (s?.v !== 1 || !Array.isArray(s.board) || s.board.length !== CELLS || !Array.isArray(s.storage)) return null;
    if (![s.coins, s.xp, s.level, s.served, s.nextUid, s.storageCap, s.tables].every(isNum) || s.level < 1) return null;
    if (!Array.isArray(s.orders) || !Array.isArray(s.seen)) return null;
    s.visits = s.visits ?? {};
    s.secrets = Object.fromEntries(
      Object.entries(s.secrets ?? {})
        .filter(([i]) => REGULARS[Number(i)])
        .map(([i, x]) => [i, { step: Math.min(REGULARS[Number(i)].steps.length, x.step || 0), tries: (x.tries ?? []).filter(t => t.foods.every(f => ITEMS[f])), hints: x.hints ?? [] }]),
    );
    // A half-done puzzle is only kept if it still suits the puzzle of that level.
    s.puzzles = Object.fromEntries(
      Object.entries(s.puzzles ?? {}).flatMap(([level, x]) => {
        const p = PUZZLES.find(q => q.level === Number(level));
        if (!p) return [];
        const suits = (b: unknown): boolean => Array.isArray(b) && b.length === p.cells.length && b.every((c: Piece | null) => !c || (ITEMS[c.id] && (c.hold ?? []).every(h => ITEMS[h])));
        const past = Array.isArray(x?.past) && x.past.every(suits) ? x.past : [];
        return [[level, { ...(x?.done ? { done: true } : {}), ...(suits(x?.board) ? { board: x.board, past } : {}) }]];
      }),
    );
    const known = (p: Piece | null) => !!p && !!ITEMS[p.id];
    const tidy = (p: Piece): Piece => {
      if (ITEMS[p.id].kind !== "device") return { uid: p.uid, id: p.id };
      const out: Piece = { uid: p.uid, id: p.id, hold: (p.hold ?? []).filter(i => ITEMS[i]) };
      if (p.cook && ITEMS[p.cook]) out.cook = p.cook;
      return out;
    };
    s.board = s.board.map(p => (known(p) ? tidy(p!) : null));
    s.storage = s.storage.filter(known).map(tidy);
    s.orders = s.orders
      .map(o => ({ uid: o.uid, person: o.person % PEOPLE, items: o.items.filter(i => ITEMS[i]?.serve && isKnown(s, i)), ...(o.riddle ? { riddle: o.riddle.filter(c => CLUES[c]) } : {}) }))
      .filter(o => (o.riddle ? o.riddle.length : o.items.length));
    s.puzzleSeen = isNum(s.puzzleSeen) ? s.puzzleSeen : 1;
    s.riddleIn = isNum(s.riddleIn) ? s.riddleIn : 1;
    s.seen = s.seen.filter(i => ITEMS[i]);
    s.recent = (s.recent ?? []).filter(i => ITEMS[i]);
    s.extra = (s.extra ?? []).filter(i => ITEMS[i]);
    s.focus = s.focus ?? {};
    s.genLevel = Object.fromEntries(Object.entries(s.genLevel ?? {}).map(([k, v]) => [k, Math.min(MAX_GEN_LEVEL, Math.max(1, v))]));
    s.binned = s.binned && known(s.binned) ? s.binned : null;
    // Every fixture the player has earned must exist somewhere.
    for (const f of [...GENS, ...DEVICES]) {
      if (f.level > s.level || [...s.board, ...s.storage].some(p => p?.id === f.id)) continue;
      const piece: Piece = { uid: s.nextUid++, id: f.id };
      if (ITEMS[f.id].kind === "device") piece.hold = [];
      const at = nearestEmpty(s.board, 24);
      if (at >= 0) s.board[at] = piece;
      else s.storage.push(piece);
    }
    // Anything that was cooking when the app closed is done.
    for (let i = 0; i < CELLS; i++) if (s.board[i]?.cook) s = finishCooking(s, i).state;
    fillOrders(s, Math.random);
    return s;
  } catch {
    return null;
  }
}
