#!/usr/bin/env bun
// Starts the app: reads the environment and the settings, takes the terminal's alternate screen, and gives the
// terminal back as it was when the app ends: on q, on Ctrl+C, and after a crash.

import { createCliRenderer } from '@opentui/core';
import { createRoot } from '@opentui/react';
import { Component, type ReactNode } from 'react';
import { APP_NAME } from './app-info.ts';
import { translator } from './i18n/index.ts';
import { resolveLanguage } from './i18n/names.ts';
import { configDir, loadSettings, settingsFile } from './settings.ts';
import { App } from './shell/app.tsx';
import { readEnvironment, RENDERER_ENVIRONMENT } from './terminal.ts';

/** Hands an error thrown while a component draws to `onError`, and draws nothing more. */
class Guard extends Component<{ onError: (error: unknown) => void; children?: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    this.props.onError(error);
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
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

  // Closing the renderer (q, Ctrl+C, a signal, the end of the process) leaves the alternate screen, shows the cursor
  // and puts the terminal back in line mode.
  const renderer = await createCliRenderer({
    screenMode: 'alternate-screen',
    exitOnCtrlC: true,
    useMouse: true,
    // The shell says what has the focus; a click does not give it by itself.
    autoFocus: false,
    environment: RENDERER_ENVIRONMENT,
    // An error ends the app (below) instead of opening OpenTUI's console over it.
    openConsoleOnError: false,
  });

  // A crash: the terminal first, then the error where it can be read, then the end.
  let crashed = false;
  const crash = (error: unknown) => {
    if (crashed) return;
    crashed = true;
    const report = error instanceof Error ? (error.stack ?? error.message) : String(error);
    const end = () => {
      process.stderr.write(`${report}\n`);
      process.exit(1);
    };
    try {
      renderer.destroy();
      renderer.closed.then(end, end);
    } catch {
      end();
    }
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);

  // The "System" theme follows the terminal's own background, which OpenTUI has asked the terminal for. Waiting for
  // the answer, a quarter of a second at most, keeps a light terminal from being drawn dark first.
  await renderer.waitForThemeMode(250);

  createRoot(renderer).render(
    <Guard onError={crash}>
      <App env={env} settingsPath={file} initialSettings={settings} />
    </Guard>,
  );
  await renderer.closed;
}

if (import.meta.main) await main();
