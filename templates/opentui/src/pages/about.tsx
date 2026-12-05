// About: the app's name and version, what it runs on, its settings file and its licences.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { version as reactVersion } from 'react';
import { APP_NAME, APP_VERSION } from '../app-info.ts';
import { usePageControls, useShell } from '../shell/context.tsx';
import { fitStart, widthOf } from '../theme/symbols.ts';
import { T, useUi } from '../ui.tsx';
import { homeRelative, LabelRow } from './layout.tsx';

/**
 * OpenTUI's version, read from the package.json beside its entry; "" when it cannot be found (in a single
 * executable made by `bun build --compile`, which holds no package.json).
 */
function openTuiVersion(): string {
  try {
    const entry = Bun.resolveSync('@opentui/core', import.meta.dir);
    const manifest = JSON.parse(readFileSync(join(dirname(entry), 'package.json'), 'utf8')) as { version?: string };
    return manifest.version ?? '';
  } catch {
    return '';
  }
}

const OPENTUI_VERSION = openTuiVersion();

export function AboutPage() {
  const { t, sym, theme } = useUi();
  const { settingsPath, textWidth } = useShell();
  usePageControls([]);
  const labels = { version: t('about.version'), runtime: t('about.runtime'), file: t('settings.file'), licence: t('about.licence'), template: t('about.template') };
  // The labels' column holds the longest of them, up to half the width.
  const labelWidth = Math.min(Math.floor(textWidth / 2), Math.max(...Object.values(labels).map(widthOf)) + 2);
  const valueWidth = Math.max(8, textWidth - labelWidth);
  const runtime = [`Bun ${Bun.version}`, `OpenTUI ${OPENTUI_VERSION}`.trim(), `React ${reactVersion}`];
  return (
    <box flexDirection="column" width={textWidth}>
      <T bold>{t('page.about')}</T>
      <box flexDirection="column" marginTop={1}>
        <T look={theme.accent} bold>
          {APP_NAME}
        </T>
        <T tone="text-muted" width={textWidth}>
          {t('about.tagline')}
        </T>
      </box>
      <box flexDirection="column" marginTop={1}>
        <LabelRow label={labels.version} labelWidth={labelWidth} width={textWidth}>
          <T>{APP_VERSION}</T>
        </LabelRow>
        <LabelRow label={labels.runtime} labelWidth={labelWidth} width={textWidth}>
          {/* One text per part, so that a line ends between two parts and never inside a version. */}
          <box flexDirection="row" flexWrap="wrap" columnGap={1}>
            {runtime.map((part, i) => (
              <T key={part} wrap="none">
                {i < runtime.length - 1 ? `${part} ${sym.dot}` : part}
              </T>
            ))}
          </box>
        </LabelRow>
        <LabelRow label={labels.file} labelWidth={labelWidth} width={textWidth}>
          <T wrap="none">{fitStart(homeRelative(settingsPath), valueWidth, sym.ellipsis)}</T>
        </LabelRow>
        <LabelRow label={labels.licence} labelWidth={labelWidth} width={textWidth}>
          <T width={valueWidth}>{t('about.licenceText')}</T>
        </LabelRow>
        <LabelRow label={labels.template} labelWidth={labelWidth} width={textWidth}>
          <T width={valueWidth}>{t('about.templateText')}</T>
        </LabelRow>
      </box>
    </box>
  );
}
