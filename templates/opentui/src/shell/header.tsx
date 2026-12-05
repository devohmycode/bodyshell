// The header: the app's mark and name, the page on screen, and on the right what matters at a glance.

import { APP_MARK, APP_NAME } from '../app-info.ts';
import { fit, fitStart, widthOf } from '../theme/symbols.ts';
import { T, useUi } from '../ui.tsx';

/** The fewest columns worth showing of the right side, and the gap that parts it from the page's name. */
const LEAST_STATE = 4;
const GAP = 2;

export function Header({ columns, page, status }: { columns: number; page: string; status: readonly string[] }) {
  const { theme, sym } = useUi();
  const room = Math.max(0, columns - 2);
  const lead = `${APP_MARK} ${APP_NAME}`;
  const between = `  ${sym.separator}  `;
  // The page's name keeps its room first; the right side is cut at its start, or left out, when the two do not fit.
  const shownPage = fit(page, Math.max(0, room - widthOf(lead) - widthOf(between)), sym.ellipsis);
  const left = widthOf(lead) + (shownPage ? widthOf(between) + widthOf(shownPage) : 0);
  const rest = room - left - GAP;
  const state = rest >= LEAST_STATE ? fitStart(status.join(` ${sym.dot} `), rest, sym.ellipsis) : '';
  return (
    <box flexDirection="row" width={columns} height={1} paddingX={1} justifyContent="space-between" flexShrink={0}>
      <T wrap="none">
        <T look={theme.accent} bold>
          {APP_MARK}
        </T>
        <T bold>{` ${APP_NAME}`}</T>
        {shownPage ? <T tone="text-muted">{between}</T> : null}
        {shownPage}
      </T>
      <T tone="text-muted" wrap="none">
        {state}
      </T>
    </box>
  );
}
