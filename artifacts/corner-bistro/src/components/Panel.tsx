import { useEffect } from "react";
import type { ReactNode } from "react";

export function Panel({ title, onClose, children, low, tall, onBack }: { title: ReactNode; onClose: () => void; /** One page back, when several were opened from each other. */ onBack?: () => void; children: ReactNode; low?: boolean; tall?: boolean }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="shade" onClick={e => e.target === e.currentTarget && onClose()}>
      <section className={"panel" + (low ? " low" : "") + (tall ? " tall" : "")} role="dialog" aria-modal="true">
        <h2>{onBack && <button className="close back" onClick={onBack} aria-label="Back">‹</button>}{title}<button className="close" onClick={onClose} aria-label="Close">✕</button></h2>
        <div className="scroll">{children}</div>
      </section>
    </div>
  );
}

/** Something to read or choose before going on. It has buttons of its own: a tap beside it does nothing, or it would be missed. */
export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="shade centre">
      <section className="panel card" role="dialog" aria-modal="true">{children}</section>
    </div>
  );
}
