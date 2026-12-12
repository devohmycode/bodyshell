// Appearance: theme, language, symbols, the colour depth (shown), the settings file and "Restore the defaults".
// Every change applies at once and is written to settings.toml. ↑↓ move between the settings, ← → change them.

import { Button } from '../components/button.tsx';
import { Choice, type Option } from '../components/choice.tsx';
import { Select } from '../components/select.tsx';
import { DEPTH_NAME, LANGUAGE_NAME } from '../i18n/names.ts';
import { isDown, isUp, useKeys } from '../keys.ts';
import type { LanguageSetting, SymbolSetting, ThemeSetting } from '../settings.ts';
import { usePageControls, useShell, type ControlKind } from '../shell/context.tsx';
import { Focusable } from '../shell/scroll-view.tsx';
import { fitStart } from '../theme/symbols.ts';
import { Rule, T, useUi } from '../ui.tsx';
import { homeRelative, LabelRow } from './layout.tsx';

const CONTROLS: readonly ControlKind[] = ['choice', 'choice', 'choice', 'button'];

export function AppearancePage() {
  const { t, sym } = useUi();
  const { settings, update, env, settingsPath, notify, textWidth } = useShell();
  const { index, isFocused, focus } = usePageControls(CONTROLS);
  useKeys(index >= 0, (key) => {
    if (isUp(key)) focus(Math.max(0, index - 1));
    else if (isDown(key)) focus(Math.min(CONTROLS.length - 1, index + 1));
  });

  const labelWidth = Math.max(12, Math.min(29, textWidth - 36));
  const valueWidth = Math.max(8, textWidth - labelWidth);
  const themes: Option<ThemeSetting>[] = [
    { value: 'system', label: t('choice.system') },
    { value: 'dark', label: t('choice.dark') },
    { value: 'light', label: t('choice.light') },
  ];
  const languages: Option<LanguageSetting>[] = [
    { value: 'system', label: t('choice.system') },
    { value: 'en', label: t(LANGUAGE_NAME.en) },
    { value: 'fr', label: t(LANGUAGE_NAME.fr) },
  ];
  const symbols: Option<SymbolSetting>[] = [
    { value: 'unicode', label: t('choice.unicode') },
    { value: 'ascii', label: t('choice.ascii') },
  ];
  const forced = env.asciiForced || !env.unicode;
  const depth = t(DEPTH_NAME[env.depth]);
  const colours = env.depthSource === 'default' ? t('appearance.depthDefault', { depth }) : t('appearance.depthFrom', { depth, source: env.depthSource });
  const restore = () => {
    update({ theme: 'system', symbols: 'unicode' });
    notify(t('appearance.restored'), 'success');
  };

  return (
    <box flexDirection="column" width={textWidth}>
      <T bold>{t('page.appearance')}</T>
      <box flexDirection="column" marginTop={1} rowGap={1}>
        <Focusable index={0}>
          <LabelRow label={t('appearance.theme')} labelWidth={labelWidth} width={textWidth} focused={isFocused(0)} hint={t('appearance.themeHint')}>
            {/* @bodyshell-example radio-group */}
            <Choice options={themes} value={settings.theme} onChange={(theme) => update({ theme })} focused={isFocused(0)} />
            {/* @bodyshell-example-end */}
          </LabelRow>
        </Focusable>
        <Focusable index={1}>
          <LabelRow label={t('appearance.language')} labelWidth={labelWidth} width={textWidth} focused={isFocused(1)} hint={t('appearance.languageHint')}>
            {/* @bodyshell-example select */}
            <Select
              options={languages}
              value={settings.language}
              onChange={(language) => update({ language })}
              focused={isFocused(1)}
              width={Math.max(8, Math.min(20, valueWidth - 6))}
            />
            {/* @bodyshell-example-end */}
          </LabelRow>
        </Focusable>
        <Focusable index={2}>
          <LabelRow
            label={t('appearance.symbols')}
            labelWidth={labelWidth}
            width={textWidth}
            focused={isFocused(2)}
            hint={forced ? t('appearance.symbolsForced') : t('appearance.symbolsHint')}
            hintTone={forced ? 'warning' : 'text-muted'}
          >
            <Choice options={symbols} value={settings.symbols} onChange={(value) => update({ symbols: value })} focused={isFocused(2)} />
          </LabelRow>
        </Focusable>
        <LabelRow label={t('appearance.colors')} labelWidth={labelWidth} width={textWidth} hint={t('appearance.colorsHint')}>
          <T width={valueWidth}>{colours}</T>
        </LabelRow>
        <box flexDirection="column">
          <Rule width={textWidth} />
          <LabelRow label={t('settings.file')} labelWidth={labelWidth} width={textWidth} hint={t('appearance.fileHint')}>
            <T wrap="none">{fitStart(homeRelative(settingsPath), valueWidth, sym.ellipsis)}</T>
          </LabelRow>
        </box>
        <Focusable index={3}>
          {/* @bodyshell-example button */}
          <Button label={t('appearance.restore')} onPress={restore} focused={isFocused(3)} />
          {/* @bodyshell-example-end */}
        </Focusable>
      </box>
    </box>
  );
}
