import { CHAINS, GENS, STAND_LEVEL, ITEMS, lowName as low, NAMES, chainFrom, deviceMatches, nextInChain, unlockLevel, usedIn } from "../game/content";
import { advise, canMake, canPour, isKnown, needs, orderReady, parts, shelved } from "../game/engine";
import type { GameState, Piece } from "../game/engine";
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
  onFocus: (gen: string, chain: string) => void;
}

/** "ham, cheese and egg" */
const listOf = (ids: string[]) => ids.map(low).join(", ").replace(/, ([^,]*)$/, " and $1");

/** What to do next, in one line. Walks a new player through their first orders. */
function tip(s: GameState, have: Record<string, number>): string {
  if (s.orders.some(o => orderReady(o, have))) return "An order is ready. Tap the customer to serve it.";
  if (s.served >= 2) return "Tap a customer to see how their dish is made.";
  const next = advise(s);
  if (next?.kind === "insert") return `Drag the ${low(s.board[next.squares[0]]!.id)} onto the ${low(s.board[next.squares[1]]!.id)}.`;
  if (next?.kind === "combine") return `Drag the ${low(s.board[next.squares[0]]!.id)} onto the ${low(s.board[next.squares[1]]!.id)}.`;
  if (next?.kind === "take") return `Tap the ${low(s.board[next.squares[0]]!.id)}, then Take out.`;
  if (next?.kind === "empty") return `Tap the ${low(s.board[next.squares[0]]!.id)} to empty it.`;
  if (next) {
    const goal = needs(s).chains.get(ITEMS[next.id].chain!);
    return `Drag two matching pieces together${goal ? `. Keep merging until you have ${low(CHAINS[ITEMS[next.id].chain!].items[goal - 1])}` : ""}.`;
  }
  return "Tap the drinks cart for ingredients. Hold it for lots.";
}

/** What a half-filled device is waiting for: the dish somebody ordered, or the only one it can still become. */
function missing(s: GameState, p: Piece): string | null {
  const matches = deviceMatches(p.id, p.hold!, id => canMake(s, id));
  const { make } = needs(s);
  const r = matches.find(m => make.has(m.out)) ?? (matches.length === 1 ? matches[0] : undefined);
  if (!r) return null;
  const add = `Add ${listOf(r.inputs.filter(i => !p.hold!.includes(i)))}`, whole = `${add} for ${low(r.out)}.`;
  return whole.length > 56 ? add + "." : whole;
}

/** What a piece of food is good for just now. */
function purpose(s: GameState, id: string): string {
  const { keep, make } = needs(s);
  if (canPour(s, id) && make.has("glass1")) return "Tap it to empty it: a bowl takes two bottles";
  if (id === "glass1") return "Merge two for a mixing bowl";
  if (id === "glass3") return "Put the parts of a fancy cake on it";
  if (id === "glass2") return make.has("glass3") ? "Merge two for a cake stand" : s.level < STAND_LEVEL ? "Drop in flour, milk and an egg" : "For dough, or merge two for a cake stand";
  const wanted = keep.get(id);
  const next = nextInChain(id);
  const known = usedIn(id, x => isKnown(s, x)).map(r => unlockLevel(r.out));
  const usable = known.some(lv => lv <= s.level);
  if (wanted) return wanted.dish === id ? `${NAMES[wanted.order.person]} is waiting for this` : `Needed for ${NAMES[wanted.order.person]}'s ${ITEMS[wanted.dish].name.length > 18 ? "order" : low(wanted.dish)}`;
  if (next) return `Merge two for ${low(next)}`;
  if (ITEMS[id].serve) return usable ? "Ready to serve, or to use in a dish" : "Ready to serve";
  if (usable) return "Ready to use";
  return known.length ? `Used from level ${Math.min(...known)}` : "Nothing uses this yet";
}

export function Tray({ state, at, have, unsaved, onStorage, onBin, onInfo, onSplit, onEmpty, onFocus }: Props) {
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
            <button key={c} className={focus === c ? "on" : ""} onClick={() => onFocus(gen.id, c)} aria-label={`Only ${CHAINS[c].name}`}><Art id={`${c}${["bean", "flour", "milk"].includes(c) ? 1 : 2}`} /></button>
          ))}
        </div>}
      </>
    );
  } else if (p && (def?.kind === "device" || p.hold?.length)) {
    const add = p.hold?.length ? missing(state, p) : null;
    const room = state.board.some(x => !x);
    const line = p.cook ? (room ? `Making ${low(p.cook)}. Tap to finish now.` : `${ITEMS[p.cook].name} is ready. Free a square for it.`) : add ?? (p.hold?.length ? `Has ${listOf(p.hold)}. Needs more.` : learning ? tip(state, have) : "Drop ingredients on it");
    body = (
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
