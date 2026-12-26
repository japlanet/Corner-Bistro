import test from "node:test";
import assert from "node:assert/strict";
import { CHAINS, DEVICES, FOODS, GENS, ITEMS, MAX_UNLOCK, RECIPES, RECIPE_FOR, REGULARS, effort, handRecipe, unlockLevel, usedIn } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState, Result, Rng } from "./engine.ts";
import { parseSave } from "./save.ts";
import { readFileSync } from "node:fs";
import { ART_IDS } from "../art/art.ts";
import * as P from "./puzzles.ts";
import { PUZZLES } from "./puzzles.ts";
import { CLUES, MOST_ANSWERS, factsOf, fits, fitsAll, isDish, writeRiddle } from "./riddles.ts";
import { PEOPLE_COUNT } from "../art/people.ts";
import { ART_VERSION } from "../art/version.ts";

function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Things that must hold after every action, whatever the player does. */
function check(s: GameState) {
  assert.equal(s.board.length, E.CELLS);
  const pieces = [...s.board, ...s.storage].filter(p => p !== null);
  assert.equal(new Set(pieces.map(p => p.uid)).size, pieces.length, "duplicate uid");
  for (const p of pieces) assert.ok(ITEMS[p.id], p.id);
  for (const g of GENS) assert.equal(pieces.filter(p => p.id === g.id).length, g.level <= s.level ? 1 : 0, g.id);
  for (const d of DEVICES) assert.equal(pieces.filter(p => p.id === d.id).length, (d.level <= s.level ? 1 : 0) + (s.extra.includes(d.id) ? 1 : 0), d.id);
  assert.equal(s.orders.length, s.tables);
  assert.equal(new Set(s.orders.map(o => o.person)).size, s.orders.length);
  for (const o of s.orders) for (const i of o.items) assert.ok(ITEMS[i].serve && unlockLevel(i) <= s.level && E.isKnown(s, i), i);
  for (const p of pieces) assert.ok(E.isKnown(s, p.id), `${p.id} made before it was worked out`);
  assert.ok(s.coins >= 0);
}

test("every recipe is well formed", () => {
  const seen = new Set<string>();
  for (const r of RECIPES) {
    assert.ok(!seen.has(r.out), `two recipes for ${r.out}`);
    seen.add(r.out);
    assert.ok(r.via === "hand" || DEVICES.some(d => d.id === r.via), r.via);
    for (const i of r.inputs) assert.equal(ITEMS[i]?.kind, "food", `${r.out} needs ${i}`);
    assert.equal(new Set(r.inputs).size, r.inputs.length);
    if (r.via === "hand") assert.equal(r.inputs.length, 2);
  }
});

test("no two recipes can be confused", () => {
  for (const a of RECIPES)
    for (const b of RECIPES) {
      if (a === b || a.via !== b.via) continue;
      assert.ok(!a.inputs.every(i => b.inputs.includes(i)), `${a.out} would start before ${b.out} is complete`);
    }
});

test("everything has a drawing that has been painted", () => {
  const pub = new URL("../../public/", import.meta.url);
  const list: string[] = JSON.parse(readFileSync(new URL("art/list.json", pub), "utf8"));
  for (const id of Object.keys(ITEMS)) assert.ok(ART_IDS.includes(id), `no drawing for ${id}`);
  for (const id of [...ART_IDS, "scene"]) assert.ok(list.includes(id), `run tools/render-art.mjs: ${id} is not painted`);
  for (const id of list) assert.ok(readFileSync(new URL(`art/${id}.webp`, pub)).length > 300, id);
  assert.equal(PEOPLE_COUNT, E.PEOPLE);
  assert.ok(readFileSync(new URL("sw.js", pub), "utf8").includes(`const ART = "${ART_VERSION}"`));
});

test("nothing is a dead end", () => {
  for (const f of FOODS) {
    let useful = f.serve || usedIn(f.id, () => true).length > 0;
    if (f.chain) useful ||= CHAINS[f.chain].items.indexOf(f.id) < CHAINS[f.chain].items.length - 1;
    assert.ok(useful, `${f.name} leads nowhere`);
  }
});

test("merging, combining, cooking and undoing", () => {
  let s = E.newGame(seeded(1));
  const put = (at: number, id: string) => (s.board[at] = { uid: s.nextUid++, id });
  put(0, "bean2");
  put(1, "bean2");
  s = E.drop(s, 0, 1).state;
  assert.equal(s.board[1]!.id, "bean3");
  const machine = s.board.findIndex(p => p?.id === "d-coffee");
  s = E.drop(s, 1, machine).state;
  assert.equal(s.board[machine]!.cook, "espresso");
  const done = E.finishCooking(s, machine);
  s = done.state;
  const cup = s.board.findIndex(p => p?.id === "espresso");
  assert.ok(cup >= 0);
  put(0, "milk1");
  s = E.drop(s, 0, cup).state;
  assert.equal(s.board[cup]!.id, "latte");
  s = E.bin(s, cup).state;
  assert.equal(s.board[cup], null);
  s = E.undoBin(s).state;
  assert.ok(s.board.some(p => p?.id === "latte"));
  assert.equal(E.bin(s, machine).events[0].t, "nope");
  put(0, "bean3");
  s = E.split(s, 0).state;
  assert.equal(s.board.filter(p => p?.id === "bean2").length, 2);
});

test("a full board never swallows cooked food", () => {
  let s = E.newGame(seeded(2));
  const machine = s.board.findIndex(p => p?.id === "d-coffee");
  s.board[machine]!.cook = "espresso";
  for (let i = 0; i < E.CELLS; i++) s.board[i] ??= { uid: s.nextUid++, id: "tea1" };
  const r = E.finishCooking(s, machine);
  assert.equal(r.state.board[machine]!.cook, "espresso");
  s = E.bin(r.state, 0).state;
  assert.equal(E.finishCooking(s, machine).state.board[0]!.id, "espresso");
});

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

test("every order from the first level to well past the last unlock can be filled", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rng = seeded(seed);
    let s = E.newGame(rng);
    let riddles = 0;
    const ordered = new Set<string>();
    const perLevel: Record<number, number> = {};
    const stats = { taps: 0, peak: 0, binned: 0 };
    while (s.level < MAX_UNLOCK + 6) {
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
});

test("random fiddling never breaks anything", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const rng = seeded(seed * 77);
    let s = E.newGame(rng);
    s.level = 1 + Math.floor(rng() * 20);
    s = parseSave(JSON.stringify(s))!;
    s.coins = 3000;
    const any = (n: number) => Math.floor(rng() * n);
    for (let i = 0; i < 4000; i++) {
      const at = any(E.CELLS);
      const roll = rng();
      const ups = E.upgrades(s);
      if (roll < 0.4) s = E.drop(s, at, any(E.CELLS)).state;
      else if (roll < 0.7) s = E.tapGenerator(s, s.board.findIndex(p => p && ITEMS[p.id].kind === "gen" && rng() < 0.4), rng).state;
      else if (roll < 0.75) s = E.finishCooking(s, at).state;
      else if (roll < 0.78) s = E.emptyDevice(s, at).state;
      else if (roll < 0.81) s = E.split(s, at).state;
      else if (roll < 0.85) s = E.store(s, at).state;
      else if (roll < 0.88) s = E.unstore(s, any(10)).state;
      else if (roll < 0.93) s = E.bin(s, at).state;
      else if (roll < 0.94) s = E.undoBin(s).state;
      else if (roll < 0.96) s = E.swapOrder(s, s.orders[any(s.orders.length)].uid, rng).state;
      else if (roll < 0.97 && ups.length) s = E.buy(s, ups[any(ups.length)].key, rng).state;
      else if (roll < 0.98) {
        const pantry = E.pantryFor(s);
        const who = any(16);
        s = E.experiment(s, who, [pantry[any(pantry.length)], pantry[any(pantry.length)]], DEVICES[any(10)].id).state;
        if (rng() < 0.3) s = E.askHint(s, who, rng).state;
        const menu = E.menuFor(s);
        s = E.chooseDish(s, s.orders[any(s.orders.length)].uid, rng() < 0.2 ? null : menu[any(menu.length)]).state;
      } else for (const o of s.orders) if (E.orderReady(o, E.stock(s))) { s = E.serve(s, o.uid, rng).state; break; }
      check(s);
    }
    const back = parseSave(JSON.stringify(s))!;
    assert.ok(back);
    check(back);
  }
});

test("secret dishes: hidden until solved, honest reactions, hints always lead there", () => {
  assert.equal(REGULARS.length, E.PEOPLE);
  for (let who = 0; who < REGULARS.length; who++) {
    let s = E.newGame(seeded(who));
    s.level = unlockLevel(REGULARS[who].dish);
    s.secrets[who] = { step: 0, tries: [], hints: [] };
    const pantry = E.pantryFor(s);
    for (let step = 0; step < 2; step++) {
      const need = E.stepNeeds(who, step);
      const made = REGULARS[who].steps[step].out;
      assert.ok(!E.isKnown(s, made));
      assert.ok(need.foods.every(f => pantry.includes(f)), `${made} needs something not in the pantry`);
      // One right food, cooked the wrong way.
      const wrong = E.experiment(s, who, [need.foods[0]], need.via === "hand" ? "d-oven" : "hand").state.secrets[who];
      assert.deepEqual([wrong.step, wrong.tries[0].right, wrong.tries[0].viaRight], [step, 1, false]);
      for (let i = 0; i < 5; i++) s = E.askHint(s, who).state;
      const hints = s.secrets[who].hints;
      assert.deepEqual([...hints].sort(), [...need.foods, need.via].sort());
      s = E.experiment(s, who, hints.filter(h => h !== need.via), need.via).state;
      assert.ok(E.isKnown(s, made));
    }
    assert.deepEqual(parseSave(JSON.stringify(s))!.secrets, s.secrets);
  }
  // A game saved before regulars existed still opens.
  const { visits, secrets, ...old } = E.newGame();
  assert.deepEqual(parseSave(JSON.stringify(old))!.secrets, {});
});

test("riddles are fair: true of a dish, few answers, better fits pay more", () => {
  // Every list names real dishes.
  const source = readFileSync(new URL("./riddles.ts", import.meta.url), "utf8");
  for (const [, words] of source.matchAll(/"((?:[a-z0-9]+ ){3,}[a-z0-9]+)"/g)) for (const id of words.split(" ")) assert.ok(ITEMS[id]?.serve, `riddles.ts names ${id}`);
  const real = FOODS.filter(f => isDish(f.id));
  for (const f of real) {
    for (const [a, b] of [["warm", "cold"], ["sweet", "savoury"], ["drink", "eat"]]) {
      assert.ok(!(CLUES[a].fit(f.id) === true && CLUES[b].fit(f.id) === true), `${f.id} is both ${a} and ${b}`);
      if (a !== "sweet" || CLUES.eat.fit(f.id) === true) assert.ok(fits(a, f.id) || fits(b, f.id), `${f.id} is neither ${a} nor ${b}`);
    }
  }
  assert.ok(factsOf("cheeseburger").chains.has("egg") && !fits("nodairy", "cheeseburger") && fits("nodairy", "burger"));
  const rng = seeded(5);
  const answers: number[] = [];
  const said = new Set<string>();
  let failed = 0, total = 0;
  for (const level of [4, 5, 7, 9, 12, 15, 18, 24]) {
    const s = E.newGame(rng);
    s.level = level;
    const menu = E.menuFor(s);
    for (const dish of menu) for (let i = 0; i < 5; i++) {
      total++;
      const clues = writeRiddle(dish, menu, rng);
      if (!clues) { failed++; continue; }
      const good = menu.filter(d => fitsAll(clues, d));
      assert.equal(clues.length, 3);
      assert.ok(good.includes(dish) && good.length <= MOST_ANSWERS);
      clues.forEach(c => said.add(c));
      answers.push(good.length);
      const plain = (d: string) => E.orderReward({ uid: 0, person: 0, items: [d] }).coins;
      assert.ok(E.riddleReward(clues, dish).coins > plain(dish));
      const worse = menu.find(d => clues.every(c => !fits(c, d)));
      if (worse) assert.ok(E.riddleReward(clues, worse).coins < plain(worse));
    }
  }
  assert.deepEqual(Object.keys(CLUES).filter(c => !said.has(c)), [], "clues never used");
  console.log(`riddles: ${total - failed} written, ${failed} passed over, answers per riddle ${(answers.reduce((a, b) => a + b) / answers.length).toFixed(1)}`);
  assert.ok(failed / total < 0.25);
});

test("board puzzles: one for each level, always solvable, played by the real rules", () => {
  assert.deepEqual(PUZZLES.map(p => p.level), Array.from({ length: PUZZLES.length }, (_, i) => i + 2));
  for (const p of PUZZLES) {
    assert.ok(unlockLevel(p.dish) <= p.level && ITEMS[p.dish].puzzle === p.level, p.dish);
    let board = P.layOut(p);
    const frozen = board.filter(b => b?.ice).length;
    assert.ok(frozen >= 3 && board.some(b => b?.ice === 2), `${p.dish} has too little ice`);
    // Frozen and hidden pieces cannot be picked up; hidden ones cannot be used at all.
    board.forEach((b, i) => {
      if (b?.ice) board.forEach((_, j) => assert.equal(P.puzzleDropKind(p, board, i, j), "none"));
      if (b?.ice === 2) board.forEach((_, j) => assert.equal(P.puzzleDropKind(p, board, j, i), "none"));
    });
    // Follow hints from start to finish with real drags.
    let solved = false;
    for (let n = 0; n < 60 && !solved; n++) {
      const answer = P.solve(p, board);
      assert.ok(Array.isArray(answer) && answer.length, `${p.dish} stuck after ${n} steps`);
      const step = answer[0];
      const { squares, takeOut } = P.hintFor(board, step);
      assert.equal(takeOut, undefined);
      const drags = step.via === "hand" ? [step.at === undefined ? [squares[0], squares[1]] : [squares[1], squares[0]]] : squares.slice(0, -1).map(x => [x, squares.at(-1)!]);
      for (const [from, to] of drags) {
        const r = P.puzzleDrop(p, board, from, to);
        assert.ok(!r.events.some(e => e.t === "nope" || e.t === "move"), `${p.dish}: hint did nothing`);
        board = r.board;
        solved = r.solved;
        const ids = board.filter(b => b).map(b => b!.uid);
        assert.equal(new Set(ids).size, ids.length);
      }
    }
    assert.ok(solved);
  }
  // Winning teaches the recipe once; a puzzle left half done survives saving.
  let s = E.newGame(seeded(3));
  assert.ok(!E.isKnown(s, PUZZLES[0].dish));
  s = E.keepPuzzle(s, 2, P.layOut(PUZZLES[0]), [P.layOut(PUZZLES[0])]).state;
  assert.deepEqual(parseSave(JSON.stringify(s))!.puzzles, s.puzzles);
  const first = E.winPuzzle(s, 2);
  assert.ok(first.coins > 0 && E.isKnown(first.state, PUZZLES[0].dish));
  assert.equal(E.winPuzzle(first.state, 2).coins, 0);
});

test("puzzle hints always give a move that works, however the board was left", () => {
  const rng = seeded(11);
  let takeOuts = 0, checked = 0;
  for (const p of PUZZLES) {
    for (let game = 0; game < 25; game++) {
      let board = P.layOut(p);
      // Fiddle: any useful-looking drops, right or wrong, including food left in devices.
      for (let n = Math.floor(rng() * 9); n > 0; n--) {
        const drops = board.flatMap((a, i) => (a ? board.flatMap((_, j) => (["merge", "combine", "insert"].includes(P.puzzleDropKind(p, board, i, j)) ? [[i, j]] : [])) : []));
        if (!drops.length) break;
        const [i, j] = drops[Math.floor(rng() * drops.length)];
        const r = P.puzzleDrop(p, board, i, j);
        if (r.solved) break;
        board = r.board;
      }
      if (!Array.isArray(P.solve(p, board))) continue;
      // From there, doing only what hints say must finish it.
      let solved = false;
      for (let n = 0; n < 80 && !solved; n++) {
        const answer = P.solve(p, board);
        assert.ok(Array.isArray(answer) && answer.length, `${p.dish}: a hint led to a dead end`);
        const { squares, takeOut } = P.hintFor(board, answer[0]);
        checked++;
        if (takeOut !== undefined) {
          takeOuts++;
          assert.ok(board[takeOut]!.hold!.length);
          const food = (b: P.PuzzleBoard) => b.reduce((sum, x) => sum + (x ? 1 + (x.hold?.length ?? 0) : 0), 0);
          const before = food(board);
          board = P.puzzleEmpty(p, board, takeOut).board;
          assert.equal(food(board), before);
          continue;
        }
        const target = answer[0].at === undefined ? squares.at(-1)! : squares[0];
        const from = squares.find(x => x !== target)!;
        assert.ok(["merge", "combine", "insert"].includes(P.puzzleDropKind(p, board, from, target)), `${p.dish}: hint does nothing`);
        const r = P.puzzleDrop(p, board, from, target);
        board = r.board;
        solved = r.solved;
      }
      assert.ok(solved, p.dish);
    }
  }
  assert.ok(takeOuts > 20 && checked > 1000, `${takeOuts} of ${checked}`);
});

test("damaged saves are refused, not half-loaded", () => {
  assert.equal(parseSave(null), null);
  assert.equal(parseSave("{"), null);
  assert.equal(parseSave('{"v":1,"board":[]}'), null);
});

test("content summary", () => {
  const n = (serve: boolean) => FOODS.filter(f => f.serve === serve).length;
  const hardest = [...FOODS].filter(f => f.serve).sort((a, b) => effort(b.id) - effort(a.id)).slice(0, 5).map(f => `${f.name} ${effort(f.id)}`);
  console.log(`${FOODS.length} foods, ${n(true)} can be ordered; hardest: ${hardest.join(", ")}`);
  assert.equal(handRecipe("milk1", "espresso", () => true)?.out, "latte");
});
