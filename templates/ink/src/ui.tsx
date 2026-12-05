// What every component draws with: the theme, the symbols and the texts of the current language, given by the shell
// through UiContext, and two helpers that use them: T (a text in a colour of the palette) and Frame (a box whose
// top border carries a title).

import { Box, Text, Transform, type TextProps } from 'ink';
import { createContext, useContext, type ReactNode } from 'react';
import { translator, type Translate } from './i18n/index.js';
import type { Language } from './terminal.js';
import { makeTheme, type ColorName, type Look, type Theme } from './theme/palette.js';
import { fit, UNICODE, widthOf, type Symbols } from './theme/symbols.js';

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
 * Ink paints a box's background only when it has one. Over another element (a dialog, a notification), the
 * terminal's own background must still cover what lies beneath: a value Ink does not colour paints plain spaces.
 */
export const opaque = (color: string | undefined): string => color ?? 'default';

type TProps = Omit<TextProps, 'color'> & { tone?: ColorName; look?: Look | undefined; children?: ReactNode };

/** Whether a T sits inside another (Ink lays out and wraps only the outermost). */
const InText = createContext(false);

/**
 * Ink wraps without trimming, so a line that ends exactly at the edge leaves the next one starting with a space;
 * this takes that space away (after any colour codes).
 */
const trimWrapped = (line: string, index: number): string => (index === 0 ? line : line.replace(/^((?:\u001B\[[\d;]*m)*) /, '$1'));

/** A text in a colour of the palette (text by default), or with a look (selected, accent…), which wins. */
export function T({ tone = 'text', look, children, ...rest }: TProps) {
  const { theme } = useUi();
  const nested = useContext(InText);
  const text = (
    <Text color={theme.color[tone]} {...rest} {...look}>
      <InText.Provider value={true}>{children}</InText.Provider>
    </Text>
  );
  return nested || (rest.wrap !== undefined && rest.wrap !== 'wrap') ? text : <Transform transform={trimWrapped}>{text}</Transform>;
}

interface FrameProps {
  width: number;
  height?: number | undefined;
  title?: string | undefined;
  /** "panel" draws ┌─ Title ─┐ (the shell's panes), "card" ┌ Title ─┐ (cards, dialogs). */
  variant?: 'panel' | 'card';
  tone?: ColorName;
  titleTone?: ColorName;
  background?: string | undefined;
  /** A mark at the right end of the top and bottom borders (the scroll arrows, a tag). */
  topMark?: string | undefined;
  /** The colour of the top mark, the border's when left out. */
  topMarkTone?: ColorName | undefined;
  bottomMark?: string | undefined;
  paddingX?: number;
  children?: ReactNode;
}

/** A box with a title in its top border, as Ink's borders cannot hold one. */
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
            <Text color={theme.color[markTone]}>{mark}</Text> {horizontal}
          </>
        ) : null}
      </>
    );
  };
  return (
    <Box flexDirection="column" width={width} height={height} flexShrink={0} backgroundColor={background}>
      <Text color={theme.color[tone]} wrap="truncate-end">
        {topLeft}
        {head ? (
          <>
            {lead}
            <Text color={theme.color[titleTone]} bold={theme.depth === 'none'}>
              {shown}
            </Text>{' '}
          </>
        ) : null}
        {rule(widthOf(head), topMark, topMarkTone)}
        {topRight}
      </Text>
      <Box
        flexDirection="column"
        flexGrow={1}
        borderStyle={sym.border}
        borderTop={false}
        borderBottom={false}
        borderColor={theme.color[tone]}
        paddingX={paddingX}
      >
        {children}
      </Box>
      <Text color={theme.color[tone]} wrap="truncate-end">
        {bottomLeft}
        {rule(0, bottomMark)}
        {bottomRight}
      </Text>
    </Box>
  );
}

/** A horizontal rule of a width. */
export function Rule({ width }: { width: number }) {
  const { sym } = useUi();
  return <T tone="border">{sym.box.horizontal.repeat(Math.max(0, width))}</T>;
}
