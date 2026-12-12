// A small count beside a mark.

import figures from 'figures';
import { Text } from 'ink';
import { readFileSync } from 'node:fs';
import { useUi } from '../ui.js';

export const exists = (path: string) => readFileSync(path).length > 0;

export function Badge({ count }: { count: number }) {
  const { t } = useUi();
  return <Text>{`${figures.bullet} ${t('badge.count').replace('{count}', String(count))}`}</Text>;
}
