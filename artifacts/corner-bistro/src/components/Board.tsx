import { Fragment, forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { ITEMS } from "../game/content";
import { COLS, ROWS } from "../game/engine";
import type { DropKind, Piece } from "../game/engine";
import { Art } from "./Art";

/** A burst over a square: what came together, was made, or thawed. */
interface Fx {
  key: number;
  at: number;
  kind: "spark" | "combine" | "thaw";
}
/** The bursts on show, and a way to add one. */
export function useSparks(): [Fx[], (at: number, kind: Fx["kind"]) => void] {
  const [fx, setFx] = useState<Fx[]>([]);
  const serial = useRef(1);
  const sparkle = useCallback((at: number, kind: Fx["kind"]) => {
    const key = serial.current++;
    setFx(list => [...list, { key, at, kind }]);
    window.setTimeout(() => setFx(list => list.filter(f => f.key !== key)), 650);
  }, []);
  return [fx, sparkle];
}

export interface BoardHandle {
  /** Animate a piece from another square to where it now sits. */
  fly: (uid: number, from: number) => void;
  /** Show food going from its squares, or from storage (-1), into the piece on another. */
  gather: (foods: { id: string; from: number }[], to: number) => void;
}

interface Props {
  state: { board: (Piece | null)[] };
  cols?: number;
  rows?: number;
  /** Largest square, in pixels. */
  maxCell?: number;
  /** What dropping the piece on one square onto another would do. */
  kindOf: (from: number, to: number) => DropKind;
  selected: number | null;
  wanted: Set<string>;
  /** Loose food that an order needs as it is, and how many. */
  needed?: Map<string, number>;
  fx: Fx[];
  hint: number[] | null;
  /** Squares where a tap makes a dish of what is in there. */
  ready?: number[];
  /** Squares where a tap adds what is missing. */
  fillable?: number[];
  cookMs: number;
  onTap: (at: number) => void;
  /** May a stall that is held down give another? */
  canRepeat?: () => boolean;
  onDrop: (from: number, to: number | "storage" | "bin") => void;
}

interface Drag {
  id: number;
  from: number;
  uid: number;
  x: number;
  y: number;
  moved: boolean;
  repeating: boolean;
  /** Frozen: it can be tapped but not lifted. */
  stuck: boolean;
}

const DRAG_PX = 7;
const HOLD_MS = 380;
const REPEAT_MS = 220;
const GATHER_MS = 280;

export const Board = forwardRef<BoardHandle, Props>(function Board({ state, cols = COLS, rows = ROWS, maxCell = Infinity, kindOf, selected, wanted, needed, fx, hint, ready, fillable, cookMs, onTap, canRepeat, onDrop }, ref) {
  const wrap = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const pieces = useRef(new Map<number, HTMLDivElement>());
  const drag = useRef<Drag | null>(null);
  const holdTimer = useRef(0);
  /** Side of a square in pixels; 0 until the space has been measured. */
  const [cell, setCell] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | "storage" | "bin" | null>(null);
  const flights = useRef<{ uid: number; from: number }[]>([]);
  const latest = useRef({ state, onTap, onDrop, cell, cols, canRepeat });
  latest.current = { state, onTap, onDrop, cell, cols, canRepeat };

  useLayoutEffect(() => {
    const el = wrap.current!;
    const measure = () => setCell(Math.max(12, Math.floor(Math.min((el.clientWidth - 16) / cols, (el.clientHeight - 16) / rows, maxCell))));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cols, rows, maxCell]);

  const spot = (at: number, size = cell) => `translate3d(${(at % cols) * size}px, ${Math.floor(at / cols) * size}px, 0)`;

  /** Food on its way into a device: gone from the board already, and only for show. */
  const [going, setGoing] = useState<{ key: number; id: string; from: number; to: number }[]>([]);
  const serial = useRef(1);
  useImperativeHandle(ref, () => ({
    fly: (uid, from) => void flights.current.push({ uid, from }),
    gather: (foods, to) => {
      const batch = foods.map(f => ({ ...f, to, key: serial.current++ }));
      setGoing(list => [...list, ...batch]);
      window.setTimeout(() => setGoing(list => list.filter(g => !batch.includes(g))), GATHER_MS);
    },
  }), []);
  useLayoutEffect(() => {
    for (const { uid, from } of flights.current.splice(0)) {
      const el = pieces.current.get(uid);
      if (!el) continue;
      el.animate?.([{ transform: `${spot(from)} scale(.3)` }, { transform: `${el.style.transform} scale(1.12)`, offset: 0.75 }, { transform: `${el.style.transform} scale(1)` }], { duration: 230, easing: "ease-out" });
    }
  });

  const cellAt = (x: number, y: number): number | null => {
    const b = grid.current!.getBoundingClientRect();
    const c = Math.floor((x - b.left) / latest.current.cell);
    const r = Math.floor((y - b.top) / latest.current.cell);
    return c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : null;
  };
  const targetAt = (x: number, y: number): number | "storage" | "bin" | null => {
    const at = cellAt(x, y);
    if (at !== null) return at;
    for (const el of document.querySelectorAll<HTMLElement>("[data-drop]")) {
      const b = el.getBoundingClientRect();
      if (x >= b.left - 6 && x <= b.right + 6 && y >= b.top - 6 && y <= b.bottom + 30) return el.dataset.drop as "storage" | "bin";
    }
    return null;
  };

  const stopHold = () => window.clearTimeout(holdTimer.current);
  useEffect(() => stopHold, []);

  const down = (e: PointerEvent) => {
    if (drag.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    const at = cellAt(e.clientX, e.clientY);
    if (at === null) return;
    const p = state.board[at];
    if (!p) return onTap(at);
    grid.current!.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, from: at, uid: p.uid, x: e.clientX, y: e.clientY, moved: false, repeating: false, stuck: !!p.ice };
    // Press and hold a generator to keep the ingredients coming.
    if (ITEMS[p.id].kind === "gen") {
      const again = () => {
        const d = drag.current;
        // Out of energy: letting go counts as a plain tap, which says so.
        if (!d || d.moved || !(latest.current.canRepeat?.() ?? true)) return;
        d.repeating = true;
        const before = latest.current.state;
        latest.current.onTap(d.from);
        if (before.board.some(x => !x)) holdTimer.current = window.setTimeout(again, REPEAT_MS);
      };
      holdTimer.current = window.setTimeout(again, HOLD_MS);
    }
  };

  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || d.repeating) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_PX || d.stuck) return;
      d.moved = true;
      stopHold();
      setDragging(d.uid);
    }
    const el = pieces.current.get(d.uid);
    // Lift it a little, so a fingertip does not hide it.
    const lift = e.pointerType === "touch" ? cell * 0.35 : 0;
    if (el) el.style.transform = `translate3d(${(d.from % cols) * cell + dx}px, ${Math.floor(d.from / cols) * cell + dy - lift}px, 0) scale(1.18)`;
    setOver(targetAt(e.clientX, e.clientY));
  };

  const finish = useCallback((e: PointerEvent, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    stopHold();
    setDragging(null);
    setOver(null);
    const { onTap: tap, onDrop: drop, cell: size, cols: wide } = latest.current;
    // Something may have landed or moved during the drag: go by the piece, not the square.
    const from = latest.current.state.board.findIndex(p => p?.uid === d.uid);
    const el = pieces.current.get(d.uid);
    if (el && from >= 0) el.style.transform = `translate3d(${(from % wide) * size}px, ${Math.floor(from / wide) * size}px, 0)`;
    if (cancelled || from < 0) return;
    if (d.repeating) return latest.current.canRepeat?.() === false ? tap(from) : undefined;
    if (!d.moved) return tap(from);
    const to = targetAt(e.clientX, e.clientY);
    if (to !== null && to !== from) drop(from, to);
    // targetAt only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>("[data-drop]")) el.classList.toggle("over", dragging !== null && el.dataset.drop === over);
  }, [over, dragging]);

  const dragFrom = dragging === null ? -1 : state.board.findIndex(p => p?.uid === dragging);
  // Mark only as many as are needed.
  const dots = new Set<number>();
  for (const [id, n] of needed ?? []) for (const p of state.board.filter(p => p?.id === id && !p.hold?.length).slice(0, n)) dots.add(p!.uid);
  return (
    <div className="board-wrap" ref={wrap}>
      <div
        className="board"
        ref={grid}
        style={{ width: cell * cols, height: cell * rows, ["--cell" as string]: `${cell}px`, ["--cook" as string]: `${cookMs}ms` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={e => finish(e, false)}
        onPointerCancel={e => finish(e, true)}
      >
        {typeof over === "number" && dragFrom >= 0 && <div className={"target " + kindOf(dragFrom, over)} style={{ transform: spot(over) }} />}
        {/* Keyed by size, so a rotated or resized screen redraws in place instead of sliding everything.
            Drawn in uid order so React never has to reorder nodes mid-animation. */}
        <Fragment key={cell}>
        {cell > 0 && state.board
          .flatMap((p, at) => (p ? [{ p, at }] : []))
          .sort((a, b) => a.p.uid - b.p.uid)
          .map(({ p, at }) => {
            const kind = ITEMS[p.id].kind;
            const helps = dragFrom >= 0 && at !== dragFrom && ["merge", "insert"].includes(kindOf(dragFrom, at));
            const cls = ["piece", kind, p.uid === selected && "selected", p.uid === dragging && "dragging", helps && "helps", hint?.includes(at) && "nudge", p.cook && "cooking", p.ice === 1 && "frozen", p.ice === 2 && "hidden"];
            return (
              <div
                key={p.uid}
                className={cls.filter(Boolean).join(" ")}
                style={{ transform: spot(at) }}
                ref={el => {
                  if (el) pieces.current.set(p.uid, el);
                  else pieces.current.delete(p.uid);
                }}
              >
                {p.ice === 2 ? <b>?</b> : <Art id={p.id} />}
                {p.ice === 1 && <i className="ice" />}
                {wanted.has(p.id) ? <i className="tick" /> : dots.has(p.uid) && <i className="need" />}
                {!!p.hold?.length && (
                  <span className="hold">{p.hold.map(h => <Art key={h} id={h} />)}</span>
                )}
                {ready?.includes(at) && <i className="play" />}
                {fillable?.includes(at) && <i className="plus" />}
                {p.cook && (
                  <>
                    <span className="puffs"><i /><i /><i /></span>
                    <span className="bar" key={p.batch}><i /></span>
                  </>
                )}
              </div>
            );
          })}
        </Fragment>
        {going.map(g => (
          // Storage is below the board, on the left.
          <div key={g.key} className="piece going" style={{ ["--from" as string]: g.from < 0 ? `translate3d(0, ${cell * rows}px, 0)` : spot(g.from), ["--to" as string]: spot(g.to), animationDuration: `${GATHER_MS}ms` }}><Art id={g.id} /></div>
        ))}
        {fx.map(f => (
          <div key={f.key} className={"fx " + f.kind} style={{ transform: spot(f.at) }}>
            {[0, 1, 2, 3, 4, 5].map(i => <i key={i} style={{ ["--a" as string]: `${i * 60 + 20}deg` }} />)}
          </div>
        ))}
      </div>
    </div>
  );
});

