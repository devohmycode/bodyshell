import { useKeys, typed, isKey } from '../keys.ts';
import { Fragment, useContext, useState } from 'react';
// @bodyshell:if agents
import { isBusy } from '../agent/events.ts';
import { useAgentSession } from '../agent/session.tsx';
import { AgentCommands } from '../pages/agent.tsx';
// @bodyshell:end

import { PAGES, type PageDef } from '../pages/index.ts';
import { fit, fitStart, widthOf } from '../theme/symbols.ts';
import { Frame, T, useUi } from '../ui.tsx';
import { PageFocusContext, type ControlKind } from './context.tsx';

interface Props {
  width: number;
  large: boolean;
  page: PageDef;
  target: ControlKind;
  cursor: number;
  onClose(): void;
  openPage(index: number): void;
  togglePane(): void;
  toggleTheme(): void;
  toggleLanguage(): void;
  showHelp(): void;
  quit(): void;
}

interface Action {
  scope: string;
  label: string;
  target: string;
  run(): void;
  key?: string;
  reason?: string;
  keywords?: string;
}

const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function ActionList(props: Props) {
  const { t, theme, sym } = useUi();
  const { width, target, page, cursor, onClose, openPage, large } = props;
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const items: Action[] = [];
  const item = t('actions.item');
  const local = t('actions.page');
  const app = t('actions.app');
  const title = t(page.title);
  const focus = useContext(PageFocusContext);
  if (target === 'pane') {
    const name = t(PAGES[cursor]!.title);
    items.push({ scope: item, label: t('actions.open', { name }), target: name, key: t('key.enter'), run: () => openPage(cursor) });
  }
  // @bodyshell:if agents
  const session = useAgentSession();
  const commands = useContext(AgentCommands);
  const [block] = useState(() => commands?.conversation.current?.selected);
  const { conversation, draft, history, resume, simulateFailure } = session;
  const [initial] = useState(conversation);
  if (page.id === 'agent' && target !== 'pane') {
    const stale = initial.pending !== conversation.pending || initial.turns.at(-1)?.id !== conversation.turns.at(-1)?.id;
    const busy = isBusy(conversation);
    const reason = stale ? t('actions.stale') : '';
    if (target === 'composer') {
      const previous = history.at(-1);
      const input = t('hint.composer');
      items.push(
        { scope: item, label: t('actions.send'), key: t('key.enter'), target: input, run: () => session.send(draft),
          reason: reason || (busy ? t('actions.busy') : draft.trim() ? '' : t('actions.blank')) },
        { scope: item, label: t('actions.line'), key: t('key.ctrlJ'), target: input, run: () => commands?.lineBreak.current?.(),
          reason: reason || (busy ? t('actions.busy') : '') },
        { scope: item, label: t('actions.recall'), target: input, run: () => session.setDraft(previous!),
          reason: reason || (busy ? t('actions.busy') : draft ? t('actions.draft') : previous ? '' : t('actions.history')) },
        { scope: item, label: t('actions.browse'), target: input, key: t('key.tab'), run: () => focus.focus(1), reason },
      );
    } else if (target === 'conversation') {
      items.push(
        { scope: item, label: t('actions.fold'), target: t('hint.conversation'), key: t('key.enter'),
          reason: reason || (!block ? t('actions.noBlock') : commands?.conversation.current?.selected !== block ? t('actions.stale') : ''),
          run: () => { if (block && commands?.conversation.current?.selected === block) session.toggle(block); } },
        { scope: item, label: t('actions.latest'), target: t('hint.conversation'), key: t('key.end'),
          run: () => commands?.conversation.current?.latest(), reason },
      );
      items.push({ scope: item, label: t('actions.compose'), target: t('hint.conversation'), key: t('key.tab'), run: () => focus.focus(0), reason });
    } else if (target === 'approval' && initial.pending) {
      const id = initial.pending;
      const tool = initial.turns.at(-1)?.blocks.find(b => b.kind === 'tool' && b.id === id);
      for (const [decision, label, key] of [['once', t('agent.allowOnce'), 'y'], ['always', t('agent.allowAlways'), 'a'], ['deny', t('agent.deny'), 'n']] as const) {
        items.push({ scope: item, label, key, target: tool?.kind === 'tool' ? tool.name : id,
          run: () => session.answer(id, decision), reason });
      }
    }
    items.push({ scope: local, label: t('actions.stop'), target: title, run: session.stop,
      key: target === 'conversation' ? '' : t('key.esc'), reason: reason || (busy ? '' : t('actions.idle')) });
    if (resume) items.push({ scope: local, label: t('actions.resume'), target: title, keywords: t('actions.retry'), run: resume,
      reason: reason || (['stopped', 'error'].includes(conversation.status) ? '' : t('actions.nothing')) });
    if (simulateFailure) items.push({ scope: local, label: t('actions.failure'), target: title, run: simulateFailure,
      reason: reason || (busy ? t('actions.busy') : '') });
  }
  // @bodyshell:end
  if (target === 'pane') items.push({ scope: local, label: t('actions.focus'), target: title, key: t('key.tab'), run: () => focus.focus(0) });
  PAGES.forEach((p, i) => items.push({ scope: app, target: t(p.title), label: t('actions.open', { name: t(p.title) }),
    key: String(i + 1), run: () => openPage(i) }));
  items.push(
    { scope: app, label: t('actions.pane'), target: app, key: t('key.ctrlB'), run: props.togglePane },
    { scope: app, label: t('actions.theme'), target: app, run: props.toggleTheme },
    { scope: app, label: t('actions.language'), target: app, run: props.toggleLanguage },
    { scope: app, label: t('actions.help'), target: app, key: '?', run: props.showHelp },
    { scope: app, label: t('actions.quit'), target: app, key: t('key.ctrlC'), run: props.quit },
  );

  const words = normalize(query).trim().split(/\s+/);
  const hits = items.filter(action => {
    const text = normalize([action.label, action.keywords, action.key].join(' '));
    return words.every(word => text.includes(word));
  });
  const selected = hits[index];
  useKeys(true, (key) => {
    const input = typed(key);
    if (isKey(key, 'escape')) return onClose();
    if (isKey(key, 'return')) {
      if (selected && !selected.reason) {
        onClose();
        selected.run();
      }
      return;
    }
    if (isKey(key, 'up') || isKey(key, 'down')) {
      if (hits.length) setIndex((index + (isKey(key, 'up') ? -1 : 1) + hits.length) % hits.length);
      return;
    }
    if (isKey(key, 'backspace') || isKey(key, 'delete')) setQuery(value => [...value].slice(0, -1).join(''));
    else if (!key.ctrl && !key.meta && input && !isKey(key, 'tab')) setQuery(value => value + input);
    else return;
    setIndex(0);
  });

  const count = large ? 16 : 8;
  const first = Math.max(0, index - count + 1);
  const room = width - 4;
  return (
    <Frame title={t('actions.title')} width={width} tone="accent" background={theme.color.surface}>
      <T>{t('actions.query')} ({hits.length}) &gt; {fitStart(query, room - 20, sym.ellipsis)}</T>
      {hits.slice(first, first + count).map((action, i) => {
        const active = selected === action;
        const suffix = [action.reason && t('actions.disabled'), action.key].filter(Boolean).join('  ');
        const label = fit(action.label, room - widthOf(suffix) - 3, sym.ellipsis);
        return (
          <Fragment key={i}>
            {large && (!i || hits[first + i - 1]?.scope !== action.scope) ? <T tone="accent" bold>{action.scope}</T> : null}
            <T tone={action.reason ? 'text-muted' : 'text'} look={active ? theme.selected : undefined}>
              {active ? sym.pointer : ' '} {label}{' '.repeat(room - 2 - widthOf(label) - widthOf(suffix))}{suffix}
            </T>
          </Fragment>
        );
      })}
      <T tone="text-muted">{selected ? fit([selected.target, selected.reason].filter(Boolean).join(' - '), room, sym.ellipsis) : t('actions.empty')}</T>
    </Frame>
  );
}
