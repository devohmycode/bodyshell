// The characters the interface draws with: Unicode by default, ASCII when the app asks for it (its setting, its
// environment variable, or a terminal without UTF-8).

import type { BorderCharacters } from '@opentui/core';

export interface Symbols {
  ascii: boolean;
  /** The strokes of a box, as OpenTUI's borders take them (customBorderChars) and as the frames draw their own. */
  box: BorderCharacters;
  /** The current page in the pane, the chosen row of a list. */
  pointer: string;
  ellipsis: string;
  checked: string;
  unchecked: string;
  radioOn: string;
  radioOff: string;
  /** Between the app's name and the page in the header. */
  separator: string;
  /** Between the items of the header's right side. */
  dot: string;
  /** The "60 × 20" of the too-small message. */
  times: string;
  dropdown: string;
  barFull: string;
  barEmpty: string;
  spinner: readonly string[];
  scrollUp: string;
  scrollDown: string;
  /** Key names of the status bar and the help. */
  keyUpDown: string;
  keyLeftRight: string;
}

export const UNICODE: Symbols = {
  ascii: false,
  box: {
    topLeft: '┌',
    topRight: '┐',
    bottomLeft: '└',
    bottomRight: '┘',
    horizontal: '─',
    vertical: '│',
    topT: '┬',
    bottomT: '┴',
    leftT: '├',
    rightT: '┤',
    cross: '┼',
  },
  pointer: '▸',
  ellipsis: '…',
  checked: '[✓]',
  unchecked: '[ ]',
  radioOn: '(•)',
  radioOff: '( )',
  separator: '›',
  dot: '·',
  times: '×',
  dropdown: '▾',
  barFull: '█',
  barEmpty: '░',
  spinner: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
  scrollUp: '↑',
  scrollDown: '↓',
  keyUpDown: '↑↓',
  keyLeftRight: '←→',
};

export const ASCII: Symbols = {
  ascii: true,
  box: {
    topLeft: '+',
    topRight: '+',
    bottomLeft: '+',
    bottomRight: '+',
    horizontal: '-',
    vertical: '|',
    topT: '+',
    bottomT: '+',
    leftT: '+',
    rightT: '+',
    cross: '+',
  },
  pointer: '>',
  ellipsis: '...',
  checked: '[x]',
  unchecked: '[ ]',
  radioOn: '(*)',
  radioOff: '( )',
  separator: '>',
  dot: '|',
  times: 'x',
  dropdown: 'v',
  barFull: '#',
  barEmpty: '-',
  spinner: ['|', '/', '-', '\\'],
  scrollUp: '^',
  scrollDown: 'v',
  keyUpDown: 'Up/Down',
  keyLeftRight: 'Left/Right',
};

/** Cuts a text to a width, ending it with the ellipsis when it is longer. */
export function fit(text: string, width: number, ellipsis: string): string {
  const chars = [...text];
  if (chars.length <= width) return text;
  if (width <= ellipsis.length) return chars.slice(0, Math.max(0, width)).join('');
  return chars.slice(0, width - ellipsis.length).join('') + ellipsis;
}

/** Cuts a text to a width from its start (for paths), beginning it with the ellipsis when it is longer. */
export function fitStart(text: string, width: number, ellipsis: string): string {
  const chars = [...text];
  if (chars.length <= width) return text;
  if (width <= ellipsis.length) return chars.slice(chars.length - Math.max(0, width)).join('');
  return ellipsis + chars.slice(chars.length - (width - ellipsis.length)).join('');
}

/** The width a text takes in the terminal: one column per character, which holds for the texts of this app. */
export const widthOf = (text: string): number => [...text].length;

/**
 * The lines a text takes in a width, broken at its spaces only (OpenTUI's own wrapping also breaks after a dot, a
 * hyphen or a bracket, which cuts "settings.toml" in two). A word longer than the width is cut. The space French
 * puts before ; : ? ! and inside « » never ends a line.
 */
export function wrapWords(text: string, width: number): string[] {
  const room = Math.max(1, width);
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    const words: string[] = [];
    for (const word of paragraph.split(' ').filter(Boolean)) {
      const previous = words.at(-1);
      if (previous !== undefined && (/^[;:?!»]/.test(word) || previous.endsWith('«'))) words[words.length - 1] = `${previous} ${word}`;
      else words.push(word);
    }
    let line = '';
    for (const word of words) {
      let rest = [...word];
      while (rest.length > room) {
        if (line) lines.push(line);
        line = '';
        lines.push(rest.slice(0, room).join(''));
        rest = rest.slice(room);
      }
      const piece = rest.join('');
      if (!line) line = piece;
      else if (widthOf(line) + 1 + rest.length <= room) line += ` ${piece}`;
      else {
        lines.push(line);
        line = piece;
      }
    }
    lines.push(line);
  }
  return lines;
}
