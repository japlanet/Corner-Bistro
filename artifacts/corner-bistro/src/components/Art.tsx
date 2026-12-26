import { memo } from "react";
import { person, svg } from "../art/art";

/** One drawing. Memoised: the markup never changes for a given id. */
export const Art = memo(function Art({ id }: { id: string }) {
  return <span className="art" dangerouslySetInnerHTML={{ __html: svg(id) }} />;
});

export const Face = memo(function Face({ n }: { n: number }) {
  return <span className="art" dangerouslySetInnerHTML={{ __html: person(n) }} />;
});
