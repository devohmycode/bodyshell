// Status line: the model's name, the context used over its limit with a percentage, and what the agent is doing.
// The meter turns to the warning colour from 80 % and to danger from 95 %.

import type { MessageKey } from '../../i18n/index.ts';
import type { ColorName } from '../../theme/palette.ts';
import { T, useUi } from '../../ui.tsx';
import type { AgentStatus } from '../events.ts';
import { formatTokens } from '../lines.ts';

export interface StatusLineProps {
  model: string;
  usage: { used: number; limit: number } | null;
  status: AgentStatus;
}

export const STATUS_NAME: Readonly<Record<AgentStatus, MessageKey>> = {
  ready: 'agent.ready',
  thinking: 'agent.thinkingState',
  writing: 'agent.writing',
  tool: 'agent.runningTool',
  approval: 'agent.waitingApproval',
  stopped: 'agent.stopped',
  error: 'agent.error',
};

export function StatusLine({ model, usage, status }: StatusLineProps) {
  const { sym, t, language } = useUi();
  const percent = usage && usage.limit > 0 ? Math.round((usage.used / usage.limit) * 100) : 0;
  const meterTone: ColorName = percent >= 95 ? 'danger' : percent >= 80 ? 'warning' : 'text-muted';
  const dot = ` ${sym.dot} `;
  return (
    <T tone="text-muted" wrap="none">
      {model}
      {usage ? (
        <>
          {dot}
          <T tone={meterTone}>{t('agent.context', { used: formatTokens(language, usage.used), limit: formatTokens(language, usage.limit), percent })}</T>
        </>
      ) : null}
      {dot}
      <T tone={status === 'error' ? 'danger' : 'text-muted'}>{t(STATUS_NAME[status], { ellipsis: sym.ellipsis })}</T>
    </T>
  );
}
