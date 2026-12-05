// The content area: a viewport of a height that scrolls a page longer than itself. With the focus on the content of
// a page without controls, ↑↓ (or k j) scroll it; PgUp, PgDn, Home and End scroll whenever the content has the focus.
// A control wrapped in <Focusable> scrolls into view when it takes the focus.

import { Box, measureElement, useBoxMetrics, useInput, type DOMElement } from 'ink';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Reveal = (node: DOMElement) => void;

const RevealContext = createContext<Reveal>(() => undefined);

interface ScrollViewProps {
  height: number;
  /** ↑↓ scroll (the content has the focus and the page has no controls). */
  arrows: boolean;
  /** PgUp, PgDn, Home and End scroll (the content has the focus). */
  paging: boolean;
  /** A new value (the page) goes back to the top. */
  resetKey: string;
  /** Whether there is more above and below, for the marks of the frame. */
  onMarks?: (up: boolean, down: boolean) => void;
  children?: ReactNode;
}

export function ScrollView({ height, arrows, paging, resetKey, onMarks, children }: ScrollViewProps) {
  const content = useRef<DOMElement>(null);
  const { height: contentHeight } = useBoxMetrics(content);
  const [requested, setRequested] = useState(0);
  const max = Math.max(0, contentHeight - height);
  const top = Math.min(requested, max);

  useEffect(() => setRequested(0), [resetKey]);
  useEffect(() => onMarks?.(top > 0, top < max), [top, max, onMarks]);

  useInput(
    (input, key) => {
      if (arrows && (key.upArrow || input === 'k')) setRequested(Math.max(0, top - 1));
      else if (arrows && (key.downArrow || input === 'j')) setRequested(Math.min(max, top + 1));
      else if (key.pageUp) setRequested(Math.max(0, top - Math.max(1, height - 1)));
      else if (key.pageDown) setRequested(Math.min(max, top + Math.max(1, height - 1)));
      else if (arrows && key.home) setRequested(0);
      else if (arrows && key.end) setRequested(max);
    },
    { isActive: arrows || paging },
  );

  const reveal = useCallback<Reveal>(
    (node) => {
      if (!content.current) return;
      const box = measureElement(node);
      const y = box.y - measureElement(content.current).y;
      const bottom = y + box.height;
      // Above the view: up to its top. Below: up to its bottom, or its top when it is taller than the view.
      setRequested((current) => (y < current ? y : bottom > current + height ? Math.min(y, bottom - height) : current));
    },
    [height],
  );

  return (
    <RevealContext.Provider value={reveal}>
      <Box height={height} overflow="hidden" contentOffsetY={top} flexDirection="column">
        <Box ref={content} flexDirection="column" flexShrink={0} paddingTop={1}>
          {children}
        </Box>
      </Box>
    </RevealContext.Provider>
  );
}

/** Wraps a control so that the content scrolls to it when it takes the focus. */
export function Focusable({ focused, children }: { focused: boolean; children?: ReactNode }) {
  const ref = useRef<DOMElement>(null);
  const reveal = useContext(RevealContext);
  useEffect(() => {
    if (focused && ref.current) reveal(ref.current);
  }, [focused, reveal]);
  return (
    <Box ref={ref} flexDirection="column">
      {children}
    </Box>
  );
}
