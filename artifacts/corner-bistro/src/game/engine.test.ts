import test from "node:test";
import assert from "node:assert/strict";
import { CHAINS, DEVICES, FAVOURITES, FOODS, GENS, ITEMS, MAX_UNLOCK, NAMES, RECIPES, STAND_LEVEL, RECIPE_FOR, MOST_STEPS, deviceMatches, effort, isVessel, newAt, orderedFrom, stepsBehind, unlockLevel, usedIn } from "./content.ts";
import * as E from "./engine.ts";
import type { GameState } from "./engine.ts";
import { check, seeded } from "./testing.ts";
import { isHandSave, parseSave } from "./save.ts";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { ART_IDS } from "../art/art.ts";
import * as P from "./puzzles.ts";
import { PUZZLES } from "./puzzles.ts";
import { CLUES, fitsAll, isDish } from "./riddles.ts";
import { PEOPLE_COUNT } from "../art/people.ts";
import { ART_VERSION } from "../art/version.ts";

/** Everything that goes into some food, down to what stalls and devices give. */
const raw = (ids: string[]): string[] => ids.flatMap(i => (RECIPE_FOR[i]?.via === "d-board" ? raw(RECIPE_FOR[i].inputs) : [i])).sort();

test("every recipe is well formed", () => {
  const seen = new Set<string>();
  for (const r of RECIPES) {
    assert.equal(seen.has(r.out), !!r.alt, `a second recipe for ${r.out} must be marked`);
    seen.add(r.out);
    assert.ok(r.via === "merge" || r.via === "empty" || isVessel(r.via) || DEVICES.some(d => d.id === r.via), r.via);
    for (const i of r.inputs) assert.equal(ITEMS[i]?.kind, "food", `${r.out} needs ${i}`);
    if (r.via === "merge") assert.deepEqual(r.inputs, [r.inputs[0], r.inputs[0]]);
    else assert.equal(new Set(r.inputs).size, r.inputs.length);
    // Two ways to one drink end up with the same things in it.
    if (r.alt) assert.deepEqual(raw(r.inputs), raw(RECIPE_FOR[r.out].inputs), r.out);
  }
});

test("no two recipes can be confused", () => {
  const seen = new Map<string, string>();
  for (const r of RECIPES) {
    const key = r.via + ":" + [...r.inputs].sort().join();
    assert.ok(!seen.has(key), `${r.out} is made just like ${seen.get(key)}`);
    seen.set(key, r.out);
  }
});

test("no dish takes more than four steps, and merge lines are long", () => {
  assert.equal(MOST_STEPS, 4);
  for (const f of FOODS) if (!f.chain && !f.tool) assert.ok(stepsBehind(f.id) <= MOST_STEPS, `${f.name} takes ${stepsBehind(f.id)} steps`);
  for (const [id, c] of Object.entries(CHAINS)) if (id !== "glass") assert.ok(c.items.length >= 5, `${c.name} is short`);
  for (const id of ["meat", "chick", "fish", "berry", "orchard", "salad", "root", "green"]) assert.ok(CHAINS[id].items.length >= 7, id);
});

test("everything has a drawing that has been painted", () => {
  const pub = new URL("../../public/", import.meta.url);
  const versions: Record<string, string> = JSON.parse(readFileSync(new URL("art/list.json", pub), "utf8"));
  const list = Object.keys(versions);
  for (const id of Object.keys(ITEMS)) assert.ok(ART_IDS.includes(id), `no drawing for ${id}`);
  for (const id of [...ART_IDS, "scene"]) assert.ok(list.includes(id), `run tools/render-art.mjs: ${id} is not painted`);
  for (const id of list) {
    const file = readFileSync(new URL(`art/${id}.webp`, pub));
    assert.ok(file.length > 300, id);
    // Pictures from before each had its own version share this one.
    if (versions[id] !== "0175a3dd63") assert.equal(createHash("sha256").update(file).digest("hex").slice(0, 8), versions[id], `${id}: list.json has another version`);
  }
  assert.equal(PEOPLE_COUNT, E.PEOPLE);
  assert.ok(readFileSync(new URL("sw.js", pub), "utf8").includes(`const ART = "${ART_VERSION}"`));
});

test("every level up to the last brings something new", () => {
  for (let level = 2; level <= MAX_UNLOCK; level++) assert.ok(newAt(level).length >= 2, `level ${level} adds ${newAt(level)}`);
});

test("equipment is useful from the day it arrives", () => {
  for (const d of DEVICES) assert.ok(FOODS.some(f => f.serve && !f.secret && !f.puzzle && RECIPE_FOR[f.id]?.via === d.id && orderedFrom(f.id) === d.level), `${d.name} has nothing to make at level ${d.level}`);
});

test("nothing is a dead end", () => {
  for (const f of FOODS) {
    let useful = f.serve || usedIn(f.id, () => true).length > 0;
    if (f.chain) useful ||= CHAINS[f.chain].items.indexOf(f.id) < CHAINS[f.chain].items.length - 1;
    assert.ok(useful, `${f.name} leads nowhere`);
  }
});

test("merging, cooking, putting together and undoing", () => {
  let s = E.newGame(seeded(1));
  s.level = 5;
  const put = (at: number, id: string) => (s.board[at] = { uid: s.nextUid++, id });
  put(0, "bean2");
  put(1, "bean2");
  s = E.drop(s, 0, 1).state;
  assert.equal(s.board[1]!.id, "bean3");
  const machine = s.board.findIndex(p => p?.id === "d-coffee"), station = s.board.findIndex(p => p?.id === "d-board");
  s = E.drop(s, 1, machine).state;
  assert.equal(s.board[machine]!.cook, "espresso");
  s = E.finishCooking(s, machine).state;
  const cup = s.board.findIndex(p => p?.id === "espresso");
  assert.ok(cup >= 0);
  put(0, "milk1");
  // Nothing goes together by hand: the two only change places, and the player is told where to take them.
  assert.equal(E.dropKind(s, 0, cup), "swap");
  const swapped = E.drop(s, 0, cup);
  assert.ok(swapped.events.some(e => e.t === "together"));
  assert.deepEqual([swapped.state.board[0]!.id, swapped.state.board[cup]!.id], ["espresso", "milk1"]);
  s.orders = [{ uid: 900, person: 0, items: ["latte"] }];
  s = E.drop(s, cup, station).state;
  s = E.drop(s, 0, station).state;
  assert.equal(s.board[station]!.cook, "latte");
  s = E.finishCooking(s, station).state;
  const latte = s.board.findIndex(p => p?.id === "latte");
  assert.equal(E.split(s, latte).state, s, "a finished drink does not come apart");
  s = E.bin(s, latte).state;
  assert.equal(s.board[latte], null);
  s = E.undoBin(s).state;
  assert.ok(s.board.some(p => p?.id === "latte"));
  assert.equal(E.bin(s, machine).events[0].t, "nope");
  s = { ...s, board: s.board.map(p => (p && ITEMS[p.id].kind === "food" ? null : p)) };
  put(0, "bean3");
  s = E.split(s, 0).state;
  assert.equal(s.board.filter(p => p?.id === "bean2").length, 2);
});

test("what could be a dish or the start of a bigger one waits for a tap", () => {
  const fill = (order: string, foods: string[]) => {
    let s = kitchen(40, [[order]], ["d-board"]);
    for (const id of foods) {
      s.board[1] = { uid: s.nextUid++, id };
      assert.equal(E.dropKind(s, 1, 0), "insert", id);
      s = E.drop(s, 1, 0).state;
    }
    return s;
  };
  // Somebody wants the small one: it is made at once.
  assert.equal(fill("latte", ["espresso", "milk1"]).board[0]!.cook, "latte");
  // Somebody wants the bigger one: it waits for the syrup, then goes by itself.
  let s = fill("single-latte-caramel", ["espresso", "milk1"]);
  assert.equal(s.board[0]!.cook, undefined);
  assert.equal(fill("single-latte-caramel", ["syr2", "milk1", "espresso", "ice2"]).board[0]!.cook ?? "", "");
  // Nobody wants either: a tap makes what is there.
  s = fill("bread", ["espresso", "milk1"]);
  assert.equal(E.readyIn(s.board[0], id => E.canMake(s, id)), "latte");
  const made = E.start(s, 0).state;
  assert.equal(made.board[0]!.cook, "latte");
  // An empty or unfinished one has nothing to tap for.
  const lone = fill("bread", ["bread"]);
  assert.equal(E.start(lone, 0).state, lone);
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
  const stall = s.board.findIndex(p => p?.id === "g-coffee");
  assert.deepEqual(E.advise(s), { squares: [stall, stall], kind: "tap", id: "g-coffee" });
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

test("coffee: milk, syrup and ice in any order", () => {
  let s = E.newGame(seeded(1));
  s.level = 20;
  s = { ...s, board: s.board.map(() => null) };
  const put = (at: number, id: string) => (s.board[at] = { uid: s.nextUid++, id });
  const mixes = [["milk1", "syr2", "ice2"], ["ice2", "milk1", "syr2"], ["syr2", "ice2", "milk1"], ["syr2", "milk1", "ice2"], ["ice2", "syr2", "milk1"], ["milk1", "ice2", "syr2"]];
  for (const [base, dish] of [["espresso", "single-latte-caramel-ice"], ["decaf", "decaf-latte-caramel-ice"], ["xlcoffee", "xl-latte-caramel-ice"]])
    for (const extras of mixes) {
      s.orders = [{ uid: 999, person: 0, items: [dish] }];
      s.board[0] = { uid: s.nextUid++, id: "d-board", hold: [] };
      for (const x of [extras[0], base, ...extras.slice(1)]) {
        put(1, x);
        assert.equal(E.dropKind(s, 1, 0), "insert", x);
        s = E.drop(s, 1, 0).state;
      }
      assert.equal(s.board[0]!.cook, dish, extras.join());
    }
  // What has been started counts, whichever way round: a caramel coffee only needs milk.
  s.orders = [{ uid: 999, person: 0, items: ["single-latte-caramel"] }];
  s.board = s.board.map(() => null);
  put(0, "single-caramel");
  put(1, "milk1");
  s.board[2] = { uid: s.nextUid++, id: "d-board", hold: [] };
  assert.deepEqual([[...E.needs(s).chains], E.advise(s)!.kind, E.advise(s)!.id], [[], "insert", "single-latte-caramel"]);
});

test("the prep station takes the parts of a sandwich in any order", () => {
  const rng = seeded(4);
  for (let go = 0; go < 20; go++) {
    let s = kitchen(40, [["chickenbacon"]], ["d-board"]);
    for (const id of [...RECIPE_FOR.chickenbacon.inputs].sort(() => rng() - 0.5)) {
      s.board[1] = { uid: s.nextUid++, id };
      assert.equal(E.dropKind(s, 1, 0), "insert", id);
      s = E.drop(s, 1, 0).state;
    }
    assert.equal(s.board[0]!.cook, "chickenbacon");
  }
});

test("dough: two empty bottles make a bowl, and mixing uses it up", () => {
  let s = E.newGame(seeded(1));
  s.level = 3;
  s = { ...s, board: s.board.map(() => null), orders: [{ uid: 999, person: 0, items: ["bread"] }] };
  const put = (at: number, id: string) => (s.board[at] = { uid: s.nextUid++, id });
  put(0, "milk1");
  put(1, "milk1");
  put(2, "milk1");
  put(3, "flour2");
  put(4, "egg1");
  put(5, "flour1");
  // Three bottles of milk are needed, so none may be merged into a jug.
  assert.equal(E.needs(s).keep.get("milk1")!.count, 3);
  const told: string[] = [];
  for (let i = 0; i < 8 && !s.board.some(p => p?.id === "dough"); i++) {
    const a = E.advise(s)!;
    told.push(a.kind);
    s = (a.kind === "empty" ? E.pourOut(s, a.squares[0]) : E.drop(s, ...a.squares)).state;
  }
  assert.deepEqual(told, ["empty", "empty", "merge", "insert", "insert", "insert"]);
  assert.deepEqual(s.board.filter(Boolean).map(p => p!.id).sort(), ["dough", "flour1"], "the bowl is gone");
  assert.equal(effort("dough"), 9);
  // A bowl refuses other things, keeps what is in it, comes back out of storage, and can be brought to the food.
  s.board[10] = { uid: s.nextUid++, id: "glass2" };
  put(11, "tea1");
  put(12, "milk1");
  assert.equal(E.dropKind(s, 11, 10), "refuse");
  s = E.drop(s, 10, 12).state;
  assert.deepEqual([s.board[10], s.board[12]!.id, s.board[12]!.hold], [null, "glass2", ["milk1"]]);
  assert.equal(E.stock(s).glass2, undefined, "a bowl in use is not spare");
  assert.equal(E.store(s, 12).events[0].t, "nope");
  assert.equal(E.split(s, 12).state, s);
  assert.deepEqual(parseSave(JSON.stringify(s))!.board[12]!.hold, ["milk1"]);
  s = E.emptyDevice(s, 12).state;
  assert.ok(s.board.some(p => p?.id === "milk1"));
  assert.equal(E.split(s, 12).state.board.filter(p => p?.id === "glass1").length, 2);
  // Not before level 3, when nothing needs a bottle.
  s.level = 2;
  assert.equal(E.pourOut(s, s.board.findIndex(p => p?.id === "milk1")).events[0].t, "nope");
});

test("a game from before dough needed a bowl carries on", () => {
  const s: any = E.newGame(seeded(2));
  s.level = 12;
  const old = JSON.parse(JSON.stringify(parseSave(JSON.stringify(s))).replaceAll('"g-cooler"', '"g-dairy"').replaceAll('"g-fish"', '"g-meat"'));
  Object.assign(old, { v: 1, coins: 77, genLevel: { "g-dairy": 4, "g-meat": 2 }, focus: { "g-dairy": "milk" }, seen: ["flour3", "bread"], puzzles: { 2: { done: true }, 5: { board: [], past: [] } } });
  old.orders[0].items = ["bread"];
  const spot = old.board.findIndex((p: unknown) => !p);
  old.board[spot] = { uid: 9001, id: "flour3" };
  old.storage.push({ uid: 9002, id: "flour4" });
  const added: string[] = [];
  const back = parseSave(JSON.stringify(old), added)!;
  check(back);
  assert.deepEqual([back.level, back.coins, back.board[spot]!.id, back.storage[0].id, added], [12, 77, "dough", "pastry", []]);
  assert.deepEqual(back.genLevel, { "g-coffee": 4, "g-cooler": 4, "g-fish": 2 });
  assert.deepEqual(back.puzzles, { 2: { done: true }, 5: {} });
  assert.deepEqual(back.focus, {});
  assert.deepEqual(back.seen, ["dough", "bread"]);
});

test("a stall holds back ingredients nothing uses yet", () => {
  const rng = seeded(9);
  const s = { ...E.newGame(rng), level: 3, energy: 9999 };
  s.board[0] = { uid: s.nextUid++, id: "g-cooler" };
  for (let i = 0; i < 60; i++) for (const e of E.tapGenerator(s, 0, rng).events) if (e.t === "new") assert.ok(RECIPES.some(r => unlockLevel(r.out) <= 3 && r.inputs.includes(e.id)) || CHAINS[ITEMS[e.id].chain!].items.some(i => RECIPES.some(r => unlockLevel(r.out) <= 3 && r.inputs.includes(i))), e.id);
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
    s.energy = 900;
    const any = (n: number) => Math.floor(rng() * n);
    for (let i = 0; i < 4000; i++) {
      const at = any(E.CELLS);
      const roll = rng();
      const ups = E.upgrades(s);
      if (roll < 0.4) s = E.drop(s, at, any(E.CELLS)).state;
      else if (roll < 0.7) s = E.tapGenerator(s, s.board.findIndex(p => p && ITEMS[p.id].kind === "gen" && rng() < 0.4), rng).state;
      else if (roll < 0.75) s = E.finishCooking(s, at).state;
      else if (roll < 0.75) s = E.emptyDevice(s, at).state;
      else if (roll < 0.78) {
        const { ways } = E.filling(s, s.board.findIndex(p => p?.hold?.length));
        if (ways.length) s = E.fill(s, s.board.findIndex(p => p?.hold?.length), ways[Math.floor(rng() * ways.length)].out).state;
      }
      else if (roll < 0.81) s = E.split(s, at).state;
      else if (roll < 0.85) s = E.store(s, at).state;
      else if (roll < 0.88) s = E.unstore(s, any(10)).state;
      else if (roll < 0.93) s = E.bin(s, at).state;
      else if (roll < 0.94) s = E.undoBin(s).state;
      else if (roll < 0.96) s = s.open ? E.swapOrder(s, s.orders[any(s.orders.length)].uid, rng).state : E.openDoors(s, rng).state;
      else if (roll < 0.97 && ups.length) s = E.buy(s, ups[any(ups.length)].key, rng).state;
      else if (roll < 0.98) {
        const pantry = E.pantryFor(s);
        const who = any(FAVOURITES.length);
        s = E.experiment(s, who, [pantry[any(pantry.length)], pantry[any(pantry.length)]], DEVICES[any(DEVICES.length)].id).state;
        if (rng() < 0.3) s = E.askHint(s, who, rng).state;
        const menu = E.menuFor(s);
        if (s.open) s = E.chooseDish(s, s.orders[any(s.orders.length)].uid, rng() < 0.2 ? null : menu[any(menu.length)]).state;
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
      const wrong = E.experiment(s, who, [need.foods[0]], need.via === "d-oven" ? "d-pan" : "d-oven").state.secrets[who];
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
      const { squares, takeOut, start } = P.hintFor(board, step);
      assert.equal(takeOut, undefined);
      if (start) {
        const r = P.puzzleStart(p, board, squares[0]);
        assert.notEqual(r.board, board);
        board = r.board;
        solved = r.solved;
        continue;
      }
      const drags = step.via === "merge" ? [step.at === undefined ? [squares[0], squares[1]] : [squares[1], squares[0]]] : squares.slice(0, -1).map(x => [x, squares.at(-1)!]);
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
  assert.equal(deviceMatches("d-board", ["milk1", "espresso"], () => true).find(r => r.inputs.length === 2)?.out, "latte");
});

/** A quiet kitchen with these foods on the board, one order, and nothing else. */
function kitchen(level: number, items: string[][], foods: string[], stored: string[] = []): E.GameState {
  const s = E.newGame(seeded(1));
  s.level = level;
  s.board = s.board.map(() => null);
  s.orders = items.map((list, i) => ({ uid: 900 + i, person: i, items: list }));
  foods.forEach((id, i) => (s.board[i] = { uid: s.nextUid++, id, ...(ITEMS[id].kind === "device" ? { hold: [] } : {}) }));
  s.storage = stored.map(id => ({ uid: s.nextUid++, id }));
  return s;
}

test("a drink already begun is finished, not brewed again, however far along it is", () => {
  for (const [dish, begun] of [["xl-latte-peppermint-ice", "xl-ice"], ["single-latte-vanilla-ice", "icedcoffee"], ["single-latte-vanilla-ice", "single-vanilla"]]) {
    const syrup = dish.includes("vanilla") ? "syr1" : "syr4";
    let s = kitchen(40, [[dish]], ["d-board", begun, "syr1", "syr4", "milk1", "ice2"]);
    assert.ok(E.needs(s).keep.has(begun), `${begun} for ${dish}`);
    assert.equal(E.needs(s).chains.size, 0);
    for (let i = 0; i < 6 && s.board[0]!.cook !== dish; i++) s = E.drop(s, ...E.advise(s)!.squares).state;
    assert.ok(s.board[0]!.cook === dish, `${begun} and ${syrup} to ${dish}`);
  }
  // Two orders that both go through a vanilla latte.
  const two = kitchen(40, [["single-latte-vanilla"], ["vanillafrappe"]], ["d-board", "single-vanilla", "milk1"]);
  assert.equal(E.advise(two)!.id, "single-latte-vanilla");
});

test("storage gives back every copy an order needs, and the stall or device too", () => {
  // Two bowls for a stand: one here and one in storage, or both in storage.
  for (const [board, stored] of [[["glass2"], ["glass2"]], [[], ["glass2", "glass2"]]]) {
    const s = kitchen(STAND_LEVEL, [["choccheesecake"]], board, stored);
    assert.equal(E.shelved(s).length, stored.length);
    const r = E.fetchFor(s, 900).state;
    assert.equal(r.storage.length, 0);
    assert.equal(E.advise(r)!.id, "glass3");
  }
  const s = kitchen(12, [["blt"]], [...RECIPE_FOR.blt.inputs], ["d-board"]);
  assert.deepEqual(E.shelved(s), ["d-board"]);
  assert.ok(E.advise(E.fetchFor(s, 900).state));
  assert.deepEqual(E.shelved(kitchen(12, [["single-vanilla"]], ["espresso", "d-board"], ["g-syrup"])), ["g-syrup"]);
});

test("ingredients in storage that only need merging are offered too", () => {
  // Two of these make the ground coffee.
  const list = (board: string[], stored: string[]) => E.shelved(kitchen(9, [["espresso"]], ["d-coffee", ...board], stored));
  assert.deepEqual(list(["bean2"], ["bean2"]), ["bean2"]);
  assert.deepEqual(list([], ["bean2", "bean2", "bean2"]), ["bean2", "bean2"], "no more than it takes");
  assert.deepEqual(list(["bean2", "bean2"], ["bean2"]), []);
  assert.deepEqual(list(["bean2"], []), [], "the stall is tapped for the other one");
  const r = E.fetchFor(kitchen(9, [["espresso"]], ["d-coffee"], ["bean2", "bean2"]), 900).state;
  assert.equal(E.advise(r)!.kind, "merge");
});

test("when an ingredient is missing, the hint is the stall that has it", () => {
  const s = kitchen(9, [["espresso"]], ["d-coffee", "g-coffee", "salad1", "salad1"]);
  assert.deepEqual(E.advise(s), { squares: [1, 1], kind: "tap", id: "g-coffee" });
  // Not when there is no room for it.
  s.board = s.board.map(p => p ?? { uid: s.nextUid++, id: "cookie" });
  assert.equal(E.advise(s)!.kind, "merge");
});

test("cravings keep coming while there are new dishes to ask for, and regulars ask one a level", () => {
  let cravings = 0, orders = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const rng = seeded(seed), asked: Record<number, number> = {};
    let s = E.newGame(rng), last = 0;
    while (s.level < 20) {
      if (!s.open) s = E.openDoors(s, rng).state;
      // As if a puzzle and a favourite were solved at every level.
      if (s.level !== last) s.justWon = [...s.justWon, ...FOODS.filter(f => E.onMenu(s, f.id)).slice(-3).map(f => f.id)];
      last = s.level;
      const o = s.orders[Math.floor(rng() * s.orders.length)];
      if (o.riddle) s = E.chooseDish(s, o.uid, E.menuFor(s).find(d => fitsAll(o.riddle!, d))!).state;
      s.board = s.board.map(p => (p && ITEMS[p.id].kind === "food" ? null : p));
      s.orders.find(x => x.uid === o.uid)!.items.forEach(id => (s.board[E.nearestEmpty(s.board, 0)] = { uid: s.nextUid++, id }));
      if (s.level >= 6) { orders++; if (o.riddle) cravings++; }
      const { level } = s, r = E.serve(s, o.uid, rng);
      if (r.events.some(e => e.t === "regular")) asked[level] = (asked[level] ?? 0) + 1;
      s = r.state;
    }
    // One may fall on the last customer of a level, which counts for the next.
    assert.ok(Object.values(asked).every(n => n <= 2) && Object.keys(asked).length > 8, JSON.stringify(asked));
  }
  assert.ok(cravings > orders / 14, `${cravings} cravings in ${orders} orders`);
});

test("a device filled with something else is pointed out", () => {
  const s = kitchen(5, [["bread"]], ["d-oven", ...RECIPE_FOR.bread.inputs]);
  assert.equal(E.advise(s)!.kind, "insert");
  s.board[0]!.hold = ["egg1"];
  assert.deepEqual(E.advise(s), { squares: [0, 0], kind: "take", id: "bread" });
});

test("a save from before the bowl: stalls give everything, stranded food comes out, and riddles keep an answer", () => {
  const s = JSON.parse(JSON.stringify(E.newGame(seeded(2))));
  Object.assign(s, { v: 1, level: 12, focus: { "g-coffee": "bean", "g-dairy": "egg", "g-veg": "root" } });
  s.board[0] = { uid: 500, id: "d-oven", hold: ["egg2", "sweet2"] };
  s.orders = [{ uid: 501, person: 1, items: [], riddle: ["fish", "sweet", "cold"] }, { uid: 502, person: 2, items: [], riddle: ["warm", "fish", "nodairy"] }];
  const r = parseSave(JSON.stringify(s))!;
  assert.deepEqual(r.focus, {});
  assert.deepEqual(r.board[0]!.hold, []);
  for (const id of ["egg2", "sweet2"]) assert.ok([...r.board, ...r.storage].some(p => p?.id === id), id);
  assert.ok(!r.orders.some(o => o.uid === 501));
  assert.ok(r.orders.some(o => o.uid === 502));
});

test("two bowls make a cake stand, a fancy cake is built on it in any order, and it goes out with the cake", () => {
  const cakes = RECIPES.filter(r => r.via === "glass3");
  assert.ok(cakes.length >= 12);
  assert.equal(Math.min(...cakes.map(r => unlockLevel(r.out))), STAND_LEVEL, "the first cake comes with the stand");
  const rng = seeded(3);
  for (const r of cakes) {
    let s = kitchen(60, [], []);
    s.puzzles = Object.fromEntries(PUZZLES.map(p => [p.level, { done: true }]));
    s.board[0] = { uid: s.nextUid++, id: "glass3" };
    let at = 0;
    for (const id of [...r.inputs].sort(() => rng() - 0.5)) {
      const spot = at === 20 ? 21 : 20;
      s.board[spot] = { uid: s.nextUid++, id };
      // Now and then the stand is brought to the food.
      const [from, to] = rng() < 0.3 ? [at, spot] : [spot, at];
      assert.equal(E.dropKind(s, from, to), "insert", `${id} for ${r.out}`);
      s = E.drop(s, from, to).state;
      at = to;
    }
    // A plainer cake that could still become a fancier one waits for a tap.
    if (s.board[at]!.id === "glass3") s = E.start(s, at).state;
    assert.deepEqual(s.board.filter(Boolean).map(p => p!.id), [r.out]);
  }
});

test("bowls are never lost to a cake stand by accident", () => {
  // Too early for one: the player is told when.
  let s = kitchen(STAND_LEVEL - 1, [], ["glass2", "glass2"]);
  assert.equal(E.dropKind(s, 0, 1), "swap");
  assert.deepEqual(E.drop(s, 0, 1).events.at(-1), { t: "later", id: "glass3", level: STAND_LEVEL });
  s = kitchen(STAND_LEVEL, [], ["glass2", "glass2"]);
  // Nobody wants a stand, so no hint to make one.
  assert.equal(E.advise(s), null);
  const made = E.drop(s, 0, 1).state;
  assert.equal(made.board[1]!.id, "glass3");
  assert.deepEqual(E.split(made, 1).state.board.filter(Boolean).map(p => p!.id), ["glass2", "glass2"]);
  // A bowl with something in it is not merged away.
  s.board[1]!.hold = ["milk1"];
  assert.equal(E.dropKind(s, 0, 1), "swap");
  assert.equal(E.dropKind(s, 1, 0), "swap");
});

test("hints lead from milk to a cake on its stand", () => {
  let s = kitchen(STAND_LEVEL, [["choccheesecake"]], [...Array(8).fill("milk1"), "cookie", "milk4", "sweet4"]);
  const told: string[] = [];
  for (let i = 0; i < 20 && !s.board.some(p => p?.id === "choccheesecake"); i++) {
    const a = E.advise(s)!;
    told.push(a.kind);
    s = (a.kind === "empty" ? E.pourOut(s, a.squares[0]) : E.drop(s, ...a.squares)).state;
  }
  assert.ok(s.board.some(p => p?.id === "choccheesecake"), told.join());
  assert.equal(told.filter(k => k === "empty").length, 4);
});

test("in a puzzle bowls only merge when its dish needs a stand", () => {
  for (const p of PUZZLES) {
    const board = P.layOut(p).map(() => null) as P.PuzzleBoard;
    board[0] = { uid: 1, id: "glass2" };
    board[1] = { uid: 2, id: "glass2" };
    const onStand = (id: string): boolean => RECIPE_FOR[id]?.via === "glass3" || !!RECIPE_FOR[id]?.inputs.some(onStand);
    const stand = onStand(p.dish);
    assert.equal(P.puzzleDropKind(p, board, 0, 1), stand ? "merge" : "swap", p.dish);
  }
});

test("a half-done puzzle from before its equipment changed starts afresh", () => {
  const s = kitchen(60, [["bread"]], ["d-oven"]);
  const board = (level: number) => P.layOut(PUZZLES.find(p => p.level === level)!);
  s.puzzles = { 12: { board: board(12), past: [] }, 50: { board: board(50).map((x, i) => x ?? (i ? { uid: 99, id: "d-chef", hold: [] } : null)), past: [] } };
  const r = parseSave(JSON.stringify(s))!;
  assert.ok(r.puzzles[12]!.board);
  assert.equal(r.puzzles[50]!.board, undefined);
});

test("hints and the order sheet see a bowl or stand that is taken for what it is", () => {
  // Chocolate on the only stand, and a vanilla cheesecake to make: take it out, rather than build a second stand.
  let s = kitchen(9, [["vanillacheesecake"]], ["glass3", "cookie", "milk4", "syr1", "milk1", "milk1", "milk1", "milk1"]);
  s.board[0]!.hold = ["sweet4"];
  assert.deepEqual(E.advise(s), { squares: [0, 0], kind: "take", id: "glass3" });
  assert.equal(E.larder(s, s.orders)["glass3"], undefined);
  assert.equal(E.larder(s, s.orders)["glass3*"], undefined);
  s.board[0]!.hold = ["syr1"];
  assert.equal(E.larder(s, s.orders)["glass3*"], 1);
  assert.equal(E.advise(s)?.kind, "insert");
  // One bowl is full of flour, and a stand takes two empty ones.
  s = kitchen(9, [["vanillacheesecake"]], ["glass2", "glass2", "cookie", "milk4", "syr1"]);
  s.board[1]!.hold = ["flour2"];
  assert.deepEqual(E.advise(s)?.squares, [1, 1]);
  assert.equal(E.larder(s, s.orders).glass2, 1);
});

test("a bowl goes to dough that is waiting before two make a stand", () => {
  for (const orders of [[["choccheesecake"], ["bread"]], [["bread"], ["choccheesecake"]]]) {
    const s = kitchen(STAND_LEVEL, orders, ["glass2", "glass2", "flour2", "milk1", "egg1", "d-oven"]);
    assert.equal(E.advise(s)?.id, "dough");
    s.board[4] = null;
    assert.notEqual(E.advise(s)?.id, "glass3");
  }
});

test("a frozen puzzle piece says truly whether it can be thawed", () => {
  const never: string[] = [];
  for (const p of PUZZLES) {
    const foods = FOODS.map(f => f.id);
    for (const id of new Set(P.layOut(p).filter(x => x?.ice).map(x => x!.id))) {
      const board = P.layOut(p).map(() => null) as P.PuzzleBoard;
      board[0] = { uid: 1, id, ice: 1 };
      const works = foods.some(f => { board[1] = { uid: 2, id: f }; return P.puzzleDropKind(p, board, 1, 0) !== "none"; });
      assert.equal(P.thaws(p, id), works, `${id} for ${p.dish}`);
      if (!works) never.push(`${p.level} ${id}`);
    }
  }
  assert.deepEqual(never, []);
});

test("hints never ask for something a full board has no room for", () => {
  const s = kitchen(9, [["vanillacheesecake"]], ["glass3", "milk1", "milk1", ...Array(60).fill("cookie")]);
  s.board = s.board.map(p => p ?? { uid: s.nextUid++, id: "d-pan", hold: [] });
  s.board[0]!.hold = ["sweet4"];
  const a = E.advise(s)!;
  assert.notEqual(a.kind, "take");
  // With only two bottles to merge, that is the hint.
  const t = kitchen(6, [["espresso"]], ["glass1", "glass1"]);
  assert.deepEqual(E.advise(t), { squares: [0, 1], kind: "merge", id: "glass2" });
});

test("two begun stands or bowls each go to the dish they suit", () => {
  const stands = (orders: string[], holds: string[][]) => {
    const s = kitchen(9, orders.map(o => [o]), ["glass3", "glass3", "sweet4", "milk4", "syr1", "cookie"]);
    holds.forEach((h, i) => (s.board[i]!.hold = h));
    return s;
  };
  for (const orders of [["choccheesecake", "vanillacheesecake"], ["vanillacheesecake", "choccheesecake"]])
    for (const holds of [[["cookie", "milk4"], ["cookie", "sweet4"]], [["cookie"], ["sweet4"]], [["sweet4"], ["cookie"]]])
      assert.notEqual(E.advise(stands(orders, holds))?.kind, "take", `${orders} ${JSON.stringify(holds)}`);
  const s = kitchen(9, [["bread"]], ["glass2", "glass2", "flour2"]);
  s.board[0]!.hold = ["milk1"];
  s.board[1]!.hold = ["egg1", "milk1"];
  const have = E.larder(s, s.orders);
  assert.equal(have["glass2:egg1"], 1);
  // An egg in the dough is no egg for the pan.
  assert.equal(have.egg1, undefined);
});

test("following the hints never goes round in circles", () => {
  const rng = seeded(11);
  const pick = <T,>(list: T[]) => list[Math.floor(rng() * list.length)];
  for (let round = 0; round < 250; round++) {
    const level = 6 + Math.floor(rng() * 55);
    const probe = kitchen(level, [], []);
    const cakes = RECIPES.filter(r => (r.via === "glass3" || r.inputs.includes("dough")) && E.canMake(probe, r.out)).map(r => r.out);
    const orders = [[pick(cakes)], [pick(cakes)], [pick(cakes)]];
    const parts = orders.flat().flatMap(o => [...RECIPE_FOR[o].inputs, "flour2", "egg1", "milk1", "milk1"]);
    const full = rng() < 0.3;
    let s = kitchen(level, orders, ["d-oven", "d-pan", ...Array.from({ length: full ? 61 : 12 + Math.floor(rng() * 25) }, () => (rng() < 0.3 ? pick(["glass1", "glass2", "glass3"]) : pick(parts)))]);
    for (const p of s.board) if (p && isVessel(p.id) && rng() < 0.5) p.hold = [pick(RECIPES.filter(r => r.via === p.id && E.canMake(s, r.out)).flatMap(r => r.inputs))];
    let last = "";
    for (let step = 0; ; step++) {
      assert.ok(step < 300, `round ${round} goes on for ever`);
      const a = E.advise(s);
      if (!a) break;
      const [from, to] = a.squares;
      let r = a.kind === "take" ? E.emptyDevice(s, from) : a.kind === "start" ? E.start(s, from) : a.kind === "empty" ? E.pourOut(s, from) : E.drop(s, from, to);
      for (let at = 0; at < r.state.board.length; at++) if (r.state.board[at]?.cook) r = E.finishCooking(r.state, at);
      const now = JSON.stringify(r.state.board);
      assert.notEqual(now, last, `round ${round}: ${a.kind} ${a.id} does nothing`);
      last = now;
      s = r.state;
    }
  }
});

test("a save from when food was put together by hand carries on, and loses nothing", () => {
  const s: any = JSON.parse(JSON.stringify(kitchen(14, [["latte"]], ["d-coffee", "d-oven", "espresso"])));
  Object.assign(s, { v: 2, coins: 100, extra: ["d-chef"], focus: { "g-coffee": "milk" }, puzzles: { 3: { done: true }, 9: { board: [], past: [] } } });
  s.board[10] = { uid: 700, id: "d-chef", hold: ["bread", "crispybacon"] };
  s.storage = [{ uid: 701, id: "d-chef", hold: [] }, { uid: 702, id: "tea3" }];
  // A dish that used to come early, was made, and now comes later.
  const later = FOODS.find(f => f.serve && !f.chain && !f.secret && !f.puzzle && orderedFrom(f.id) > 14 && RECIPE_FOR[f.id].inputs.every(i => unlockLevel(i) <= 14) && DEVICES.some(d => d.id === RECIPE_FOR[f.id].via && d.level <= 14))!.id;
  s.seen = ["latte", "bread", later];
  const raw = JSON.stringify(s);
  assert.ok(isHandSave(raw));
  const back = parseSave(raw)!;
  check(back);
  assert.ok(!isHandSave(JSON.stringify(back)));
  assert.equal(back.coins, 330, "the second counter is paid back");
  for (const id of ["bread", "crispybacon", "espresso", "tea3", "d-board"]) assert.ok([...back.board, ...back.storage].some(p => p?.id === id), id);
  assert.ok(![...back.board, ...back.storage].some(p => p?.id === "d-chef"));
  assert.deepEqual(back.puzzles, { 3: { done: true }, 9: {} });
  assert.ok(E.canMake(back, later) && E.menuFor(back).includes(later), `${later} stays on the menu`);
  assert.deepEqual(parseSave(JSON.stringify(back))!.kept, back.kept);
});

test("half-made food and half-solved secrets from an older version come through usable", () => {
  const old = (level: number, change: (s: any) => void) => {
    const s: any = JSON.parse(JSON.stringify(kitchen(level, [["tea3"]], [])));
    s.v = 2;
    change(s);
    const back = parseSave(JSON.stringify(s))!;
    check(back);
    return back;
  };
  const foods = (s: GameState) => [...s.board, ...s.storage].flatMap(p => (p ? [p.id, ...(p.hold ?? [])] : []));
  // Every kind of food that is gone comes back as what went into it, wherever it was.
  const a = old(20, s => {
    s.board[0] = { uid: 800, id: "d-fryer", hold: ["rawfries"] };
    s.board[1] = { uid: 801, id: "d-pot", hold: [], cook: "stock" };
    s.board[5] = { uid: 802, id: "rolls" };
    s.storage = [{ uid: 803, id: "eggsroyale" }];
  });
  for (const id of ["root4", "chick1", "root3", "dough", "egg1", "buns", "poached", "hollandaise", "smokedsalmon"]) assert.ok(foods(a).includes(id), id);
  // Notes about an old recipe go; the step stays. A dish that now needs later equipment is asked for again then.
  const walter = FAVOURITES.findIndex(f => f.dish === "cottagepie"), loaf = FAVOURITES.findIndex(f => f.dish === "tealoaf");
  const tried = { step: 0, tries: [{ step: 0, foods: ["root2"], via: "d-pan", right: 0, viaRight: false }], hints: ["root4"] };
  const b = old(25, s => { s.secrets = { [walter]: { ...tried, step: 1 } }; });
  assert.deepEqual(b.secrets[walter], { step: 1, tries: [], hints: [] });
  assert.equal(old(4, s => { s.secrets = { [loaf]: tried }; }).secrets[loaf], undefined);
  const c = old(4, s => { s.secrets = { [loaf]: { ...tried, step: 2 } }; });
  assert.equal(c.secrets[loaf].step, 2);
  const rng = seeded(8);
  let t = c;
  for (let i = 0; i < 1500; i++) {
    t = E.swapOrder(t, t.orders[i % 3].uid, rng).state;
    for (const o of t.orders) for (const d of o.items) assert.ok(E.canMake(t, d), `${d} was ordered too early`);
  }
  // A dish that is kept keeps its parts, and a second device sells for what it cost.
  const d = old(10, s => { s.seen = ["salmonbagel"]; });
  assert.ok(E.canMake(d, "salmonbagel") && E.canMake(d, "grilledsalmon"));
  const e = old(20, s => { s.coins = 0; s.extra = ["d-blender"]; });
  assert.equal(E.bin(e, e.board.findIndex(p => p?.id === "d-blender")).state.coins, 270);
});

test("a level has a set number of customers, and the doors stay shut until the player opens them", () => {
  const rng = seeded(5);
  let s = E.newGame(rng);
  for (let level = 1; level <= 6; level++) {
    let served = 0;
    while (s.open) {
      check(s);
      assert.equal(E.servedHere(s), served);
      assert.equal(s.orders.length, Math.min(s.tables, E.guestsFor(level) - served), "nobody new once everyone has come in");
      const o = s.orders[served % s.orders.length];
      if (o.riddle) o.items = [E.menuFor(s)[0]];
      s.storage = o.items.map(id => ({ uid: s.nextUid++, id }));
      const before = E.energyNow(s, 1000);
      const r = E.serve(s, o.uid, rng, 1000);
      s = r.state;
      served++;
      const done = r.events.find(e => e.t === "level");
      assert.equal(!!done, served === E.guestsFor(level));
      if (done?.t === "level") assert.deepEqual([done.level, s.level, E.energyNow(s, 1000) >= before + done.energy], [level + 1, level + 1, true]);
    }
    assert.equal(served, E.guestsFor(level));
    assert.deepEqual([s.orders.length, s.waiting, E.servedHere(s)], [0, E.guestsFor(s.level), 0]);
    // Closed it stays, through a reload and a new table, and the kitchen still works.
    const back = parseSave(JSON.stringify(s))!;
    assert.deepEqual([back.open, back.orders.length, back.waiting], [false, 0, s.waiting]);
    assert.equal(E.buy({ ...s, coins: 999 }, "table", rng).state.orders.length, 0);
    assert.equal(E.advise({ ...s, board: s.board.map(() => null) }), null);
    assert.ok(E.tapGenerator(s, s.board.findIndex(p => p?.id === "g-coffee"), rng, 1000).events.some(e => e.t === "spawn"));
    const opened = E.openDoors(s, rng);
    assert.equal(opened.events[0].t, "open");
    s = opened.state;
    assert.equal(E.openDoors(s, rng).state, s);
  }
});

test("energy: spent at stalls, back with time up to the cap, and earned on top", () => {
  const MIN = E.ENERGY_MS, C = E.ENERGY_CAP, T = 1_800_000_000_000, stall = (s: GameState) => s.board.findIndex(p => p?.id === "g-coffee");
  const rng = seeded(6);
  let s = E.newGame(rng);
  s = E.tapGenerator(s, stall(s), rng, T).state;
  assert.deepEqual([E.energyNow(s, T), E.energyNow(s, T + MIN - 1), E.energyNow(s, T + MIN), E.energyNow(s, T + 99 * MIN)], [C - 1, C - 1, C, C]);
  // Part of a minute already waited is not lost by tapping again.
  s = E.tapGenerator(s, stall(s), rng, T + MIN / 2).state;
  assert.deepEqual([E.energyNow(s, T + MIN / 2), E.energyNow(s, T + MIN), E.energyNow(s, T + 2 * MIN)], [C - 2, C - 1, C]);
  assert.equal(E.energyFullIn(s, T + MIN / 2), 1.5 * MIN);
  // Gifts go past the cap and stay there; nothing is added to them by waiting.
  s = E.gainEnergy(s, 40, T + MIN).state;
  assert.deepEqual([E.energyNow(s, T + MIN), E.energyNow(s, T + 500 * MIN), E.energyFullIn(s, T + MIN)], [C + 39, C + 39, 0]);
  s.energy = C + 1; s.energyAt = T;
  s = E.tapGenerator(s, stall(s), rng, T + 300 * MIN).state;
  s = E.tapGenerator(s, stall(s), rng, T + 300 * MIN).state;
  assert.equal(E.energyNow(s, T + 300 * MIN), C - 1, "time spent over the cap does not count");
  // None left: the stall says so and nothing changes. A little later it works again.
  s = { ...s, energy: 0, energyAt: T };
  const no = E.tapGenerator(s, stall(s), rng, T + MIN - 1);
  assert.deepEqual([no.state === s, no.events], [true, [{ t: "tired" }]]);
  assert.ok(E.tapGenerator(s, stall(s), rng, T + MIN).events.some(e => e.t === "spawn"));
  // A clock put back gives nothing and takes nothing, and time starts again from there.
  const back = E.gainEnergy({ ...s, energy: 10 }, 5, T - 900 * MIN).state;
  assert.deepEqual([E.energyNow(back, T - 900 * MIN), E.energyNow(back, T - 899 * MIN)], [15, 16]);
  // A full board is not charged for.
  const full = { ...s, energy: 50, board: s.board.map((p, i) => p ?? { uid: 5000 + i, id: "tea1" }) };
  assert.equal(E.tapGenerator(full, stall(full), rng, T).state.energy, 50);
  // Everything that should give energy does, once.
  const won = E.winPuzzle({ ...s, level: 3 }, 2, T);
  assert.deepEqual([won.energy, E.energyNow(won.state, T), E.winPuzzle(won.state, 2, T).energy], [E.ENERGY_FOR.puzzle, E.ENERGY_FOR.puzzle, 0]);
  const secret = { ...s, level: 60, secrets: { 0: { step: 0, tries: [], hints: [] } } };
  const first = E.experiment(secret, 0, E.stepNeeds(0, 0).foods, E.stepNeeds(0, 0).via, T).state;
  const both = E.experiment(first, 0, E.stepNeeds(0, 1).foods, E.stepNeeds(0, 1).via, T).state;
  assert.deepEqual([E.energyNow(first, T), E.energyNow(both, T)], [E.ENERGY_FOR.secretStep, E.ENERGY_FOR.secretStep + E.ENERGY_FOR.secretDone]);
});

test("a save from when customers never stopped coming finishes its level first", () => {
  for (const [xp, tables, level] of [[0, 3, 9], [60, 3, 9], [128, 3, 9], [500, 5, 30], [0, 5, 1]]) {
    const s: any = JSON.parse(JSON.stringify(kitchen(level, Array(tables).fill(["tea3"]), ["tea2"])));
    for (const k of ["guests", "waiting", "open", "energy", "energyAt"]) delete s[k];
    Object.assign(s, { v: 3, xp, tables, coins: 55 });
    const back = parseSave(JSON.stringify(s))!;
    check(back);
    assert.deepEqual([back.level, back.coins, back.orders.map(o => o.items[0]), back.open, back.energy, back.energyShown], [level, 55, Array(tables).fill("tea3"), true, E.ENERGY_CAP, undefined]);
    if (!xp && tables < E.guestsFor(level)) assert.equal(back.waiting + tables, E.guestsFor(level));
    if (xp > 100 && tables === 3) assert.equal(back.waiting, 0);
    assert.deepEqual(parseSave(JSON.stringify(back)), back, "reads back the same");
  }
  // An order that has gone from the menu makes room for another customer rather than shortening the level.
  const s = kitchen(9, [["tea3"], ["nonsense"]], []);
  s.waiting = 0; s.guests = 6;
  const back = parseSave(JSON.stringify(s))!;
  assert.deepEqual([back.orders.length, back.waiting], [2, 0]);
});

test("no order costs more energy than its stalls make reasonable, and better stalls make it cheaper", () => {
  const s = kitchen(14, [], []);
  assert.equal(E.energyFor(s, "bean1"), 1);
  assert.ok(E.energyFor(s, "roastbeef") > 90);
  const better = { ...s, genLevel: Object.fromEntries(GENS.map(g => [g.id, 6])) };
  assert.ok(E.energyFor(better, "roastbeef") < E.energyFor(s, "roastbeef") / 5);
  for (const level of [1, 4, 8, 10, 14, 25, 40, 60]) for (const stalls of [1, 3, 9]) {
    const rng = seeded(level * 10 + stalls);
    let k: GameState = { ...E.newGame(rng), level, genLevel: Object.fromEntries(GENS.map(g => [g.id, stalls])) };
    for (let i = 0; i < 60; i++) {
      k = E.swapOrder(k, k.orders[i % 3].uid, rng).state;
      const o = k.orders[i % 3];
      assert.ok(o.items.reduce((n, d) => n + E.energyFor(k, d), 0) <= E.MOST_ENERGY, `${o.items} at level ${level}`);
    }
  }
});

test("the gift for a level fills up, and is never less than half", () => {
  const s = E.newGame(seeded(1));
  s.level = 9; s.energyAt = 0;
  const all = E.energyGift(10);
  const at = (energy: number) => E.giftNow({ ...s, energy }, 0);
  assert.deepEqual([at(0), at(E.ENERGY_CAP - all), at(E.ENERGY_CAP - 2), at(400)], [all, all, Math.ceil(all / 2), Math.ceil(all / 2)]);
});

test("energy comes back after the clock is put back", () => {
  const s = E.newGame(seeded(1));
  s.energy = 0; s.energyAt = 1e9;
  const at = s.board.findIndex(p => p && ITEMS[p.id].kind === "gen");
  const r = E.tapGenerator(s, at, seeded(1), 0);
  assert.equal(r.events[0].t, "tired");
  assert.deepEqual([E.energyNow(r.state, 0), E.energyNow(r.state, 5 * E.ENERGY_MS)], [0, 5]);
});

test("stalls stop leaning towards what only needs merging", () => {
  const s = E.newGame(seeded(1));
  s.orders = [{ uid: 900, person: 1, items: ["bean3"] }, { uid: 901, person: 2, items: ["milk1"] }];
  assert.deepEqual([...E.needs(s).short].sort(), ["bean", "milk"]);
  const free = s.board.flatMap((p, i) => (p ? [] : [i]));
  for (let i = 0; i < 4; i++) s.board[free[i]] = { uid: 800 + i, id: "bean1" };
  const n = E.needs(s);
  assert.ok(n.chains.has(ITEMS.bean3.chain!) && !n.short.has(ITEMS.bean3.chain!));
  s.board[free[3]] = null;
  assert.ok(E.needs(s).short.has(ITEMS.bean3.chain!));
});

test("dishes that were won keep their place in the queue, and big ones wait for better stalls", () => {
  const s = E.newGame(seeded(1));
  s.level = 9;
  s.justWon = ["surfturf", ...Array(11).fill("lasagne")].filter(id => ITEMS[id]);
  const won = s.justWon[0];
  s.guests = E.guestsFor(9); s.waiting = 0; s.orders = [{ uid: 900, person: 3, items: ["tea3"] }];
  s.board[0] = { uid: 901, id: "tea3" };
  const next = E.serve(s, 900, seeded(2), 0).state;
  assert.deepEqual([next.level, next.justWon[0]], [10, won]);
  assert.ok(next.justWon.length <= 12 && E.tooBig(s, "lasagne"));
});

test("the stall page lists exactly what comes out", () => {
  const rng = seeded(3);
  for (const g of GENS) for (let level = 1; level <= E.MAX_GEN_LEVEL; level++) for (const chain of g.chains) {
    const s = { ...E.newGame(rng), genLevel: { [g.id]: level }, focus: { [g.id]: chain }, orders: [], energy: 9999 };
    s.board[0] = { uid: s.nextUid++, id: g.id };
    const got = new Set<number>();
    for (let i = 0; i < 120; i++) for (const e of [E.tapGenerator(s, 0, rng)]) got.add(ITEMS[e.state.board[(e.events[0] as { to: number }).to]!.id].tier! - 1);
    assert.deepEqual([...got].sort(), E.givesSteps(chain, level), `${g.id} ${chain} level ${level}`);
  }
});
