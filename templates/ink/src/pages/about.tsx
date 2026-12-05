// About: the app's name and version, what it runs on, its settings file and its licences.

import { Box } from 'ink';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { version as reactVersion } from 'react';
import { APP_NAME, APP_VERSION } from '../app-info.js';
import { usePageControls, useShell } from '../shell/context.js';
import { fitStart } from '../theme/symbols.js';
import { T, useUi } from '../ui.js';
import { homeRelative, LabelRow } from './layout.js';

/** Ink's version, read from its package.json beside its entry; "?" when it cannot be found. */
function inkVersion(): string {
  try {
    const entry = createRequire(import.meta.url).resolve('ink');
    const manifest = JSON.parse(readFileSync(join(dirname(entry), '..', 'package.json'), 'utf8')) as { version?: string };
    return manifest.version ?? '?';
  } catch {
    return '?';
  }
}

const INK_VERSION = inkVersion();

export function AboutPage() {
  const { t, sym, theme } = useUi();
  const { settingsPath, textWidth } = useShell();
  usePageControls([]);
  const labelWidth = Math.max(12, Math.min(20, Math.floor(textWidth / 3)));
  const valueWidth = Math.max(8, textWidth - labelWidth);
  const runtime = [`Node.js ${process.versions.node}`, `Ink ${INK_VERSION}`, `React ${reactVersion}`].join(` ${sym.dot} `);
  return (
    <Box flexDirection="column" width={textWidth}>
      <T bold>{t('page.about')}</T>
      <Box flexDirection="column" marginTop={1}>
        <T look={{ ...theme.accent, bold: true }}>{APP_NAME}</T>
        <T tone="text-muted">{t('about.tagline')}</T>
      </Box>
      <Box flexDirection="column" marginTop={1}>
        <LabelRow label={t('about.version')} labelWidth={labelWidth}>
          <T>{APP_VERSION}</T>
        </LabelRow>
        <LabelRow label={t('about.runtime')} labelWidth={labelWidth}>
          <T>{runtime}</T>
        </LabelRow>
        <LabelRow label={t('settings.file')} labelWidth={labelWidth}>
          <T>{fitStart(homeRelative(settingsPath), valueWidth, sym.ellipsis)}</T>
        </LabelRow>
        <LabelRow label={t('about.licence')} labelWidth={labelWidth}>
          <T>{t('about.licenceText')}</T>
        </LabelRow>
        <LabelRow label={t('about.template')} labelWidth={labelWidth}>
          <T>{t('about.templateText')}</T>
        </LabelRow>
      </Box>
    </Box>
  );
}
