import { CHAINS, GENS, ITEMS, lowName, NAMES, RECIPES, SHELVES, usedIn } from "../game/content";
import { LOOKS, canMake, givesSteps, isKnown, larder, needs, orderReward, shelved, upgrades } from "../game/engine";
import { Art, Face } from "./Art";
import { Panel } from "./Panel";
import { Tile, RecipeRow, HowTo } from "./HowTo";
import type { GameState, Order, Upgrade } from "../game/engine";

export function ItemSheet({ id, state, have, onClose, onBack, onItem }: { onBack?: () => void; id: string; state: GameState; have: Record<string, number>; onClose: () => void; onItem: (id: string) => void }) {
  const def = ITEMS[id];
  const title = <><span className="big"><Art id={id} /></span>{def.name}</>;
  if (def.kind === "gen") {
    const gen = GENS.find(g => g.id === id)!;
    return (
      <Panel title={title} onClose={onClose} onBack={onBack}>
        <p className="note">Each ingredient takes one energy. Tap for one, or hold for a steady stream. {state.focus[id] ? `It is set to give only ${CHAINS[state.focus[id]].name.toLowerCase()}.` : "It leans towards what your customers need."}</p>
        {gen.chains.map(c => <div key={c} className="grid">{CHAINS[c].items.map((i, n) => <div key={i} className="odds"><Tile id={i} onItem={onItem} />{givesSteps(c, state.genLevel[id] ?? 1).includes(n) ? <small>gives this</small> : null}</div>)}</div>)}
      </Panel>
    );
  }
  if (def.kind === "device") {
    const all = RECIPES.filter(r => r.via === id && !r.alt && isKnown(state, r.out));
    const list = all.filter(r => canMake(state, r.out));
    const more = all.length - list.length;
    return (
      <Panel title={title} onClose={onClose} onBack={onBack}>
        {[...SHELVES, { id: undefined, name: "Regulars' dishes" }].map(x => ({ name: x.name, mine: list.filter(r => ITEMS[r.out].shelf === x.id) })).filter(x => x.mine.length).map((x, _, all) => (
          <div key={x.name}>
            {all.length > 1 && <h3>{x.name}</h3>}
            {x.mine.map(r => <RecipeRow key={r.out} r={r} have={have} onItem={onItem} />)}
          </div>
        ))}
        {more > 0 && <p className="note">{more} more {more === 1 ? "recipe" : "recipes"} at higher levels.</p>}
      </Panel>
    );
  }
  const uses = usedIn(id, x => canMake(state, x));
  return (
    <Panel title={title} onClose={onClose} onBack={onBack}>
      <HowTo id={id} have={have} onItem={onItem} />
      {uses.length > 0 && (
        <>
          <h3>Used in</h3>
          <div className="grid">{uses.map(r => <Tile key={r.out} id={r.out} onItem={onItem} />)}</div>
        </>
      )}
    </Panel>
  );
}

/** Offered when something this order needs is in storage. */
export function Fetch({ state, order, onFetch }: { state: GameState; order: Order; onFetch: () => void }) {
  const waiting = shelved(state, [order]);
  if (!waiting.length) return null;
  return <button className="wide go" onClick={onFetch}>Take {waiting.length === 1 ? lowName(waiting[0]) : `${waiting.length} things`} out of storage</button>;
}
export function OrderSheet({ order, state, have, onClose, onItem, onSwap, onSecret, onFetch }: { order: Order; state: GameState; onFetch: () => void; have: Record<string, number>; onClose: () => void; onItem: (id: string) => void; onSwap: () => void; onSecret?: () => void }) {
  // One pot of espresso cannot count towards two dishes.
  const spare = larder(state, [order]);
  const plan = needs(state, [order]).plan;
  // Food already in the bowl or on the counter is ticked too: it is where it should be.
  const all = { ...spare };
  for (const i of order.items) if (spare[i]) spare[i] -= 1;
  return (
    <Panel title={<><span className="big bust"><Face n={order.person} /></span>{NAMES[order.person]}'s order<span className="purse"><Art id="coin" />{orderReward(order).coins}</span></>} onClose={onClose}>
      {order.items.map(i => (
        <div key={i} className="ordered">
          <button className="heading" onClick={() => onItem(i)}><Art id={i} /><b>{ITEMS[i].name}</b>{have[i] ? <em>Ready</em> : null}</button>
          {!have[i] && <HowTo id={i} have={all} spare={spare} plan={plan} onItem={onItem} />}
        </div>
      ))}
      <Fetch state={state} order={order} onFetch={onFetch} />
      {onSecret && <button className="wide go" onClick={onSecret}>Work on {NAMES[order.person]}'s own dish</button>}
      <button className="wide" onClick={onSwap}>Swap for a different order</button>
      <p className="note centre">Swapping is free, and customers never leave on their own.</p>
    </Panel>
  );
}
export function Storage({ state, onClose, onTake }: { state: GameState; onClose: () => void; onTake: (i: number) => void }) {
  return (
    <Panel title="Storage" onClose={onClose} low>
      <p className="note">Tap something to put it back on the board. To store something, drag it onto the storage button.</p>
      <div className="shelves">
        {Array.from({ length: Math.max(state.storageCap, state.storage.length) }, (_, i) => {
          const p = state.storage[i];
          return p ? (
            <button key={p.uid} onClick={() => onTake(i)} aria-label={`Take out ${ITEMS[p.id].name}`}><Art id={p.id} /></button>
          ) : <i key={"empty" + i} />;
        })}
      </div>
    </Panel>
  );
}

export function Shop({ state, onClose, onBuy, onLook }: { state: GameState; onClose: () => void; onBuy: (key: string) => void; onLook: (id: string) => void }) {
  const list = upgrades(state).sort((a, b) => a.cost - b.cost);
  const spare = list.filter(u => u.key.startsWith("dev:"));
  const main = list.filter(u => !spare.includes(u));
  const offer = (u: Upgrade) => (
    <div key={u.key} className="offer">
      <Art id={u.icon} />
      <div className="words"><b>{u.name}</b><small>{u.detail}</small></div>
      <button className="buy" disabled={u.cost > state.coins} onClick={() => onBuy(u.key)} aria-label={`Buy ${u.name} for ${u.cost} coins`}><Art id="coin" />{u.cost}</button>
    </div>
  );
  return (
    <Panel title={<>Kitchen upgrades<span className="purse"><Art id="coin" />{state.coins}</span></>} onClose={onClose}>
      {main.map(offer)}
      {!main.length && <p className="note centre">You own every upgrade there is.</p>}
      <h3>Café looks</h3>
      <div className="looks">
        {[{ id: "", name: "Corner bistro", cost: 0 }, ...LOOKS].map(l => {
          const owned = !l.id || state.looks.includes(l.id);
          const on = state.look === l.id;
          return (
            <button key={l.id} className={"look" + (on ? " on" : "")} disabled={!owned && l.cost > state.coins} onClick={() => !on && onLook(l.id)} aria-pressed={on} aria-label={owned ? `Use ${l.name}` : `Buy ${l.name} for ${l.cost} coins`}>
              <Art id={l.id ? `scene-${l.id}` : "scene"} />
              <span><b>{l.name}</b>{on ? <small>Showing</small> : owned ? <small>Yours. Tap to use</small> : <small className="price"><Art id="coin" />{l.cost}</small>}</span>
            </button>
          );
        })}
      </div>
      {spare.length > 0 && (
        <>
          <h3>A second one of something</h3>
          <p className="note">Lets you keep two half-made dishes going. It takes a square on the board; drop it on the bin to sell it back for the same price.</p>
          {spare.map(offer)}
        </>
      )}
      <p className="note centre">Coins come from serving customers.</p>
    </Panel>
  );
}
