// Home: a welcome, cards about what the template holds, and the first steps.

import { Box } from 'ink';
import { usePageControls, useShell } from '../shell/context.js';
import { Frame, T, useUi } from '../ui.js';

const CARD_WIDTH = 27;

export function HomePage() {
  const { t } = useUi();
  const { textWidth } = useShell();
  usePageControls([]);
  const cards = [
    { title: t('home.shellTitle'), body: t('home.shellBody') },
    { title: t('home.themeTitle'), body: t('home.themeBody') },
    { title: t('home.settingsTitle'), body: t('home.settingsBody') },
  ];
  // As many cards as one row holds, two at least.
  const perRow = Math.floor((textWidth + 1) / (CARD_WIDTH + 1));
  const shown = cards.slice(0, Math.max(2, Math.min(cards.length, perRow)));
  return (
    <Box flexDirection="column" width={textWidth}>
      <T bold>{t('home.title')}</T>
      <Box marginTop={1}>
        <T>{t('home.intro')}</T>
      </Box>
      <Box marginTop={1} flexWrap="wrap" columnGap={1} alignItems="flex-start">
        {shown.map((card) => (
          <Frame key={card.title} title={card.title} width={CARD_WIDTH}>
            <T>{card.body}</T>
          </Frame>
        ))}
      </Box>
      <Box marginTop={1} flexDirection="column">
        <T bold>{t('home.start')}</T>
        {[t('home.step1'), t('home.step2')].map((step, i) => (
          <Box key={i} paddingLeft={2}>
            <Box width={3} flexShrink={0}>
              <T>{`${i + 1}.`}</T>
            </Box>
            <T>{step}</T>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
