// Components (module gallery): the nine base components, live, in three tabs. Tab goes from one control to the
// next; each works with the keys the status bar shows. Handy while building; remove the module before shipping.

import { useState, type ReactNode } from 'react';
import { Button } from '../components/button.tsx';
import { Checkbox } from '../components/checkbox.tsx';
import { ProgressBar } from '../components/progress-bar.tsx';
import { SelectList } from '../components/select-list.tsx';
import { Spinner } from '../components/spinner.tsx';
import { Table, type Column, type Row } from '../components/table.tsx';
import { Tabs } from '../components/tabs.tsx';
import { TextField } from '../components/text-field.tsx';
import type { MessageKey } from '../i18n/index.ts';
import { isKey, isPress, useKeys } from '../keys.ts';
import { usePageControls, useShell, type ControlKind } from '../shell/context.tsx';
import { Focusable } from '../shell/scroll-view.tsx';
import type { ColorName } from '../theme/palette.ts';
import { Rule, T, useUi } from '../ui.tsx';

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

/** A component under its name; the name takes the accent while the component has the focus. */
function Section({ title, index, focused, children }: { title: string; index: number; focused: boolean; children?: ReactNode }) {
  const { theme } = useUi();
  return (
    <Focusable index={index}>
      <T bold look={focused ? theme.accent : undefined}>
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

  useKeys(tab === 2 && isFocused(1), (key) => {
    if (isKey(key, 'left')) setProgress((p) => Math.max(0, Math.round((p - 0.1) * 10) / 10));
    else if (isKey(key, 'right')) setProgress((p) => Math.min(1, Math.round((p + 0.1) * 10) / 10));
  });
  useKeys(tab === 2 && isFocused(2), (key) => {
    if (isPress(key)) setRunning((r) => !r);
  });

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
    <box flexDirection="column" width={textWidth}>
      <T bold>{t('page.components')}</T>
      <T tone="text-muted" width={textWidth}>
        {t('gallery.intro')}
      </T>
      <box flexDirection="column" marginTop={1}>
        <Focusable index={0}>
          {/* @bodyshell-example tabs */}
          <Tabs tabs={[t('gallery.lists'), t('gallery.inputs'), t('gallery.feedback')]} selected={tab} onChange={setTab} focused={isFocused(0)} />
          {/* @bodyshell-example-end */}
          <Rule width={textWidth} />
        </Focusable>
      </box>
      <box flexDirection="column" marginTop={1} rowGap={1}>
        {tab === 0 ? (
          <>
            <Section title={t('gallery.list')} index={1} focused={isFocused(1)}>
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
            <Section title={t('gallery.table')} index={2} focused={isFocused(2)}>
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
            <Section title={t('gallery.field')} index={1} focused={isFocused(1)}>
              {/* @bodyshell-example text-field */}
              <TextField
                value={name}
                onChange={setName}
                onSubmit={(value) => {
                  if (value.trim()) notify(t('gallery.hello', { name: value.trim() }), 'success');
                }}
                placeholder={t('gallery.fieldPlaceholder')}
                focused={isFocused(1)}
                width={Math.min(32, textWidth)}
              />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.checkbox')} index={2} focused={isFocused(2)}>
              {/* @bodyshell-example checkbox */}
              <Checkbox checked={notes} onChange={setNotes} label={t('gallery.checkLabel')} focused={isFocused(2)} />
              {/* @bodyshell-example-end */}
            </Section>
          </>
        ) : null}
        {tab === 2 ? (
          <>
            <Section title={t('gallery.progress')} index={1} focused={isFocused(1)}>
              {/* @bodyshell-example progress-bar */}
              <ProgressBar value={progress} width={Math.min(40, textWidth)} focused={isFocused(1)} />
              {/* @bodyshell-example-end */}
              <T tone="text-muted" width={textWidth}>
                {t('gallery.progressHint', { keys: sym.keyLeftRight })}
              </T>
            </Section>
            <Section title={t('gallery.spinner')} index={2} focused={isFocused(2)}>
              {/* @bodyshell-example spinner */}
              <Spinner active={running} label={running ? `${t('gallery.working')}${sym.ellipsis}` : t('gallery.stopped', { key: t('key.space') })} />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.notification')} index={3} focused={isFocused(3)}>
              {/* @bodyshell-example toast */}
              <Button label={t('gallery.notify')} onPress={() => notify(t('gallery.notified'), 'success')} focused={isFocused(3)} />
              {/* @bodyshell-example-end */}
            </Section>
            <Section title={t('gallery.dialog')} index={4} focused={isFocused(4)}>
              <Button label={`${t('gallery.delete')}${sym.ellipsis}`} onPress={confirmDelete} focused={isFocused(4)} tone="danger" />
            </Section>
          </>
        ) : null}
      </box>
    </box>
  );
}
