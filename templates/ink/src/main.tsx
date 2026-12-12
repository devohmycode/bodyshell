// Starts the app: reads the environment and the settings, takes the terminal's alternate screen, and gives the
// terminal back as it was when the app ends, on Ctrl+C or after a crash.

import { render, type Instance } from 'ink';
import { APP_NAME } from './app-info.js';
import { translator } from './i18n/index.js';
import { resolveLanguage } from './i18n/names.js';
import { configDir, loadSettings, settingsFile } from './settings.js';
import { App } from './shell/app.js';
import { readEnvironment } from './terminal.js';

/** Leaves the alternate screen, shows the cursor, resets the colours and the line mode. */
function restoreTerminal(): void {
  if (process.stdout.isTTY) process.stdout.write('\u001B[0m\u001B[?25h\u001B[?1049l');
  try {
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
  } catch {
    // The terminal is gone already.
  }
}

export async function main(): Promise<void> {
  const env = readEnvironment();
  const file = settingsFile(configDir());
  const settings = loadSettings(file);

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    const t = translator(resolveLanguage(settings.language, env.systemLanguage));
    process.stderr.write(`${t('shell.notTty', { app: APP_NAME })}\n`);
    process.exitCode = 1;
    return;
  }

  let instance: Instance | undefined;
  const crash = (error: unknown) => {
    try {
      instance?.unmount();
    } catch {
      // Ink may be the one that failed.
    }
    restoreTerminal();
    process.stderr.write(`${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
    process.exit(1);
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);

  instance = render(<App env={env} settingsPath={file} initialSettings={settings} />, {
    alternateScreen: true,
    exitOnCtrlC: true,
    incrementalRendering: true,
  });
  try {
    await instance.waitUntilExit();
  } catch (error) {
    // A rendering error: Ink has unmounted; make sure the terminal is back before saying it.
    restoreTerminal();
    process.stderr.write(`${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
    process.exitCode = 1;
  }
}
