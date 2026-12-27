"use client";

import { useSearchParams } from "next/navigation";
import { type ComponentType, Suspense, useLayoutEffect, useMemo, useState } from "react";
import { usePane } from "./pager-store";

/**
 * Gives a view its props from the address (?category=words) in the browser, so the page itself is a plain
 * static file. The router then has every main page at hand before it is asked for, and changing page never
 * waits for the network. A page lying ready beside the real one gets them from the spot it opens at.
 */
export function fromQuery<K extends string>(View: ComponentType<{ [P in K]?: string }>, keys: readonly K[]) {
  return function FromQuery() {
    const pane = usePane();
    const [read, setRead] = useState("");
    const search = pane ? pane.spot.search : read;
    const props = useMemo(() => {
      const q = new URLSearchParams(search);
      return Object.fromEntries(keys.flatMap((k) => (q.has(k) ? [[k, q.get(k)!]] : []))) as { [P in K]?: string };
    }, [search]);
    return (
      <>
        {!pane && (
          <Suspense fallback={null}>
            <Read onRead={setRead} />
          </Suspense>
        )}
        <View {...props} />
      </>
    );
  };
}

function Read({ onRead }: { onRead: (search: string) => void }) {
  const search = useSearchParams().toString();
  useLayoutEffect(() => onRead(search), [search, onRead]);
  return null;
}
