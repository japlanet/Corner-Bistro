import test from "node:test";
import assert from "node:assert/strict";
import { DEVICES, FOODS, GENS, ITEMS, RECIPES, RECIPE_FOR } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState } from "./engine.ts";
import { check, seeded } from "./testing.ts";

/** A quiet kitchen: this in the device, these loose, those in storage, and these orders. */
function kitchen(device: string, hold: string[], loose: string[], stored: string[] = [], orders: string[][] = []): { s: GameState; at: number } {
  const s = E.newGame(seeded(1));
  s.level = 40;
  s.board = s.board.map(() => null);
  [...GENS, ...DEVICES].filter(f => f.level <= s.level && f.id !== device).forEach((f, i) => (s.board[E.CELLS - 1 - i] = { uid: 500 + i, id: f.id, ...(ITEMS[f.id].kind === "device" ? { hold: [] } : {}) }));
  s.board[0] = { uid: 100, id: device, hold };
  loose.forEach((id, i) => (s.board[20 + i] = { uid: 200 + i, id }));
  s.storage = stored.map((id, i) => ({ uid: 300 + i, id }));
  s.nextUid = 1000;
  s.orders = orders.map((items, i) => ({ uid: 900 + i, person: i, items }));
  s.waiting = 0;
  s.open = orders.length > 0;
  s.guests = E.guestsFor(s.level);
  return { s, at: 0 };
}

test("one tap adds the rest of what was ordered, from the board and from storage", () => {
  const big = FOODS.map(f => RECIPE_FOR[f.id]).find(r => r?.via === "d-board" && r.inputs.length >= 4 && E.canMake(kitchen("d-board", [], []).s, r.out))!;
  const [first, second, ...rest] = big.inputs;
  const { s, at } = kitchen("d-board", [first], [second], rest, [[big.out]]);
  const { pick } = E.filling(s, at);
  assert.deepEqual([pick?.out, pick?.add.length, pick?.lack.length], [big.out, big.inputs.length - 1, 0]);
  const r = E.fill(s, at, big.out);
  assert.deepEqual([r.state.board[at]!.cook, r.state.board[20], r.state.storage.length], [big.out, null, 0]);
  assert.deepEqual(r.events.map(e => e.t), ["fill", "cook"]);
  assert.deepEqual(s.board[at]!.hold, [first], "the old state is left alone");
});

test("with something missing it adds what there is and waits", () => {
  const { s, at } = kitchen("d-board", ["espresso"], ["milk1"], [], [["latte"]]);
  assert.equal(E.filling(s, at).pick?.out, "latte");
  const without = kitchen("d-board", ["espresso"], [], [], [["latte"]]);
  assert.deepEqual(E.filling(without.s, 0), { pick: null, ways: [] });
});

test("what a customer is waiting for is not used up", () => {
  const three = RECIPES.find(r => r.via === "d-board" && !r.alt && r.inputs.some(i => ITEMS[i].serve) && E.canMake(kitchen("d-board", [], []).s, r.out))!;
  const served = three.inputs.find(i => ITEMS[i].serve)!, first = three.inputs.find(i => i !== served)!;
  const { s, at } = kitchen("d-board", [first], three.inputs.filter(i => i !== first), [], [[served]]);
  for (const w of E.filling(s, at).ways) assert.ok(!w.add.includes(served), w.out);
});

test("a dish that can't be finished yet leaves alone what another order could use now", () => {
  const { s, at } = kitchen("d-pot", ["sweetpot"], ["hotchoc", "cream"], [], [["creamchoc"], ["sweetpotsoup"]]);
  assert.deepEqual(E.filling(s, at).pick, null);
  // Once everything is there, it is first come, first served.
  s.board[30] = { uid: 400, id: "spice1" };
  assert.deepEqual(E.filling(s, at).pick?.add, ["spice1", "cream"]);
});

test("whatever is in there, a tap keeps the kitchen sound", () => {
  let picks = 0, choices = 0, asks = 0;
  for (let seed = 1; seed <= 600; seed++) {
    const rng = seeded(seed), any = <T,>(l: T[]) => l[Math.floor(rng() * l.length)];
    const r = any(RECIPES.filter(x => DEVICES.some(d => d.id === x.via) || x.via.startsWith("glass")));
    const { s: plain } = kitchen(r.via, [], []);
    const known = RECIPES.filter(x => E.canMake(plain, x.out)), menu = FOODS.filter(x => E.onMenu(plain, x.id));
    if (!E.canMake(plain, r.out)) continue;
    const loose = [...r.inputs.slice(1), ...Array.from({ length: 12 }, () => any(any(known).inputs))].filter(i => E.isKnown(plain, i) && rng() < 0.8);
    const { s, at } = kitchen(r.via, [r.inputs[0]], loose.filter((_, i) => i % 3), loose.filter((_, i) => !(i % 3)).slice(0, 8), rng() < 0.6 ? [...(E.onMenu(plain, r.out) ? [[r.out]] : []), [any(menu).id]] : []);
    const before = E.stock(s), f = E.filling(s, at);
    assert.ok(!f.pick || f.ways.includes(f.pick));
    assert.equal(new Set(f.ways.map(w => w.out)).size, f.ways.length);
    if (f.pick) picks++; else if (f.ways.length) choices++;
    if (s.orders.length && f.pick?.out === r.out) asks++;
    for (const w of f.ways) {
      const { state } = E.fill(s, at, w.out);
      check(state);
      const after = E.stock(state);
      for (const id of new Set([...Object.keys(before), ...Object.keys(after)])) {
        const used = w.add.filter(x => x === id).length;
        if (id !== r.via && id !== w.out) assert.equal(after[id] ?? 0, (before[id] ?? 0) - used, `${id} for ${w.out}`);
      }
      const p = state.board[at]!;
      if (w.lack.length) assert.deepEqual(p.hold, [...s.board[at]!.hold!, ...w.add]);
      else assert.ok(p.cook === w.out || p.id === w.out);
    }
  }
  console.log(`one tap: ${picks} settled, ${choices} to choose, ${asks} by order`);
  assert.ok(picks > 200 && choices > 5 && asks > 50);
});
