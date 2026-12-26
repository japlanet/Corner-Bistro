// In two files so that they run side by side.
import test from "node:test";
import { playThrough } from "./player.ts";

test("every order from the first level to past the last unlock can be filled: players 1 and 2", () => playThrough([1, 2]));
