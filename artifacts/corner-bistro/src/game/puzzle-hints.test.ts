// On its own, since it takes a while: test files run side by side.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "./puzzles.ts";
import { PUZZLES } from "./puzzles.ts";
import { seeded } from "./testing.ts";

test("puzzle hints always give a move that works, however the board was left", () => {
  const rng = seeded(11);
  let takeOuts = 0, checked = 0;
  for (const p of PUZZLES) {
    for (let game = 0; game < 25; game++) {
      let board = P.layOut(p);
      // Fiddle: any useful-looking drops, right or wrong, including food left in devices.
      for (let n = Math.floor(rng() * 9); n > 0; n--) {
        const drops = board.flatMap((a, i) => (a ? board.flatMap((_, j) => (["merge", "insert"].includes(P.puzzleDropKind(p, board, i, j)) ? [[i, j]] : [])) : []));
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
        const { squares, takeOut, start } = P.hintFor(board, answer[0]);
        checked++;
        if (start) {
          const r = P.puzzleStart(p, board, squares[0]);
          assert.notEqual(r.board, board);
          board = r.board;
          solved = r.solved;
          continue;
        }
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
        assert.ok(["merge", "insert"].includes(P.puzzleDropKind(p, board, from, target)), `${p.dish}: hint does nothing`);
        const r = P.puzzleDrop(p, board, from, target);
        board = r.board;
        solved = r.solved;
      }
      assert.ok(solved, p.dish);
    }
  }
  assert.ok(takeOuts > 20 && checked > 1000, `${takeOuts} of ${checked}`);
});
