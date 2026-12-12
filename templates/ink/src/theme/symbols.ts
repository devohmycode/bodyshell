// The characters the interface draws with: Unicode by default, ASCII when the app asks for it (its setting, its
// environment variable, or a terminal without UTF-8).

export interface Symbols {
  ascii: boolean;
  /** Ink's border style for boxes. */
  border: 'single' | 'classic';
  box: { topLeft: string; topRight: string; bottomLeft: string; bottomRight: string; horizontal: string; vertical: string };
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
  border: 'single',
  box: { topLeft: '┌', topRight: '┐', bottomLeft: '└', bottomRight: '┘', horizontal: '─', vertical: '│' },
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
  border: 'classic',
  box: { topLeft: '+', topRight: '+', bottomLeft: '+', bottomRight: '+', horizontal: '-', vertical: '|' },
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
