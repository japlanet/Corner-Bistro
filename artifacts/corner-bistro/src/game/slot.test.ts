// Keeping games on the device: nothing here may ever lose one.
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "./engine.ts";
import { SAVE_KEY } from "./save.ts";
import { changedElsewhere, earlier, leaveBehind, load, save, swapWithEarlier } from "./slot.ts";
import { seeded } from "./testing.ts";
import { PUZZLES, layOut } from "./puzzles.ts";

/** A stand-in for the browser's storage, which can be full or shut. */
function storage(room = Infinity, shut = false) {
  const kept = new Map<string, string>();
  const box = {
    kept, room, shut,
    getItem(k: string) { if (box.shut) throw new Error("shut"); return kept.get(k) ?? null; },
    setItem(k: string, v: string) { if (box.shut || v.length > box.room) throw new Error("full"); kept.set(k, v); },
    removeItem(k: string) { kept.delete(k); },
  };
  (globalThis as { localStorage?: unknown }).localStorage = box;
  return box;
}
/** A game at a level, with everything that level has. */
function at(level: number): E.GameState {
  const s = { ...E.newGame(seeded(level)), level, energyShown: true };
  storage();
  save(s);
  return load().state!;
}
const ASIDE = SAVE_KEY + "-unreadable";

test("a game comes back as it was left", () => {
  const s = at(6);
  storage();
  assert.deepEqual(load(), { state: null, arrived: [], lesson: null });
  assert.ok(save(s));
  const back = load();
  assert.deepEqual(back.state, s);
  assert.deepEqual(back.arrived, []);
});

test("a save that cannot be read is set aside, not lost", () => {
  const s = at(9);
  const box = storage();
  box.kept.set(SAVE_KEY, "{ broken");
  assert.equal(load().state, null);
  assert.equal(box.kept.get(ASIDE), "{ broken");
  // Another broken one does not push out the first.
  box.kept.set(SAVE_KEY, "worse");
  load();
  assert.equal(box.kept.get(ASIDE), "{ broken");
  // A version that can read it brings it back, if it had got further.
  box.kept.set(ASIDE, JSON.stringify(s));
  save(at(3));
  storage().kept.set(ASIDE, JSON.stringify(s));
  save(E.newGame(seeded(1)));
  assert.equal(load().state?.level, 9);
  assert.equal(load().state?.level, 9, "and it is kept as the game now");
});

test("a save set aside does not come back over a bistro that has got further", () => {
  const old = at(3), now = at(8);
  const box = storage();
  box.kept.set(ASIDE, JSON.stringify(old));
  save(now);
  assert.equal(load().state?.level, 8);
  assert.ok(!box.kept.has(ASIDE));
});

test("with little room the undo steps go first, and with none the last save stays", () => {
  const s = at(4), p = PUZZLES[0];
  s.puzzles[p.level] = { board: layOut(p), past: Array.from({ length: 60 }, () => layOut(p)) };
  const box = storage(JSON.stringify(s).length - 1);
  assert.ok(save(s));
  assert.equal(load().state!.puzzles[p.level].past?.length, 0);
  assert.ok(load().state!.puzzles[p.level].board);
  const was = box.kept.get(SAVE_KEY);
  box.room = 10;
  assert.equal(save({ ...s, coins: 5 }), false);
  assert.equal(box.kept.get(SAVE_KEY), was);
  storage(0, true);
  assert.equal(load().state, null);
  assert.equal(save(s), false);
});

test("starting over keeps the bigger game, however often", () => {
  const big = at(12), small = at(2);
  const box = storage();
  assert.equal(earlier(), null);
  assert.ok(leaveBehind(big));
  assert.equal(earlier()?.level, 12);
  assert.ok(leaveBehind(small), "nothing to keep: the bigger one is safe");
  assert.equal(earlier()?.level, 12);
  // Going back swaps the two.
  assert.ok(swapWithEarlier(small));
  assert.equal(earlier()?.level, 2);
  box.room = 10;
  assert.equal(leaveBehind(big), false);
  assert.equal(earlier()?.level, 2);
});

test("a game played on in another tab is noticed once", () => {
  const s = at(5);
  const box = storage();
  save(s);
  assert.equal(changedElsewhere(), null);
  box.kept.set(SAVE_KEY, JSON.stringify({ ...s, coins: s.coins + 7 }));
  assert.equal(changedElsewhere()?.coins, s.coins + 7);
  assert.equal(changedElsewhere(), null);
  box.kept.set(SAVE_KEY, "{ broken");
  assert.equal(changedElsewhere(), null);
});
