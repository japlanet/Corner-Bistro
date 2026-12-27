import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { audio } from "../audio/engine";
import { FAVOURITES, ITEMS, NAMES, lowName } from "../game/content";
import { ENERGY_CAP, ENERGY_FOR, ENERGY_LOW, ENERGY_MS, energyFullIn, energyNow, giftNow } from "../game/engine";
import type { GameState } from "../game/engine";
import { GAMES, PAIRS, canMove, dealJars, dealPairs, dealQuiz, hintFor, jarsStuck, moveJar, pairsEnergy, quizEnergy, stillOn, tidy } from "../game/games";
import type { GameId, Jars } from "../game/games";
import { PUZZLES } from "../game/puzzles";
import { Art, Face } from "./Art";
import { Panel } from "./Panel";

/** The time, looked at again every few seconds and whenever the game comes back into view. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const look = () => setNow(Date.now());
    const timer = window.setInterval(look, 5000);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return Math.max(now, Date.now());
}

/** The counter in the top bar. */
export function EnergyChip({ state, onOpen }: { state: GameState; onOpen: () => void }) {
  const energy = energyNow(state, useNow());
  return (
    <button className={"coins energy" + (energy < ENERGY_LOW ? " low" : "")} onClick={onOpen} aria-label={`${energy} energy. See how to get more.`}>
      <Art id="energy" />
      <b>{energy}</b>
    </button>
  );
}

const minutes = (ms: number) => {
  const m = Math.ceil(ms / 60_000);
  return m < 60 ? `${m} ${m === 1 ? "minute" : "minutes"}` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

/** How much energy there is, and every way to get more. */
export function EnergySheet({ state, sudden, onClose, onPuzzle, onRegular, onGame }: { state: GameState; /** It opened by itself. */ sudden?: boolean; onClose: () => void; onPuzzle: (level: number) => void; onRegular: (fav: number) => void; onGame: (id: GameId) => void }) {
  const now = useNow();
  const energy = energyNow(state, now);
  // Often that is under a finger that is still tapping: wait for a pause.
  const quiet = useRef(sudden ? performance.now() : -Infinity);
  const puzzle = PUZZLES.find(p => p.level <= state.level && !state.puzzles[p.level]?.done);
  const secret = FAVOURITES.findIndex((_, i) => state.secrets[i] && state.secrets[i].step < 2);
  const row = (key: string, icon: ReactNode, name: string, detail: string, gives: string, go: () => void) => (
    <button key={key} className="offer earn" onClick={go}>
      {icon}
      <span className="words"><b>{name}</b><small>{detail}</small></span>
      <span className="gives"><Art id="energy" />{gives}</span>
    </button>
  );
  return (
    <div style={{ display: "contents" }} onClickCapture={e => {
      if (e.timeStamp - quiet.current > 650) return;
      quiet.current = e.timeStamp;
      e.stopPropagation();
    }}>
    <Panel title={<>Energy<span className="purse"><Art id="energy" />{energy}</span></>} onClose={onClose}>
      <div className="meter power"><i style={{ width: `${Math.min(100, (energy / ENERGY_CAP) * 100)}%` }} /><b>{energy} / {ENERGY_CAP}</b></div>
      <p className="note centre">
        Each ingredient from a stall takes one. {energy >= ENERGY_CAP ? "It's full. Anything you earn is added on top." : `One comes back every ${ENERGY_MS === 60_000 ? "minute" : "few minutes"}, so it's full in ${minutes(energyFullIn(state, now))}.`}
      </p>
      <h3>Get more now</h3>
      {puzzle && row("puzzle", <Art id={puzzle.dish} />, `Level ${puzzle.level} puzzle`, `Earns the recipe for ${lowName(puzzle.dish)} too`, `+${ENERGY_FOR.puzzle}`, () => onPuzzle(puzzle.level))}
      {secret >= 0 && row("secret", <span className="bust"><Face n={FAVOURITES[secret].person} /></span>, `${NAMES[FAVOURITES[secret].person]}'s own dish`, "Work out how it's made", `+${state.secrets[secret].step ? ENERGY_FOR.secretDone : ENERGY_FOR.secretStep}`, () => onRegular(secret))}
      {GAMES.map(g => (g.from <= state.level
        ? row(g.id, <Art id={g.icon} />, g.name, g.detail, g.least === g.most ? `+${g.most}` : `up to ${g.most}`, () => onGame(g.id))
        : <div key={g.id} className="offer earn waiting"><Art id={g.icon} /><span className="words"><b>{g.name}</b><small>From level {g.from}</small></span></div>))}
      <p className="note centre">The games can be played as often as you like. Finishing this level gives {giftNow(state, now)}{state.level >= 4 ? `, and a customer's craving that you get exactly right gives ${ENERGY_FOR.riddle}` : ""}. Better stalls, from the shop, make every dish take less.</p>
    </Panel>
    </div>
  );
}

interface Round {
  state: GameState;
  /** The round is over: what it earned, and what to say about it. */
  onDone: (energy: number, words: string) => void;
}

function Shelves({ state, onDone }: Round) {
  const [start] = useState<Jars>(() => dealJars(state.level, Math.random));
  const [jars, setJars] = useState(start);
  const [past, setPast] = useState<Jars[]>([]);
  const [held, setHeld] = useState<number | null>(null);
  /** Where what is held should go. */
  const [hint, setHint] = useState<number | null>(null);
  const [way, setWay] = useState<[number, number][] | null>(null);
  const [note, setNote] = useState("");
  const done = tidy(jars);
  const show = (next: Jars) => {
    setJars(next);
    setHeld(null);
    setHint(null);
    setNote("");
  };
  const tap = (i: number) => {
    if (done) return;
    if (held === null || held === i) {
      audio.playTick();
      setNote("");
      setHint(null);
      return setHeld(held === i || !jars[i].length ? null : i);
    }
    if (!canMove(jars, held, i)) {
      audio.playNope();
      setNote("");
      setHint(null);
      return setHeld(jars[i].length ? i : null);
    }
    const next = moveJar(jars, held, i);
    const filled = next[i].length === 4 && next[i].every(x => x === next[i][0]);
    if (filled) audio.playCombine();
    else audio.playInsert();
    setPast([...past, jars]);
    show(next);
    setWay(stillOn(way, held, i));
    if (tidy(next)) window.setTimeout(() => onDone(GAMES[0].most, "Every jar holds one kind."), 500);
  };
  const line = note || (done ? "All tidy!" : jarsStuck(jars) ? "No moves left. Undo a few, or start again." : held !== null ? "Now tap where it should go: an empty jar, or on top of its own kind." : "Tap a jar to pick up what's on top. Fill each jar with one kind.");
  return (
    <>
      <div className={"jars n" + jars.length}>
        {jars.map((jar, i) => (
          <button key={i} className={["jar", held === i && "held", hint === i && "nudge", held !== null && canMove(jars, held, i) && "helps"].filter(Boolean).join(" ")} onClick={() => tap(i)} aria-label={`Jar ${i + 1}: ${jar.length ? [...jar].reverse().map(x => ITEMS[x].name).join(", ") : "empty"}`}>
            {jar.map((id, n) => <Art key={n} id={id} />)}
          </button>
        ))}
      </div>
      <footer className="puzzle-foot">
        <p role="status">{line}</p>
        <div>
          <button className="wide" disabled={!past.length || done} onClick={() => { audio.playMove(); show(past[past.length - 1]); setPast(past.slice(0, -1)); setWay(null); }}>Undo</button>
          <button className="wide" disabled={!past.length || done} onClick={() => { audio.playBin(); show(start); setPast([]); setWay(null); }}>Start again</button>
          <button className="wide" disabled={done} onClick={() => {
            audio.playTick();
            const found = hintFor(jars, way);
            setWay(found);
            setHeld(found?.[0][0] ?? null);
            setHint(found?.[0][1] ?? null);
            setNote(found ? `Tap the glowing jar to put the ${lowName(jars[found[0][0]][jars[found[0][0]].length - 1])} there.` : "It can't be finished from here. Undo a few moves, then ask again.");
          }}>Free hint</button>
        </div>
      </footer>
    </>
  );
}

function Pairs({ state, onDone }: Round) {
  const [cards] = useState(() => dealPairs(state.level, Math.random));
  const [found, setFound] = useState<string[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const tap = (i: number) => {
    // A pair that did not match stays up until the next tap: there is no hurry.
    const up = open.length === 2 ? [] : open;
    if (found.includes(cards[i]) || up.includes(i)) return;
    const now = [...up, i];
    setOpen(now);
    if (now.length < 2) return audio.playTick();
    if (cards[now[0]] !== cards[now[1]]) {
      setMisses(misses + 1);
      return audio.playMove();
    }
    audio.playMerge(Math.min(5, found.length + 1));
    const all = [...found, cards[i]];
    setFound(all);
    setOpen([]);
    if (all.length === PAIRS) window.setTimeout(() => onDone(pairsEnergy(misses), misses ? `${misses} ${misses === 1 ? "miss" : "misses"}.` : "Not a single miss!"), 600);
  };
  return (
    <>
      <div className="cards">
        {cards.map((id, i) => {
          const got = found.includes(id), up = got || open.includes(i);
          return <button key={i} className={"flip" + (up ? " up" : "") + (got ? " got" : "")} onClick={() => tap(i)} aria-label={up ? ITEMS[id].name : "Face down"}>{up ? <Art id={id} /> : <b>?</b>}</button>;
        })}
      </div>
      <footer className="puzzle-foot"><p role="status">{open.length === 2 ? "Not a pair. Tap another card when you've had a good look." : `Turn over two at a time. ${found.length} of ${PAIRS} pairs found, ${misses} ${misses === 1 ? "miss" : "misses"}.`}</p></footer>
    </>
  );
}

function Quiz({ state, onDone }: Round) {
  const questions = useMemo(() => dealQuiz(state, Math.random), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [hits, setHits] = useState<number[]>([]);
  const q = questions[at];
  const right = picked.filter(i => q.answer.includes(i)).length;
  const next = () => {
    if (!checked) {
      setChecked(true);
      setHits([...hits, right / q.answer.length]);
      return right === q.answer.length ? audio.playCooked() : audio.playMove();
    }
    if (at + 1 < questions.length) {
      audio.playTick();
      setAt(at + 1);
      setPicked([]);
      return setChecked(false);
    }
    const perfect = hits.filter(h => h === 1).length;
    onDone(quizEnergy(hits), `${perfect} of ${questions.length} exactly right.`);
  };
  return (
    <>
      <div className="quiz">
        <div className="unlock"><Art id={q.dish} /><h2>{ITEMS[q.dish].name}</h2><p>{checked ? (right === q.answer.length ? "Exactly right!" : `${right} of ${q.answer.length} right. The green ones go in it.`) : `Pick the ${q.answer.length} things that go in.`}</p></div>
        <div className={"grid pantry n" + q.options.length}>
          {q.options.map(id => {
            const mine = picked.includes(id), good = q.answer.includes(id);
            return (
              <button key={id} disabled={checked} className={"tile" + (checked ? (good ? " yes" : mine ? " no" : " out") : mine ? " picked" : "")} aria-pressed={mine} onClick={() => {
                if (!mine && picked.length >= q.answer.length) return audio.playNope();
                audio.playTick();
                setPicked(mine ? picked.filter(x => x !== id) : [...picked, id]);
              }}>
                <Art id={id} /><span>{ITEMS[id].name}</span>
              </button>
            );
          })}
        </div>
      </div>
      <footer className="puzzle-foot">
        <p role="status">Dish {at + 1} of {questions.length}</p>
        <div><button className="wide go" disabled={!checked && picked.length < q.answer.length} onClick={next}>{!checked ? "Check" : at + 1 < questions.length ? "Next dish" : "Finish"}</button></div>
      </footer>
    </>
  );
}

const PLAY = { shelves: Shelves, pairs: Pairs, quiz: Quiz };

/** One of the quick games, over the whole screen. */
export function GameScreen({ id, state, onWin, onClose }: { id: GameId; state: GameState; onWin: (energy: number) => void; onClose: () => void }) {
  const game = GAMES.find(g => g.id === id)!;
  const Play = PLAY[id];
  const [round, setRound] = useState(1);
  const [won, setWon] = useState<{ energy: number; words: string } | null>(null);
  return (
    <div className="puzzle-screen game" role="dialog" aria-modal="true" aria-label={game.name}>
      <header className="puzzle-top"><h2>{game.name}<button className="close" onClick={onClose} aria-label="Close">✕</button></h2></header>
      <Play key={round} state={state} onDone={(energy, words) => {
        audio.playLevel();
        onWin(energy);
        setWon({ energy, words });
      }} />
      {won && (
        <div className="shade centre">
          <section className="panel card" role="dialog" aria-modal="true">
            <p className="kicker">{won.energy === game.most ? "Perfect!" : "Well done!"}</p>
            <p className="note centre">{won.words}</p>
            <p className="gift big-gift"><Art id="energy" />+{won.energy}</p>
            <p className="note centre">You have {energyNow(state)} energy.</p>
            <button className="wide go" onClick={onClose}>Back to the kitchen</button>
            <button className="wide" onClick={() => { audio.playTick(); setWon(null); setRound(round + 1); }}>Play again</button>
          </section>
        </div>
      )}
    </div>
  );
}
