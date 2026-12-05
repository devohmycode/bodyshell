// Plan: the agent's task list with a count of what is done (Plan 1/3), each task with the mark of its state.

import { Box } from 'ink';
import { T, useUi } from '../../ui.js';
import type { Task } from '../events.js';
import { agentMarks, STATE_TONE } from '../marks.js';

export interface PlanProps {
  tasks: readonly Task[];
  width: number;
}

export function Plan({ tasks, width }: PlanProps) {
  const { sym, t } = useUi();
  const marks = agentMarks(sym.ascii);
  const done = tasks.filter((task) => task.state === 'done').length;
  return (
    <Box flexDirection="column" width={width}>
      <T>{t('agent.plan', { done, total: tasks.length })}</T>
      {tasks.map((task, i) => (
        <Box key={i} paddingLeft={2}>
          <Box width={2} flexShrink={0}>
            <T tone={STATE_TONE[task.state]}>{marks.state[task.state]}</T>
          </Box>
          <T tone={task.state === 'cancelled' ? 'text-muted' : 'text'}>{task.title}</T>
        </Box>
      ))}
    </Box>
  );
}
