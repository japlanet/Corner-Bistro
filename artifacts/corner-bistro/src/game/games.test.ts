// The quick games that earn energy.
import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, ITEMS, RECIPES, unlockLevel } from "./content.ts";
import * as E from "./engine.ts";
import { GAMES, JAR, PAIRS, QUESTIONS, canMove, dealJars, dealPairs, dealQuiz, hintFor, jarsStuck, moveJar, pairsEnergy, quizEnergy, sortJars, stillOn, tidy } from "./games.ts";
import { seeded } from "./testing.ts";

test("shelves: following only the hints always finishes", () => {
  for (const level of [1, 8, 20]) for (let seed = 1; seed <= 60; seed++) {
    let jars = dealJars(level, seeded(seed)), way: [number, number][] | null = null, n = 0;
    while (!tidy(jars)) {
      assert.ok(n++ < 80, `level ${level}, deal ${seed}`);
      way = hintFor(jars, way);
      const [a, b] = way![0];
      jars = moveJar(jars, a, b);
      way = stillOn(way, a, b);
    }
  }
  assert.equal(stillOn([[0, 1], [2, 3]], 1, 0), null);
});

test("shelves: every deal can be sorted, and the way there is a legal one", () => {
  let moves = 0, deals = 0;
  for (const level of [1, 2, 4, 5, 14, 15, 40, 60]) for (let seed = 1; seed <= 25; seed++) {
    let jars = dealJars(level, seeded(seed * 31 + level));
    const kinds = new Set(jars.flat());
    assert.equal(jars.length, kinds.size + 2);
    for (const k of kinds) {
      assert.equal(jars.flat().filter(x => x === k).length, JAR);
      assert.ok(unlockLevel(k) <= level && !ITEMS[k].tool, k);
    }
    assert.ok(!tidy(jars) && !jarsStuck(jars));
    const way = sortJars(jars)!;
    for (const [a, b] of way) {
      assert.ok(canMove(jars, a, b) > 0);
      jars = moveJar(jars, a, b);
      assert.ok(jars.every(j => j.length <= JAR));
    }
    assert.ok(tidy(jars));
    moves += way.length;
    deals++;
  }
  console.log(`shelves: ${(moves / deals).toFixed(1)} moves a deal`);
  assert.equal(canMove([["a", "b"], ["a"]], 0, 1), 0);
  assert.equal(canMove([["a", "b", "b"], ["b", "b", "b"]], 0, 1), 1);
  assert.ok(jarsStuck([["a", "b", "a", "b"], ["b", "a", "b", "a"]]));
});

test("pairs: eight different pairs at any level", () => {
  for (let level = 1; level <= 60; level++) {
    const cards = dealPairs(level, seeded(level));
    assert.equal(cards.length, PAIRS * 2);
    assert.equal(new Set(cards).size, PAIRS);
    for (const id of cards) assert.ok(unlockLevel(id) <= level, `${id} at level ${level}`);
  }
  assert.deepEqual([pairsEnergy(0), pairsEnergy(7), pairsEnergy(10), pairsEnergy(99)], [14, 14, 11, 7]);
  const [, pairs, quiz] = GAMES;
  assert.deepEqual([pairsEnergy(0), pairsEnergy(99), quizEnergy(Array(QUESTIONS).fill(1)), quizEnergy([])], [pairs.most, pairs.least, quiz.most, quiz.least], "they give what the list says");
});

test("quiz: answers are right, others are wrong, and nothing secret shows", () => {
  for (let level = GAMES.find(g => g.id === "quiz")!.from; level <= 62; level++) for (let seed = 1; seed <= 6; seed++) {
    const rng = seeded(seed * 97 + level);
    const s = { ...E.newGame(rng), level };
    const round = dealQuiz(s, rng);
    assert.equal(round.length, QUESTIONS, `level ${level}`);
    assert.equal(new Set(round.map(q => q.dish)).size, QUESTIONS);
    for (const q of round) {
      assert.ok(E.onMenu(s, q.dish));
      assert.equal(new Set(q.options).size, q.options.length);
      assert.ok(q.options.length >= 6 || level < 5, `${q.dish} at level ${level} has ${q.options.length} to choose from`);
      assert.ok(q.options.length > q.answer.length && q.answer.every(i => q.options.includes(i)), q.dish);
      for (const i of q.options) {
        assert.ok(E.isKnown(s, i) && !FOODS.find(f => f.id === i)!.secret, `${i} gives a secret away`);
        if (!q.answer.includes(i)) assert.ok(!ITEMS[i].chain || !q.answer.some(a => ITEMS[a].chain === ITEMS[i].chain), `${i} is too like the answer for ${q.dish}`);
        if (!q.answer.includes(i)) assert.ok(!RECIPES.some(r => r.out === q.dish && r.inputs.includes(i)), `${i} also goes in ${q.dish}`);
      }
    }
  }
  assert.deepEqual([quizEnergy([1, 1, 1, 1, 1]), quizEnergy([0, 0, 0, 0, 0]), quizEnergy([1, 0.5, 0, 1, 1])], [15, 4, 11]);
});
