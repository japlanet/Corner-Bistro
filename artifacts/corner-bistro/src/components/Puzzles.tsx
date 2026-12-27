import { useCallback, useMemo, useRef, useState } from "react";
import { audio } from "../audio/engine";
import type { Fx } from "../App";
import { ITEMS, lowName, RECIPE_FOR } from "../game/content";
import { tooBig } from "../game/engine";
import type { GameState } from "../game/engine";
import { PUZZLES, layOut, puzzleDrop, puzzleDropKind, puzzleEmpty, puzzleReady, puzzleStart, solve, hintFor, thaws } from "../game/puzzles";
import type { PuzzleBoard, PuzzleResult } from "../game/puzzles";
import { Art } from "./Art";
import { Board } from "./Board";
import type { BoardHandle } from "./Board";
import { Panel } from "./Panel";
import { HowTo, verb } from "./Sheets";

export function PuzzleList({ state, onOpen }: { state: GameState; onOpen: (level: number) => void }) {
  return (
    <>
      <p className="note">One puzzle opens at each level. Make the dish from the pieces on the board and its recipe is yours to cook.</p>
      <div className="grid">
        {PUZZLES.map(p => {
          const mine = state.puzzles[p.level];
          if (p.level > state.level) return <div key={p.level} className="tile locked"><Art id={p.dish} /><span>Level {p.level}</span></div>;
          return (
            <button key={p.level} className={"tile puzzle" + (mine?.done ? " got" : " open")} onClick={() => onOpen(p.level)}>
              <Art id={p.dish} />
              <span>{ITEMS[p.dish].name}<small>{mine?.done ? "Solved" : mine?.board ? "Started" : `Level ${p.level}`}</small></span>
            </button>
          );
        })}
      </div>
    </>
  );
}

const NONE = new Set<string>();
/** Steps that can be undone. */
const PAST = 80;

export function PuzzleScreen({ level, state, onKeep, onWin, onNext, onClose }: {
  level: number;
  state: GameState;
  onKeep: (board: PuzzleBoard | null, past?: PuzzleBoard[]) => void;
  /** Returns what it earned. */
  onWin: () => { coins: number; energy: number };
  /** Open the next unsolved puzzle, if there is one. */
  onNext?: () => void;
  onClose: () => void;
}) {
  const p = PUZZLES.find(x => x.level === level)!;
  const [board, setBoard] = useState<PuzzleBoard>(() => state.puzzles[level]?.board ?? layOut(p));
  const [past, setPast] = useState<PuzzleBoard[]>(() => state.puzzles[level]?.past ?? []);
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<number[] | null>(null);
  const [note, setNote] = useState("");
  const [fx, setFx] = useState<Fx[]>([]);
  /** The dish is made; the card follows a moment later. */
  const [solved, setSolved] = useState(false);
  const [won, setWon] = useState<{ coins: number; energy: number } | null>(null);
  /** Whose recipe is open. */
  const [look, setLook] = useState<string | null>(null);
  const view = useRef<BoardHandle>(null);
  const serial = useRef(1);
  const recipe = RECIPE_FOR[p.dish];

  const show = (next: PuzzleBoard) => {
    setBoard(next);
    setHint(null);
    setNote("");
  };
  const act = (r: PuzzleResult) => {
    const sparkle = (at: number, kind: Fx["kind"]) => {
      const key = serial.current++;
      setFx(list => [...list, { key, at, kind }]);
      window.setTimeout(() => setFx(list => list.filter(f => f.key !== key)), 650);
    };
    for (const ev of r.events) {
      if (ev.t === "nope") audio.playNope();
      else if (ev.t === "move") audio.playMove();
      else if (ev.t === "insert") { audio.playInsert(); setSelected(r.board[ev.at]?.uid ?? null); }
      else if (ev.t === "merge") { audio.playMerge(ITEMS[ev.id].tier ?? 1); sparkle(ev.at, "spark"); setSelected(ev.uid); }
      else if (ev.t === "combine") { audio.playCombine(); sparkle(ev.at, "combine"); setSelected(ev.uid); }
      else if (ev.t === "thaw") sparkle(ev.at, "thaw");
      else if (ev.t === "cooked") { audio.playCooked(); view.current?.fly(ev.uid, ev.from); sparkle(ev.to, "combine"); setSelected(ev.uid); }
      else if (ev.t === "spawn") { audio.playSpawn(); view.current?.fly(ev.uid, ev.from); }
    }
    if (r.board === board) return;
    const steps = r.events.some(e => e.t === "move") ? past : [...past, board].slice(-PAST);
    setPast(steps);
    show(r.board);
    if (r.solved) {
      setSolved(true);
      audio.playLevel();
      const gift = onWin();
      window.setTimeout(() => setWon(gift), 700);
    } else onKeep(r.board, steps);
  };
  const restart = () => {
    audio.playBin();
    show(layOut(p));
    setPast([]);
    setSelected(null);
    onKeep(null);
  };

  const kindOf = useCallback((from: number, to: number) => puzzleDropKind(p, board, from, to), [p, board]);
  /** Nothing left to put together. */
  const stuck = useMemo(
    () => !board.some((a, i) => a && !a.ice && ITEMS[a.id].kind === "food" && board.some((_, j) => ["merge", "insert"].includes(puzzleDropKind(p, board, i, j)))) && !board.some(b => b?.hold?.length),
    [p, board],
  );
  const picked = board.find(b => b?.uid === selected);
  const pickedAt = board.findIndex(b => b && b === picked);
  const line = note
    || (solved ? `${ITEMS[p.dish].name}!`
      : stuck ? `Nothing left to put together. ${past.length ? "Undo a step or start again" : "Start again to have another go"}.`
      : picked?.ice === 2 ? "Hidden. Thaw a piece beside it to see what it is."
        : picked?.ice ? `${ITEMS[picked.id].name}, frozen. ${thaws(p, picked.id) ? "Drop a match on it to thaw it." : "This one stays frozen. You can finish without it."}`
          : picked?.hold?.length ? puzzleReady(p, picked) ? `Tap it again to make ${lowName(puzzleReady(p, picked)!)}, or add more.` : `Has ${picked.hold.map(h => lowName(h)).join(" and ")}. Add more.`
            : picked ? ITEMS[picked.id].name
              : "Drop a match onto a frozen piece to thaw it. That reveals what's hidden beside it.");

  return (
    <div className="puzzle-screen" role="dialog" aria-modal="true" aria-label={`Puzzle for ${ITEMS[p.dish].name}`}>
      <header className="puzzle-top">
        <h2>Level {level} puzzle<button className="close" onClick={onClose} aria-label="Close">✕</button></h2>
        <button className={"goal n" + recipe.inputs.length} onClick={() => { audio.playTick(); setLook(p.dish); }} aria-label={`How to make ${ITEMS[p.dish].name}`}>
          {recipe.inputs.map((i, n) => <span key={i}>{n > 0 && <b>+</b>}<Art id={i} /></span>)}
          <span className="how"><Art id={recipe.via} /><small>{verb(recipe.via)}</small><b>→</b></span>
          <span className="prize"><Art id={p.dish} /></span>
        </button>
        <p className="named">{ITEMS[p.dish].name}<small>Tap the recipe to see every step</small></p>
      </header>
      <Board
        ref={view}
        state={{ board }}
        cols={p.cols}
        rows={p.cells.length / p.cols}
        kindOf={kindOf}
        selected={selected}
        wanted={NONE}
        fx={fx}
        hint={hint}
        cookMs={0}
        maxCell={128}
        onTap={at => {
          audio.playTick();
          setNote("");
          setSelected(board[at]?.uid ?? null);
          // The first tap says what it would make: in a puzzle nothing should be used up by surprise.
          if (!solved && board[at]?.uid === selected && puzzleReady(p, board[at])) act(puzzleStart(p, board, at));
        }}
        ready={board.flatMap((b, i) => (puzzleReady(p, b) ? [i] : []))}
        onDrop={(from, to) => typeof to === "number" && !solved && act(puzzleDrop(p, board, from, to))}
      />
      <footer className="puzzle-foot">
        <p role="status">{line}{picked?.hold?.length && !solved ? <button className="small" onClick={() => act(puzzleEmpty(p, board, pickedAt))}>Take out</button> : null}</p>
        <div>
          <button className="wide" disabled={!past.length || solved} onClick={() => { audio.playMove(); const last = past[past.length - 1]; const rest = past.slice(0, -1); setPast(rest); show(last); onKeep(last, rest); }}>Undo</button>
          <button className="wide" disabled={solved} onClick={restart}>Start again</button>
          <button className="wide" disabled={solved} onClick={() => {
            audio.playTick();
            const answer = solve(p, board);
            if (answer === null) setNote(`It can't be finished from here. ${past.length ? "Undo a few steps, then ask again" : "Start again to have another go"}.`);
            else if (answer === "lost" || !answer.length) setNote("No hint for this one just now. Try a step and ask again.");
            else {
              // Start the nudge afresh even if it is the same pair as before.
              const { squares, takeOut, start } = hintFor(board, answer[0]);
              setHint(null);
              window.setTimeout(() => setHint(squares), 30);
              const full = takeOut === undefined ? null : board[takeOut];
              if (full) {
                setSelected(full.uid);
                setNote(`First take the ${full.hold!.map(h => lowName(h)).join(" and ")} out of the ${lowName(full.id)}.`);
              } else if (start) {
                setSelected(board[squares[0]]!.uid);
                setNote(`Everything for ${lowName(answer[0].out)} is in there. Tap it to make it.`);
              } else setNote(`Next: ${lowName(answer[0].out)}, from the pieces that wiggle.`);
            }
          }}>Free hint</button>
        </div>
      </footer>
      {look && (
        <Panel title={<><span className="big"><Art id={look} /></span>{ITEMS[look].name}</>} onClose={() => setLook(look === p.dish ? null : p.dish)}>
          {ITEMS[look].kind === "food" ? <HowTo id={look} have={{}} puzzle onItem={setLook} /> : <p className="note">Gives these ingredients in your own kitchen. In a puzzle, everything you need is already on the board.</p>}
        </Panel>
      )}
      {won !== null && (
        <div className="shade centre">
          <section className="panel card" role="dialog" aria-modal="true">
            <p className="kicker">Solved!</p>
            <div className="unlock"><Art id={p.dish} /><h2>{ITEMS[p.dish].name}</h2><p>{won.coins ? tooBig(state, p.dish) ? "The recipe is yours. Customers will order it once your stalls are better." : "The recipe is yours. Customers can order it now." : "You already have this recipe."}</p></div>
            {won.coins > 0 && <p className="gift"><Art id="coin" />+{won.coins}<Art id="energy" />+{won.energy}</p>}
            {onNext && <button className="wide go" onClick={onNext}>Next puzzle</button>}
            <button className={onNext ? "wide" : "wide go"} onClick={onClose}>Back to the kitchen</button>
          </section>
        </div>
      )}
    </div>
  );
}
