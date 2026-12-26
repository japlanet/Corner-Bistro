import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audio } from "./audio/engine";
import { Board } from "./components/Board";
import type { BoardHandle } from "./components/Board";
import { Art } from "./components/Art";
import { Orders } from "./components/Orders";
import { Tray } from "./components/Tray";
import { Book, ItemSheet, LevelUp, OrderSheet, Settings, Shop, Storage } from "./components/Sheets";
import type { BookTab } from "./components/Sheets";
import { RegularCard, TestKitchen } from "./components/Regulars";
import { PuzzleScreen } from "./components/Puzzles";
import { PUZZLES } from "./game/puzzles";
import { RiddleCard, RiddleSheet } from "./components/Riddles";
import { ITEMS, REGULARS } from "./game/content";
import * as E from "./game/engine";
import type { GameEvent, GameState, Result } from "./game/engine";
import { SAVE_KEY, parseSave } from "./game/save";

export type Sheet =
  | { name: "shop" | "settings" | "storage" }
  | { name: "book"; tab: BookTab }
  | { name: "puzzle"; level: number }
  | { name: "kitchen"; person: number; back?: Sheet }
  | { name: "item"; id: string; back?: Sheet }
  | { name: "order"; uid: number; pick?: string };

export interface Fx {
  key: number;
  at: number;
  kind: "spark" | "combine" | "thaw";
}
interface Toast {
  key: number;
  text: string;
  icon?: string;
}

const COOK_MS = 1700;
const readFlag = (key: string) => {
  try {
    return localStorage.getItem(key) !== "false";
  } catch {
    return true;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing or full storage: play on without saving.
  }
};
const load = () => {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const saved = parseSave(raw);
    // Never lose progress to a bug: keep an unreadable save aside before a new game overwrites it.
    if (raw && !saved) write(SAVE_KEY + "-unreadable", raw);
    return saved;
  } catch {
    return null;
  }
};

export default function App() {
  const [state, setState] = useState<GameState>(() => load() ?? E.newGame());
  const live = useRef(state);
  const board = useRef<BoardHandle>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [level, setLevel] = useState<Extract<GameEvent, { t: "level" }> | null>(null);
  const [news, setNews] = useState<Extract<GameEvent, { t: "regular" | "solved" }> | null>(null);
  const [verdict, setVerdict] = useState<{ ev: Extract<GameEvent, { t: "riddle" }>; uid: number } | null>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [hint, setHint] = useState<number[] | null>(null);
  const [sfx, setSfx] = useState(() => readFlag("corner-bistro-sfx"));
  const [music, setMusic] = useState(() => readFlag("corner-bistro-music"));
  const serial = useRef(1);

  audio.sfxEnabled = sfx;
  useEffect(() => audio.setMusic(music), [music]);

  // -- applying an action: keep the new state, save it, then play what happened --
  const timers = useRef(new Map<number, number>());
  const ready = useRef(new Set<number>());

  const say = useCallback((text: string, icon?: string) => setToast({ key: serial.current++, text, icon }), []);

  const act = useCallback(
    (result: Result) => {
      const before = live.current;
      if (result.state !== before) {
        live.current = result.state;
        setState(result.state);
        write(SAVE_KEY, JSON.stringify(result.state));
      }
      const sparkle = (at: number, kind: Fx["kind"]) => {
        const key = serial.current++;
        setFx(list => [...list, { key, at, kind }]);
        window.setTimeout(() => setFx(list => list.filter(f => f.key !== key)), 650);
      };
      for (const ev of result.events) {
        switch (ev.t) {
          case "spawn":
            audio.playSpawn();
            board.current?.fly(ev.uid, ev.from);
            break;
          case "merge":
            audio.playMerge(ITEMS[ev.id].tier ?? 1);
            sparkle(ev.at, "spark");
            setSelected(ev.uid);
            break;
          case "combine":
            audio.playCombine();
            sparkle(ev.at, "combine");
            setSelected(ev.uid);
            break;
          case "insert":
            audio.playInsert();
            setSelected(result.state.board[ev.at]?.uid ?? null);
            break;
          case "cook": {
            audio.playSizzle();
            const uid = result.state.board[ev.at]!.uid;
            window.clearTimeout(timers.current.get(uid));
            ready.current.delete(uid);
            timers.current.set(uid, window.setTimeout(() => {
              ready.current.add(uid);
              serveUpCooked();
            }, COOK_MS));
            break;
          }
          case "cooked":
            audio.playCooked();
            board.current?.fly(ev.uid, ev.from);
            sparkle(ev.to, "combine");
            break;
          case "new":
            say(`New: ${ITEMS[ev.id].name}`, ev.id);
            break;
          case "full":
            audio.playNope();
            say("The board is full. Merge, store or bin something.");
            break;
          case "nope":
            audio.playNope();
            break;
          case "move":
            audio.playMove();
            break;
          case "store":
            audio.playInsert();
            break;
          case "bin":
            audio.playBin();
            break;
          case "serve":
            audio.playServe();
            if (!result.events.some(x => x.t === "riddle")) say(`+${ev.coins}`, "coin");
            break;
          case "riddle": {
            const served = result.events.find(x => x.t === "serve");
            setVerdict({ ev, uid: served?.t === "serve" ? served.order : 0 });
            break;
          }
          case "buy":
            audio.playCombine();
            break;
          case "regular":
            audio.playLevel();
            setNews(ev);
            break;
          case "tried":
            audio.playInsert();
            break;
          case "solved":
            if (ev.done) {
              audio.playLevel();
              setNews(ev);
            } else {
              audio.playCooked();
              say(`Solved: ${ITEMS[REGULARS[ev.person].steps[ev.step].out].name}`, REGULARS[ev.person].steps[ev.step].out);
            }
            break;
          case "level":
            audio.playLevel();
            if (ev.unlocked.length) setLevel(ev);
            else say(PUZZLES.some(p => p.level === ev.level) ? `Level ${ev.level}! New puzzle in the book` : `Level ${ev.level}! +${ev.coins} coins`, "coin");
            break;
        }
      }
      setHint(null);
    },
    // serveUpCooked is stable; it is declared below because the two call each other.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [say],
  );

  /** Turn out anything that has finished cooking, as soon as there is a free square. */
  const serveUpCooked = useCallback(() => {
    for (let at = 0; at < E.CELLS; at++) {
      const p = live.current.board[at];
      if (!p?.cook || !ready.current.has(p.uid)) continue;
      if (E.nearestEmpty(live.current.board, at) < 0) return;
      ready.current.delete(p.uid);
      act(E.finishCooking(live.current, at));
    }
  }, [act]);
  useEffect(() => {
    if (ready.current.size) serveUpCooked();
  }, [state, serveUpCooked]);

  // -- sound and housekeeping --
  useEffect(() => {
    const unlock = () => audio.unlock();
    const hidden = () => audio.setHidden(document.visibilityState === "hidden");
    window.addEventListener("pointerup", unlock);
    document.addEventListener("visibilitychange", hidden);
    navigator.storage?.persist?.().catch(() => undefined);
    return () => {
      window.removeEventListener("pointerup", unlock);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2000);
    return () => window.clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const t = window.setTimeout(() => setHint(E.findHint(live.current)), 7000);
    return () => window.clearTimeout(t);
  }, [state]);

  // -- board gestures --
  const tap = useCallback(
    (at: number) => {
      const p = live.current.board[at];
      if (!p) return setSelected(null);
      setSelected(p.uid);
      const kind = ITEMS[p.id].kind;
      if (kind === "gen") act(E.tapGenerator(live.current, at));
      else if (p.cook) {
        window.clearTimeout(timers.current.get(p.uid));
        ready.current.add(p.uid);
        serveUpCooked();
      } else audio.playTick();
    },
    [act, serveUpCooked],
  );
  const drop = useCallback(
    (from: number, to: number | "storage" | "bin") => {
      const s = live.current;
      if (to === "storage") {
        const p = s.board[from];
        if (s.storage.length >= s.storageCap) say("Storage is full. You can buy more shelves.");
        else if (p?.cook || p?.hold?.length) say("Empty it first, then store it.");
        act(E.store(s, from));
      } else if (to === "bin") {
        if (ITEMS[s.board[from]?.id ?? "bean1"].kind !== "food") say("Equipment can't be binned. Put it in storage.");
        act(E.bin(s, from));
      } else act(E.drop(s, from, to));
    },
    [act, say],
  );

  const at = selected === null ? -1 : state.board.findIndex(p => p?.uid === selected);
  const have = useMemo(() => E.stock(state), [state]);
  const wanted = useMemo(() => new Set(state.orders.flatMap(o => o.items)), [state.orders]);
  const canAfford = useMemo(() => E.upgrades(state).some(u => u.cost <= state.coins), [state]);
  const openItem = useCallback((id: string) => {
    audio.playTick();
    setSheet(s => ({ name: "item", id, back: s ?? undefined }));
  }, []);
  const open = (name: "shop" | "book" | "settings" | "storage") => {
    audio.playTick();
    setSheet(name === "book" ? { name, tab: "dishes" } : { name });
  };
  const openKitchen = (person: number) => {
    audio.playTick();
    setSheet(s => ({ name: "kitchen", person, back: s?.name === "book" ? s : undefined }));
  };
  const openPuzzle = (level: number) => {
    audio.playTick();
    setSheet({ name: "puzzle", level });
  };
  const nextPuzzle = PUZZLES.find(p => p.level <= state.level && !state.puzzles[p.level]?.done);
  const newBoard = PUZZLES.some(p => p.level > state.puzzleSeen && p.level <= state.level);
  const kindOf = useCallback((from: number, to: number) => E.dropKind(state, from, to), [state]);
  const showTab = (tab: BookTab) => {
    if (tab === "puzzles" && live.current.puzzleSeen < live.current.level) act({ state: { ...live.current, puzzleSeen: live.current.level }, events: [] });
    setSheet({ name: "book", tab });
  };
  const puzzle = Object.values(state.secrets).some(x => x.step < 2 && !x.tries.length);
  const close = useCallback(() => setSheet(s => ((s?.name === "item" || s?.name === "kitchen") && s.back ? s.back : null)), []);
  const order = sheet?.name === "order" ? state.orders.find(o => o.uid === sheet.uid) : undefined;

  return (
    <div className="screen">
      <div className="cafe">
      <Art id="scene" />
      <header className="top">
        <div className="level" aria-label={`Level ${state.level}`}>
          <b>{state.level}</b>
          <div className="xp" role="progressbar" aria-label="Progress to next level" aria-valuenow={Math.round((state.xp / E.xpForNext(state.level)) * 100)}>
            <i style={{ width: `${(state.xp / E.xpForNext(state.level)) * 100}%` }} />
          </div>
        </div>
        <div className="coins" aria-label={`${state.coins} coins`}>
          <Art id="coin" />
          <b>{state.coins}</b>
        </div>
        <button className={"round" + (canAfford ? " dot" : "")} onClick={() => open("shop")} aria-label="Kitchen upgrades"><Art id="shop" /></button>
        <button className={"round" + (puzzle || newBoard ? " dot" : "")} onClick={() => { open("book"); if (puzzle) showTab("regulars"); else if (newBoard) showTab("puzzles"); }} aria-label="Recipe book"><Art id="book" /></button>
        <button className="round" onClick={() => open("settings")} aria-label="Settings"><Art id="gear" /></button>
      </header>

      <Orders
        orders={state.orders}
        have={have}
        onServe={uid => act(E.serve(live.current, uid))}
        onOpen={uid => {
          audio.playTick();
          setSheet({ name: "order", uid });
        }}
      />
      </div>

      <Board ref={board} state={state} kindOf={kindOf} selected={selected} wanted={wanted} fx={fx} hint={hint} cookMs={COOK_MS} onTap={tap} onDrop={drop} />

      <Tray
        state={state}
        at={at}
        have={have}
        onStorage={() => open("storage")}
        onBin={() => {
          if (state.binned) act(E.undoBin(live.current));
          else say("Drag food here to throw it away.");
        }}
        onInfo={openItem}
        onSplit={() => act(E.split(live.current, at))}
        onEmpty={() => act(E.emptyDevice(live.current, at))}
        onFocus={(gen, chain) => {
          audio.playTick();
          act({ state: E.setFocus(live.current, gen, chain), events: [] });
        }}
      />

      {toast && (
        <div className="toast" key={toast.key} role="status">
          {toast.icon && <Art id={toast.icon} />}
          <span>{toast.text}</span>
        </div>
      )}

      {sheet?.name === "shop" && <Shop state={state} onClose={close} onBuy={key => act(E.buy(live.current, key))} />}
      {sheet?.name === "book" && <Book state={state} tab={sheet.tab} onTab={tab => { audio.playTick(); showTab(tab); }} onPuzzle={openPuzzle} onClose={close} onItem={openItem} onRegular={openKitchen} />}
      {sheet?.name === "puzzle" && (
        <PuzzleScreen
          key={sheet.level}
          level={sheet.level}
          state={state}
          onKeep={(b, past) => act(E.keepPuzzle(live.current, sheet.level, b, past))}
          onWin={() => {
            const r = E.winPuzzle(live.current, sheet.level);
            act({ state: r.state, events: [] });
            return r.coins;
          }}
          onNext={nextPuzzle && nextPuzzle.level !== sheet.level ? () => openPuzzle(nextPuzzle.level) : undefined}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.name === "kitchen" && state.secrets[sheet.person] && (
        <TestKitchen
          key={sheet.person}
          person={sheet.person}
          state={state}
          onClose={close}
          onTry={(foods, via) => act(E.experiment(live.current, sheet.person, foods, via))}
          onHint={() => act(E.askHint(live.current, sheet.person))}
          onRecipe={openItem}
        />
      )}
      {sheet?.name === "storage" && <Storage state={state} onClose={close} onTake={i => act(E.unstore(live.current, i))} />}
      {sheet?.name === "item" && <ItemSheet id={sheet.id} state={state} have={have} onClose={close} onItem={openItem} />}
      {order?.riddle && (
        <RiddleSheet
          key={order.uid}
          order={order}
          state={state}
          have={have}
          onClose={close}
          onItem={openItem}
          pick={sheet?.name === "order" ? sheet.pick : undefined}
          onPick={pick => {
            audio.playTick();
            setSheet({ name: "order", uid: order.uid, pick });
          }}
          onChoose={dish => {
            act(E.chooseDish(live.current, order.uid, dish));
            if (dish) setSheet(null);
          }}
          onServe={dish => {
            act(E.chooseDish(live.current, order.uid, dish));
            setSheet(null);
            act(E.serve(live.current, order.uid));
          }}
          onSwap={() => {
            act(E.swapOrder(live.current, order.uid));
            setSheet(null);
          }}
        />
      )}
      {order && !order.riddle && (
        <OrderSheet
          order={order}
          have={have}
          onClose={close}
          onItem={openItem}
          onSecret={(state.secrets[order.person]?.step ?? 2) < 2 ? () => openKitchen(order.person) : undefined}
          onSwap={() => {
            act(E.swapOrder(live.current, order.uid));
            setSheet(null);
          }}
        />
      )}
      {sheet?.name === "settings" && (
        <Settings
          state={state}
          sfx={sfx}
          music={music}
          onSfx={v => {
            setSfx(v);
            write("corner-bistro-sfx", String(v));
          }}
          onMusic={v => {
            setMusic(v);
            write("corner-bistro-music", String(v));
          }}
          onRestart={() => {
            timers.current.forEach(t => window.clearTimeout(t));
            ready.current.clear();
            setSelected(null);
            act({ state: E.newGame(), events: [] });
            setSheet(null);
          }}
          onClose={close}
        />
      )}
      {verdict && <RiddleCard event={verdict.ev} uid={verdict.uid} onClose={() => setVerdict(null)} />}
      {news && !level && !verdict && (
        <RegularCard
          event={news}
          onClose={() => {
            // Solving from the test kitchen ends back at the board.
            if (news.t === "solved") setSheet(null);
            setNews(null);
          }}
          onOpen={() => {
            setNews(null);
            openKitchen(news.person);
          }}
        />
      )}
      {level && !verdict && <LevelUp event={level} onPuzzle={PUZZLES.some(p => p.level === level.level) ? () => { act({ state: { ...live.current, puzzleSeen: level.level }, events: [] }); openPuzzle(level.level); setLevel(null); } : undefined} onClose={() => setLevel(null)} />}
    </div>
  );
}
