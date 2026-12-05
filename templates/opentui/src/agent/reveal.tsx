// The conversation scrolls a folding block into view when it is chosen with ↑↓: the block's header sits in a
// <Revealed>, which tells the conversation where it is once it becomes the chosen one.

import type { BoxRenderable, Renderable } from '@opentui/core';
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';

export const RevealContext = createContext<(node: Renderable) => void>(() => undefined);

export function Revealed({ active, children }: { active: boolean; children?: ReactNode }) {
  const ref = useRef<BoxRenderable>(null);
  const reveal = useContext(RevealContext);
  useEffect(() => {
    if (active && ref.current) reveal(ref.current);
  }, [active, reveal]);
  return (
    <box ref={ref} flexDirection="column">
      {children}
    </box>
  );
}
