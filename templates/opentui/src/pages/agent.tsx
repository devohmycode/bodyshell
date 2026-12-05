// Agent: a conversation with an AI agent and what it does. The conversation takes the room on top and follows the
// latest line; the composer is pinned to the bottom, under a rule, with the status line. The composer has the focus
// when the page opens, an approval takes it while it waits, and Tab goes between the composer and the conversation.
// The events come from the demo (agent/demo.ts) until an app plugs in its own agent (agent/source.ts).

import { useEffect, useRef } from 'react';
import { Composer, composerRows } from '../agent/components/composer.tsx';
import { Conversation } from '../agent/components/conversation.tsx';
import { StatusLine } from '../agent/components/status-line.tsx';
import { isBusy } from '../agent/events.ts';
import { useAgentSession } from '../agent/session.tsx';
import { isKey, useKeys } from '../keys.ts';
import { usePageControls, useShell, type KeyRules } from '../shell/context.tsx';
import { Focusable } from '../shell/scroll-view.tsx';
import { Rule, useUi } from '../ui.tsx';

export function AgentPage() {
  const { t, sym } = useUi();
  const { textWidth, textHeight } = useShell();
  const session = useAgentSession();
  const c = session.conversation;
  const busy = isBusy(c);
  const pending = c.pending !== null;

  // The keys of each part, which the shell follows and shows in the status bar.
  const rules: Record<string, KeyRules> = {
    composer: busy
      ? {
          help: true,
          quit: false,
          pages: false,
          esc: true,
          hints: [
            [t('key.esc'), t('hint.stop')],
            [t('key.tab'), t('hint.conversation')],
            [t('key.pages'), t('hint.scroll')],
            [t('key.ctrlB'), t('hint.pane')],
            ['?', t('hint.help')],
          ],
        }
      : {
          help: false,
          quit: false,
          pages: false,
          hints: [
            [t('key.enter'), t('hint.send')],
            [t('key.ctrlJ'), t('hint.newLine')],
            [t('key.tab'), t('hint.conversation')],
            [t('key.esc'), t('hint.back')],
            [t('key.ctrlC'), t('hint.quit')],
          ],
        },
    conversation: {
      hints: [
        [sym.keyUpDown, t('hint.move')],
        [t('key.enter'), t('hint.fold')],
        [t('key.pages'), t('hint.scroll')],
        [t('key.end'), t('hint.latest')],
        [t('key.tab'), t('hint.composer')],
        ['?', t('hint.help')],
        ['q', t('hint.quit')],
      ],
    },
    approval: {
      help: true,
      quit: false,
      pages: false,
      esc: true,
      hints: [
        [sym.keyLeftRight, t('hint.choose')],
        [t('key.enter'), t('hint.answer')],
        ['y', t('hint.once')],
        ['a', t('hint.always')],
        ['n', t('hint.deny')],
        ['?', t('hint.help')],
      ],
    },
  };
  const { isFocused, focus } = usePageControls(pending ? ['composer', 'conversation', 'approval'] : ['composer', 'conversation'], {
    tabWithinPage: true,
    rules,
  });

  // The composer has the focus when the page opens; an approval takes it, and gives it back once answered.
  const focusRef = useRef(focus);
  focusRef.current = focus;
  useEffect(() => focusRef.current(pending ? 2 : 0), [pending]);

  // Esc stops the answer in progress, from the composer or the approval.
  useKeys(busy && (isFocused(0) || isFocused(2)), (key) => {
    if (!isKey(key, 'escape')) return;
    key.preventDefault();
    session.stop();
  });

  // A click on the conversation or on the composer gives it the focus.
  const rows = busy ? 1 : composerRows(session.draft, textWidth);
  return (
    <box flexDirection="column" width={textWidth} height={textHeight}>
      <Focusable index={1}>
        <Conversation
          conversation={c}
          width={textWidth}
          height={Math.max(1, textHeight - rows - 2)}
          now={session.now}
          open={session.open}
          onToggle={session.toggle}
          focused={isFocused(1)}
          scrolling={isFocused(0) || isFocused(1)}
          approvalFocused={isFocused(2)}
          onAnswer={session.answer}
        />
      </Focusable>
      <Rule width={textWidth} />
      <Focusable index={0}>
        <Composer
          value={session.draft}
          onChange={session.setDraft}
          onSubmit={session.send}
          recall={session.history.at(-1)}
          placeholder={t('agent.placeholder')}
          notice={c.status === 'approval' ? t('agent.waiting', { ellipsis: sym.ellipsis }) : undefined}
          busy={busy}
          focused={isFocused(0)}
          width={textWidth}
        />
      </Focusable>
      <box paddingLeft={2} height={1}>
        <StatusLine model={session.model} usage={c.usage} status={c.status} />
      </box>
    </box>
  );
}
