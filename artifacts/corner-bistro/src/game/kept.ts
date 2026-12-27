import { PUZZLE_DISHES } from "./content.ts";
import { clone, none } from "./state.ts";
import type { Piece, GameState, Result } from "./state.ts";
import { ENERGY_FOR, addEnergy } from "./energy.ts";

export const puzzleReward = (level: number): number => 30 + level * 8;

/** Remember where a puzzle was left and the steps that can be undone, or forget it to start afresh. */
export function keepPuzzle(state: GameState, level: number, board: (Piece | null)[] | null, past: (Piece | null)[][] = []): Result {
  const s = clone(state);
  const { done } = s.puzzles[level] ?? {};
  s.puzzles[level] = { ...(done ? { done } : {}), ...(board ? { board, past } : {}) };
  return none(s);
}

/** The dish is made: its recipe is yours, with coins and energy the first time. */
export function winPuzzle(state: GameState, level: number, now: number = Date.now()): { state: GameState; coins: number; energy: number } {
  const s = clone(state);
  const coins = s.puzzles[level]?.done ? 0 : puzzleReward(level);
  const energy = coins ? ENERGY_FOR.puzzle : 0;
  if (coins) {
    s.justWon = [PUZZLE_DISHES[level], ...s.justWon];
    addEnergy(s, energy, now);
  }
  s.puzzles[level] = { done: true };
  s.coins += coins;
  return { state: s, coins, energy };
}
