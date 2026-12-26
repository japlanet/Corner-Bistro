// A simulated player, for the tests.
import assert from "node:assert/strict";
import { CHAINS, DEVICES, FAVOURITES, FOODS, GENS, ITEMS, MAX_UNLOCK, NAMES, RECIPES, RECIPE_FOR, effort, handRecipe, newAt, unlockLevel, usedIn } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState, Result, Rng } from "./engine.ts";
import { check, seeded } from "./testing.ts";
import { parseSave } from "./save.ts";
import * as P from "./puzzles.ts";
import { PUZZLES } from "./puzzles.ts";
import { fits, fitsAll } from "./riddles.ts";

/** Makes one item the way a player would, using only taps and drags. Returns its square. */
function produce(s0: GameState, id: string, rng: Rng, busy: Set<number>, stats: { taps: number; peak: number; binned: number }): [GameState, number] {
  let s = s0;
  const run = (r: Result) => {
    assert.ok(!r.events.some(e => e.t === "full" || e.t === "nope"), `stuck making ${id}`);
    s = r.state;
    stats.peak = Math.max(stats.peak, s.board.filter(Boolean).length);
  };
  const found = s.board.findIndex((p, i) => p?.id === id && !busy.has(i));
  if (found >= 0) return [s, found];
  const def = ITEMS[id];
  if (def.chain) {
    if (def.tier === 1) {
      const chain = CHAINS[def.chain];
      s = E.setFocus(s, chain.gen, chain.id);
      for (;;) {
        const got = s.board.findIndex((p, i) => p?.id === id && !busy.has(i));
        if (got >= 0) return [s, got];
        // This player never uses storage, so it bins spare food when the board gets crowded.
        if (s.board.filter(Boolean).length > 52) {
          const spare = s.board.findIndex((p, i) => p && !busy.has(i) && ITEMS[p.id].kind === "food");
          run(E.bin(s, spare));
          stats.binned++;
        }
        run(E.tapGenerator(s, s.board.findIndex(p => p?.id === chain.gen), rng));
        stats.taps++;
        // Too advanced? Cut it down, as the Split button does.
        const high = s.board.findIndex((p, i) => p && !busy.has(i) && ITEMS[p.id].chain === chain.id && ITEMS[p.id].tier === 2);
        if (high >= 0) run(E.split(s, high));
      }
    }
    const lower = CHAINS[def.chain].items[def.tier! - 2];
    let a: number, b: number;
    [s, a] = produce(s, lower, rng, busy, stats);
    [s, b] = produce(s, lower, rng, new Set([...busy, a]), stats);
    run(E.drop(s, b, a));
    return [s, a];
  }
  const r = RECIPE_FOR[id];
  const at: number[] = [];
  for (const i of r.inputs) {
    let x: number;
    [s, x] = produce(s, i, rng, new Set([...busy, ...at]), stats);
    at.push(x);
  }
  if (r.via === "hand") {
    run(E.drop(s, at[0], at[1]));
    return [s, at[1]];
  }
  const device = s.board.findIndex(p => p?.id === r.via);
  for (const x of at) run(E.drop(s, x, device));
  assert.equal(s.board[device]!.cook, id);
  const done = E.finishCooking(s, device);
  run(done);
  const e = done.events.find(ev => ev.t === "cooked")!;
  return [s, (e as { to: number }).to];
}

/** Every order from the first level to past the last unlock can be filled. */
export function playThrough(seeds: number[]) {
  for (const seed of seeds) {
    const rng = seeded(seed);
    let s = E.newGame(rng);
    let riddles = 0;
    const ordered = new Set<string>();
    const perLevel: Record<number, number> = {};
    const stats = { taps: 0, peak: 0, binned: 0 };
    while (s.level < MAX_UNLOCK + 2) {
      const seat = Math.floor(rng() * s.orders.length);
      if (s.orders[seat].riddle) {
        // Play riddles both well and badly.
        const { uid, riddle } = s.orders[seat];
        const menu = E.menuFor(s);
        const good = menu.filter(d => fitsAll(riddle!, d));
        assert.ok(good.length >= 1);
        s = E.chooseDish(s, uid, rng() < 0.7 ? good[0] : menu[Math.floor(rng() * menu.length)]).state;
        riddles++;
      }
      const order = s.orders[seat];
      const got: number[] = [];
      for (const i of order.items) {
        let at: number;
        [s, at] = produce(s, i, rng, new Set(got), stats);
        got.push(at);
        ordered.add(i);
      }
      assert.ok(E.orderReady(order, E.stock(s)));
      perLevel[s.level] = (perLevel[s.level] ?? 0) + 1;
      const r = E.serve(s, order.uid, rng);
      assert.equal(r.events[0].t, "serve");
      s = r.state;
      // Work out any secret dish the moment it is asked for.
      for (const [i, secret] of Object.entries(s.secrets))
        for (let step = secret.step; step < 2; step++) {
          const need = E.stepNeeds(Number(i), step);
          s = E.experiment(s, Number(i), need.foods, need.via).state;
          assert.equal(s.secrets[Number(i)].step, step + 1);
        }
      // Win each level's puzzle, so its dish is ordered too.
      for (const q of PUZZLES) if (q.level <= s.level && !s.puzzles[q.level]?.done) s = E.winPuzzle(s, q.level).state;
      const wish = E.upgrades(s).find(u => u.cost <= s.coins);
      if (wish && rng() < 0.5) s = E.buy(s, wish.key, rng).state;
      // Clear leftovers now and then, as a player would.
      if (s.board.filter(Boolean).length > 45) s.board.forEach((p, i) => p && ITEMS[p.id].kind === "food" && rng() < 0.6 && (s = E.bin(s, i).state));
      check(s);
    }
    console.log(`seed ${seed}: served ${s.served}, taps/order ${(stats.taps / s.served).toFixed(1)}, fullest board ${stats.peak}, binned ${stats.binned}, dishes ordered ${ordered.size}, riddles ${riddles}, secret dishes ${Object.keys(s.secrets).length}, coins ${s.coins}, orders per level ${Object.values(perLevel).join(" ")}`);
  }
}
