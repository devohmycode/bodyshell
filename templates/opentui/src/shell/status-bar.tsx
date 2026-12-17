// The status bar: the keys that work where the focus is, so that nobody has to guess them.

import type { Translate } from '../i18n/index.ts';
import { widthOf, type Symbols } from '../theme/symbols.ts';
import { T, useUi } from '../ui.tsx';
import type { ControlKind, Hint } from './context.tsx';

/** "helpScroll" is the help on a screen too short for it. */
export type FocusKind = ControlKind | 'pane' | 'dialog' | 'help' | 'helpScroll';

/** The keys and what they do for what has the focus. */
export function hintsFor(kind: FocusKind, t: Translate, sym: Symbols): Hint[] {
  const upDown = sym.keyUpDown;
  const leftRight = sym.keyLeftRight;
  const tail: Hint[] = [
    [t('key.tab'), t('hint.focus')],
    [t('key.esc'), t('hint.back')],
    [t('key.ctrlB'), t('hint.pane')],
    ['?', t('hint.help')],
    ['q', t('hint.quit')],
  ];
  switch (kind) {
    case 'pane':
      return [
        [upDown, t('hint.move')],
        [t('key.enter'), t('hint.open')],
        [t('key.tab'), t('hint.focus')],
        [t('key.ctrlB'), t('hint.pane')],
        ['?', t('hint.help')],
        ['q', t('hint.quit')],
      ];
    case 'scroll':
      return [[upDown, t('hint.scroll')], ...tail];
    case 'choice':
      return [[upDown, t('hint.move')], [leftRight, t('hint.change')], [t('key.enter'), t('hint.choose')], ...tail];
    case 'button':
      return [[upDown, t('hint.move')], [t('key.enter'), t('hint.press')], ...tail];
    case 'list':
    case 'table':
      return [[upDown, t('hint.move')], [t('key.enter'), t('hint.choose')], ...tail];
    case 'text':
      return [
        ['', t('hint.typing')],
        [t('key.enter'), t('hint.submit')],
        [t('key.tab'), t('hint.focus')],
        [t('key.esc'), t('hint.back')],
        [t('key.ctrlC'), t('hint.quit')],
      ];
    case 'checkbox':
      return [[t('key.space'), t('hint.tick')], ...tail];
    case 'tabs':
      return [[leftRight, t('hint.switch')], ...tail];
    case 'slider':
      return [[leftRight, t('hint.change')], ...tail];
    case 'toggle':
      return [[t('key.space'), t('hint.startStop')], ...tail];
    case 'actions':
      return [[upDown, t('hint.move')], [t('key.enter'), t('hint.choose')], [t('key.esc'), t('hint.close')]];
    case 'dialog':
      return [[leftRight, t('hint.choose')], [t('key.enter'), t('hint.confirm')], [t('key.esc'), t('hint.cancel')]];
    case 'help':
      return [[t('key.esc'), t('hint.close')]];
    case 'helpScroll':
      return [
        [upDown, t('hint.scroll')],
        [t('key.esc'), t('hint.close')],
      ];
    default:
      // A kind of a page's own without hints of its own.
      return tail;
  }
}

/**
 * `back` is false when Esc has nowhere to go back to (the pane is folded). `hints` replaces the shell's own list, for
 * a kind a page gives its own keys (KeyRules.hints).
 */
export function StatusBar({ columns, kind, back = true, hints }: { columns: number; kind: FocusKind; back?: boolean; hints?: readonly Hint[] | undefined }) {
  const { t, sym } = useUi();
  // As many hints as the line holds, in their order.
  const shown: Hint[] = [];
  let used = 1;
  for (const hint of hints ?? hintsFor(kind, t, sym)) {
    if (!back && hint[1] === t('hint.back')) continue;
    const width = widthOf(hint[0] ? `${hint[0]} ${hint[1]}` : hint[1]) + (shown.length ? 2 : 0);
    if (used + width > columns - 1) break;
    shown.push(hint);
    used += width;
  }
  return (
    <box flexDirection="row" width={columns} height={1} paddingX={1} flexShrink={0}>
      <T wrap="none">
        {shown.map(([key, action], i) => (
          <T key={i}>
            {i ? '  ' : ''}
            {key ? <T bold>{`${key} `}</T> : null}
            <T tone="text-muted">{action}</T>
          </T>
        ))}
      </T>
    </box>
  );
}
