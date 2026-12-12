// Components (module gallery): the nine base components, live, in three tabs. Tab goes from one control to the
// next; each works with the keys the status bar shows. Handy while building; remove the module before shipping.

import { Box, useInput } from 'ink';
import { useState, type ReactNode } from 'react';
import { Button } from '../components/button.js';
import { Checkbox } from '../components/checkbox.js';
import { ProgressBar } from '../components/progress-bar.js';
import { SelectList } from '../components/select-list.js';
import { Spinner } from '../components/spinner.js';
import { Table, type Column, type Row } from '../components/table.js';
import { Tabs } from '../components/tabs.js';
import { TextField } from '../components/text-field.js';
import type { MessageKey } from '../i18n/index.js';
import { usePageControls, useShell, type ControlKind } from '../shell/context.js';
import { Focusable } from '../shell/scroll-view.js';
import type { ColorName } from '../theme/palette.js';
import { T, useUi } from '../ui.js';

/** The controls of each tab, in focus order; the tabs themselves come first. */
const CONTROLS: readonly (readonly ControlKind[])[] = [
  ['tabs', 'list', 'table'],
  ['tabs', 'text', 'checkbox'],
  ['tabs', 'slider', 'toggle', 'button', 'button'],
];

const ITEMS: readonly MessageKey[] = ['gallery.inbox', 'gallery.today', 'gallery.upcoming', 'gallery.someday', 'gallery.archive'];

type Status = 'synced' | 'pending' | 'failed';
const STATUS: Readonly<Record<Status, { label: MessageKey; tone: ColorName }>> = {
  synced: { label: 'gallery.synced', tone: 'success' },
  pending: { label: 'gallery.pending', tone: 'warning' },
  failed: { label: 'gallery.failed', tone: 'danger' },
};
const FILES: readonly { name: string; kb: number; status: Status }[] = [
  { name: 'report.pdf', kb: 120, status: 'synced' },
  { name: 'notes.md', kb: 4, status: 'pending' },
  { name: 'photo.png', kb: 2048, status: 'synced' },
  { name: 'budget.ods', kb: 36, status: 'failed' },
];

function Section({ title, focused, children }: { title: string; focused: boolean; children?: ReactNode }) {
  const { theme } = useUi();
  return (
    <Focusable focused={focused}>
      <T bold look={focused ? { ...theme.accent, bold: true } : undefined}>
        {title}
      </T>
      {children}
    </Focusable>
  );
}

export function ComponentsPage() {
  const { t, sym } = useUi();
  const { notify, openDialog, textWidth, language } = useShell();
  const [tab, setTab] = useState(0);
  const { isFocused } = usePageControls(CONTROLS[tab] ?? []);

  const [item, setItem] = useState(0);
  const [row, setRow] = useState(0);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState(true);
  const [progress, setProgress] = useState(0.6);
  const [running, setRunning] = useState(true);

  const sliderFocused = tab === 2 && isFocused(1);
  const toggleFocused = tab === 2 && isFocused(2);
  useInput(
    (_input, key) => {
      if (key.leftArrow) setProgress((p) => Math.max(0, Math.round((p - 0.1) * 10) / 10));
      else if (key.rightArrow) setProgress((p) => Math.min(1, Math.round((p + 0.1) * 10) / 10));
    },
    { isActive: sliderFocused },
  );
  useInput(
    (input, key) => {
      if (input === ' ' || key.return) setRunning((r) => !r);
    },
    { isActive: toggleFocused },
  );

  const numbers = new Intl.NumberFormat(language);
  const columns: Column[] = [
    { title: t('gallery.name'), width: 12 },
    { title: t('gallery.size'), width: 9, align: 'right' },
    { title: t('gallery.status'), width: 12 },
  ];
  const rows: Row[] = FILES.map((f) => ({
    cells: [f.name, t('gallery.kilobytes', { n: numbers.format(f.kb) }), t(STATUS[f.status].label)],
    tones: [undefined, 'text-muted', STATUS[f.status].tone],
  }));
  // @bodyshell-example dialog
  const confirmDelete = () =>
    openDialog({
      title: t('gallery.deleteTitle'),
      message: t('gallery.deleteBody'),
      actions: [t('gallery.cancel'), t('gallery.deleteConfirm')],
      initial: 0,
      danger: 1,
      onClose: (choice) => notify(choice === 1 ? t('gallery.deleted') : t('gallery.kept'), choice === 1 ? 'danger' : 'accent'),
    });
  // @bodyshell-example-end

  return (
    <Box flexDirection="column" width={textWidth}>
      <T bold>{t('page.components')}</T>
      <T tone="text-muted">{t('gallery.intro')}</T>
      <Box flexDirection="column" marginTop={1}>
        <Focusable focused={isFocused(0)}>
          {/* @bodyshell-example tabs */}
          <Tabs tabs={[t('gallery.lists'), t('gallery.inputs'), t('gallery.feedback')]} selected={tab} onChange={setTab} focused={isFocused(0)} />
          {/* @bodyshell-example-end */}
          <T tone="border">{sym.box.horizontal.repeat(textWidth)}</T>
        </Focusable>
      </Box>
      <Box flexDirection="column" marginTop={1} rowGap={1}>
        {tab === 0 ? (
          <>
            <Section title={t('gallery.list')} focused={isFocused(1)}>
              {/* @bodyshell-example list */}
              <SelectList
                items={ITEMS.map((key) => t(key))}
                selected={item}
                onChange={setItem}
                onSubmit={(i) => notify(t('gallery.opened', { item: t(ITEMS[i] ?? 'gallery.inbox') }))}
                focused={isFocused(1)}
                width={Math.min(30, textWidth)}
              />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.table')} focused={isFocused(2)}>
              {/* @bodyshell-example table */}
              <Table
                columns={columns}
                rows={rows}
                selected={row}
                onChange={setRow}
                onSubmit={(i) => notify(t('gallery.opened', { item: FILES[i]?.name ?? '' }))}
                focused={isFocused(2)}
              />
              {/* @bodyshell-example-end */}
            </Section>
          </>
        ) : null}
        {tab === 1 ? (
          <>
            <Section title={t('gallery.field')} focused={isFocused(1)}>
              {/* @bodyshell-example text-field */}
              <TextField
                value={name}
                onChange={setName}
                onSubmit={(value) => value.trim() && notify(t('gallery.hello', { name: value.trim() }), 'success')}
                placeholder={t('gallery.fieldPlaceholder')}
                focused={isFocused(1)}
                width={Math.min(32, textWidth)}
              />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.checkbox')} focused={isFocused(2)}>
              {/* @bodyshell-example checkbox */}
              <Checkbox checked={notes} onChange={setNotes} label={t('gallery.checkLabel')} focused={isFocused(2)} />
              {/* @bodyshell-example-end */}
            </Section>
          </>
        ) : null}
        {tab === 2 ? (
          <>
            <Section title={t('gallery.progress')} focused={isFocused(1)}>
              {/* @bodyshell-example progress-bar */}
              <ProgressBar value={progress} width={Math.min(40, textWidth)} focused={isFocused(1)} />
              {/* @bodyshell-example-end */}
              <T tone="text-muted">{t('gallery.progressHint', { keys: sym.keyLeftRight })}</T>
            </Section>
            <Section title={t('gallery.spinner')} focused={isFocused(2)}>
              {/* @bodyshell-example spinner */}
              <Spinner active={running} label={running ? `${t('gallery.working')}${sym.ellipsis}` : t('gallery.stopped', { key: t('key.space') })} />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.notification')} focused={isFocused(3)}>
              {/* @bodyshell-example toast */}
              <Button label={t('gallery.notify')} onPress={() => notify(t('gallery.notified'), 'success')} focused={isFocused(3)} />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.dialog')} focused={isFocused(4)}>
              <Button label={`${t('gallery.delete')}${sym.ellipsis}`} onPress={confirmDelete} focused={isFocused(4)} tone="danger" />
            </Section>
          </>
        ) : null}
      </Box>
    </Box>
  );
}
