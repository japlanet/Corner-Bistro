// On its own, since it takes a while: test files run side by side.
import test from "node:test";
import assert from "node:assert/strict";
import { GENS, ITEMS } from "./content.ts";
import * as E from "./engine.ts";
import { seeded } from "./testing.ts";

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
