import { useState } from "react";
import { CHAINS, DEVICES, FAVOURITES, ITEMS, lowName, NAMES, unlockLevel } from "../game/content";
import { VISITS_TO_ASK, nextFavourite, pantryFor, ruledOut, stepNeeds, tooBig, visitsToAsk } from "../game/engine";
import type { GameEvent, GameState, Secret, Try } from "../game/engine";
import { Art, Face } from "./Art";
import { Panel } from "./Panel";
import { CHAIN_ICON } from "./Tray";

const STEPS = 2;
const wayName = (via: string) => ITEMS[via].name;

/** Every secret dish: who has asked for theirs, how it is going, and who has another one coming. */
export function RegularsList({ state, onOpen }: { state: GameState; onOpen: (fav: number) => void }) {
  const rank = (i: number) => (!state.secrets[i] ? 1 : state.secrets[i].step < STEPS ? 0 : 2);
  const shown = FAVOURITES.map((_, i) => i).filter(i => state.secrets[i] || nextFavourite(state, FAVOURITES[i].person) === i);
  const order = shown.sort((a, b) => rank(a) - rank(b) || unlockLevel(FAVOURITES[a].dish) - unlockLevel(FAVOURITES[b].dish));
  return (
    <>
      <p className="note">Serve someone {VISITS_TO_ASK} times and they ask for a dish of their own. You see its name and picture; the recipe is for you to work out. Solve it, and later they ask for another.</p>
      {order.map(i => {
        const f = FAVOURITES[i];
        const name = NAMES[f.person];
        const secret = state.secrets[i];
        const level = unlockLevel(f.dish);
        const left = Math.max(1, visitsToAsk(i) - (state.visits[f.person] ?? 0));
        const words = secret
          ? secret.step >= STEPS ? (level > state.level ? `Solved. Back on the menu at level ${level}` : "Solved, and on the menu") : secret.step ? "First step solved" : secret.tries.length ? `${secret.tries.length} ${secret.tries.length === 1 ? "try" : "tries"} so far` : "New: not tried yet"
          : level > state.level ? `${i < NAMES.length ? "Asks" : "Asks for another dish"} from level ${level}` : `Serve ${left} more ${left === 1 ? "time" : "times"}${i < NAMES.length ? "" : " for another dish"}`;
        const body = (
          <>
            <span className="bust"><Face n={f.person} /></span>
            <span className="words"><b>{secret ? ITEMS[f.dish].name : name}</b><small>{secret ? `${name} · ` : ""}{words}</small></span>
            {secret && <Art id={f.dish} />}
          </>
        );
        return secret
          ? <button key={i} className={"offer regular" + (secret.step < STEPS ? " open" : "")} onClick={() => onOpen(i)}>{body}</button>
          : <div key={i} className="offer regular waiting">{body}</div>;
      })}
    </>
  );
}

/** What the regular says about a try. Only counts, never which food: that is the puzzle. */
function reaction(fav: number, t: Try): string {
  const n = t.foods.length;
  const all = t.right === stepNeeds(fav, t.step).foods.length && t.right === n;
  const some = (k: number) => (k === 1 ? "One" : k === 2 ? "Two" : "Three");
  if (all && t.viaRight) return "That's it!";
  if (all) return "That's everything that goes in, but it isn't made that way.";
  // Used in a step already solved: right idea, but no need to add it again.
  const before = t.foods.filter(f => !stepNeeds(fav, t.step).foods.includes(f) && FAVOURITES[fav].steps.slice(0, t.step).some(x => x.inputs.includes(f))).length;
  const parts: string[] = [];
  if (t.right === n) parts.push(n === 1 ? "That belongs, but something is missing." : "Those all belong, but something is missing.");
  else if (t.right) parts.push(`${some(t.right)} of those ${t.right === 1 ? "belongs" : "belong"}.`);
  else if (!t.elsewhere && !before) parts.push(n === 1 ? "That isn't in it." : "None of those are in it.");
  if (before) parts.push(`${n === 1 ? "That" : some(before)} ${before === 1 ? "is" : "are"} in there already.`);
  if (t.elsewhere) parts.push(`${n === 1 ? "That" : some(t.elsewhere)} ${t.elsewhere === 1 ? "goes" : "go"} in later, not yet.`);
  if (t.close) parts.push(n === 1 ? "But it's close to something that is." : `${some(t.close)} ${t.close === 1 ? "is" : "are"} close to something that is.`);
  parts.push(t.viaRight ? "Made the right way." : "Made the wrong way.");
  return parts.join(" ");
}

/** Foods a player can be sure belong in this step: every food in the try was right, or it was a hint. */
const sure = (s: Secret): Set<string> => new Set([...s.hints, ...s.tries.filter(t => t.step === s.step && t.right === t.foods.length).flatMap(t => t.foods)]);

export function TestKitchen({ fav, state, onClose, onTry, onHint, onRecipe }: {
  fav: number;
  state: GameState;
  onClose: () => void;
  onTry: (foods: string[], via: string) => void;
  onHint: () => void;
  onRecipe: (id: string) => void;
}) {
  const r = FAVOURITES[fav];
  const secret = state.secrets[fav];
  const [foods, setFoods] = useState<string[]>([]);
  const [via, setVia] = useState("");
  const [shelf, setShelf] = useState("all");
  const [told, setTold] = useState(false);
  const [step, setStep] = useState(secret.step);
  // A solved step clears the counter for the next one.
  if (step !== secret.step) {
    setStep(secret.step);
    setFoods([]);
    setVia("");
    setTold(false);
  }

  const title = <><span className="big bust"><Face n={r.person} /></span>{NAMES[r.person]}'s dish</>;
  if (secret.step >= STEPS)
    return (
      <Panel title={title} onClose={onClose}>
        <div className="hero"><Art id={r.dish} /><b>{ITEMS[r.dish].name}</b></div>
        <p className="note centre">Solved in {secret.tries.length} {secret.tries.length === 1 ? "try" : "tries"}. {unlockLevel(r.dish) > state.level ? `It is back on the menu at level ${unlockLevel(r.dish)}.` : tooBig(state, r.dish) ? "People will order it once your stalls are better." : "Anyone can order it now."}</p>
        <button className="wide go" onClick={() => onRecipe(r.dish)}>See the recipe</button>
      </Panel>
    );

  const pantry = pantryFor(state);
  const out = ruledOut(secret);
  const yes = sure(secret);
  const badWays = new Set(secret.tries.filter(t => t.step === secret.step && !t.viaRight).map(t => t.via));
  const goodWay = secret.tries.find(t => t.step === secret.step && t.viaRight)?.via ?? secret.hints.find(h => ITEMS[h].kind === "device");
  const ways = DEVICES.filter(d => d.level <= state.level).map(d => d.id);
  const chains = Object.entries(CHAINS).map(([key, c]) => ({ key, name: c.name, ids: c.items.filter(i => pantry.includes(i)) })).filter(c => c.ids.length);
  const groups = [...chains, { key: "made", name: "Made in your kitchen", ids: pantry.filter(i => !ITEMS[i].chain) }].filter(g => shelf === "all" || g.key === shelf);
  const hinted = secret.hints[secret.hints.length - 1];
  const hintIsWay = !!hinted && ITEMS[hinted].kind === "device";
  const pick = (id: string) => setFoods(f => (f.includes(id) ? f.filter(x => x !== id) : f.length < 3 ? [...f, id] : [...f.slice(0, 2), id]));
  const last = secret.tries[0];
  const same = last && last.step === secret.step && last.via === via && last.foods.length === foods.length && last.foods.every(f => foods.includes(f));
  const hintsLeft = secret.hints.length < stepNeeds(fav, secret.step).foods.length + 1;

  return (
    <Panel title={title} onClose={onClose} tall>
      <div className="bench">
        <div className="hero">
          <Art id={r.dish} />
          <div>
            <b>{ITEMS[r.dish].name}</b>
            <p className="says" aria-live="polite" key={secret.tries.length + secret.hints.length}>
              “{told && hinted
                ? hintIsWay ? `Here's a hint: use the ${lowName(hinted)}.` : `Here's a hint: ${lowName(hinted)} goes in.`
                : last && last.step === secret.step
                  ? reaction(fav, last)
                  : secret.step
                    ? `${ITEMS[r.steps[0].out].name}, perfect! Now what goes with it?`
                    : "One part is made first. What goes into that?"}”
            </p>
            {hintsLeft && <button className="small" onClick={() => { onHint(); setTold(true); }}>Free hint</button>}
          </div>
        </div>
        <div className="counter">
          {secret.step > 0 && <span className="put fixed"><Art id={r.steps[0].out} /></span>}
          {[0, 1, 2].map(i => foods[i]
            ? <button key={i} className="put" onClick={() => pick(foods[i])} aria-label={`Take away ${ITEMS[foods[i]].name}`}><Art id={foods[i]} /></button>
            : <i key={i} className="put" />)}
        </div>
        <div className="ways">
          {ways.map(v => (
            <button key={v} className={(v === via ? "on" : "") + (badWays.has(v) ? " no" : "") + (v === goodWay ? " yes" : "")} onClick={() => setVia(v)} aria-pressed={v === via} aria-label={wayName(v) + (badWays.has(v) ? ", ruled out" : v === goodWay ? ", correct" : "")}>
              <Art id={v} />
            </button>
          ))}
        </div>
        <button className="wide go" disabled={!foods.length || !via || same} onClick={() => { setTold(false); onTry(foods, via); }}>
          {!foods.length ? "Choose up to three foods" : !via ? "Choose how to make it" : same ? "Change something and try again" : `Try it: ${wayName(via).toLowerCase()}`}
        </button>
      </div>

      <div className="ways shelf">
        <button className={shelf === "all" ? "on" : ""} onClick={() => setShelf("all")}><b>All</b></button>
        {chains.map(c => <button key={c.key} className={shelf === c.key ? "on" : ""} onClick={() => setShelf(c.key)} aria-label={c.name}><Art id={CHAIN_ICON[c.key] ?? c.ids[Math.min(1, c.ids.length - 1)]} /></button>)}
        <button className={shelf === "made" ? "on" : ""} onClick={() => setShelf("made")}><b>Made foods</b></button>
      </div>
      {groups.map(g => (
        <div key={g.key}>
          <h3>{g.name}</h3>
          <div className="grid pantry">
            {g.ids.map(id => (
              <button key={id} className={"tile" + (foods.includes(id) ? " picked" : "") + (yes.has(id) ? " got" : out.has(id) ? " out" : "")} onClick={() => pick(id)} aria-pressed={foods.includes(id)}>
                <Art id={id} /><span>{ITEMS[id].name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      <h3>Notebook</h3>
      {!secret.tries.length && <p className="note">Everything you try is kept here. Trying is free and uses nothing up. Foods that can't be in it fade out.</p>}
      {secret.tries.map((t, i) => (
        <div key={secret.tries.length - i} className="noted">
          <span>{t.foods.map(f => <Art key={f} id={f} />)}<b>→</b><Art id={t.via} /></span>
          <small>{t.step < secret.step ? "First step: " : ""}{reaction(fav, t)}</small>
        </div>
      ))}
    </Panel>
  );
}

/** Someone has become a regular, or their dish has been solved. */
export function RegularCard({ event, state, onOpen, onClose }: { state: GameState; event: Extract<GameEvent, { t: "regular" | "solved" }>; onOpen: () => void; onClose: () => void }) {
  const r = FAVOURITES[event.fav];
  const name = NAMES[r.person];
  const asks = event.t === "regular";
  return (
    <div className="shade centre">
      <section className="panel card" role="dialog" aria-modal="true">
        <p className="kicker">{asks ? (event.fav < NAMES.length ? `${name} is a regular!` : `${name} has another idea!`) : "You worked it out!"}</p>
        <div className="unlock">
          {asks && <span className="portrait"><Face n={r.person} /></span>}
          <Art id={r.dish} />
          <h2>{ITEMS[r.dish].name}</h2>
          <p>{asks ? event.fav >= NAMES.length ? "You cracked the last one, so here is another favourite with no recipe. Can you work it out?" : "Their favourite, but nobody wrote down the recipe. Can you work out what's in it and how it's made?" : `${name} is delighted. ${tooBig(state, r.dish) ? "People will order it once your stalls are better." : "It's on the menu now, so anyone can order it."}`}</p>
        </div>
        {event.t === "solved" && <p className="gift"><Art id="coin" />+{event.coins}<Art id="energy" />+{event.energy}</p>}
        {asks && <button className="wide go" onClick={onOpen}>Start experimenting</button>}
        <button className={asks ? "wide" : "wide go"} onClick={onClose}>{asks ? "Later" : "Back to the kitchen"}</button>
      </section>
    </div>
  );
}
