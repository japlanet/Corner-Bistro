import { CHAINS, DEVICES, ITEMS, lowName, RECIPE_FOR, isVessel, partsFor, recipeWith } from "../game/content";
import { Art } from "./Art";
import { createContext, useContext } from "react";
import type { Recipe } from "../game/content";

/** Food that is in storage and nowhere on the board: marked with a shelf instead of a tick. */
export const OnShelf = createContext<Set<string>>(new Set());

export function Tile({ id, onItem, got }: { id: string; onItem: (id: string) => void; got?: boolean }) {
  const shelf = useContext(OnShelf).has(id) && got;
  return (
    <button className={"tile" + (shelf ? " shelf-got" : got ? " got" : "")} onClick={() => onItem(id)} aria-label={ITEMS[id].name + (shelf ? ", in storage" : got ? ", ready" : "")}>
      <Art id={id} />
      <span>{ITEMS[id].name}</span>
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

export function RecipeRow({ r, have, onItem, next, bowls }: { r: Recipe; /** Say how to get a bowl or stand that is missing. */ bowls?: boolean; next?: boolean; have: Record<string, number>; onItem: (id: string) => void }) {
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
