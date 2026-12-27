// On its own, since it takes a while: test files run side by side.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHAINS, FOODS, ITEMS } from "./content.ts";
import * as E from "./engine.ts";
import { CLUES, MOST_ANSWERS, factsOf, fits, fitsAll, isDish, writeRiddle } from "./riddles.ts";
import { seeded } from "./testing.ts";

test("riddles are fair: true of a dish, few answers, better fits pay more", () => {
  // Every list names real food.
  const source = readFileSync(new URL("./riddles.ts", import.meta.url), "utf8");
  const named = (call: RegExp, text = source) => [...text.matchAll(call)].flatMap(([, list]) => [...list.matchAll(/"([^"]+)"/g)].flatMap(m => m[1].split(" ")));
  // The ingredient lines are inside the brackets of some of the others.
  const foods = named(/\b(?:has|nearly)\(([^)]*)\)/g, source.replace(/\buses\([^)]*\)/g, "")), lines = named(/\buses\(([^)]*)\)/g);
  assert.ok(foods.length > 50 && lines.length > 10, "the lists were not found");
  for (const id of foods) assert.ok(ITEMS[id], `riddles.ts names ${id}`);
  for (const id of lines) assert.ok(CHAINS[id], `riddles.ts names ${id}`);
  const real = FOODS.filter(f => isDish(f.id));
  for (const f of real) {
    for (const [a, b] of [["warm", "cold"], ["sweet", "savoury"], ["drink", "eat"]]) {
      assert.ok(!(CLUES[a].fit(f.id) === true && CLUES[b].fit(f.id) === true), `${f.id} is both ${a} and ${b}`);
      if (a !== "sweet" || CLUES.eat.fit(f.id) === true) assert.ok(fits(a, f.id) || fits(b, f.id), `${f.id} is neither ${a} nor ${b}`);
    }
  }
  for (const c of ["noegg", "nosugar"]) assert.ok(!fits(c, "carrotcake"), `carrot cake: ${c}`);
  assert.ok(!fits("nodairy", "pasty") && fits("noegg", "margherita"));
  assert.ok(factsOf("cheeseburger").chains.has("egg") && !fits("nodairy", "cheeseburger") && fits("nodairy", "burger"));
  const rng = seeded(5);
  const answers: number[] = [];
  const said = new Set<string>();
  let failed = 0, total = 0;
  for (const level of [4, 5, 7, 9, 12, 15, 18, 22, 26, 30, 35, 41, 50, 60]) {
    const s = E.newGame(rng);
    s.level = level;
    const menu = E.menuFor(s);
    // A third of the menu at a time: over the levels, all of it.
    for (const dish of menu.filter((_, n) => n % 3 === level % 3)) for (let i = 0; i < 5; i++) {
      total++;
      const clues = writeRiddle(dish, menu, rng);
      if (!clues) { failed++; continue; }
      const good = menu.filter(d => fitsAll(clues, d));
      assert.ok(clues.length === 3 || clues.length === 4);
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
