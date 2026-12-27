// The rules, as pure functions: each takes a state and returns a new one plus
// the events that happened, which the screen turns into sound and movement.
// Nothing spoils or expires. The only clock is the one that brings energy back, and
// the time is always passed in.
export * from "./state.ts";
export * from "./energy.ts";
export * from "./needs.ts";
export * from "./secrets.ts";
export * from "./kept.ts";
export * from "./orders.ts";
export * from "./board.ts";
export * from "./fill.ts";
export * from "./shop.ts";
