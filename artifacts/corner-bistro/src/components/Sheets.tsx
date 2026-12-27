import { createContext, useContext, useState } from "react";
import { CHAINS, DEVICES, FAVOURITES, FOODS, GENS, ITEMS, lowName, NAMES, RECIPES, RECIPE_FOR, SHELVES, isVessel, orderedFrom, partsFor, recipeWith, unlockLevel, usedIn } from "../game/content";
import type { Recipe } from "../game/content";
import { LOOKS, canMake, givesSteps, isKnown, larder, needs, orderReward, servedHere, shelved, upgrades } from "../game/engine";
import type { GameEvent, GameState, Order, Upgrade } from "../game/engine";
import { buildLabel, checkForUpdate } from "../update";
import { Art, Face } from "./Art";
import { Panel } from "./Panel";
import { PUZZLES } from "../game/puzzles";
import { PuzzleList } from "./Puzzles";
import { RegularsList } from "./Regulars";

/** Food that is in storage and nowhere on the board: marked with a shelf instead of a tick. */
export const OnShelf = createContext<Set<string>>(new Set());

function Tile({ id, onItem, got, label = true }: { id: string; onItem: (id: string) => void; got?: boolean; label?: boolean }) {
  const shelf = useContext(OnShelf).has(id) && got;
  return (
    <button className={"tile" + (shelf ? " shelf-got" : got ? " got" : "")} onClick={() => onItem(id)} aria-label={ITEMS[id].name + (shelf ? ", in storage" : got ? ", ready" : "")}>
      <Art id={id} />
      {label && <span>{ITEMS[id].name}</span>}
    </button>
  );
}

const VERBS: Record<string, string> = { merge: "Merge", empty: "Empty", glass3: "Build" };
export const verb = (via: string) => VERBS[via] ?? DEVICES.find(d => d.id === via)?.verb ?? "Mix";
/** Not in the recipe list, since every other merge is shown as a ladder. */
const GLASS: Record<string, Recipe> = Object.fromEntries([1, 2].map(n => [`glass${n + 1}`, { out: `glass${n + 1}`, via: "merge", inputs: [`glass${n}`, `glass${n}`] }]));
/** How many of a part are in hand for a step, counting what is already in its device. */
const inHand = (r: Recipe, i: string, have: Record<string, number>) => (have[i] ?? 0) + (have[i === r.via ? i + "*" : `${r.via}:${i}`] ?? 0);
/** Is everything for this step in hand? */
const ready = (r: Recipe, have: Record<string, number>) => partsFor(r).every(i => inHand(r, i, have) >= Math.max(1, r.inputs.filter(x => x === i).length));

function RecipeRow({ r, have, onItem, next, bowls }: { r: Recipe; /** Say how to get a bowl or stand that is missing. */ bowls?: boolean; next?: boolean; have: Record<string, number>; onItem: (id: string) => void }) {
  return (
    <div className={"recipe n" + r.inputs.length + (next ? " next" : "")}>
      {next && <em>Do this next</em>}
      {r.inputs.map((i, n) => (
        <span key={n} className="part">{n > 0 && <b>+</b>}<Tile id={i} onItem={onItem} got={inHand(r, i, have) > r.inputs.slice(0, n).filter(x => x === i).length} /></span>
      ))}
      <span className="makes">{isVessel(r.via)
        ? <button className="via" onClick={() => onItem(r.via)} aria-label={`${verb(r.via)} ${r.via === "glass3" ? "on" : "in"} a ${lowName(r.via)}`}><Art id={r.via} /><small>{verb(r.via)}</small>→</button>
        : <span className="via">{ITEMS[r.via] && <Art id={r.via} />}<small>{verb(r.via)}</small>→</span>}
      <Tile id={r.out} onItem={onItem} got={!!have[r.out]} /></span>
      {bowls && isVessel(r.via) && !inHand(r, r.via, have) && <button className="bowl-note" onClick={() => onItem(r.via)}>{r.via === "glass3" ? "Needs a cake stand: merge two mixing bowls" : "Needs a mixing bowl: merge two empty milk bottles"}</button>}
    </div>
  );
}

/** Every cooking step behind a dish, in the order you would do them. How to get a bowl is left to its own page. Given what is in hand, leaves out parts already made, using each up once. */
function stepsFor(id: string, spare?: Record<string, number>, plan?: Map<string, Recipe>, out: Recipe[] = []): Recipe[] {
  const r = GLASS[id] ?? (RECIPE_FOR[id] && (plan?.get(id) ?? recipeWith(id, spare ?? {})));
  if (!r || out.includes(r)) return out;
  for (const i of partsFor(r)) {
    const there = i === r.via ? i + "*" : `${r.via}:${i}`;
    if (spare?.[there]) spare[there] -= 1;
    else if (spare?.[i]) spare[i] -= 1;
    else if (!ITEMS[i].tool || ITEMS[id].tool) stepsFor(i, spare, plan, out);
  }
  out.push(r);
  return out;
}

function Ladder({ id, have, onItem }: { id: string; have: Record<string, number>; onItem: (id: string) => void }) {
  const chain = CHAINS[ITEMS[id].chain!];
  return (
    <>
      <h3>Merge two of the same to move along</h3>
      <div className="ladder">
        {chain.gen && <span className="part"><Tile id={chain.gen} onItem={onItem} /></span>}
        {chain.items.map((i, n) => (
          <span key={i} className={"part" + (i === id ? " here" : "")}>{(n > 0 || chain.gen) && <b>→</b>}<Tile id={i} onItem={onItem} got={!!have[i]} /></span>
        ))}
      </div>
    </>
  );
}

export function HowTo({ id, have, onItem, spare, plan, puzzle }: { id: string; /** The way the rules have chosen to make each part, which suits what is in the equipment already. */ plan?: Map<string, Recipe>; /** In a puzzle bottles come empty. */ puzzle?: boolean; /** Food not yet spoken for: only the steps still to do are shown. */ spare?: Record<string, number>; have: Record<string, number>; onItem: (id: string) => void }) {
  const steps = stepsFor(id, spare, plan).filter(r => !puzzle || r.via !== "empty");
  const next = spare && steps.length > 1 ? steps.find(r => ready(r, have)) : undefined;
  if (!steps.length) return <Ladder id={id} have={have} onItem={onItem} />;
  return (
    <>
      <h3>{steps.length > 1 ? "Steps" : "How to make it"}</h3>
      {steps.map(r => <RecipeRow key={r.out} r={r} bowls={!!spare} next={r === next} have={have} onItem={onItem} />)}
      <p className="note">Tap any picture to see how to get it.</p>
    </>
  );
}

export function ItemSheet({ id, state, have, onClose, onBack, onItem }: { onBack?: () => void; id: string; state: GameState; have: Record<string, number>; onClose: () => void; onItem: (id: string) => void }) {
  const def = ITEMS[id];
  const title = <><span className="big"><Art id={id} /></span>{def.name}</>;
  if (def.kind === "gen") {
    const gen = GENS.find(g => g.id === id)!;
    return (
      <Panel title={title} onClose={onClose} onBack={onBack}>
        <p className="note">Each ingredient takes one energy. Tap for one, or hold for a steady stream. It leans towards what your customers need.</p>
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

export type BookTab = "dishes" | "ingredients" | "regulars" | "puzzles";

export function Book({ state, tab, onTab, onClose, onItem, onRegular, onPuzzle }: { state: GameState; tab: BookTab; onTab: (tab: BookTab) => void; onClose: () => void; onItem: (id: string) => void; onRegular: (person: number) => void; onPuzzle: (level: number) => void }) {
  const seen = new Set(state.seen);
  const from = (id: string) => (canMake(state, id) && state.kept?.includes(id) ? 0 : ITEMS[id].chain ? unlockLevel(id) : orderedFrom(id));
  const byLevel = (list: { id: string }[]) => list.map(f => f.id).sort((a, b) => from(a) - from(b));
  const groups = tab === "ingredients"
    ? Object.values(CHAINS).map(c => ({ name: c.name, ids: c.items }))
    : [
      ...SHELVES.map(x => ({ name: x.name, ids: byLevel(FOODS.filter(f => f.shelf === x.id && f.serve && isKnown(state, f.id))) })),
      { name: "Regulars' dishes", ids: byLevel(FOODS.filter(f => f.secret && f.serve && isKnown(state, f.id))) },
      { name: "Simple things", ids: byLevel(FOODS.filter(f => f.chain && f.serve)) },
      { name: "Doughs and other parts", ids: byLevel(FOODS.filter(f => !f.chain && !f.serve && isKnown(state, f.id))) },
    ].filter(g => g.ids.length);
  const tally = (list: { id: string }[]) => `${list.filter(f => seen.has(f.id)).length} / ${list.length}`;
  const count = tab === "dishes" ? tally(FOODS.filter(f => f.serve))
    : tab === "ingredients" ? tally(FOODS.filter(f => f.chain))
      : tab === "regulars" ? `${Object.entries(state.secrets).filter(([i, x]) => x.step >= FAVOURITES[Number(i)].steps.length).length} / ${FAVOURITES.length}`
        : `${PUZZLES.filter(p => state.puzzles[p.level]?.done).length} / ${PUZZLES.length}`;
  return (
    <Panel title={<>Recipe book<span className="purse">{count}</span></>} onClose={onClose}>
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
              const lv = from(id);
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

const UPDATE = { current: "Up to date", offline: "Can't reach the website. Try again when online.", reloading: "Updating…" } as const;

export function Settings(props: { state: GameState; sfx: boolean; music: boolean; onSfx: (v: boolean) => void; onMusic: (v: boolean) => void; onRestart: () => void; onClose: () => void; unsaved: boolean; /** Level of the bistro erased last time, if it was kept. */ earlier: number; onEarlier: () => void }) {
  const [message, setMessage] = useState("");
  const [sure, setSure] = useState(false);
  const { level } = props.state;
  return (
    <Panel title="Settings" onClose={props.onClose}>
      <label className="switch"><span>Sound effects</span><input type="checkbox" checked={props.sfx} onChange={e => props.onSfx(e.target.checked)} /><i /></label>
      <label className="switch"><span>Music</span><input type="checkbox" checked={props.music} onChange={e => props.onMusic(e.target.checked)} /><i /></label>
      <h3>Your bistro</h3>
      {!sure ? <button className="wide" onClick={() => setSure(true)}>Start over at level 1</button> : (
        <div className="sure" role="group" aria-label="Start over?">
          <p><b>Start over at level 1?</b> {props.earlier > level ? `Your level ${props.earlier} bistro stays saved here, but this level ${level} one will be gone.` : `Your level ${level} bistro is kept here in Settings, so you can go back to it.${props.earlier ? ` It replaces the level ${props.earlier} one there.` : ""}`}</p>
          <div><button className="wide" onClick={() => setSure(false)}>Keep playing</button><button className="wide reset" onClick={props.onRestart}>Start over</button></div>
        </div>
      )}
      {props.earlier > 0 && !sure && <button className="wide" onClick={props.onEarlier}>Go back to your level {props.earlier} bistro</button>}
      <h3>How to play</h3>
      <ul className="help">
        <li>Tap a stall for ingredients, or hold it for a steady stream. Each one takes one energy. To get only one kind, tap the stall, then a picture at the bottom of the screen. The stall remembers it.</li>
        <li>Energy comes back by itself, one a minute. Every finished level, puzzle, regular's dish and quick game gives more: tap the energy counter to see them.</li>
        <li>Each level has a set number of customers, shown by the dots. Serve them all and the doors close until you open them for the next level.</li>
        <li>Drag matching ingredients together to merge them. Split undoes a merge.</li>
        <li>Dough is mixed in a bowl. Tap a bottle of milk to empty it; two empty bottles merge into a bowl. Drop in flour, milk and an egg. Each bowl makes one dough.</li>
        <li>Two empty bowls merge into a cake stand. Put the parts of a cheesecake or another fancy cake on it in any order. It goes out with the cake.</li>
        <li>Drop food on equipment to cook it. Good targets glow while you drag.</li>
        <li>The prep station chops and puts things together: salads, sandwiches, burgers, and coffees with milk, syrup or ice. Drop everything on it in any order.</li>
        <li>No dish takes more than four steps. Cook each part, then put the parts together.</li>
        <li>When what is in there could be a dish already, or the start of a bigger one, it shows a play button. Tap it to make what you have, or add more.</li>
        <li>Tap equipment that is cooking to finish at once.</li>
        <li>A gold dot marks food that a waiting order needs. A green tick marks a finished dish.</li>
        <li>Tap a customer to see the steps, or to serve them when their card turns green. Food in storage counts.</li>
        <li>People you serve often ask for a dish of their own. Work out its recipe in the recipe book, under Regulars.</li>
        <li>A customer with a question mark describes a craving. Choose the dish that fits best; there can be several right answers.</li>
        <li>A board puzzle opens at each level, in the recipe book under Puzzles. Solving it earns a new recipe.</li>
      </ul>
      {props.unsaved && <p className="note centre">Progress can't be saved on this device right now. Its storage may be full.</p>}
      <p className="note centre">{props.state.served} {props.state.served === 1 ? "customer" : "customers"} served</p>
      <button className="wide" onClick={async () => { setMessage("Checking…"); setMessage(UPDATE[await checkForUpdate()]); }}>Check for update</button>
      <p className="note centre" aria-live="polite">{message || buildLabel()}</p>
    </Panel>
  );
}

/** How far the next level is, and what it brings. */
export function NextLevel({ state, onClose }: { state: GameState; onClose: () => void }) {
  const next = state.level + 1;
  const done = servedHere(state);
  const dishes = FOODS.filter(f => f.serve && !f.secret && !f.puzzle && orderedFrom(f.id) === next && !state.kept?.includes(f.id)).length;
  const gear = [...GENS, ...DEVICES].filter(f => f.level > state.level).sort((a, b) => a.level - b.level)[0];
  const brings = [dishes && `${dishes} new ${dishes === 1 ? "dish" : "dishes"}`, PUZZLES.some(p => p.level === next) && "a board puzzle"].filter(Boolean).join(" and ");
  return (
    <Panel title={`Level ${state.level}`} onClose={onClose} low>
      <div className="meter"><i style={{ width: `${(done / state.guests) * 100}%` }} /><b>{done} of {state.guests} served</b></div>
      <p className="note centre">Serve everyone and the level is done. The doors stay closed until you're ready for the next one.</p>
      {brings && <p className="next-up">Level {next} brings {brings}.</p>}
      {gear && <div className="offer next-gear"><Art id={gear.id} /><div className="words"><b>New equipment at level {gear.level}</b><small>{gear.level - state.level === 1 ? "That's next" : `${gear.level - state.level} levels to go`}</small></div></div>}
      {!brings && !gear && <p className="next-up">Everything is unlocked. Levels go on for as long as you like.</p>}
    </Panel>
  );
}

export type Lesson = "first" | "changed" | "stand" | "prep" | "energy";
/** Making dough or a cake stand, step by step: shown when it first comes up, and to players who knew it the old way. */
export function LessonCard({ about, onClose }: { about: Lesson; onClose: () => void }) {
  const changed = about === "changed";
  const row = (text: string, parts: string[], out: string[], /** Several ways, rather than things put together. */ loose = false) => (
    <li className={parts.length > 3 ? "long" : ""}>
      <span>{parts.map((i, n) => <span key={n}>{n > 0 && !loose && <b>+</b>}<Art id={i} /></span>)}{out.length > 0 && <b>→</b>}{out.map(i => <Art key={i} id={i} />)}</span>
      <small>{text}</small>
    </li>
  );
  return (
    <div className="shade centre" onClick={onClose}>
      <section className="panel card" role="dialog" aria-modal="true">
        <p className="kicker">{about === "energy" ? "Energy and levels" : about === "prep" ? "Put it together on the prep station" : about === "stand" ? "Cake stands" : changed ? "Dough is made in a bowl now" : "How to make dough"}</p>
        {about === "energy" ? <ol className="lesson">
          {row("Each ingredient from a stall takes one energy. One comes back every minute.", ["g-coffee", "energy"], ["bean1"])}
          {row("Each level has a set number of customers. Serve them all for a gift of energy and a quiet moment before you open again.", ["face-1", "face-4", "face-7"], ["energy"], true)}
          {row("Running low? Tap the energy counter. Puzzles, regulars' dishes and quick games all give more.", ["storage", "fruit1", "book"], ["energy"], true)}
        </ol> : about === "prep" ? <ol className="lesson">
          {row("Nothing is combined by hand any more. Drop everything on the prep station, in any order.", ["bread", "milk4", "salad4", "d-board"], ["deli"])}
          {row("Coffees too: milk, syrup and ice go in with the coffee.", ["espresso", "milk1", "d-board"], ["latte"])}
          {row("If it could be a dish already, or the start of a bigger one, a play button shows. Tap to make it, or add more.", ["espresso", "milk1", "syr1", "d-board"], ["single-latte-vanilla"])}
        </ol> : about === "stand" ? <ol className="lesson">
          {row("Merge two bowls into a cake stand.", ["glass2", "glass2"], ["glass3"])}
          {row("Put the parts of a fancy cake on it, in any order.", ["cookie", "milk4", "sweet4", "glass3"], ["choccheesecake"])}
        </ol> : <ol className="lesson">
          {row("Tap a bottle of milk to empty it.", ["milk1"], ["glass1"])}
          {row("Merge two bottles into a bowl.", ["glass1", "glass1"], ["glass2"])}
          {row("Drop flour, milk and an egg in the bowl. It gets used up.", ["flour2", "milk1", "egg1"], ["dough"])}
          {row("Bake it into bread, bagels, buns and pizza.", ["dough", "flour1", "d-oven"], ["bread"])}
        </ol>}
        {about === "prep" && <p className="note">Merge lines are longer, there are juices and smoothies, and no dish takes more than four steps. Your bistro is just as you left it.</p>}
        {changed && <p className="note">Milk now comes from the drinks cart, and eggs from the meat cooler. Everything you had is still here.</p>}
        <button className="wide go" onClick={onClose}>{about === "first" ? "Let's bake" : "Got it"}</button>
      </section>
    </div>
  );
}

/** What to do with equipment that works differently from the rest. */
const WHAT: Record<string, string> = {
  "g-syrup": "Put syrup or ice in with a coffee on the prep station",
  "d-board": "Chops, and puts things together: salads, sandwiches, burgers and coffees",
  "d-blender": "For juices, smoothies and milkshakes",
};
/** Most new dishes to show on the card. */
const SHOWN = 6;

/** A level is finished: the gifts, and what the next one brings. Also used, without gifts, for equipment that came with an update. */
export function LevelUp({ event, guests, onPuzzle, onStart, onClose }: { event: Extract<GameEvent, { t: "level" }>; guests: number; onPuzzle?: () => void; /** Open the doors at once. */ onStart: () => void; onClose: () => void }) {
  // Food first, then as many coffees as fit.
  const first = [...event.dishes].sort((a, b) => Number(ITEMS[a].shelf === "coffee") - Number(ITEMS[b].shelf === "coffee")).slice(0, SHOWN);
  return (
    <div className="shade centre" onClick={onClose}>
      <section className="panel card" role="dialog" aria-modal="true">
        <p className="kicker">{event.coins ? `Level ${event.level - 1} complete!` : "New equipment!"}</p>
        {event.coins > 0 && <p className="gift"><Art id="coin" />+{event.coins}<Art id="energy" />+{event.energy}</p>}
        {event.coins > 0 && (event.unlocked.length > 0 || event.dishes.length > 0) && <h3>Level {event.level} brings</h3>}
        {event.unlocked.map(id => (
          <div key={id} className={"unlock" + (event.dishes.length || event.unlocked.length > 1 ? " side" : "")}><Art id={id} /><h2>{ITEMS[id].name}</h2><p>{WHAT[id] ?? (ITEMS[id].kind === "gen" ? "Gives new ingredients" : "Cooks new dishes")}{event.stored.includes(id) ? ". The board is full, so it is waiting in storage." : ""}</p></div>
        ))}
        {event.dishes.length > 0 && (
          <>
            {(!event.coins || event.unlocked.length > 0) && <h3>New on the menu</h3>}
            <div className="fresh">{first.map(id => <span key={id}><Art id={id} /><small>{ITEMS[id].name}</small></span>)}</div>
            {event.dishes.length > first.length && <p className="note centre">And {event.dishes.length - first.length} more in the recipe book.</p>}
          </>
        )}
        <div className="choices">
          {event.coins > 0 && <button className="wide go" onClick={onStart}>Start level {event.level}: {guests} customers</button>}
          {onPuzzle && <button className="wide" onClick={onPuzzle}>New puzzle</button>}
          <button className={event.coins ? "wide" : "wide go"} onClick={onClose}>{event.coins ? "Take a break" : "Back to the kitchen"}</button>
        </div>
      </section>
    </div>
  );
}
