// Plan: the agent's task list with a count of what is done (Plan 1/3), each task with the mark of its state.

import { T, useUi } from '../../ui.tsx';
import type { Task } from '../events.ts';
import { agentMarks, STATE_TONE } from '../marks.ts';

export interface PlanProps {
  tasks: readonly Task[];
  width: number;
}

export function Plan({ tasks, width }: PlanProps) {
  const { sym, t } = useUi();
  const marks = agentMarks(sym.ascii);
  const done = tasks.filter((task) => task.state === 'done').length;
  return (
    <box flexDirection="column" width={width}>
      <T wrap="none">{t('agent.plan', { done, total: tasks.length })}</T>
      {tasks.map((task, i) => (
        <box key={i} flexDirection="row" paddingLeft={2}>
          <box width={2} flexShrink={0}>
            <T tone={STATE_TONE[task.state]} wrap="none">
              {marks.state[task.state]}
            </T>
          </box>
          <T tone={task.state === 'cancelled' ? 'text-muted' : 'text'} width={Math.max(1, width - 4)}>
            {task.title}
          </T>
        </box>
      ))}
    </box>
  );
}
