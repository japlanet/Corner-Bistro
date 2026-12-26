import { CHAINS, GENS, ITEMS, NAMES, deviceMatches, nextInChain, unlockLevel, usedIn } from "../game/content";
import { advise, canMake, isKnown, needs, orderReady, parts, shelved } from "../game/engine";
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

const low = (id: string) => ITEMS[id].name.toLowerCase();

/** What to do next, in one line. Walks a new player through their first orders. */
function tip(s: GameState, have: Record<string, number>): string {
  if (s.orders.some(o => orderReady(o, have))) return "An order is ready. Tap the customer to serve it.";
  if (s.served >= 2) return "Tap a customer to see how their dish is made.";
  const next = advise(s);
  if (next?.kind === "insert") return `Drag the ${low(s.board[next.squares[0]]!.id)} onto the ${low(s.board[next.squares[1]]!.id)}.`;
  if (next?.kind === "combine") return `Drag the ${low(s.board[next.squares[0]]!.id)} onto the ${low(s.board[next.squares[1]]!.id)}.`;
  if (next) {
    const goal = needs(s).chains.get(ITEMS[next.id].chain!);
    return `Drag two matching pieces together${goal ? `. Keep merging until you have ${low(CHAINS[ITEMS[next.id].chain!].items[goal - 1])}` : ""}.`;
  }
  return "Tap the coffee cart for ingredients. Hold it for lots.";
}

/** What a half-filled device is waiting for: the dish somebody ordered, or the only one it can still become. */
function missing(s: GameState, p: Piece): string | null {
  const matches = deviceMatches(p.id, p.hold!, id => canMake(s, id));
  const { make } = needs(s);
  const r = matches.find(m => make.has(m.out)) ?? (matches.length === 1 ? matches[0] : undefined);
  return r ? `For ${low(r.out)}, add ${r.inputs.filter(i => !p.hold!.includes(i)).map(low).join(" and ")}.` : null;
}

/** What a piece of food is good for just now. */
function purpose(s: GameState, id: string): string {
  const wanted = needs(s).keep.get(id);
  const next = nextInChain(id);
  const known = usedIn(id, x => isKnown(s, x)).map(r => unlockLevel(r.out));
  const usable = known.some(lv => lv <= s.level);
  if (wanted) return wanted.dish === id ? `${NAMES[wanted.order.person]} is waiting for this` : `Needed for ${NAMES[wanted.order.person]}'s ${low(wanted.dish)}`;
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
    const focus = state.focus[gen.id] ?? "";
    // While learning, the whole width goes to the tip.
    if (!learning) body = (
      <>
        <div className="words"><b>{def.name}</b><small>Level {state.genLevel[gen.id] ?? 1}</small></div>
        <div className="chips">
          <button className={focus ? "" : "on"} onClick={() => onFocus(gen.id, "")}>Any</button>
          {gen.chains.map(c => (
            <button key={c} className={focus === c ? "on" : ""} onClick={() => onFocus(gen.id, c)} aria-label={`Only ${CHAINS[c].name}`}><Art id={`${c}${c === "bean" || c === "flour" ? 1 : 2}`} /></button>
          ))}
        </div>
      </>
    );
  } else if (p && def?.kind === "device") {
    const add = p.hold?.length ? missing(state, p) : null;
    const room = state.board.some(x => !x);
    body = (
      <>
        <div className="words">
          <b>{def.name}</b>
          <small>{p.cook ? (room ? `Making ${low(p.cook)}. Tap to finish now.` : `${ITEMS[p.cook].name} is ready. Free a square for it.`) : add ?? (p.hold?.length ? `Has ${p.hold.map(low).join(" and ")}. Needs more.` : learning ? tip(state, have) : "Drop ingredients on it")}</small>
        </div>
        {p.hold?.length ? <button className="small" onClick={onEmpty}>Take out</button> : null}
        {!add && !p.hold?.length && <button className="small" onClick={() => onInfo(p.id)}>Recipes</button>}
      </>
    );
  } else if (p && def) {
    body = (
      <>
        <div className="words">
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
