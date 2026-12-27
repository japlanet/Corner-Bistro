import { useState } from "react";
import { DEVICES, ITEMS, RECIPE_FOR, NAMES } from "../game/content";
import { larder, menuFor } from "../game/engine";
import type { GameEvent, GameState, Order } from "../game/engine";
import { CLUES } from "../game/riddles";
import { Art, Face } from "./Art";
import { Panel } from "./Panel";
import { Fetch, HowTo } from "./Sheets";

/** The same order always words its clues the same way. */
export const clueText = (key: string, uid: number): string => CLUES[key].says[uid % CLUES[key].says.length];

/** A customer's craving, and the whole menu to choose from. */
export function RiddleSheet({ order, state, have, pick, onPick, onClose, onChoose, onServe, onItem, onSwap, onFetch }: {
  order: Order;
  state: GameState;
  have: Record<string, number>;
  /** The dish being considered; kept while its recipe is open. */
  pick?: string;
  onPick: (dish: string) => void;
  onClose: () => void;
  onChoose: (dish: string | null) => void;
  /** Settle on a dish that is already made, and hand it over. */
  onServe: (dish: string) => void;
  onItem: (id: string) => void;
  onSwap: () => void;
  onFetch: () => void;
}) {
  const [shelf, setShelf] = useState("all");
  const chosen = order.items[0];
  const name = NAMES[order.person];
  const craving = (
    <ul className="craving">{order.riddle!.map(c => <li key={c}>{clueText(c, order.uid)}</li>)}</ul>
  );
  const title = <><span className="big bust"><Face n={order.person} /></span>{name} fancies…</>;
  const swap = (
    <>
      <button className="wide" onClick={onSwap}>Swap for a different order</button>
      <p className="note centre">Swapping is free. Customers never leave on their own.</p>
    </>
  );

  if (chosen)
    return (
      <Panel title={title} onClose={onClose}>
        {craving}
        <h3>You're making</h3>
        <button className="heading" onClick={() => onItem(chosen)}><Art id={chosen} /><b>{ITEMS[chosen].name}</b>{have[chosen] ? <em>Ready</em> : null}</button>
        {!have[chosen] && <HowTo id={chosen} have={larder(state, [order])} spare={larder(state, [order])} onItem={onItem} />}
        <Fetch state={state} order={order} onFetch={onFetch} />
        <button className="wide" onClick={() => onChoose(null)}>Choose something else</button>
        {swap}
      </Panel>
    );

  const menu = menuFor(state);
  const via = (id: string) => RECIPE_FOR[id]?.via ?? "chain";
  const shelves = [
    { key: "ready", label: "Ready now", ids: menu.filter(i => have[i]) },
    { key: "coffee", label: "Coffee", ids: menu.filter(i => ITEMS[i].shelf) },
    { key: "glass3", label: "", ids: menu.filter(i => via(i) === "glass3") },
    ...DEVICES.map(d => ({ key: d.id, label: "", ids: menu.filter(i => !ITEMS[i].shelf && via(i) === d.id) })),
    { key: "hand", label: "By hand", ids: menu.filter(i => !ITEMS[i].shelf && via(i) === "hand") },
    { key: "chain", label: "Merged", ids: menu.filter(i => via(i) === "chain") },
  ].filter(x => x.ids.length);
  const shown = shelves.find(x => x.key === shelf)?.ids ?? [...menu].sort((a, b) => Number(!!have[b]) - Number(!!have[a]));

  return (
    <Panel title={title} onClose={onClose} tall>
      <div className="bench">
        {craving}
        {pick ? (
          <div className="choice">
            <Art id={pick} />
            <b>{ITEMS[pick].name}</b>
            <button className="small" onClick={() => onItem(pick)}>Recipe</button>
          </div>
        ) : <p className="note centre">Which dish fits best? Check a recipe if you're not sure what's in it. The better it fits, the more {name} pays.</p>}
        <button className="wide go" disabled={!pick} onClick={() => pick && (have[pick] ? onServe(pick) : onChoose(pick))}>
          {!pick ? "Choose a dish" : have[pick] ? "Serve this" : "Make this"}
        </button>
      </div>
      <div className="ways shelf">
        <button className={shelf === "all" ? "on" : ""} onClick={() => setShelf("all")}><b>All</b></button>
        {shelves.map(x => <button key={x.key} className={shelf === x.key ? "on" : ""} onClick={() => setShelf(x.key)} aria-label={x.label || ITEMS[x.key].name}>{x.label ? <b>{x.label}</b> : <Art id={x.key} />}</button>)}
      </div>
      <div className="grid pantry">
        {shown.map(id => (
          <button key={id} className={"tile" + (pick === id ? " picked" : "") + (have[id] ? " got" : "")} onClick={() => onPick(id)} aria-pressed={pick === id}>
            <Art id={id} /><span>{ITEMS[id].name}</span>
          </button>
        ))}
      </div>
      {swap}
    </Panel>
  );
}

/** How well the dish fitted, clue by clue. */
export function RiddleCard({ event, uid, onClose }: { event: Extract<GameEvent, { t: "riddle" }>; uid: number; onClose: () => void }) {
  const hits = event.fits.filter(Boolean).length;
  return (
    <div className="shade centre">
      <section className="panel card" role="dialog" aria-modal="true">
        <p className="kicker">{hits === event.fits.length ? "Exactly right!" : hits ? "Nice try!" : "Not quite!"}</p>
        <div className="unlock served"><span><Face n={event.person} /></span><Art id={event.dish} /></div>
        <h3>{ITEMS[event.dish].name}</h3>
        <ul className="verdict">
          {event.clues.map((c, i) => <li key={c} className={event.fits[i] ? "yes" : "no"}><i aria-label={event.fits[i] ? "Fits:" : "Doesn't fit:"} role="img" />{clueText(c, uid)}</li>)}
        </ul>
        {event.better.length > 0 && (
          <>
            <p className="note">{event.better.length === 1 ? "This would have been perfect:" : "Any of these would have been perfect:"}</p>
            <div className="better">{event.better.map(d => <span key={d} className="tile"><Art id={d} /><span>{ITEMS[d].name}</span></span>)}</div>
          </>
        )}
        <p className="gift"><Art id="coin" />+{event.coins}</p>
        <button className="wide go" onClick={onClose}>Back to the kitchen</button>
      </section>
    </div>
  );
}
