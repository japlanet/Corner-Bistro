import { memo } from "react";
import list from "../../public/art/list.json";

const VERSIONS: Record<string, string> = list;
/** Pictures are painted by tools/render-art.mjs, which lists a version for each, so browsers fetch one again only when it changes. */
export const artUrl = (id: string) => `${import.meta.env.BASE_URL}art/${id}.webp?v=${VERSIONS[id]}`;

const kept: HTMLImageElement[] = [];
/** Load everything up front, so nothing pops in late mid-game. */
export function preloadArt(): void {
  if (kept.length) return;
  for (const id of Object.keys(VERSIONS)) {
    const img = new Image();
    // What is on screen goes first.
    img.fetchPriority = "low";
    img.src = artUrl(id);
    kept.push(img);
  }
}

/** One picture. */
export const Art = memo(function Art({ id }: { id: string }) {
  return <img className="art" src={artUrl(id)} alt="" draggable={false} />;
});

export const Face = ({ n }: { n: number }) => <Art id={`face-${n}`} />;
