// Shared by the tests.
import assert from "node:assert/strict";
import { DEVICES, GENS, ITEMS } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState, Rng } from "./engine.ts";

export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Things that must hold after every action, whatever the player does. */
export function check(s: GameState) {
  assert.equal(s.board.length, E.CELLS);
  const pieces = [...s.board, ...s.storage].filter(p => p !== null);
  assert.equal(new Set(pieces.map(p => p.uid)).size, pieces.length, "duplicate uid");
  for (const p of pieces) assert.ok(ITEMS[p.id], p.id);
  for (const g of GENS) assert.equal(pieces.filter(p => p.id === g.id).length, g.level <= s.level ? 1 : 0, g.id);
  for (const d of DEVICES) assert.equal(pieces.filter(p => p.id === d.id).length, (d.level <= s.level ? 1 : 0) + (s.extra.includes(d.id) ? 1 : 0), d.id);
  assert.equal(s.orders.length, s.open ? Math.min(s.tables, s.orders.length + s.waiting) : 0);
  assert.ok(s.waiting >= 0 && E.servedHere(s) >= 0 && (s.orders.length || !s.open), "a level with nobody left in it");
  assert.ok(Number.isInteger(s.energy) && s.energy >= 0, "energy");
  assert.equal(new Set(s.orders.map(o => o.person)).size, s.orders.length);
  for (const o of s.orders) for (const i of o.items) assert.ok(E.onMenu(s, i), i);
  for (const p of pieces) assert.ok(E.isKnown(s, p.id), `${p.id} made before it was worked out`);
  assert.ok(s.coins >= 0);
}
