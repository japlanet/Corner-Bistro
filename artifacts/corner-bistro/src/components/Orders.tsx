import { useEffect, useRef } from "react";
import { ITEMS, NAMES } from "../game/content";
import { orderReady, orderReward } from "../game/engine";
import type { Order } from "../game/engine";
import { Art, Face } from "./Art";

interface Props {
  orders: Order[];
  have: Record<string, number>;
  onServe: (uid: number) => void;
  onOpen: (uid: number) => void;
}

/** The customers. Tap one to serve them, or to see how their dish is made. They never leave. */
export function Orders({ orders, have, onServe, onOpen }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const readyIds = orders.filter(o => orderReady(o, have)).map(o => o.uid);
  const before = useRef<number[]>([]);
  // With four or five tables the row scrolls: bring an order into view when it becomes ready.
  useEffect(() => {
    const fresh = readyIds.find(uid => !before.current.includes(uid));
    before.current = readyIds;
    const row = strip.current;
    const card = fresh === undefined ? null : row?.querySelector<HTMLElement>(`[data-uid="${fresh}"]`);
    if (!row || !card) return;
    const left = card.offsetLeft - row.offsetLeft - 10;
    if (left < row.scrollLeft) row.scrollTo({ left, behavior: "smooth" });
    else if (left + card.offsetWidth + 20 > row.scrollLeft + row.clientWidth) row.scrollTo({ left: left + card.offsetWidth + 20 - row.clientWidth, behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyIds.join()]);
  return (
    <div className={"orders" + (orders.length > 3 ? " many" : "")} ref={strip}>
      {orders.map(o => {
        const ready = orderReady(o, have);
        return (
          <button
            key={o.uid}
            data-uid={o.uid}
            className={"order" + (ready ? " ready" : "")}
            onClick={() => (ready ? onServe(o.uid) : onOpen(o.uid))}
            aria-label={o.riddle && !o.items.length ? `${NAMES[o.person]} has a craving. Choose a dish.` : `${ready ? "Serve" : "Order for"} ${o.items.map(i => ITEMS[i].name).join(" and ")}`}
          >
            <span className="who">
              <span className="face"><Face n={o.person} /></span>
              {ready ? <span className="serve">Serve</span> : <span className="pay"><Art id="coin" />{o.riddle ? "?" : orderReward(o).coins}</span>}
            </span>
            <span className={"dishes n" + o.items.length + (o.riddle ? " riddle" : "")}>
              {o.riddle && (o.items.length ? <i className="q">?</i> : <span className="ask"><b>?</b><small>What fits?</small></span>)}
              {o.items.map(i => (
                <span key={i} className={"dish" + (have[i] ? " got" : "")}><Art id={i} /></span>
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
