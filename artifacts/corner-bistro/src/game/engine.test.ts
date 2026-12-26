import test from "node:test";
import assert from "node:assert/strict";
import { CHAINS, DEVICES, FAVOURITES, FOODS, GENS, ITEMS, MAX_UNLOCK, NAMES, RECIPES, RECIPE_FOR, effort, handRecipe, newAt, unlockLevel, usedIn } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState, Result } from "./engine.ts";
import { check, seeded } from "./testing.ts";
import { parseSave } from "./save.ts";
import { readFileSync } from "node:fs";
import { ART_IDS } from "../art/art.ts";
import * as P from "./puzzles.ts";
import { PUZZLES } from "./puzzles.ts";
import { CLUES, FEEL, MOST_ANSWERS, factsOf, fits, fitsAll, isDish, writeRiddle } from "./riddles.ts";
import { PEOPLE_COUNT } from "../art/people.ts";
import { ART_VERSION } from "../art/version.ts";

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

test("every level up to the last brings something new", () => {
  for (let level = 2; level <= MAX_UNLOCK; level++) assert.ok(newAt(level).length >= 2, `level ${level} adds ${newAt(level)}`);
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
  s.level = 5;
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
  s = E.split(s, s.board.findIndex(p => p?.id === "latte")).state;
  assert.ok(["espresso", "milk1"].every(id => s.board.some(p => p?.id === id)), "a combination comes apart");
  s = { ...s, board: s.board.map(p => (p && ITEMS[p.id].kind === "food" ? null : p)) };
  put(0, "bean3");
  s = E.split(s, 0).state;
  assert.equal(s.board.filter(p => p?.id === "bean2").length, 2);
});

test("what the orders need: counted once, seen inside devices, never merged away by a hint", () => {
  const s = E.newGame(seeded(1));
  s.level = 12;
  const order = (...items: string[]) => ({ uid: s.nextUid++, person: 0, items });
  const put = (at: number, id: string) => (s.board[at] = { uid: s.nextUid++, id });
  s.orders = [order("cookie")];
  put(0, "flour2");
  assert.deepEqual([...E.needs(s).chains.keys()], ["sweet"]);
  s.board[0] = { uid: s.nextUid++, id: "d-oven", hold: ["flour2"] };
  assert.deepEqual([...E.needs(s).chains.keys()], ["sweet"], "flour already in the oven is not fetched again");
  // The same flour in a pan makes no cookies, so more is needed.
  s.board[0] = { uid: s.nextUid++, id: "d-pan", hold: ["flour2"] };
  assert.ok(E.needs(s).chains.has("flour"));
  // An espresso somebody ordered is not an ingredient for someone else's latte.
  s.orders = [order("latte"), order("espresso")];
  s.board[0] = null;
  put(1, "espresso");
  put(2, "milk1");
  assert.equal(E.advise(s), null);
  // Two cups of tea for two people are not a pair to merge.
  s.board[0] = null;
  s.orders = [order("tea3"), order("tea3")];
  put(1, "tea3");
  put(2, "tea3");
  assert.equal(E.needs(s).keep.get("tea3")!.count, 2);
  assert.equal(E.advise(s), null);
  put(3, "tea3");
  put(4, "tea3");
  assert.equal(E.advise(s)!.kind, "merge");
  // Cooking what was ordered comes before tidying.
  s.orders = [order("espresso")];
  put(5, "bean3");
  assert.deepEqual([E.advise(s)!.kind, E.advise(s)!.id], ["insert", "espresso"]);
});

test("food a device cannot take is refused, and nothing moves", () => {
  const s = E.newGame(seeded(1));
  s.board[0] = { uid: s.nextUid++, id: "tea2" };
  const machine = s.board.findIndex(p => p?.id === "d-coffee");
  const r = E.drop(s, 0, machine);
  assert.equal(r.state, s);
  assert.equal(r.events[0].t, "refuse");
});

test("a dish just won is ordered before long", () => {
  for (let seed = 1; seed <= 10; seed++) {
    const rng = seeded(seed);
    let s = E.newGame(rng);
    s.level = 14;
    s = E.winPuzzle(s, 13).state;
    let asked = false;
    for (let i = 0; i < 6 && !asked; i++) {
      s = E.swapOrder(s, s.orders[i % 3].uid, rng).state;
      asked = s.orders.some(o => o.items.includes(P.PUZZLES.find(p => p.level === 13)!.dish));
    }
    assert.ok(asked, `seed ${seed}`);
  }
});

test("the stall page lists exactly what comes out", () => {
  const rng = seeded(3);
  for (const g of GENS) for (let level = 1; level <= E.MAX_GEN_LEVEL; level++) for (const chain of g.chains) {
    const s = { ...E.newGame(rng), genLevel: { [g.id]: level }, focus: { [g.id]: chain }, orders: [] };
    s.board[0] = { uid: s.nextUid++, id: g.id };
    const got = new Set<number>();
    for (let i = 0; i < 120; i++) for (const e of [E.tapGenerator(s, 0, rng)]) got.add(ITEMS[e.state.board[(e.events[0] as { to: number }).to]!.id].tier! - 1);
    assert.deepEqual([...got].sort(), E.givesSteps(chain, level), `${g.id} ${chain} level ${level}`);
  }
});

test("ingredients waiting in storage come back for the order that needs them", () => {
  const s = E.newGame(seeded(1));
  s.level = 12;
  s.orders[0].items = ["cookie"];
  s.storage.push({ uid: s.nextUid++, id: "flour2" }, { uid: s.nextUid++, id: "tea2" });
  assert.deepEqual(E.shelved(s, [s.orders[0]]), ["flour2"]);
  const r = E.fetchFor(s, s.orders[0].uid).state;
  assert.deepEqual(r.storage.map(p => p.id), ["tea2"]);
  assert.ok(r.board.some(p => p?.id === "flour2"));
});

test("a second device sells back for what it cost, and the first never can", () => {
  let s = E.newGame(seeded(4));
  s.coins = 500;
  s = E.buy(s, "dev:d-coffee").state;
  assert.ok(s.coins < 500 && s.extra.length === 1);
  const at = s.board.findIndex(p => p?.id === "d-coffee");
  s.board[at]!.hold = ["bean3"];
  assert.equal(E.bin(s, at).events[0].t, "nope");
  s.board[at]!.hold = [];
  s = E.bin(s, at).state;
  assert.equal(s.coins, 500);
  check(s);
  assert.equal(E.bin(s, s.board.findIndex(p => p?.id === "d-coffee")).events[0].t, "nope");
});

test("café looks: paid for once, kept in the save", () => {
  let s = E.newGame(seeded(4));
  assert.equal(E.setLook(s, "garden").events[0].t, "nope");
  s.coins = 450;
  s = E.setLook(s, "garden").state;
  assert.deepEqual([s.coins, s.look], [50, "garden"]);
  s = E.setLook(E.setLook(s, "").state, "garden").state;
  assert.equal(s.coins, 50);
  assert.equal(parseSave(JSON.stringify(s))!.look, "garden");
});

test("a second favourite is only asked for once the first is solved", () => {
  const s = E.newGame(seeded(4));
  s.level = 40;
  assert.equal(E.nextFavourite(s, 3), 3);
  s.secrets[3] = { step: 1, tries: [], hints: [] };
  assert.equal(E.nextFavourite(s, 3), -1);
  s.secrets[3].step = 2;
  assert.equal(E.nextFavourite(s, 3), 3 + NAMES.length);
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

test("random fiddling never breaks anything", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const rng = seeded(seed * 77);
    let s = E.newGame(rng);
    s.level = 1 + Math.floor(rng() * 42);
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
        const who = any(FAVOURITES.length);
        s = E.experiment(s, who, [pantry[any(pantry.length)], pantry[any(pantry.length)]], DEVICES[any(DEVICES.length)].id).state;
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
  assert.equal(NAMES.length, E.PEOPLE);
  assert.deepEqual(FAVOURITES.map(f => f.person), [...NAMES.keys(), ...NAMES.keys()]);
  for (let who = 0; who < FAVOURITES.length; who++) {
    let s = E.newGame(seeded(who));
    s.level = unlockLevel(FAVOURITES[who].dish);
    s.secrets[who] = { step: 0, tries: [], hints: [] };
    const pantry = E.pantryFor(s);
    for (let step = 0; step < 2; step++) {
      const need = E.stepNeeds(who, step);
      const made = FAVOURITES[who].steps[step].out;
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
  const source = readFileSync(new URL("./riddles.ts", import.meta.url), "utf8").replace(/export const FEEL[\s\S]*?\n};/, "");
  for (const id of Object.keys(FEEL)) assert.ok(ITEMS[id]?.serve, `FEEL names ${id}`);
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
  for (const level of [4, 5, 7, 9, 12, 15, 18, 22, 26, 30, 35, 41]) {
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

test("fruit and oven clues know the later stalls and devices", () => {
  for (const f of FOODS.filter(f => isDish(f.id))) {
    const uses = (id: string, chain: string): boolean => ITEMS[id].chain === chain || !!RECIPE_FOR[id]?.inputs.some(i => uses(i, chain));
    if (uses(f.id, "trop")) assert.ok(CLUES.fruit.fit(f.id), `${f.id} is fruity`);
    if (RECIPE_FOR[f.id]?.via === "d-clay") assert.ok(CLUES.baked.fit(f.id) && !CLUES.nooven.fit(f.id), `${f.id} is baked`);
  }
});

test("equipment new to an old save is supplied and reported", () => {
  const s = E.newGame(seeded(2));
  s.level = 25;
  const added: string[] = [];
  const back = parseSave(JSON.stringify(s), added)!;
  check(back);
  assert.ok(added.includes("d-wok") && !added.includes("g-coffee"));
  const again: string[] = [];
  parseSave(JSON.stringify(back), again);
  assert.deepEqual(again, []);
});

test("a save with odd parts is repaired, not thrown away", () => {
  const s = E.newGame(seeded(2));
  s.level = 12;
  const good = JSON.stringify(parseSave(JSON.stringify(s)));
  const hurt = (change: (x: any) => void) => {
    const x = JSON.parse(good);
    change(x);
    const back = parseSave(JSON.stringify(x));
    assert.ok(back);
    check(back);
    return back;
  };
  hurt(x => { x.orders[0] = { uid: 1 }; });
  hurt(x => { x.nextUid = 1; });
  hurt(x => { delete x.justWon; delete x.shopSeen; });
  assert.equal(hurt(x => { x.focus = { "g-coffee": "nonsense" }; }).focus["g-coffee"], undefined);
  assert.equal(hurt(x => { x.genLevel = { "g-coffee": "x" }; }).genLevel["g-coffee"], 1);
  assert.deepEqual(hurt(x => { x.secrets = { 0: { step: 0, tries: [null, { foods: ["bean3"], via: "nope" }], hints: ["nope"] } }; }).secrets[0], { step: 0, tries: [], hints: [] });
  hurt(x => { x.extra = ["d-oven"]; });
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
