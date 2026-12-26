import { memo } from "react";
import list from "../../public/art/list.json";
import { ART_VERSION } from "../art/version";

/** Pictures are painted by tools/render-art.mjs; the version makes browsers fetch them again only when they change. */
export const artUrl = (id: string) => `${import.meta.env.BASE_URL}art/${id}.webp?v=${ART_VERSION}`;

const kept: HTMLImageElement[] = [];
/** Load everything up front, so nothing pops in late mid-game. */
export function preloadArt(): void {
  if (kept.length) return;
  for (const id of list) {
    const img = new Image();
    img.src = artUrl(id);
    kept.push(img);
  }
}

/** One picture. */
export const Art = memo(function Art({ id }: { id: string }) {
  return <img className="art" src={artUrl(id)} alt="" draggable={false} />;
});

export const Face = ({ n }: { n: number }) => <Art id={`face-${n}`} />;
