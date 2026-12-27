import { memo } from "react";
import type { SyntheticEvent } from "react";
import list from "../../public/art/list.json";

const VERSIONS: Record<string, string> = list;
/** Pictures are painted by tools/render-art.mjs, which lists a version for each, so browsers fetch one again only when it changes. */
export const artUrl = (id: string) => `${import.meta.env.BASE_URL}art/${id}.webp?v=${VERSIONS[id]}`;

const kept: HTMLImageElement[] = [];
/** Pictures fetched at once: few enough that one the player opens meanwhile does not have to queue. */
const LANES = 4;
/** What is on screen has arrived, or failed. */
const settled = () => [...document.images].every(i => i.complete);

/** Load everything ahead of time, so nothing pops in late mid-game. Always gives way to what is on screen. */
export function preloadArt(): void {
  if (kept.length) return;
  const todo = Object.keys(VERSIONS);
  const next = () => {
    if (!todo.length) return;
    if (!settled()) {
      window.setTimeout(next, 100);
      return;
    }
    const img = new Image();
    img.fetchPriority = "low";
    img.onload = img.onerror = next;
    img.src = artUrl(todo.shift()!);
    kept.push(img);
  };
  for (let i = 0; i < LANES; i++) next();
}

/** On weak wifi one may be dropped: ask again, a little later each time. */
function retry(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget, { src } = img;
  const tries = Number(img.dataset.tries ?? 0) + 1;
  if (tries > 5) return;
  img.dataset.tries = String(tries);
  window.setTimeout(() => { if (img.src === src) img.src = src; }, tries * 1000);
}

/** One picture. */
export const Art = memo(function Art({ id }: { id: string }) {
  return <img className="art" src={artUrl(id)} alt="" draggable={false} onError={retry} />;
});

export const Face = ({ n }: { n: number }) => <Art id={`face-${n}`} />;
