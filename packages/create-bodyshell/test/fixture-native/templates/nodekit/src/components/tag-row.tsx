// A row of tags that can be removed.

import { Box, Text } from 'ink';
import { useUi } from '../ui.js';
import { Badge } from './badge.js';

export function TagRow({ tags }: { tags: readonly string[] }) {
  const { t } = useUi();
  return (
    <Box>
      {tags.length ? tags.map((tag) => <Text key={tag}>{`${tag} (${t('tag.remove')})`}</Text>) : <Text>{t('tag.empty')}</Text>}
      <Badge count={tags.length} />
    </Box>
  );
}
