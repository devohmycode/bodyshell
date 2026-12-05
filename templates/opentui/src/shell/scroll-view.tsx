// The content area: OpenTUI's scroll box, which scrolls a page longer than itself and takes the mouse wheel. The
// shell scrolls it from the keyboard through a handle (↑↓ on a page without controls, PgUp and PgDn whenever the
// content has the focus), and a control wrapped in <Focusable> scrolls into view when it takes the focus.

import type { BoxRenderable, Renderable, ScrollBoxRenderable } from '@opentui/core';
import { createContext, useCallback, useContext, useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { PageFocusContext } from './context.tsx';

/** What the shell scrolls the content with. */
export interface ScrollHandle {
  /** By this many rows, down when positive. */
  by: (rows: number) => void;
  /** By a page: the height of the view less one row. */
  page: (direction: 1 | -1) => void;
  to: (edge: 'top' | 'bottom') => void;
}

type Reveal = (node: Renderable) => void;

const RevealContext = createContext<Reveal>(() => undefined);

interface ScrollViewProps {
  height: number;
  /** A new value (the page) goes back to the top. */
  resetKey: string;
  /** Whether there is more above and below, for the marks of the frame. */
  onMarks?: (up: boolean, down: boolean) => void;
  ref?: Ref<ScrollHandle>;
  children?: ReactNode;
}

export function ScrollView({ height, resetKey, onMarks, ref, children }: ScrollViewProps) {
  const box = useRef<ScrollBoxRenderable>(null);

  // The scroll box keeps its offset itself; it says when the offset or a size changes, and the marks follow.
  const report = useCallback(() => {
    const node = box.current;
    if (!node || node.isDestroyed) return;
    const top = node.scrollTop;
    onMarks?.(top > 0, top + node.viewport.height < node.scrollHeight);
  }, [onMarks]);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    node.verticalScrollBar.onChange = report;
    node.content.onSizeChange = report;
    node.viewport.onSizeChange = report;
    report();
    return () => {
      node.verticalScrollBar.onChange = undefined;
      node.content.onSizeChange = undefined;
      node.viewport.onSizeChange = undefined;
    };
  }, [report]);

  useEffect(() => {
    box.current?.scrollTo(0);
  }, [resetKey]);

  useImperativeHandle(
    ref,
    () => ({
      by: (rows) => box.current?.scrollBy(rows),
      page: (direction) => box.current?.scrollBy(direction * Math.max(1, height - 1)),
      to: (edge) => box.current?.scrollTo(edge === 'top' ? 0 : Number.POSITIVE_INFINITY),
    }),
    [height],
  );

  const reveal = useCallback<Reveal>((node) => box.current?.scrollChildIntoView(node, { align: 'nearest' }), []);

  return (
    <RevealContext.Provider value={reveal}>
      <scrollbox ref={box} height={height} scrollbarOptions={{ visible: false }}>
        <box flexDirection="column" flexShrink={0} paddingTop={1}>
          {children}
        </box>
      </scrollbox>
    </RevealContext.Provider>
  );
}

/**
 * Wraps the control of a page that has this place in its focus order: the content scrolls to it when it takes the
 * focus, and a click on it gives it the focus.
 */
export function Focusable({ index, children }: { index: number; children?: ReactNode }) {
  const ref = useRef<BoxRenderable>(null);
  const reveal = useContext(RevealContext);
  const { index: focused, focus } = useContext(PageFocusContext);
  useEffect(() => {
    if (focused === index && ref.current) reveal(ref.current);
  }, [focused, index, reveal]);
  return (
    <box ref={ref} flexDirection="column" onMouseDown={() => focus(index)}>
      {children}
    </box>
  );
}
