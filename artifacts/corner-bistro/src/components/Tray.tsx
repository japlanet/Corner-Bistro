import { CHAINS, DEVICES, GENS, ITEMS, nextInChain, usedIn } from "../game/content";
import { findHint, isKnown, orderReady } from "../game/engine";
import type { GameState } from "../game/engine";
import { Art } from "./Art";

interface Props {
  state: GameState;
  /** Square of the selected piece, or -1. */
  at: number;
  have: Record<string, number>;
  onStorage: () => void;
  onBin: () => void;
  onInfo: (id: string) => void;
  onSplit: () => void;
  onEmpty: () => void;
  onFocus: (gen: string, chain: string) => void;
}

/** What to do next, in one line. Walks a new player through their first order. */
function tip(s: GameState, have: Record<string, number>): string {
  if (s.orders.some(o => orderReady(o, have))) return "An order is ready. Tap the customer to serve it.";
  if (s.served < 2) {
    if (have.bean3) return "Drag the ground coffee onto the coffee machine.";
    if (findHint(s)) return "Drag one item onto a matching one to merge them.";
    return "Tap the coffee cart for ingredients. Hold it for lots.";
  }
  return "Tap a customer to see how their dish is made.";
}

export function Tray({ state, at, have, onStorage, onBin, onInfo, onSplit, onEmpty, onFocus }: Props) {
  const p = at >= 0 ? state.board[at] : null;
  const def = p ? ITEMS[p.id] : null;
  let body = <p className="tip">{tip(state, have)}</p>;

  if (p && def?.kind === "gen") {
    const gen = GENS.find(g => g.id === p.id)!;
    const focus = state.focus[gen.id] ?? "";
    body = (
      <>
        <div className="words"><b>{def.name}</b><small>Level {state.genLevel[gen.id] ?? 1} · choose what it gives</small></div>
        <div className="chips">
          <button className={focus ? "" : "on"} onClick={() => onFocus(gen.id, "")}>Any</button>
          {gen.chains.map(c => (
            <button key={c} className={focus === c ? "on" : ""} onClick={() => onFocus(gen.id, c)} aria-label={`Only ${CHAINS[c].name}`}><Art id={`${c}${c === "bean" || c === "flour" ? 1 : 2}`} /></button>
          ))}
        </div>
      </>
    );
  } else if (p && def?.kind === "device") {
    const dev = DEVICES.find(d => d.id === p.id)!;
    body = (
      <>
        <div className="words">
          <b>{def.name}</b>
          <small>{p.cook ? `Making ${ITEMS[p.cook].name.toLowerCase()}. Tap to finish now.` : p.hold?.length ? `Has ${p.hold.map(h => ITEMS[h].name.toLowerCase()).join(" and ")}. Needs more.` : "Drop ingredients on it"}</small>
        </div>
        {p.hold?.length ? <button className="small" onClick={onEmpty}>Take out</button> : null}
        <button className="small" onClick={() => onInfo(dev.id)}>Recipes</button>
      </>
    );
  } else if (p && def) {
    const next = nextInChain(p.id);
    const uses = usedIn(p.id, id => isKnown(state, id)).length;
    body = (
      <>
        <div className="words">
          <b>{def.name}</b>
          <small>{next ? `Merge two for ${ITEMS[next].name.toLowerCase()}` : def.chain && uses ? "Fully merged. Ready to use." : uses ? "Can be combined further" : "Ready to serve"}</small>
        </div>
        {def.chain && def.tier! > 1 && <button className="small" onClick={onSplit}>Split</button>}
        <button className="small" onClick={() => onInfo(p.id)}>Info</button>
      </>
    );
  }

  return (
    <footer className="tray">
      <button className="slot" data-drop="storage" onClick={onStorage} aria-label={`Storage, ${state.storage.length} of ${state.storageCap} used`}>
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
