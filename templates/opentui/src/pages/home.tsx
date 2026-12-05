// Home: a welcome, cards about what the template holds, and the first steps.

import { usePageControls, useShell } from '../shell/context.tsx';
import { Frame, T, useUi } from '../ui.tsx';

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
    <box flexDirection="column" width={textWidth}>
      <T bold>{t('home.title')}</T>
      <box marginTop={1}>
        <T width={textWidth}>{t('home.intro')}</T>
      </box>
      <box marginTop={1} flexDirection="row" flexWrap="wrap" columnGap={1} alignItems="flex-start">
        {shown.map((card) => (
          <Frame key={card.title} title={card.title} width={CARD_WIDTH}>
            <T width={CARD_WIDTH - 4}>{card.body}</T>
          </Frame>
        ))}
      </box>
      <box marginTop={1} flexDirection="column">
        <T bold>{t('home.start')}</T>
        {[t('home.step1'), t('home.step2')].map((step, i) => (
          <box key={i} flexDirection="row" paddingLeft={2}>
            <box width={3} flexShrink={0}>
              <T wrap="none">{`${i + 1}.`}</T>
            </box>
            <T width={textWidth - 5}>{step}</T>
          </box>
        ))}
      </box>
    </box>
  );
}
