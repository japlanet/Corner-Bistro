import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audio } from "./audio/engine";
import { Board, useSparks } from "./components/Board";
import type { BoardHandle } from "./components/Board";
import { Art } from "./components/Art";
import { Orders } from "./components/Orders";
import { Tray } from "./components/Tray";
import { ItemSheet, OrderSheet, Shop, Storage } from "./components/Sheets";
import { OnShelf } from "./components/HowTo";
import { Settings } from "./components/Settings";
import { Book } from "./components/Book";
import type { BookTab } from "./components/Book";
import { LessonCard, LevelUp, NextLevel } from "./components/LevelCards";
import type { Lesson } from "./components/LevelCards";
import { RegularCard, TestKitchen } from "./components/Regulars";
import { PuzzleScreen } from "./components/Puzzles";
import { PUZZLES, nextPuzzle } from "./game/puzzles";
import { RiddleCard, RiddleSheet } from "./components/Riddles";
import { EnergyChip, EnergySheet, GameScreen } from "./components/Games";
import type { GameId } from "./game/games";
import { CHAINS, DOUGH_LEVEL, STAND_LEVEL, FAVOURITES, ITEMS, SECRET_STEPS, lowName, deviceMatches } from "./game/content";
import * as E from "./game/engine";
import type { GameEvent, GameState, Result } from "./game/engine";
import { changedElsewhere, earlier, leaveBehind, load, read, save, swapWithEarlier, write } from "./game/slot";

export type Sheet =
  | { name: "shop" | "settings" | "storage" | "level" | "energy"; /** It opened by itself, because energy ran out. */ sudden?: boolean }
  | { name: "game"; id: GameId }
  | { name: "book"; tab: BookTab }
  | { name: "puzzle"; level: number }
  | { name: "kitchen"; fav: number; back?: Sheet }
  | { name: "item"; id: string; back?: Sheet }
  | { name: "order"; uid: number; pick?: string };

interface Toast {
  key: number;
  text: string;
  icon?: string;
}

const COOK_MS = 1700;
/** How long a message stays: long enough to read it. */
const readingTime = (text: string) => Math.min(7000, Math.max(2000, 1200 + 55 * text.length));
const readFlag = (key: string) => read(key) !== "false";

/** Cake stands have come up, and nobody has explained them yet. */
const standNews = (s: GameState) => s.level >= STAND_LEVEL && !s.standShown;
/** What still has to be explained: cake stands, then energy, which newcomers meet at the end of the first level. */
const nextLesson = (s: GameState): Lesson | null => (standNews(s) ? "stand" : s.level > 1 && !s.energyShown ? "energy" : null);

export default function App() {
  const [loaded] = useState(load);
  const [state, setState] = useState<GameState>(() => loaded.state ?? E.newGame());
  const live = useRef(state);
  const board = useRef<BoardHandle>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  /** The card for a finished level, or for equipment that came with an update. */
  const [levelCard, setLevelCard] = useState<Extract<GameEvent, { t: "level" }> | null>(() => {
    const { arrived } = loaded;
    return arrived.length ? { t: "level", level: state.level, unlocked: arrived, dishes: [], coins: 0, energy: 0, stored: arrived.filter(id => !state.board.some(p => p?.id === id)) } : null;
  });
  const [lesson, setLesson] = useState<Lesson | null>(() => loaded.lesson ?? nextLesson(state));
  /** What was chosen on the level card, for when the cards after it are done: a puzzle's level, or opening up. */
  const [after, setAfter] = useState<number | "doors" | null>(null);
  const [news, setNews] = useState<Extract<GameEvent, { t: "regular" | "solved" }> | null>(null);
  const [verdict, setVerdict] = useState<{ ev: Extract<GameEvent, { t: "riddle" }>; uid: number } | null>(null);
  const [fx, sparkle] = useSparks();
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
  const servedAt = useRef(-Infinity);
  const filledAt = useRef(-Infinity);
  picked.current = selected;
  const paired = useRef(new Set<string>());
  const told = useRef(new Set<string>());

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
          case "fill":
            filledAt.current = performance.now();
            audio.playInsert();
            board.current?.gather(ev.foods, ev.at);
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
            setLevelCard(ev);
            break;
        }
      }
      // A message would lie over the buttons of the card.
      if (result.events.some(ev => ["level", "regular", "riddle"].includes(ev.t) || (ev.t === "solved" && ev.done))) setToast(null);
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
    // Before the board hears of it, or the first tap would be silent.
    window.addEventListener("pointerup", unlock, true);
    document.addEventListener("visibilitychange", hidden);
    navigator.storage?.persist?.().catch(() => undefined);
    return () => {
      window.removeEventListener("pointerup", unlock, true);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), readingTime(toast.text));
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
    setLevelCard(null);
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
      const next = changedElsewhere();
      if (next) adopt(next);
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
      const { pick } = E.filling(live.current, at);
      if (kind === "gen") {
        const { chains, short } = E.needs(live.current);
        const only = live.current.focus[p.id];
        const result = E.tapGenerator(live.current, at);
        act(result);
        // Set for an earlier order, and easily forgotten. Said once for each set of orders.
        const once = [p.id, ...live.current.orders.map(o => o.uid)].join();
        if (only && result.events.some(e => e.t === "spawn") && !chains.has(only) && [...short].some(c => CHAINS[c].gen === p.id) && !told.current.has(once)) {
          told.current.add(once);
          say(`This stall is set to give only ${CHAINS[only].name.toLowerCase()}.`, p.id);
        }
      } else if (E.canPour(live.current, p.id)) {
        // The first tap on milk that a customer's dish needs only says so.
        if (!again && E.milkWanted(live.current)) audio.playTick();
        else {
          act(E.pourOut(live.current, at));
          setSelected(live.current.board[at]!.uid);
        }
      }
      // The second half of a double tap: what went in may be a dish already, but not the one that was wanted.
      else if (again && pick && !pick.add.length && performance.now() - filledAt.current < 400) audio.playTick();
      // For a dish nobody ordered the first tap shows what is in there, so that reaching for Take out never makes something.
      else if (pick && (again || (pick.asked && pick.add.length))) act(E.fill(live.current, at, pick.out));
      else if (p.cook) {
        window.clearTimeout(timers.current.get(p.uid));
        ready.current.add(p.uid);
        if (E.nearestEmpty(live.current.board, at) < 0) act(E.finishCooking(live.current, at));
        else serveUpCooked();
      } else audio.playTick();
    },
    [act, say, serveUpCooked],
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
  /** What a tap on each half-filled device would do. */
  const taps = useMemo(() => state.board.flatMap((p, i) => {
    const pick = p?.hold?.length ? E.filling(state, i).pick : null;
    return pick ? [{ at: i, uid: p!.uid, pick }] : [];
  }), [state]);
  const shopNews = useMemo(() => E.shopNews(state).length > 0, [state]);
  const openItem = useCallback((id: string) => {
    audio.playTick();
    setSheet(s => (s?.name === "item" && s.id === id ? s : { name: "item", id, back: s ?? undefined }));
  }, []);
  /** Change something that is not a move in the game. */
  const note = (part: Partial<GameState>) => act({ state: { ...live.current, ...part }, events: [] });
  const openSheet = (name: "shop" | "book" | "settings" | "storage" | "level" | "energy") => {
    audio.playTick();
    if (name === "shop") {
      const offers = E.shopNews(live.current);
      if (offers.length) note({ shopSeen: [...live.current.shopSeen, ...offers] });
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
  /** One card at a time, in this order. */
  const card = verdict ? "riddle" : levelCard ? "level" : lesson ? "lesson" : news ? "news" : null;
  useEffect(() => {
    if (after === null || card) return;
    setAfter(null);
    if (after === "doors") act(E.openDoors(live.current));
    else {
      note({ puzzleSeen: after });
      openPuzzle(after);
    }
  }, [after, card]); // eslint-disable-line react-hooks/exhaustive-deps
  const unsolved = nextPuzzle(state);
  const newBoard = PUZZLES.some(p => p.level > state.puzzleSeen && p.level <= state.level);
  const kindOf = useCallback((from: number, to: number) => E.dropKind(state, from, to), [state]);
  const showTab = (tab: BookTab) => {
    if (tab === "puzzles" && live.current.puzzleSeen < live.current.level) note({ puzzleSeen: live.current.level });
    setSheet({ name: "book", tab });
  };
  /** A regular has asked for a dish, and nothing has been tried yet. */
  const untried = Object.values(state.secrets).some(x => x.step < SECRET_STEPS && !x.tries.length);
  /** Close what is open, back to where browsing began: from any recipe page straight to the order or book it was opened from. */
  const close = useCallback(() => setSheet(s => {
    let to: Sheet | null | undefined = s;
    while (to?.name === "item") to = to.back;
    return to && to !== s ? to : s?.name === "kitchen" && s.back ? s.back : null;
  }), []);
  const back = useCallback(() => setSheet(s => (s?.name === "item" && s.back ? s.back : null)), []);
  const order = sheet?.name === "order" ? state.orders.find(o => o.uid === sheet.uid) : undefined;

  const asking = FAVOURITES.findIndex((f, i) => f.person === order?.person && (state.secrets[i]?.step ?? SECRET_STEPS) < SECRET_STEPS);

  return (
    <OnShelf.Provider value={onShelf}>
    <div className="screen">
      <div className="cafe">
      <Art id={state.look ? `scene-${state.look}` : "scene"} />
      <header className="top">
        <button className="level" onClick={() => openSheet("level")} aria-label={`Level ${state.level}. See what comes next.`}>
          <b>{state.level}</b>
        </button>
        <EnergyChip state={state} onOpen={() => openSheet("energy")} />
        <div className="coins" aria-label={`${state.coins} coins`}>
          <Art id="coin" />
          <b>{state.coins}</b>
        </div>
        <button className={"round" + (shopNews ? " dot" : "")} onClick={() => openSheet("shop")} aria-label="Kitchen upgrades"><Art id="shop" /></button>
        <button className={"round" + (untried || newBoard ? " dot" : "")} onClick={() => { openSheet("book"); if (untried) showTab("regulars"); else if (newBoard) showTab("puzzles"); }} aria-label="Recipe book"><Art id="book" /></button>
        <button className="round" onClick={() => openSheet("settings")} aria-label="Settings"><Art id="gear" /></button>
      </header>

      <Orders
        level={state.level}
        guests={state.guests}
        served={E.servedHere(state)}
        open={state.open}
        onOpenDoors={() => act(E.openDoors(live.current))}
        orders={state.orders}
        have={have}
        onServe={uid => {
          servedAt.current = performance.now();
          act(E.serve(live.current, uid));
        }}
        onOpen={uid => {
          // The second half of a double tap, on whoever has just moved up.
          if (performance.now() - servedAt.current < 400) return;
          audio.playTick();
          setSheet({ name: "order", uid });
        }}
      />
      </div>

      <Board ref={board} state={state} kindOf={kindOf} selected={selected} wanted={wanted} needed={needed} fx={fx} hint={hint} ready={taps.filter(t => !t.pick.add.length).map(t => t.at)} fillable={taps.filter(t => t.pick.add.length && (t.pick.asked || t.uid === selected)).map(t => t.at)} cookMs={COOK_MS} onTap={tap} canRepeat={() => E.energyNow(live.current) > 0} onDrop={drop} />

      <Tray
        state={state}
        at={at}
        have={have}
        unsaved={unsaved}
        onStorage={() => openSheet("storage")}
        onBin={() => {
          if (state.binned) act(E.undoBin(live.current));
          else say("Drag food here to throw it away.");
        }}
        onInfo={openItem}
        onSplit={() => act(E.split(live.current, at))}
        onEmpty={() => act(E.emptyDevice(live.current, at))}
        onFill={out => act(E.fill(live.current, at, out))}
        onFocus={(gen, chain) => {
          audio.playTick();
          act({ state: E.setFocus(live.current, gen, chain), events: [] });
        }}
      />

      {toast && (
        <div className="toast" key={toast.key} role="status" style={{ animationDuration: `${readingTime(toast.text)}ms` }}>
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
          onNext={unsolved && unsolved.level !== sheet.level ? () => openPuzzle(unsolved.level) : undefined}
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
            // Kept, so a change of heart costs nothing.
            if (!leaveBehind(live.current)) return say("There's no room to keep this bistro, so nothing was changed.");
            const fresh = E.newGame();
            adopt(fresh);
            save(fresh);
          }}
          unsaved={unsaved}
          earlier={earlier()?.level ?? 0}
          onEarlier={() => {
            const old = earlier();
            if (!old) return;
            if (!swapWithEarlier(live.current)) return say("There's no room to keep this bistro, so nothing was changed.");
            adopt(old);
            save(old);
          }}
          onClose={close}
        />
      )}
      {verdict && <RiddleCard event={verdict.ev} uid={verdict.uid} more={!!(levelCard || lesson || news)} onClose={() => setVerdict(null)} />}
      {card === "lesson" && lesson && (
        <LessonCard
          key={lesson}
          about={lesson}
          onClose={() => {
            if (lesson === "stand") note({ standShown: true });
            if (lesson === "energy") note({ energyShown: true });
            setLesson(lesson === "changed" ? "prep" : nextLesson(live.current));
          }}
        />
      )}
      {card === "news" && news && (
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
      {card === "level" && levelCard && (
        <LevelUp
          event={levelCard}
          guests={state.guests}
          onStart={() => {
            setLevelCard(null);
            setAfter("doors");
          }}
          onPuzzle={levelCard.coins && PUZZLES.some(p => p.level === levelCard.level) ? () => {
            setAfter(levelCard.level);
            setLevelCard(null);
          } : undefined}
          onClose={() => setLevelCard(null)}
        />
      )}
    </div>
    </OnShelf.Provider>
  );
}
