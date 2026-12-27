import { DEVICES, FOODS, GENS, ITEMS, orderedFrom } from "../game/content";
import { servedHere } from "../game/engine";
import { Art } from "./Art";
import { Card, Panel } from "./Panel";
import { PUZZLES } from "../game/puzzles";
import type { GameEvent, GameState } from "../game/engine";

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
    <Card>
      <p className="kicker">{about === "energy" ? "Energy and levels" : about === "prep" ? "Put it together on the prep station" : about === "stand" ? "Cake stands" : changed ? "Dough is made in a bowl now" : "How to make dough"}</p>
      {about === "energy" ? <ol className="lesson">
        {row("Each ingredient from a stall takes one energy. One comes back every two minutes.", ["g-coffee", "energy"], ["bean1"])}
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
    </Card>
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
    <Card>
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
    </Card>
  );
}
