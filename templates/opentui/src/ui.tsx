// What every component draws with: the theme, the symbols and the texts of the current language, given by the shell
// through UiContext, and helpers that use them: T (a text in a colour of the palette), Frame (a box whose top
// border carries a title) and Rule.

import type { MouseEvent, RGBA } from '@opentui/core';
import { useRenderer } from '@opentui/react';
import { createContext, useContext, type ReactNode } from 'react';
import { translator, type Translate } from './i18n/index.ts';
import type { Language } from './terminal.ts';
import { BOLD, makeTheme, UNDERLINE, type ColorName, type Look, type Theme } from './theme/palette.ts';
import { fit, UNICODE, widthOf, wrapWords, type Symbols } from './theme/symbols.ts';

export interface Ui {
  theme: Theme;
  sym: Symbols;
  t: Translate;
  /** The language of the texts, for numbers written its way (Intl). */
  language: Language;
}

export const UiContext = createContext<Ui>({ theme: makeTheme('dark', 'none'), sym: UNICODE, t: translator('en'), language: 'en' });

export const useUi = (): Ui => useContext(UiContext);

/**
 * The clock of the renderer, for what happens after a while (a notification that goes away): the tests give the
 * renderer a clock they move by hand, so nothing waits for real time.
 */
export const useClock = () => useRenderer().clock;

interface TProps {
  /** The colour of the text, in the palette (text by default). */
  tone?: ColorName;
  /** A look (selected, accent…), which wins over the tone. */
  look?: Look | undefined;
  bold?: boolean;
  underline?: boolean;
  /** "word" (the default) wraps at the width of what holds the text; "none" keeps it on one line, cut at that width. */
  wrap?: 'word' | 'none';
  /**
   * The columns a text of several lines has: its lines then break at spaces only. Without it OpenTUI wraps the text
   * where it stands, and also breaks after a dot, a hyphen or a bracket.
   */
  width?: number | undefined;
  /** A click on the text (the outermost T only). */
  onMouseDown?: (event: MouseEvent) => void;
  children?: ReactNode;
}

/** Whether a T sits inside another: OpenTUI lays out the outermost as a <text>, the others are <span>s in it. */
const InText = createContext(false);

/** A text in a colour of the palette (text by default), or with a look (selected, accent…), which wins. */
export function T({ tone = 'text', look, bold = false, underline = false, wrap = 'word', width, onMouseDown, children }: TProps) {
  const { theme } = useUi();
  const nested = useContext(InText);
  const fg: RGBA = look?.fg ?? theme.color[tone];
  const attributes = (look?.attributes ?? 0) | (bold ? BOLD : 0) | (underline ? UNDERLINE : 0);
  if (nested) {
    return (
      <span fg={fg} bg={look?.bg} attributes={attributes}>
        {children}
      </span>
    );
  }
  // A text given its width is broken into lines here, at its spaces.
  const broken = width !== undefined && wrap === 'word' && typeof children === 'string' ? wrapWords(children, width).join('\n') : undefined;
  return (
    <text fg={fg} bg={look?.bg} attributes={attributes} wrapMode={broken === undefined ? wrap : 'none'} onMouseDown={onMouseDown}>
      <InText.Provider value={true}>{broken ?? children}</InText.Provider>
    </text>
  );
}

interface FrameProps {
  width: number;
  height?: number | undefined;
  title?: string | undefined;
  /** "panel" draws ┌─ Title ─┐ (the shell's panes), "card" ┌ Title ─┐ (cards, dialogs). */
  variant?: 'panel' | 'card';
  tone?: ColorName;
  titleTone?: ColorName;
  /** What is painted behind the frame; over another element (a dialog, a notification), it hides what lies beneath. */
  background?: RGBA | undefined;
  /** A mark at the right end of the top and bottom borders (the scroll arrows, a tag). */
  topMark?: string | undefined;
  /** The colour of the top mark, the border's when left out. */
  topMarkTone?: ColorName | undefined;
  bottomMark?: string | undefined;
  paddingX?: number;
  children?: ReactNode;
}

/**
 * A box with a title in its top border. OpenTUI's own box title starts two cells in (┌─ Title ─┐); this one draws
 * its top and bottom lines itself, so that a card's title starts one cell in and a line can end with a mark.
 */
export function Frame({
  width,
  height,
  title,
  variant = 'card',
  tone = 'border',
  titleTone = 'text',
  background,
  topMark,
  topMarkTone,
  bottomMark,
  paddingX = 1,
  children,
}: FrameProps) {
  const { theme, sym } = useUi();
  const { topLeft, topRight, bottomLeft, bottomRight, horizontal } = sym.box;
  const border = theme.color[tone];
  const inner = Math.max(0, width - 2);
  const lead = variant === 'panel' ? `${horizontal} ` : ' ';
  const shown = title ? fit(title, Math.max(0, inner - widthOf(lead) - 1 - (topMark ? widthOf(topMark) + 2 : 0)), sym.ellipsis) : '';
  const head = shown ? `${lead}${shown} ` : '';
  // The rule after the title, then the mark between two spaces and one more stroke.
  const rule = (used: number, mark: string | undefined, markTone: ColorName = tone) => {
    const end = mark ? widthOf(mark) + 3 : 0;
    return (
      <>
        {horizontal.repeat(Math.max(0, inner - used - end))}
        {mark ? (
          <>
            {' '}
            <span fg={theme.color[markTone]}>{mark}</span>
            {` ${horizontal}`}
          </>
        ) : null}
      </>
    );
  };
  return (
    <box flexDirection="column" width={width} height={height} flexShrink={0} backgroundColor={background}>
      <text fg={border} wrapMode="none">
        {topLeft}
        {head ? (
          <>
            {lead}
            <span fg={theme.color[titleTone]} attributes={theme.depth === 'none' ? BOLD : 0}>
              {shown}
            </span>{' '}
          </>
        ) : null}
        {rule(widthOf(head), topMark, topMarkTone)}
        {topRight}
      </text>
      <box flexDirection="column" flexGrow={1} border={['left', 'right']} customBorderChars={sym.box} borderColor={border} paddingX={paddingX}>
        {children}
      </box>
      <text fg={border} wrapMode="none">
        {bottomLeft}
        {rule(0, bottomMark)}
        {bottomRight}
      </text>
    </box>
  );
}

/** A horizontal rule of a width. */
export function Rule({ width }: { width: number }) {
  const { sym } = useUi();
  return (
    <T tone="border" wrap="none">
      {sym.box.horizontal.repeat(Math.max(0, width))}
    </T>
  );
}
