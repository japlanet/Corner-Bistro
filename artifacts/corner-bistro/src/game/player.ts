// A simulated player, for the tests.
import assert from "node:assert/strict";
import { CHAINS, DEVICES, FAVOURITES, FOODS, GENS, ITEMS, MAX_UNLOCK, NAMES, RECIPES, RECIPE_FOR, effort, isVessel, newAt, partsFor, unlockLevel, usedIn } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState, Result, Rng } from "./engine.ts";
import { check, seeded } from "./testing.ts";
import { parseSave } from "./save.ts";
import * as P from "./puzzles.ts";
import { PUZZLES } from "./puzzles.ts";
import { fits, fitsAll } from "./riddles.ts";

/** Moves made for the order in hand. Far more than any dish takes means going round in circles. */
let moves = 0;
/** The player's clock: three seconds for each move. */
let now = 0;

/** Energy spent on ingredients that turn out not to be needed, for each one that is. */
let waste = 0;

/** Makes one item the way a player would, using only taps and drags. Returns its square. */
function produce(s0: GameState, id: string, rng: Rng, busy: Set<number>, stats: { taps: number; peak: number; binned: number; pours: number; starts: number; games: number }): [GameState, number] {
  let s = s0;
  const run = (r: Result) => {
    assert.ok(++moves < 3000, `going round in circles making ${id}: ${s.board.map(p => p?.id ?? ".").join(" ")}`);
    assert.ok(!r.events.some(e => e.t === "full" || e.t === "nope"), `stuck making ${id}`);
    s = r.state;
    now += 3000;
    stats.peak = Math.max(stats.peak, s.board.filter(Boolean).length);
  };
  const found = s.board.findIndex((p, i) => p?.id === id && !busy.has(i));
  if (found >= 0) return [s, found];
  const def = ITEMS[id];
  if (def.chain) {
    if (id === "glass1") {
      let x: number;
      [s, x] = produce(s, "milk1", rng, busy, stats);
      run(E.pourOut(s, x));
      stats.pours++;
      return [s, x];
    }
    const chain = CHAINS[def.chain];
    if (chain.gen) {
      // Tap for whatever comes, merge it up, and split only what is too far along.
      s = E.setFocus(s, chain.gen, chain.id);
      for (;;) {
        const mine = s.board.flatMap((p, i) => (p && !busy.has(i) && ITEMS[p.id].chain === chain.id ? [{ i, tier: ITEMS[p.id].tier! }] : []));
        const got = mine.find(x => x.tier === def.tier);
        if (got) return [s, got.i];
        const pair = mine.find(x => x.tier < def.tier! && mine.some(y => y !== x && y.tier === x.tier));
        if (pair) {
          run(E.drop(s, mine.find(y => y !== pair && y.tier === pair.tier)!.i, pair.i));
          continue;
        }
        // This player never uses storage, so it bins spare food when the board gets crowded.
        while (s.board.filter(Boolean).length > 52) {
          const spares = s.board.flatMap((p, i) => (p && !busy.has(i) && ITEMS[p.id].kind === "food" ? [i] : []));
          const spare = spares.find(i => ITEMS[s.board[i]!.id].chain !== chain.id) ?? spares[0];
          run(E.bin(s, spare));
          stats.binned++;
        }
        const high = mine.find(x => x.tier > def.tier! && s.board[x.i]);
        if (high) {
          run(E.split(s, high.i));
          continue;
        }
        // Out of energy: there is always a quick game to play.
        while (E.energyNow(s, now) < 1 + waste) {
          s = E.gainEnergy(s, 17, now += 75_000).state;
          stats.games++;
        }
        // A less careful player takes more than is needed.
        for (let extra = rng() < waste % 1 ? Math.ceil(waste) : Math.floor(waste); extra > 0; extra--) s = E.gainEnergy(s, -1, now).state;
        run(E.tapGenerator(s, s.board.findIndex(p => p?.id === chain.gen), rng, now));
        stats.taps++;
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
  for (const i of partsFor(r)) {
    let x: number;
    [s, x] = produce(s, i, rng, new Set([...busy, ...at]), stats);
    at.push(x);
  }
  if (isVessel(r.via)) {
    // Sometimes bring the bowl to the food instead.
    let bowl = at.pop()!;
    for (const x of at) {
      if (rng() < 0.3) { run(E.drop(s, bowl, x)); bowl = x; } else run(E.drop(s, x, bowl));
    }
    if (s.board[bowl]!.hold?.length) run(E.start(s, bowl));
    assert.equal(s.board[bowl]!.id, id);
    return [s, bowl];
  }
  const device = s.board.findIndex(p => p?.id === r.via);
  for (const x of at) run(E.drop(s, x, device));
  // When something bigger could come of it, a tap says that this is all.
  if (!s.board[device]!.cook) { run(E.start(s, device)); stats.starts++; }
  assert.equal(s.board[device]!.cook, id);
  const done = E.finishCooking(s, device);
  run(done);
  const e = done.events.find(ev => ev.t === "cooked")!;
  return [s, (e as { to: number }).to];
}

/** Every order from the first level to past the last unlock can be filled. */
export function playThrough(seeds: number[], habits: { waste?: number; puzzles?: boolean } = {}): { games: number[]; low: number[] } {
  waste = habits.waste ?? 0;
  const gamesAt: number[] = [], lowAt: number[] = [];
  for (const seed of seeds) {
    const rng = seeded(seed);
    now = 1_800_000_000_000;
    let s = E.newGame(rng);
    let riddles = 0;
    const ordered = new Set<string>();
    const perLevel: Record<number, number> = {};
    const stats = { taps: 0, peak: 0, binned: 0, pours: 0, starts: 0, games: 0 };
    let before = 0;
    while (s.level < MAX_UNLOCK + 2) {
      if (!s.open) {
        assert.equal(s.orders.length, 0);
        gamesAt[s.level - 1] = (gamesAt[s.level - 1] ?? 0) + (stats.games - before) / seeds.length;
        lowAt[s.level] = (lowAt[s.level] ?? 0) + E.energyNow(s, now) / seeds.length;
        before = stats.games;
        s = E.openDoors(s, rng).state;
        check(s);
      }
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
      moves = 0;
      const got: number[] = [];
      for (const i of order.items) {
        let at: number;
        [s, at] = produce(s, i, rng, new Set(got), stats);
        got.push(at);
        ordered.add(i);
      }
      assert.ok(E.orderReady(order, E.stock(s)));
      perLevel[s.level] = (perLevel[s.level] ?? 0) + 1;
      const r = E.serve(s, order.uid, rng, now);
      assert.equal(r.events[0].t, "serve");
      s = r.state;
      // Work out any secret dish the moment it is asked for.
      for (const [i, secret] of Object.entries(s.secrets))
        for (let step = secret.step; step < 2; step++) {
          const need = E.stepNeeds(Number(i), step);
          s = E.experiment(s, Number(i), need.foods, need.via, now += 60_000).state;
          assert.equal(s.secrets[Number(i)].step, step + 1);
        }
      // Win each level's puzzle, so its dish is ordered too.
      if (habits.puzzles !== false) for (const q of PUZZLES) if (q.level <= s.level && !s.puzzles[q.level]?.done) s = E.winPuzzle(s, q.level, now += 90_000).state;
      // A second one of a few things: any more and there is no room left to cook.
      const wish = E.upgrades(s).find(u => u.cost <= s.coins && (s.extra.length < 3 || !u.key.startsWith("dev:")));
      if (wish && rng() < 0.5) s = E.buy(s, wish.key, rng).state;
      // Clear leftovers now and then, as a player would.
      if (s.board.filter(Boolean).length > 45) s.board.forEach((p, i) => p && ITEMS[p.id].kind === "food" && rng() < 0.6 && (s = E.bin(s, i).state));
      check(s);
    }
    console.log(`seed ${seed}: served ${s.served}, taps/order ${(stats.taps / s.served).toFixed(1)}, fullest board ${stats.peak}, binned ${stats.binned}, bottles ${stats.pours}, taps to start ${stats.starts}, dishes ordered ${ordered.size}, riddles ${riddles}, secret dishes ${Object.keys(s.secrets).length}, quick games ${stats.games}, hours ${((now - 1_800_000_000_000) / 3_600_000).toFixed(0)}, coins ${s.coins}, orders per level ${Object.values(perLevel).join(" ")}`);
    for (const [level, n] of Object.entries(perLevel)) assert.equal(n, E.guestsFor(+level), `customers at level ${level}`);
  }
  return { games: gamesAt, low: lowAt };
}
