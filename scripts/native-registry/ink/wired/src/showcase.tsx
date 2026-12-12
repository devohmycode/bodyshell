// A screen of every component of the registry, for the tests: the base components, each with a state of its own, and
// the agent components around a session that the demo plays. `focus` names the control that takes the keys.

import { Box } from 'ink';
import { useState } from 'react';
import { Composer } from './agent/components/composer.js';
import { Conversation } from './agent/components/conversation.js';
import { StatusLine } from './agent/components/status-line.js';
import { createDemoSource } from './agent/demo.js';
import { isBusy } from './agent/events.js';
import { AgentSession, useAgentSession } from './agent/session.js';
import { Button } from './components/button.js';
import { Checkbox } from './components/checkbox.js';
import { Choice, type Option } from './components/choice.js';
import { Dialog } from './components/dialog.js';
import { ProgressBar } from './components/progress-bar.js';
import { SelectList } from './components/select-list.js';
import { Select } from './components/select.js';
import { Spinner } from './components/spinner.js';
import { Table, type Column, type Row } from './components/table.js';
import { Tabs } from './components/tabs.js';
import { TextField } from './components/text-field.js';
import { Toast, useToast } from './components/toast.js';
import { Rule, T } from './ui.js';

export type Control =
  | 'tabs'
  | 'list'
  | 'table'
  | 'field'
  | 'checkbox'
  | 'radio'
  | 'select'
  | 'button'
  | 'dialog'
  | 'composer'
  | 'conversation'
  | 'approval';

type Size = 'small' | 'medium' | 'large';
type Fruit = 'apple' | 'pear';

const ITEMS = ['Inbox', 'Today', 'Upcoming'];
const COLUMNS: Column[] = [
  { title: 'Name', width: 10 },
  { title: 'Size', width: 6, align: 'right' },
];
const ROWS: Row[] = [{ cells: ['notes.md', '2 KB'] }, { cells: ['todo.md', '11 KB'], tones: [undefined, 'warning'] }];
const SIZES: Option<Size>[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];
const FRUITS: Option<Fruit>[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
];

function Base({ focus, width }: { focus: Control | undefined; width: number }) {
  const [tab, setTab] = useState(0);
  const [item, setItem] = useState(0);
  const [row, setRow] = useState(0);
  const [name, setName] = useState('');
  const [ticked, setTicked] = useState(false);
  const [size, setSize] = useState<Size>('small');
  const [fruit, setFruit] = useState<Fruit>('apple');
  const [answer, setAnswer] = useState('open');
  const { toast, notify } = useToast(60_000);
  return (
    <Box flexDirection="column" width={width}>
      <Tabs tabs={['Lists', 'Inputs']} selected={tab} onChange={setTab} focused={focus === 'tabs'} />
      <T>{`tab ${tab}`}</T>
      <SelectList items={ITEMS} selected={item} onChange={setItem} onSubmit={(i) => notify(`Opened ${ITEMS[i] ?? ''}`, 'success')} focused={focus === 'list'} width={20} />
      <Table columns={COLUMNS} rows={ROWS} selected={row} onChange={setRow} focused={focus === 'table'} />
      <TextField value={name} onChange={setName} placeholder="Type your name" focused={focus === 'field'} width={24} />
      <Checkbox checked={ticked} onChange={setTicked} label="Send me the notes" focused={focus === 'checkbox'} />
      <Choice options={SIZES} value={size} onChange={setSize} focused={focus === 'radio'} />
      <Select options={FRUITS} value={fruit} onChange={setFruit} focused={focus === 'select'} width={12} />
      <ProgressBar value={0.6} width={30} />
      <Spinner label="Working" />
      <Spinner label="Stopped" active={false} />
      <Button label="Save" onPress={() => notify('Saved.')} focused={focus === 'button'} />
      {toast ? <Toast message={toast.message} tone={toast.tone} maxWidth={40} /> : null}
      <Dialog title="Delete the draft?" width={40} actions={['Cancel', 'Delete']} danger={1} onChoose={(i) => setAnswer(`chose ${i}`)} onCancel={() => setAnswer('cancelled')} active={focus === 'dialog'}>
        <T>{`The dialog is ${answer}.`}</T>
      </Dialog>
    </Box>
  );
}

function Agent({ focus, width }: { focus: Control | undefined; width: number }) {
  const session = useAgentSession();
  const c = session.conversation;
  return (
    <Box flexDirection="column" width={width}>
      <Conversation
        conversation={c}
        width={width}
        height={60}
        now={session.now}
        open={session.open}
        onToggle={session.toggle}
        focused={focus === 'conversation'}
        approvalFocused={focus === 'approval'}
        onAnswer={session.answer}
      />
      <Rule width={width} />
      <Composer
        value={session.draft}
        onChange={session.setDraft}
        onSubmit={session.send}
        recall={session.history.at(-1)}
        placeholder="Write a message"
        busy={isBusy(c)}
        focused={focus === 'composer'}
        width={width}
      />
      <StatusLine model={session.model} usage={c.usage} status={c.status} />
    </Box>
  );
}

export function Showcase({ focus, width = 76 }: { focus?: Control; width?: number }) {
  return (
    <Box flexDirection="column" width={width}>
      <Base focus={focus} width={width} />
      <AgentSession source={createDemoSource}>
        <Agent focus={focus} width={width} />
      </AgentSession>
    </Box>
  );
}
