import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audio } from "./audio/engine";
import { Board } from "./components/Board";
import type { BoardHandle } from "./components/Board";
import { Art } from "./components/Art";
import { Orders } from "./components/Orders";
import { Tray } from "./components/Tray";
import { Book, ItemSheet, LessonCard, LevelUp, NextLevel, OnShelf, OrderSheet, Settings, Shop, Storage } from "./components/Sheets";
import type { Lesson, BookTab } from "./components/Sheets";
import { RegularCard, TestKitchen } from "./components/Regulars";
import { PuzzleScreen } from "./components/Puzzles";
import { PUZZLES } from "./game/puzzles";
import { RiddleCard, RiddleSheet } from "./components/Riddles";
import { EnergyChip, EnergySheet, GameScreen } from "./components/Games";
import type { GameId } from "./game/games";
import { DOUGH_LEVEL, STAND_LEVEL, FAVOURITES, ITEMS, lowName, RECIPE_FOR, deviceMatches } from "./game/content";
import * as E from "./game/engine";
import type { GameEvent, GameState, Result } from "./game/engine";
import { SAVE_KEY, isHandSave, isOldSave, parseSave } from "./game/save";

export type Sheet =
  | { name: "shop" | "settings" | "storage" | "level" | "energy"; /** It opened by itself, because energy ran out. */ sudden?: boolean }
  | { name: "game"; id: GameId }
  | { name: "book"; tab: BookTab }
  | { name: "puzzle"; level: number }
  | { name: "kitchen"; fav: number; back?: Sheet }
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
const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
/** False if it could not be kept: private browsing, or full storage. Play goes on regardless. */
const write = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};
const ASIDE = SAVE_KEY + "-unreadable";
const EARLIER = SAVE_KEY + "-previous";
/** The text in storage as this copy of the game last knew it, to notice another copy playing on. */
let stored: string | null = null;
/** Equipment an update has added at levels this save had already passed. */
const arrived: string[] = [];
/** This save knew dough before it needed a bowl. */
let relearn = false;
/** This save still put food together by hand. */
let unhanded = false;
/** The text that was kept, or null if there was no room. */
const keep = (key: string, s: GameState): string | null => {
  const full = JSON.stringify(s);
  // Undo steps of half-done puzzles take the most room: if space is short, keep the rest.
  const lean = () => JSON.stringify({ ...s, puzzles: Object.fromEntries(Object.entries(s.puzzles).map(([k, x]) => [k, { ...x, past: undefined }])) });
  for (const text of [() => full, lean]) {
    const t = text();
    if (write(key, t)) return t;
  }
  return null;
};
const save = (s: GameState): boolean => {
  const t = keep(SAVE_KEY, s);
  if (t !== null) stored = t;
  return t !== null;
};
const load = () => {
  const raw = read(SAVE_KEY);
  stored = raw;
  const saved = parseSave(raw, arrived);
  unhanded = !!saved && isHandSave(raw);
  relearn = !!saved && saved.level >= DOUGH_LEVEL && isOldSave(raw);
  // Never lose progress to a bug: a save this version cannot read is set aside, and picked up again by one that can.
  const aside = read(ASIDE);
  const rescued = parseSave(aside);
  if (rescued && rescued.level > (saved?.level ?? 0)) {
    if (save(rescued)) localStorage.removeItem(ASIDE);
    return rescued;
  }
  // Played past since: left there, it would come back over a bistro that starts again.
  if (rescued) localStorage.removeItem(ASIDE);
  if (raw && !saved && !aside) write(ASIDE, raw);
  return saved;
};

/** Cake stands have come up, and nobody has explained them yet. */
const standNews = (s: GameState) => s.level >= STAND_LEVEL && !s.standShown;
/** What still has to be explained: cake stands, then energy, which newcomers meet at the end of the first level. */
const nextLesson = (s: GameState): Lesson | null => (standNews(s) ? "stand" : s.level > 1 && !s.energyShown ? "energy" : null);

export default function App() {
  const [state, setState] = useState<GameState>(() => load() ?? E.newGame());
  const live = useRef(state);
  const board = useRef<BoardHandle>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [level, setLevel] = useState<Extract<GameEvent, { t: "level" }> | null>(() =>
    arrived.length ? { t: "level", level: state.level, unlocked: [...arrived], dishes: [], coins: 0, energy: 0, stored: arrived.filter(id => !state.board.some(p => p?.id === id)) } : null);
  const [lesson, setLesson] = useState<Lesson | null>(() => (relearn ? "changed" : unhanded ? "prep" : nextLesson(state)));
  /** What was chosen on the level card, for when the cards after it are done: a puzzle's level, or opening up. */
  const [after, setAfter] = useState<number | "doors" | null>(null);
  const [news, setNews] = useState<Extract<GameEvent, { t: "regular" | "solved" }> | null>(null);
  const [verdict, setVerdict] = useState<{ ev: Extract<GameEvent, { t: "riddle" }>; uid: number } | null>(null);
  const [fx, setFx] = useState<Fx[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [hint, setHint] = useState<number[] | null>(null);
  /** Goes up with every action, even one that changes nothing, so the hint timer starts again. */
  const [moves, setMoves] = useState(0);
  const [unsaved, setUnsaved] = useState(false);
  const [sfx, setSfx] = useState(() => readFlag("corner-bistro-sfx"));
  const [music, setMusic] = useState(() => readFlag("corner-bistro-music"));
  const serial = useRef(1);
  /** The selected piece, for the gestures. */
  const picked = useRef<number | null>(null);
  picked.current = selected;
  const paired = useRef(new Set<string>());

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
        setUnsaved(!save(result.state));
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
          case "pour":
            audio.playInsert();
            sparkle(ev.at, "spark");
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
            window.setTimeout(() => setHint(E.findHint(live.current)), 30);
            break;
          case "refuse": {
            audio.playNope();
            const device = result.state.board[ev.at]!;
            const name = (id: string) => lowName(id);
            if (ev.device === "glass2") {
              const held = device.hold ?? [];
              const left = deviceMatches("glass2", held, id => E.canMake(result.state, id)).map(r => r.inputs.filter(i => !held.includes(i)).map(name).join(" and "));
              say(held.length ? `With ${held.map(name).join(" and ")} in it, the bowl takes ${left.join(", or ")}.` : "A mixing bowl is for dough, pastry and cake batter.");
              break;
            }
            const alone = deviceMatches(ev.device, [ev.food], id => E.canMake(result.state, id)).length > 0;
            if (device.hold?.length && alone) {
              say(`Has ${device.hold.map(name).join(" and ")} in it. Take that out first.`);
              setSelected(device.uid);
            } else say(`The ${name(ev.device)} can't use ${name(ev.food)}`);
            break;
          }
          case "together": {
            // Once for each pair, so that tidying the board stays quiet.
            const pair = [ev.a, ev.b].sort().join("+");
            if (paired.current.has(pair)) break;
            paired.current.add(pair);
            say(`${ITEMS[ev.a].name} and ${lowName(ev.b)} go together on the prep station.`, "d-board");
            break;
          }
          case "later":
            say(`${ITEMS[ev.id].name} comes at level ${ev.level}.`);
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
            if (!result.events.some(x => ["riddle", "level", "regular"].includes(x.t))) say(`+${ev.coins}`, "coin");
            break;
          case "open":
            audio.playServe();
            break;
          case "tired":
            audio.playNope();
            // Not until this tap is over, or it would land on what has just opened.
            window.setTimeout(() => setSheet(s => s ?? { name: "energy", sudden: true }), 90);
            break;
          case "riddle": {
            const served = result.events.find(x => x.t === "serve");
            setVerdict({ ev, uid: served?.t === "serve" ? served.order : 0 });
            break;
          }
          case "buy":
            audio.playCombine();
            if (ev.stored) say("No room on the board, so it is in storage.", ev.stored);
            break;
          case "sold":
            audio.playServe();
            say(`Sold the second ${lowName(ev.id)} for ${ev.coins}`, "coin");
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
              say(`Solved: ${ITEMS[FAVOURITES[ev.fav].steps[ev.step].out].name}. +${ev.energy} energy`, FAVOURITES[ev.fav].steps[ev.step].out);
            }
            break;
          case "level":
            audio.playLevel();
            if (ev.level === DOUGH_LEVEL) setLesson("first");
            else setLesson(nextLesson(result.state));
            setSelected(null);
            setLevel(ev);
            break;
        }
      }
      setHint(null);
      setMoves(n => n + 1);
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
    // Three nudges, further and further apart, then leave the player in peace.
    const all = [7000, 20000, 45000].map(ms => window.setTimeout(() => {
      setHint(null);
      window.setTimeout(() => setHint(E.findHint(live.current)), 30);
    }, ms));
    return () => all.forEach(t => window.clearTimeout(t));
  }, [moves]);

  // -- another tab or window with the same game: carry on from whichever played last --
  const adopt = useCallback((next: GameState) => {
    timers.current.forEach(t => window.clearTimeout(t));
    ready.current = new Set(next.board.flatMap(p => (p?.cook ? [p.uid] : [])));
    live.current = next;
    setState(next);
    setSelected(null);
    setSheet(null);
    setLevel(null);
    setLesson(nextLesson(next));
    setAfter(null);
    setNews(null);
    setVerdict(null);
    setHint(null);
    setMoves(n => n + 1);
  }, []);
  useEffect(() => {
    // Food left cooking when the board was full comes out once a square is free.
    ready.current = new Set(live.current.board.flatMap(p => (p?.cook ? [p.uid] : [])));
    const check = () => {
      const now = read(SAVE_KEY);
      if (!now || now === stored) return;
      const next = parseSave(now);
      if (!next) return;
      stored = now;
      adopt(next);
    };
    window.addEventListener("storage", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("storage", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [adopt]);

  // -- board gestures --
  const tap = useCallback(
    (at: number) => {
      const p = live.current.board[at];
      if (!p) return setSelected(null);
      const again = picked.current === p.uid;
      setSelected(p.uid);
      const kind = ITEMS[p.id].kind;
      if (kind === "gen") act(E.tapGenerator(live.current, at));
      else if (E.canPour(live.current, p.id)) {
        act(E.pourOut(live.current, at));
        setSelected(live.current.board[at]!.uid);
      }
      // The first tap shows what is in there, so that reaching for Take out never makes something.
      else if (again && E.readyIn(p, id => E.canMake(live.current, id))) act(E.start(live.current, at));
      else if (p.cook) {
        window.clearTimeout(timers.current.get(p.uid));
        ready.current.add(p.uid);
        if (E.nearestEmpty(live.current.board, at) < 0) act(E.finishCooking(live.current, at));
        else serveUpCooked();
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
        const p = s.board[from];
        if (p && ITEMS[p.id].kind !== "food" && (!s.extra.includes(p.id) || p.cook || p.hold?.length)) say(s.extra.includes(p.id) ? "Empty it first, then sell it here." : "Equipment can't be binned. Put it in storage.");
        act(E.bin(s, from));
      } else act(E.drop(s, from, to));
    },
    [act, say],
  );

  const at = selected === null ? -1 : state.board.findIndex(p => p?.uid === selected);
  const have = useMemo(() => E.stock(state), [state]);
  const wanted = useMemo(() => new Set(state.orders.flatMap(o => o.items)), [state.orders]);
  const needed = useMemo(() => new Map([...E.needs(state).keep].map(([id, k]) => [id, k.count])), [state]);
  const onShelf = useMemo(() => {
    const board = new Set(state.board.map(p => p?.id));
    return new Set(state.storage.map(p => p.id).filter(id => !board.has(id)));
  }, [state]);
  const waiting = useMemo(() => state.board.flatMap((p, i) => (E.readyIn(p, id => E.canMake(state, id)) ? [i] : [])), [state]);
  const shopNews = useMemo(() => E.shopNews(state).length > 0, [state]);
  const openItem = useCallback((id: string) => {
    audio.playTick();
    setSheet(s => (s?.name === "item" && s.id === id ? s : { name: "item", id, back: s ?? undefined }));
  }, []);
  const open = (name: "shop" | "book" | "settings" | "storage" | "level" | "energy") => {
    audio.playTick();
    if (name === "shop") {
      const news = E.shopNews(live.current);
      if (news.length) act({ state: { ...live.current, shopSeen: [...live.current.shopSeen, ...news] }, events: [] });
    }
    setSheet(name === "book" ? { name, tab: "dishes" } : { name });
  };
  const openKitchen = (fav: number) => {
    audio.playTick();
    setSheet(s => ({ name: "kitchen", fav, back: s?.name === "book" || s?.name === "energy" ? s : undefined }));
  };
  const openPuzzle = (level: number) => {
    audio.playTick();
    setSheet({ name: "puzzle", level });
  };
  useEffect(() => {
    if (after === null || level || verdict || lesson || news) return;
    setAfter(null);
    if (after === "doors") act(E.openDoors(live.current));
    else {
      act({ state: { ...live.current, puzzleSeen: after }, events: [] });
      openPuzzle(after);
    }
  }, [after, level, verdict, lesson, news]); // eslint-disable-line react-hooks/exhaustive-deps
  const nextPuzzle = PUZZLES.find(p => p.level <= state.level && !state.puzzles[p.level]?.done);
  const newBoard = PUZZLES.some(p => p.level > state.puzzleSeen && p.level <= state.level);
  const kindOf = useCallback((from: number, to: number) => E.dropKind(state, from, to), [state]);
  const showTab = (tab: BookTab) => {
    if (tab === "puzzles" && live.current.puzzleSeen < live.current.level) act({ state: { ...live.current, puzzleSeen: live.current.level }, events: [] });
    setSheet({ name: "book", tab });
  };
  const puzzle = Object.values(state.secrets).some(x => x.step < 2 && !x.tries.length);
  /** Close what is open, back to where browsing began: from any recipe page straight to the order or book it was opened from. */
  const close = useCallback(() => setSheet(s => {
    let to: Sheet | null | undefined = s;
    while (to?.name === "item") to = to.back;
    return to && to !== s ? to : s?.name === "kitchen" && s.back ? s.back : null;
  }), []);
  const back = useCallback(() => setSheet(s => (s?.name === "item" && s.back ? s.back : null)), []);
  const order = sheet?.name === "order" ? state.orders.find(o => o.uid === sheet.uid) : undefined;

  const asking = FAVOURITES.findIndex((f, i) => f.person === order?.person && (state.secrets[i]?.step ?? 2) < 2);

  return (
    <OnShelf.Provider value={onShelf}>
    <div className="screen">
      <div className="cafe">
      <Art id={state.look ? `scene-${state.look}` : "scene"} />
      <header className="top">
        <button className="level" onClick={() => open("level")} aria-label={`Level ${state.level}. See what comes next.`}>
          <b>{state.level}</b>
        </button>
        <EnergyChip state={state} onOpen={() => open("energy")} />
        <div className="coins" aria-label={`${state.coins} coins`}>
          <Art id="coin" />
          <b>{state.coins}</b>
        </div>
        <button className={"round" + (shopNews ? " dot" : "")} onClick={() => open("shop")} aria-label="Kitchen upgrades"><Art id="shop" /></button>
        <button className={"round" + (puzzle || newBoard ? " dot" : "")} onClick={() => { open("book"); if (puzzle) showTab("regulars"); else if (newBoard) showTab("puzzles"); }} aria-label="Recipe book"><Art id="book" /></button>
        <button className="round" onClick={() => open("settings")} aria-label="Settings"><Art id="gear" /></button>
      </header>

      <Orders
        level={state.level}
        guests={state.guests}
        served={E.servedHere(state)}
        open={state.open}
        onOpenDoors={() => act(E.openDoors(live.current))}
        orders={state.orders}
        have={have}
        onServe={uid => act(E.serve(live.current, uid))}
        onOpen={uid => {
          audio.playTick();
          setSheet({ name: "order", uid });
        }}
      />
      </div>

      <Board ref={board} state={state} kindOf={kindOf} selected={selected} wanted={wanted} needed={needed} fx={fx} hint={hint} ready={waiting} cookMs={COOK_MS} onTap={tap} canRepeat={() => E.energyNow(live.current) > 0} onDrop={drop} />

      <Tray
        state={state}
        at={at}
        have={have}
        unsaved={unsaved}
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

      {sheet?.name === "shop" && <Shop state={state} onClose={close} onBuy={key => act(E.buy(live.current, key))} onLook={id => act(E.setLook(live.current, id))} />}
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
            return r;
          }}
          onNext={nextPuzzle && nextPuzzle.level !== sheet.level ? () => openPuzzle(nextPuzzle.level) : undefined}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet?.name === "kitchen" && state.secrets[sheet.fav] && (
        <TestKitchen
          key={sheet.fav}
          fav={sheet.fav}
          state={state}
          onClose={close}
          onTry={(foods, via) => act(E.experiment(live.current, sheet.fav, foods, via))}
          onHint={() => act(E.askHint(live.current, sheet.fav))}
          onRecipe={openItem}
        />
      )}
      {sheet?.name === "energy" && <EnergySheet state={state} sudden={sheet.sudden} onClose={close} onPuzzle={openPuzzle} onRegular={openKitchen} onGame={id => { audio.playTick(); setSheet({ name: "game", id }); }} />}
      {sheet?.name === "game" && <GameScreen key={sheet.id} id={sheet.id} state={state} onWin={n => act(E.gainEnergy(live.current, n))} onClose={() => setSheet(null)} />}
      {sheet?.name === "level" && <NextLevel state={state} onClose={close} />}
      {sheet?.name === "storage" && <Storage state={state} onClose={close} onTake={i => act(E.unstore(live.current, i))} />}
      {sheet?.name === "item" && <ItemSheet key={sheet.id} id={sheet.id} state={state} have={have} onClose={close} onBack={sheet.back?.name === "item" ? back : undefined} onItem={openItem} />}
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
          onFetch={() => act(E.fetchFor(live.current, order.uid))}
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
          state={state}
          onFetch={() => act(E.fetchFor(live.current, order.uid))}
          have={have}
          onClose={close}
          onItem={openItem}
          onSecret={asking >= 0 ? () => openKitchen(asking) : undefined}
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
            // Kept, so a change of heart costs nothing. Starting over twice must not lose the bigger game.
            if ((parseSave(read(EARLIER))?.level ?? 0) <= live.current.level && keep(EARLIER, live.current) === null) return say("There's no room to keep this bistro, so nothing was changed.");
            const fresh = E.newGame();
            adopt(fresh);
            save(fresh);
          }}
          unsaved={unsaved}
          earlier={parseSave(read(EARLIER))?.level ?? 0}
          onEarlier={() => {
            const old = parseSave(read(EARLIER));
            if (!old) return;
            if (keep(EARLIER, live.current) === null) return say("There's no room to keep this bistro, so nothing was changed.");
            adopt(old);
            save(old);
          }}
          onClose={close}
        />
      )}
      {verdict && <RiddleCard event={verdict.ev} uid={verdict.uid} more={!!(level || lesson || news)} onClose={() => setVerdict(null)} />}
      {lesson && !level && !verdict && (
        <LessonCard
          key={lesson}
          about={lesson}
          onClose={() => {
            if (lesson === "stand") act({ state: { ...live.current, standShown: true }, events: [] });
            if (lesson === "energy") act({ state: { ...live.current, energyShown: true }, events: [] });
            setLesson(lesson === "changed" ? "prep" : nextLesson(live.current));
          }}
        />
      )}
      {news && !level && !verdict && !lesson && (
        <RegularCard
          event={news}
          state={state}
          onClose={() => {
            // Solving from the test kitchen ends back at the board.
            if (news.t === "solved") setSheet(null);
            setNews(null);
          }}
          onOpen={() => {
            setNews(null);
            setAfter(a => (a === "doors" ? a : null));
            openKitchen(news.fav);
          }}
        />
      )}
      {level && !verdict && <LevelUp event={level} guests={state.guests} onStart={() => { setLevel(null); setAfter("doors"); }} onPuzzle={level.coins && PUZZLES.some(p => p.level === level.level) ? () => { setAfter(level.level); setLevel(null); } : undefined} onClose={() => setLevel(null)} />}
    </div>
    </OnShelf.Provider>
  );
}
