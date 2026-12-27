import { CHAINS, FAVOURITES, FOODS, ITEMS, SHELVES, orderedFrom, unlockLevel } from "../game/content";
import { canMake, isKnown } from "../game/engine";
import { Art } from "./Art";
import { Panel } from "./Panel";
import { PUZZLES } from "../game/puzzles";
import { PuzzleList } from "./Puzzles";
import { RegularsList } from "./Regulars";
import type { GameState } from "../game/engine";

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
