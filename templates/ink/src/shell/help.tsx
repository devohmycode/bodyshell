// The help: every key, in a dialog that ? opens and Esc closes.

import { Box } from 'ink';
import { Dialog } from '../components/dialog.js';
import { T, useUi } from '../ui.js';

export function HelpDialog({ width, onClose }: { width: number; onClose: () => void }) {
  const { t, sym } = useUi();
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
  ];
  const keyWidth = Math.max(...rows.map(([key]) => [...key].length)) + 2;
  return (
    <Dialog title={t('help.title')} width={width} onCancel={onClose} active={false}>
      {rows.map(([key, action]) => (
        <Box key={key}>
          <Box width={keyWidth} flexShrink={0}>
            <T tone="accent" bold>
              {key}
            </T>
          </Box>
          <Box flexGrow={1}>
            <T>{action}</T>
          </Box>
        </Box>
      ))}
    </Dialog>
  );
}
