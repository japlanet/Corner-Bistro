import { useEffect, useRef, useState } from "react";
import { CHAINS, DEVICES, FOODS, GENS, ITEMS, RECIPES, RECIPE_FOR, REGULARS, unlockLevel, usedIn } from "../game/content";
import type { Recipe } from "../game/content";
import { GEN_ODDS, isKnown, orderReward, upgrades } from "../game/engine";
import type { GameEvent, GameState, Order } from "../game/engine";
import { buildLabel, checkForUpdate } from "../update";
import { Art, Face } from "./Art";
import { Panel } from "./Panel";
import { PuzzleList } from "./Puzzles";
import { RegularsList } from "./Regulars";

function Tile({ id, onItem, got, label = true }: { id: string; onItem: (id: string) => void; got?: boolean; label?: boolean }) {
  return (
    <button className={"tile" + (got ? " got" : "")} onClick={() => onItem(id)}>
      <Art id={id} />
      {label && <span>{ITEMS[id].name}</span>}
    </button>
  );
}

const verb = (via: string) => (via === "hand" ? "Combine" : DEVICES.find(d => d.id === via)!.verb);

function RecipeRow({ r, have, onItem }: { r: Recipe; have: Record<string, number>; onItem: (id: string) => void }) {
  return (
    <div className="recipe">
      {r.inputs.map((i, n) => (
        <span key={i} className="part">{n > 0 && <b>+</b>}<Tile id={i} onItem={onItem} got={!!have[i]} /></span>
      ))}
      <span className="via">{r.via !== "hand" && <Art id={r.via} />}<small>{verb(r.via)}</small>→</span>
      <Tile id={r.out} onItem={onItem} got={!!have[r.out]} />
    </div>
  );
}

/** Every cooking step behind a dish, in the order you would do them. */
function stepsFor(id: string, out: Recipe[] = []): Recipe[] {
  const r = RECIPE_FOR[id];
  if (!r || out.includes(r)) return out;
  r.inputs.forEach(i => stepsFor(i, out));
  out.push(r);
  return out;
}

function Ladder({ id, have, onItem }: { id: string; have: Record<string, number>; onItem: (id: string) => void }) {
  const chain = CHAINS[ITEMS[id].chain!];
  return (
    <>
      <h3>Merge two of the same to move along</h3>
      <div className="ladder">
        <span className="part"><Tile id={chain.gen} onItem={onItem} /></span>
        {chain.items.map(i => (
          <span key={i} className={"part" + (i === id ? " here" : "")}><b>→</b><Tile id={i} onItem={onItem} got={!!have[i]} /></span>
        ))}
      </div>
    </>
  );
}

export function HowTo({ id, have, onItem }: { id: string; have: Record<string, number>; onItem: (id: string) => void }) {
  const steps = stepsFor(id);
  if (!steps.length) return <Ladder id={id} have={have} onItem={onItem} />;
  return (
    <>
      <h3>{steps.length > 1 ? "Steps" : "How to make it"}</h3>
      {steps.map(r => <RecipeRow key={r.out} r={r} have={have} onItem={onItem} />)}
      <p className="note">Tap any picture to see how to get it.</p>
    </>
  );
}

export function ItemSheet({ id, state, have, onClose, onItem }: { id: string; state: GameState; have: Record<string, number>; onClose: () => void; onItem: (id: string) => void }) {
  const def = ITEMS[id];
  const title = <><span className="big"><Art id={id} /></span>{def.name}</>;
  if (def.kind === "gen") {
    const gen = GENS.find(g => g.id === id)!;
    const odds = GEN_ODDS[(state.genLevel[id] ?? 1) - 1];
    return (
      <Panel title={title} onClose={onClose}>
        <p className="note">Free and unlimited. Tap for one, hold for many. It leans towards what your customers need.</p>
        {gen.chains.map(c => <div key={c} className="grid">{CHAINS[c].items.map((i, n) => <div key={i} className="odds"><Tile id={i} onItem={onItem} />{odds[n] ? <small>gives this</small> : null}</div>)}</div>)}
      </Panel>
    );
  }
  if (def.kind === "device") {
    const list = RECIPES.filter(r => r.via === id && unlockLevel(r.out) <= state.level && isKnown(state, r.out));
    const more = RECIPES.filter(r => r.via === id && isKnown(state, r.out)).length - list.length;
    return (
      <Panel title={title} onClose={onClose}>
        {list.map(r => <RecipeRow key={r.out} r={r} have={have} onItem={onItem} />)}
        {more > 0 && <p className="note">{more} more {more === 1 ? "recipe" : "recipes"} at higher levels.</p>}
      </Panel>
    );
  }
  const uses = usedIn(id, x => isKnown(state, x)).filter(r => unlockLevel(r.out) <= state.level);
  return (
    <Panel title={title} onClose={onClose}>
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

export function OrderSheet({ order, have, onClose, onItem, onSwap, onSecret }: { order: Order; have: Record<string, number>; onClose: () => void; onItem: (id: string) => void; onSwap: () => void; onSecret?: () => void }) {
  return (
    <Panel title={<><span className="big"><Face n={order.person} /></span>{REGULARS[order.person].name}'s order<span className="purse"><Art id="coin" />{orderReward(order).coins}</span></>} onClose={onClose}>
      {order.items.map(i => (
        <div key={i} className="ordered">
          <button className="heading" onClick={() => onItem(i)}><Art id={i} /><b>{ITEMS[i].name}</b>{have[i] ? <em>Ready</em> : null}</button>
          {!have[i] && <HowTo id={i} have={have} onItem={onItem} />}
        </div>
      ))}
      {onSecret && <button className="wide go" onClick={onSecret}>Work on {REGULARS[order.person].name}'s own dish</button>}
      <button className="wide" onClick={onSwap}>Swap for a different order</button>
      <p className="note centre">Swapping is free. Customers never leave on their own.</p>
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

export function Shop({ state, onClose, onBuy }: { state: GameState; onClose: () => void; onBuy: (key: string) => void }) {
  const list = upgrades(state).sort((a, b) => a.cost - b.cost);
  return (
    <Panel title={<>Kitchen upgrades<span className="purse"><Art id="coin" />{state.coins}</span></>} onClose={onClose}>
      {list.map(u => (
        <div key={u.key} className="offer">
          <Art id={u.icon} />
          <div className="words"><b>{u.name}</b><small>{u.detail}</small></div>
          <button className="buy" disabled={u.cost > state.coins} onClick={() => onBuy(u.key)} aria-label={`Buy ${u.name} for ${u.cost} coins`}><Art id="coin" />{u.cost}</button>
        </div>
      ))}
      {!list.length && <p className="note centre">You own every upgrade there is.</p>}
      <p className="note centre">Coins come from serving customers.</p>
    </Panel>
  );
}

export type BookTab = "dishes" | "ingredients" | "regulars" | "puzzles";

export function Book({ state, tab, onTab, onClose, onItem, onRegular, onPuzzle }: { state: GameState; tab: BookTab; onTab: (tab: BookTab) => void; onClose: () => void; onItem: (id: string) => void; onRegular: (person: number) => void; onPuzzle: (level: number) => void }) {
  const seen = new Set(state.seen);
  const groups = tab === "ingredients"
    ? Object.values(CHAINS).map(c => ({ name: c.name, ids: c.items }))
    : [...DEVICES, { id: "hand", name: "Put together by hand" }].map(d => ({ name: d.name, ids: RECIPES.filter(r => r.via === d.id && isKnown(state, r.out)).map(r => r.out) }));
  return (
    <Panel title={<>Recipe book<span className="purse">{seen.size} / {FOODS.filter(f => isKnown(state, f.id)).length}</span></>} onClose={onClose}>
      <div className="tabs">
        <button className={tab === "dishes" ? "on" : ""} onClick={() => onTab("dishes")}>Dishes</button>
        <button className={tab === "ingredients" ? "on" : ""} onClick={() => onTab("ingredients")}>Ingredients</button>
        <button className={tab === "regulars" ? "on" : ""} onClick={() => onTab("regulars")}>Regulars</button>
        <button className={tab === "puzzles" ? "on" : ""} onClick={() => onTab("puzzles")}>Puzzles</button>
      </div>
      {tab === "regulars" ? <div><RegularsList state={state} onOpen={onRegular} /></div> : tab === "puzzles" ? <div><PuzzleList state={state} onOpen={onPuzzle} /></div> : groups.map(g => (
        <div key={g.name}>
          <h3>{g.name}</h3>
          <div className="grid">
            {g.ids.map(id => {
              const lv = unlockLevel(id);
              return lv > state.level ? (
                <div key={id} className="tile locked"><Art id={id} /><span>Level {lv}</span></div>
              ) : (
                <button key={id} className={"tile" + (seen.has(id) ? "" : " unseen")} onClick={() => onItem(id)}><Art id={id} /><span>{ITEMS[id].name}</span></button>
              );
            })}
          </div>
        </div>
      ))}
    </Panel>
  );
}

function HoldButton({ label, onDone }: { label: string; onDone: () => void }) {
  const timer = useRef(0);
  const [held, setHeld] = useState(false);
  const stop = () => {
    window.clearTimeout(timer.current);
    setHeld(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button className={"wide hold-btn" + (held ? " held" : "")} onPointerDown={() => { setHeld(true); timer.current = window.setTimeout(onDone, 2000); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={e => e.preventDefault()}>
      <i /><span>{label}</span>
    </button>
  );
}

const UPDATE = { current: "Up to date", offline: "Can't reach the website. Try again when online.", reloading: "Updating…" } as const;

export function Settings(props: { state: GameState; sfx: boolean; music: boolean; onSfx: (v: boolean) => void; onMusic: (v: boolean) => void; onRestart: () => void; onClose: () => void }) {
  const [message, setMessage] = useState("");
  return (
    <Panel title="Settings" onClose={props.onClose}>
      <label className="switch"><span>Sound effects</span><input type="checkbox" checked={props.sfx} onChange={e => props.onSfx(e.target.checked)} /><i /></label>
      <label className="switch"><span>Music</span><input type="checkbox" checked={props.music} onChange={e => props.onMusic(e.target.checked)} /><i /></label>
      <h3>How to play</h3>
      <ul className="help">
        <li>Tap a generator for ingredients, or hold it for a steady stream.</li>
        <li>Drag matching ingredients together to merge them. Split undoes a merge.</li>
        <li>Drop food on a device to cook it, or onto other food to combine them. Good targets glow while you drag.</li>
        <li>Tap a cooking device to finish at once.</li>
        <li>Tap a customer to see the steps, or to serve them when their card turns green. Food in storage counts.</li>
        <li>People you serve often ask for a dish of their own. Work out its recipe in the recipe book, under Regulars.</li>
        <li>A customer with a question mark describes a craving. Choose the dish that fits best; there can be several right answers.</li>
        <li>A board puzzle opens at each level, in the recipe book under Puzzles. Solving it earns a new recipe.</li>
      </ul>
      <p className="note centre">{props.state.served} {props.state.served === 1 ? "customer" : "customers"} served</p>
      <button className="wide" onClick={async () => { setMessage("Checking…"); setMessage(UPDATE[await checkForUpdate()]); }}>Check for update</button>
      <p className="note centre" aria-live="polite">{message || buildLabel()}</p>
      <HoldButton label="Hold to start over" onDone={props.onRestart} />
      <p className="note centre">Erases this bistro. Hold for two seconds.</p>
    </Panel>
  );
}

export function LevelUp({ event, onPuzzle, onClose }: { event: Extract<GameEvent, { t: "level" }>; onPuzzle?: () => void; onClose: () => void }) {
  return (
    <div className="shade centre" onClick={onClose}>
      <section className="panel card" role="dialog" aria-modal="true">
        <p className="kicker">Level {event.level}</p>
        {event.unlocked.map(id => (
          <div key={id} className="unlock"><Art id={id} /><h2>{ITEMS[id].name}</h2><p>{ITEMS[id].kind === "gen" ? "Gives new ingredients" : "Cooks new dishes"}</p></div>
        ))}
        {onPuzzle && <button className="wide" onClick={onPuzzle}>Try the new board puzzle</button>}
        <p className="gift"><Art id="coin" />+{event.coins}</p>
        <button className="wide go" onClick={onClose}>Back to the kitchen</button>
      </section>
    </div>
  );
}
