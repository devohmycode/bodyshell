// The help: every key, in a dialog that ? opens and Esc closes. It takes the height of its text; on a screen too
// short for that it scrolls, with ↑↓ and with the wheel.

import { useCallback, useState, type Ref } from 'react';
import { widthOf, wrapWords } from '../theme/symbols.ts';
import { Frame, T, useUi } from '../ui.tsx';
import { ScrollView, type ScrollHandle } from './scroll-view.tsx';

interface HelpDialogProps {
  width: number;
  /** The rows the dialog may take. */
  maxHeight: number;
  /** What the shell scrolls the help with. */
  scroll: Ref<ScrollHandle>;
  /** Says whether the help is longer than the dialog, for the status bar. */
  onScrollable: (scrollable: boolean) => void;
}

export function HelpDialog({ width, maxHeight, scroll, onScrollable }: HelpDialogProps) {
  const { t, sym, theme } = useUi();
  const [marks, setMarks] = useState({ up: false, down: false });
  const onMarks = useCallback(
    (up: boolean, down: boolean) => {
      setMarks((now) => (now.up === up && now.down === down ? now : { up, down }));
      onScrollable(up || down);
    },
    [onScrollable],
  );
  const rows: [string, string][] = [
    [`${sym.keyUpDown} k j`, t('help.move')],
    [sym.keyLeftRight, t('help.change')],
    [`${t('key.enter')} ${t('key.space')}`, t('help.open')],
    [`${t('key.tab')} ${t('key.shiftTab')}`, t('help.focus')],
    [t('key.digits', { ellipsis: sym.ellipsis }), t('help.digits')],
    [t('key.pages'), t('help.scroll')],
    [t('key.ctrlB'), t('help.pane')],
    [t('key.esc'), t('help.back')],
    ['?', t('help.help')],
    [`q ${t('key.ctrlC')}`, t('help.quit')],
    [t('key.ctrlP'), t('actions.title')],
    [t('key.mouse'), t('help.mouse')],
  ];
  const keyWidth = Math.max(...rows.map(([key]) => widthOf(key))) + 2;
  const actionWidth = Math.max(1, width - 4 - keyWidth);
  // The dialog's two borders, a blank line above the keys and one below them.
  const lines = rows.reduce((count, [, action]) => count + wrapWords(action, actionWidth).length, 0);
  const height = Math.min(maxHeight, lines + 4);
  return (
    <Frame
      width={width}
      height={height}
      title={t('help.title')}
      tone="accent"
      background={theme.color.surface}
      topMark={marks.up ? sym.scrollUp : undefined}
      bottomMark={marks.down ? sym.scrollDown : undefined}
    >
      <ScrollView ref={scroll} height={height - 2} resetKey="help" onMarks={onMarks}>
        {rows.map(([key, action]) => (
          <box key={key} flexDirection="row">
            <box width={keyWidth} flexShrink={0}>
              <T tone="accent" bold wrap="none">
                {key}
              </T>
            </box>
            <T width={actionWidth}>{action}</T>
          </box>
        ))}
        <box height={1} />
      </ScrollView>
    </Frame>
  );
}
