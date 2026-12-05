// The conversation scrolls a folding block into view when it is chosen with ↑↓: the block's header sits in a
// <Revealed>, which tells the conversation where it is once it becomes the chosen one.

import { Box, type DOMElement } from 'ink';
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';

export const RevealContext = createContext<(node: DOMElement) => void>(() => undefined);

export function Revealed({ active, children }: { active: boolean; children?: ReactNode }) {
  const ref = useRef<DOMElement>(null);
  const reveal = useContext(RevealContext);
  useEffect(() => {
    if (active && ref.current) reveal(ref.current);
  }, [active, reveal]);
  return (
    <Box ref={ref} flexDirection="column">
      {children}
    </Box>
  );
}
