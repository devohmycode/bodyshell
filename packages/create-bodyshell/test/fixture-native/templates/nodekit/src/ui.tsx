// What every component draws with: the texts of the current language, given through UiContext.

import { Text } from 'ink';
import { createContext, useContext } from 'react';
import { translator, type Translate } from './i18n/index.js';

export const UiContext = createContext<{ t: Translate }>({ t: translator('en') });

export const useUi = () => useContext(UiContext);

/** The text every screen ends with. */
export function Footer() {
  const { t } = useUi();
  return <Text>{t('base.footer')}</Text>;
}
