import { CHAINS, GENS, STAND_LEVEL, ITEMS, lowName as low, NAMES, chainFrom, deviceMatches, nextInChain, unlockLevel, usedIn } from "../game/content";
import { advise, canMake, canPour, filling, isKnown, milkWanted, needs, orderReady, parts, readyIn, shelved } from "../game/engine";
import type { GameState, Piece, Way } from "../game/engine";
import { Art } from "./Art";

interface Props {
  state: GameState;
  /** Square of the selected piece, or -1. */
  at: number;
  have: Record<string, number>;
  /** The last save failed. */
  unsaved: boolean;
  onStorage: () => void;
  onBin: () => void;
  onInfo: (id: string) => void;
  onSplit: () => void;
  onEmpty: () => void;
  /** Add the rest of a dish to the selected device. */
  onFill: (out: string) => void;
  onFocus: (gen: string, chain: string) => void;
}

/** The picture that stands for a merge line, where its second step would not say much. */
export const CHAIN_ICON: Record<string, string> = { bean: "bean1", flour: "flour1", milk: "milk1", salad: "salad4", root: "root3", sauce: "tomsauce", spice: "spice1", egg: "egg1", orchard: "apple", green: "green4", nut: "nut1", cured: "cured1", fine: "fine2" };

/** "ham, cheese and egg" */
const listOf = (ids: string[]) => ids.map(low).join(", ").replace(/, ([^,]*)$/, " and $1");

/** What to do next, in one line. Walks a new player through their first orders. */
function tip(s: GameState, have: Record<string, number>): string {
  if (!s.open) return "The doors are closed. Tidy up, or open them when you're ready.";
  if (s.orders.some(o => orderReady(o, have))) return "An order is ready. Tap the customer to serve it.";
  if (s.served >= 2) return "Tap a customer to see how their dish is made.";
  const next = advise(s);
  const more = next?.kind === "insert" ? filling(s, next.squares[1]).pick?.add : null;
  if (more?.length) return `Tap the ${low(s.board[next!.squares[1]]!.id)} to add the ${listOf(more)}.`;
  if (next?.kind === "tap") return `Tap the ${low(next.id)} for ingredients.`;
  if (next?.kind === "insert") return `Drag the ${low(s.board[next.squares[0]]!.id)} onto the ${low(s.board[next.squares[1]]!.id)}.`;
  if (next?.kind === "start") return `Tap the ${low(s.board[next.squares[0]]!.id)} to make ${low(next.id)}.`;
  if (next?.kind === "take") return `Tap the ${low(s.board[next.squares[0]]!.id)}, then Take out.`;
  if (next?.kind === "empty") return `Tap the ${low(s.board[next.squares[0]]!.id)} to empty it.`;
  if (next) {
    const goal = needs(s).chains.get(ITEMS[next.id].chain!);
    return `Drag two matching pieces together${goal ? `. Keep merging until you have ${low(CHAINS[ITEMS[next.id].chain!].items[goal - 1])}` : ""}.`;
  }
  return "Tap the drinks cart for ingredients.";
}

/** What a half-filled device is waiting for: the dish somebody ordered, or the only one it can still become. */
function missing(s: GameState, p: Piece, pick: Way | null): string | null {
  if (pick?.add.length) {
    const add = `Tap to add the ${listOf(pick.add)}`, whole = pick.lack.length ? `${add}. It still needs ${listOf(pick.lack)}.` : `${add} for ${low(pick.out)}.`;
    return whole.length > 56 ? add + "." : whole;
  }
  const matches = deviceMatches(p.id, p.hold!, id => canMake(s, id));
  const { make } = needs(s);
  const bigger = matches.filter(m => m.inputs.length > p.hold!.length);
  const now = readyIn(p, id => canMake(s, id));
  const r = bigger.find(m => make.has(m.out)) ?? (bigger.length === 1 && !now ? bigger[0] : undefined);
  if (now) {
    const full = `Tap for ${low(now)}, or add ${r ? listOf(r.inputs.filter(i => !p.hold!.includes(i))) : "more"}.`;
    return full.length > 56 ? `Tap for ${low(now)}, or add more.` : full;
  }
  if (!r) return null;
  const add = `Add ${listOf(r.inputs.filter(i => !p.hold!.includes(i)))}`, whole = `${add} for ${low(r.out)}.`;
  return whole.length > 56 ? add + "." : whole;
}

/** What a piece of food is good for just now. */
function purpose(s: GameState, id: string): string {
  const { keep, make } = needs(s);
  if (canPour(s, id) && make.has("glass1")) return "Tap it to empty it: a bowl takes two bottles";
  const pour = canPour(s, id) && milkWanted(s) ? ". Tap again to empty it" : "";
  if (id === "glass1") return "Merge two for a mixing bowl";
  if (id === "glass3") return "Put the parts of a fancy cake on it";
  if (id === "glass2") return make.has("glass3") ? "Merge two for a cake stand" : s.level < STAND_LEVEL ? "For dough, pastry or cake batter" : "For dough, or merge two for a cake stand";
  const wanted = keep.get(id);
  const next = nextInChain(id);
  const known = usedIn(id, x => isKnown(s, x)).map(r => unlockLevel(r.out));
  const usable = known.some(lv => lv <= s.level);
  if (wanted) return wanted.dish === id ? `${NAMES[wanted.order.person]} is waiting for this` : `Needed for ${NAMES[wanted.order.person]}'s ${ITEMS[wanted.dish].name.length > 18 ? "order" : low(wanted.dish)}${pour}`;
  if (next) return `Merge two for ${low(next)}`;
  if (ITEMS[id].serve) return usable ? "Ready to serve, or to use in a dish" : "Ready to serve";
  if (usable) return "Ready to use";
  return known.length ? `Used from level ${Math.min(...known)}` : "Nothing uses this yet";
}

export function Tray({ state, at, have, unsaved, onStorage, onBin, onInfo, onSplit, onEmpty, onFill, onFocus }: Props) {
  const p = at >= 0 ? state.board[at] : null;
  const def = p ? ITEMS[p.id] : null;
  const learning = state.served < 2;
  let body = <p className="tip">{unsaved ? "Progress can't be saved on this device right now." : tip(state, have)}</p>;

  if (p && def?.kind === "gen") {
    const gen = GENS.find(g => g.id === p.id)!;
    const chains = gen.chains.filter(c => chainFrom(c) <= state.level);
    const focus = state.focus[gen.id] ?? "";
    // While learning, the whole width goes to the tip.
    if (!learning) body = (
      <>
        <div className={"words" + (chains.length > 2 ? " crowded" : "")}><b>{def.name}</b><small>Level {state.genLevel[gen.id] ?? 1}</small></div>
        {chains.length > 1 && <div className="chips">
          <button className={focus ? "" : "on"} onClick={() => onFocus(gen.id, "")}>Any</button>
          {chains.map(c => (
            <button key={c} className={focus === c ? "on" : ""} onClick={() => onFocus(gen.id, c)} aria-label={`Only ${CHAINS[c].name}`}><Art id={CHAIN_ICON[c] ?? CHAINS[c].items[1]} /></button>
          ))}
        </div>}
      </>
    );
  } else if (p && (def?.kind === "device" || p.hold?.length)) {
    const { pick, ways } = filling(state, at);
    const add = p.hold?.length ? missing(state, p, pick) : null;
    const room = state.board.some(x => !x);
    const line = p.cook ? (room ? `Making ${low(p.cook)}. Tap to finish now.` : `${ITEMS[p.cook].name} is ready. Free a square for it.`) : add ?? (p.hold?.length ? `Has ${listOf(p.hold)}. Add more.` : learning ? tip(state, have) : "Drop ingredients on it");
    // More than one dish could be finished now: say which.
    body = ways.length > 1 ? (
      <>
        <div className="which">
          <small>Make which dish?</small>
          <div className="chips">
            {ways.map(w => <button key={w.out} className={w === pick ? "on" : ""} onClick={() => onFill(w.out)} aria-label={w.add.length ? `${ITEMS[w.out].name}: add ${listOf(w.add)}` : ITEMS[w.out].name}><Art id={w.out} /></button>)}
          </div>
        </div>
        <button className="small" onClick={onEmpty}>Take out</button>
      </>
    ) : (
      <>
        <div className={"words" + (line.length > 36 ? " tight" : "")}>
          <b>{def!.name}</b>
          <small>{line}</small>
        </div>
        {p.hold?.length ? <button className="small" onClick={onEmpty}>Take out</button> : null}
        {!add && !p.hold?.length && <button className="small" onClick={() => onInfo(p.id)}>Recipes</button>}
      </>
    );
  } else if (p && def) {
    body = (
      <>
        <div className={"words" + (def.name.length > 20 ? " tight" : "")}>
          <b>{def.name}</b>
          <small>{learning ? tip(state, have) : purpose(state, p.id)}</small>
        </div>
        {parts(p.id) && <button className="small" onClick={onSplit}>Split</button>}
        <button className="small" onClick={() => onInfo(p.id)}>Info</button>
      </>
    );
  }

  return (
    <footer className="tray">
      <button className={"slot" + (shelved(state).length ? " dot" : "")} data-drop="storage" onClick={onStorage} aria-label={`Storage, ${state.storage.length} of ${state.storageCap} used`}>
        <Art id="storage" />
        <em>{state.storage.length}/{state.storageCap}</em>
      </button>
      <div className="info">{body}</div>
      <button className="slot" data-drop="bin" onClick={onBin} aria-label={state.binned ? `Bring back ${ITEMS[state.binned.id].name}` : "Bin"}>
        <Art id="bin" />
        {state.binned ? <em className="undo">Undo</em> : <em>Bin</em>}
      </button>
    </footer>
  );
}
