// One simulated player to a file, so that they run side by side.
import test from "node:test";
import { playThrough } from "./player.ts";

test("every order from the first level to past the last unlock can be filled: player 1", () => { playThrough([1]); });
