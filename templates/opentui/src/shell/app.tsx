// The shell: header, navigation pane, content area and status bar, the keys that work everywhere, the settings,
// notifications and dialogs: the layout and keys shared by the terminal templates of create-bodyshell.

import type { OptimizedBuffer } from '@opentui/core';
import { useKeyboard, useRenderer, useTerminalDimensions } from '@opentui/react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Dialog } from '../components/dialog.tsx';
import { Toast, useToast } from '../components/toast.tsx';
import { translator } from '../i18n/index.ts';
import { DEPTH_NAME, LANGUAGE_NAME, MODE_NAME, resolveLanguage } from '../i18n/names.ts';
import { isCtrl, isDown, isKey, isPress, isUp, typed } from '../keys.ts';
import { PAGES } from '../pages/index.ts';
import { saveSettings, type Settings } from '../settings.ts';
import type { Environment, Mode } from '../terminal.ts';
import { holdToDepth } from '../theme/depth.ts';
import { makeTheme } from '../theme/palette.ts';
import { ASCII, UNICODE } from '../theme/symbols.ts';
import { Frame, T, UiContext, type Ui } from '../ui.tsx';
import {
  PageFocusContext,
  ShellContext,
  type ControlKind,
  type DialogRequest,
  type KeyRules,
  type PageFocus,
  type PageOptions,
  type Shell,
} from './context.tsx';
import { Header } from './header.tsx';
import { ActionList } from './actions.tsx';
import { HelpDialog } from './help.tsx';
import { NavPane } from './nav-pane.tsx';
import { ScrollView, type ScrollHandle } from './scroll-view.tsx';
import { StatusBar, type FocusKind } from './status-bar.tsx';

export const MIN_COLUMNS = 60;
export const MIN_ROWS = 20;
/** Below this width the pane folds by itself. */
export const NARROW = 70;

/** The pane's width: 20 columns at 80 wide, 26 at 120. */
export const paneWidthFor = (columns: number): number => Math.min(30, Math.max(20, Math.round(8 + columns * 0.15)));

/** The providers pages keep around the shell (PageDef.keep), outermost first. */
const KEEPERS = PAGES.flatMap((p) => (p.keep ? [p.keep] : []));

/** A text field takes the printable keys: ?, q and the digits are text there. */
const TEXT_RULES: KeyRules = { help: false, quit: false, pages: false };

interface Controls {
  kinds: readonly ControlKind[];
  options: PageOptions;
  key: string;
}

export interface AppProps {
  env: Environment;
  settingsPath: string;
  initialSettings: Settings;
  /** Called on q; the renderer is closed, which ends the app, when it is left out. */
  onExit?: () => void;
  /** Writes the settings; settings.toml when it is left out. */
  save?: (file: string, settings: Settings) => void;
  /** The page open at launch, by id; Home when it is left out. */
  initialPage?: string;
}

export function App({ env, settingsPath, initialSettings, onExit, save = saveSettings, initialPage }: AppProps) {
  const renderer = useRenderer();
  const { width: columns, height: rows } = useTerminalDimensions();

  const [settings, setSettings] = useState<Settings>(initialSettings);
  const settingsRef = useRef(settings);
  const { toast, notify } = useToast();
  const start = Math.max(0, PAGES.findIndex((p) => p.id === initialPage));
  const [page, setPage] = useState(start);
  const [cursor, setCursor] = useState(start);
  const [focusState, setFocus] = useState(0);
  const [controls, setControls] = useState<Controls>({ kinds: [], options: {}, key: '' });
  const [target, setTarget] = useState<ControlKind | null>(null);
  const [help, setHelp] = useState(false);
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [narrowPane, setNarrowPane] = useState(false);
  const [marks, setMarks] = useState({ up: false, down: false });
  const scroll = useRef<ScrollHandle>(null);
  // The help scrolls on a screen too short for it.
  const helpScroll = useRef<ScrollHandle>(null);
  const [helpScrolls, setHelpScrolls] = useState(false);

  // The terminal's own background, which OpenTUI asks the terminal for; null until it answers, or when it never does.
  // The terminal says so again when it changes, where it reports that.
  const [terminalTheme, setTerminalTheme] = useState<Mode | null>(renderer.themeMode);
  useEffect(() => {
    const follow = (mode: Mode) => setTerminalTheme(mode);
    renderer.on('theme_mode', follow);
    setTerminalTheme(renderer.themeMode);
    return () => {
      renderer.off('theme_mode', follow);
    };
  }, [renderer]);

  // Below truecolor, each finished frame is held to the colours the depth takes (src/theme/depth.ts).
  useEffect(() => {
    if (env.depth === 'truecolor') return;
    const pass = (buffer: OptimizedBuffer) => holdToDepth(buffer, env.depth);
    renderer.addPostProcessFn(pass);
    return () => renderer.removePostProcessFn(pass);
  }, [renderer, env.depth]);

  const language = resolveLanguage(settings.language, env.systemLanguage);
  const t = useMemo(() => translator(language), [language]);
  const mode = settings.theme === 'system' ? (terminalTheme ?? env.systemTheme) : settings.theme;
  const theme = useMemo(() => makeTheme(mode, env.depth), [mode, env.depth]);
  const sym = settings.symbols === 'ascii' || env.asciiForced || !env.unicode ? ASCII : UNICODE;
  const ui = useMemo<Ui>(() => ({ theme, sym, t, language }), [theme, sym, t, language]);

  const update = useCallback(
    (patch: Partial<Settings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      try {
        save(settingsPath, next);
      } catch (error) {
        const say = translator(resolveLanguage(next.language, env.systemLanguage));
        notify(say('shell.saveFailed', { reason: error instanceof Error ? error.message : String(error) }), 'danger');
      }
    },
    [save, settingsPath, env.systemLanguage, notify],
  );

  // Layout
  const tooSmall = columns < MIN_COLUMNS || rows < MIN_ROWS;
  const narrow = columns < NARROW;
  const paneShown = narrow ? narrowPane : settings.pane;
  const paneWidth = paneShown ? paneWidthFor(columns) : 0;
  const bodyHeight = rows - 2;
  const contentWidth = columns - paneWidth;
  const textWidth = Math.max(10, contentWidth - 4);
  const textHeight = Math.max(1, bodyHeight - 2);
  const current = PAGES[Math.min(page, PAGES.length - 1)]!;

  // Focus: 0 is the pane, then the page's controls (or the content itself when it has none).
  const kinds: readonly ControlKind[] = controls.kinds.length ? controls.kinds : ['scroll'];
  const ring = kinds.length + 1;
  const first = paneShown ? 0 : 1;
  const focus = Math.max(first, Math.min(focusState, ring - 1));
  const overlay = target !== null || help || dialog !== null;
  const focusKind: FocusKind = target ? 'actions' : help ? (helpScrolls ? 'helpScroll' : 'help') : dialog ? 'dialog' : focus === 0 ? 'pane' : (kinds[focus - 1] ?? 'scroll');
  const rules: KeyRules =
    overlay || focus === 0 ? {} : { ...(focusKind === 'text' ? TEXT_RULES : {}), ...controls.options.rules?.[focusKind] };

  const register = useCallback((next: readonly ControlKind[], options: PageOptions = {}) => {
    const key = JSON.stringify([next, options]);
    setControls((now) => (now.key === key ? now : { kinds: next, options, key }));
  }, []);
  const pageFocus = useMemo<PageFocus>(
    () => ({ register, index: overlay || focus === 0 ? -1 : focus - 1, focus: (i: number) => setFocus(i + 1) }),
    [register, overlay, focus],
  );
  const shell = useMemo<Shell>(
    () => ({ settings, update, env, settingsPath, language, notify, openDialog: setDialog, textWidth, textHeight }),
    [settings, update, env, settingsPath, language, notify, textWidth, textHeight],
  );

  /** Opens a page; the focus goes to its content, or to the pane. */
  const open = (index: number, to: 'content' | 'pane') => {
    setPage(index);
    setCursor(index);
    setFocus(to === 'content' ? 1 : 0);
  };
  const moveFocus = (delta: number) => {
    // A page may keep Tab among its own controls; from the pane, Tab still enters it.
    const low = controls.options.tabWithinPage && focus > 0 ? 1 : first;
    const next = focus + delta;
    setFocus(next >= ring ? low : next < low ? ring - 1 : next);
  };
  const togglePane = () => {
    if (paneShown && focus === 0) setFocus(1);
    if (narrow) setNarrowPane((shown) => !shown);
    else update({ pane: !settings.pane });
  };
  const closeDialog = (choice: number | null) => {
    const request = dialog;
    setDialog(null);
    request?.onClose(choice);
  };
  const quit = () => {
    if (onExit) onExit();
    else renderer.destroy();
  };
  const closeHelp = () => {
    setHelp(false);
    setHelpScrolls(false);
  };

  // The keys that work everywhere. The controls of the page read theirs themselves (useKeys), and so does a dialog.
  useKeyboard((key) => {
    if (key.defaultPrevented) return;
    const char = typed(key);
    if (help) {
      if (isKey(key, 'escape') || isPress(key) || char === '?' || char === 'q') closeHelp();
      else if (isUp(key)) helpScroll.current?.by(-1);
      else if (isDown(key)) helpScroll.current?.by(1);
      else if (isKey(key, 'pageup', 'pagedown')) helpScroll.current?.page(key.name === 'pageup' ? -1 : 1);
      else if (isKey(key, 'home')) helpScroll.current?.to('top');
      else if (isKey(key, 'end')) helpScroll.current?.to('bottom');
      return;
    }
    if (target || dialog || tooSmall) return;
    if (isCtrl(key, 'p')) return setTarget(focus === 0 ? 'pane' : kinds[focus - 1] ?? 'scroll');
    // What the shell does with a key must not also reach a text field with the focus: preventDefault keeps it.
    if (isKey(key, 'tab')) {
      key.preventDefault();
      return moveFocus(key.shift ? -1 : 1);
    }
    if (isCtrl(key, 'b')) {
      key.preventDefault();
      return togglePane();
    }
    if (isKey(key, 'escape')) {
      if (!rules.esc && focus !== 0 && paneShown) {
        key.preventDefault();
        setFocus(0);
        setCursor(page);
      }
      return;
    }
    if (isKey(key, 'pageup', 'pagedown')) {
      if (focus !== 0) scroll.current?.page(key.name === 'pageup' ? -1 : 1);
      return;
    }
    // A text field takes the printable keys: ?, q and the digits are text there (KeyRules).
    if (char === '?' && (rules.help ?? true)) return setHelp(true);
    if (char.toLowerCase() === 'q' && (rules.quit ?? true)) return quit();
    if (/^[1-9]$/.test(char) && (rules.pages ?? true)) {
      const index = Number(char) - 1;
      if (index < PAGES.length) open(index, focus === 0 ? 'pane' : 'content');
      return;
    }
    const last = PAGES.length - 1;
    if (focus === 0) {
      if (isUp(key)) setCursor(Math.max(0, cursor - 1));
      else if (isDown(key)) setCursor(Math.min(last, cursor + 1));
      else if (isKey(key, 'home')) setCursor(0);
      else if (isKey(key, 'end')) setCursor(last);
      else if (isPress(key)) open(cursor, 'content');
    } else if (focusKind === 'scroll') {
      if (isUp(key)) scroll.current?.by(-1);
      else if (isDown(key)) scroll.current?.by(1);
      else if (isKey(key, 'home')) scroll.current?.to('top');
      else if (isKey(key, 'end')) scroll.current?.to('bottom');
    }
  });

  const onMarks = useCallback((up: boolean, down: boolean) => {
    setMarks((now) => (now.up === up && now.down === down ? now : { up, down }));
  }, []);

  const Page = current.Component;
  const status = [t(MODE_NAME[mode]), t(LANGUAGE_NAME[language]), ...(current.id === 'appearance' ? [t(DEPTH_NAME[env.depth])] : [])];
  const toastMax = Math.max(20, Math.min(60, contentWidth - 4));
  const dialogWidth = Math.min(columns - 4, 72);
  const confirmWidth = Math.min(dialogWidth, 60);
  const tooSmallWidth = Math.max(1, Math.min(columns - 2, 44));
  // A page that fills the content area scrolls itself: the frame shows no marks of its own for it.
  const shownMarks = current.fill ? { up: false, down: false } : marks;

  // The kept providers stay mounted whatever the page and the size, so that their state lives as long as the app.
  const keep = (body: ReactNode): ReactNode => {
    let inner = body;
    for (const Keep of [...KEEPERS].reverse()) inner = <Keep>{inner}</Keep>;
    return inner;
  };

  return (
    <UiContext.Provider value={ui}>
      <ShellContext.Provider value={shell}>
        <PageFocusContext.Provider value={pageFocus}>
          {keep(
            tooSmall ? (
              <box width={columns} height={rows} alignItems="center" justifyContent="center" backgroundColor={theme.color.background}>
                <T width={tooSmallWidth}>{t('shell.tooSmall', { size: `${MIN_COLUMNS} ${sym.times} ${MIN_ROWS}` })}</T>
              </box>
            ) : (
              <box width={columns} height={rows} flexDirection="column" backgroundColor={theme.color.background}>
                <Header columns={columns} page={t(current.title)} status={status} />
                <box flexDirection="row" height={bodyHeight} flexShrink={0}>
                  {paneShown ? (
                    <NavPane
                      width={paneWidth}
                      height={bodyHeight}
                      titles={PAGES.map((p) => t(p.title))}
                      current={page}
                      cursor={cursor}
                      focused={focusKind === 'pane'}
                      onOpen={(index) => open(index, 'pane')}
                    />
                  ) : null}
                  <Frame
                    variant="panel"
                    width={contentWidth}
                    height={bodyHeight}
                    tone={focus > 0 && !overlay ? 'accent' : 'border'}
                    topMark={shownMarks.up ? sym.scrollUp : undefined}
                    bottomMark={shownMarks.down ? sym.scrollDown : undefined}
                  >
                    {current.fill ? (
                      <box height={textHeight} flexDirection="column" overflow="hidden">
                        <Page />
                      </box>
                    ) : (
                      <ScrollView ref={scroll} height={textHeight} resetKey={current.id} onMarks={onMarks}>
                        <Page />
                      </ScrollView>
                    )}
                  </Frame>
                </box>
                <StatusBar columns={columns} kind={focusKind} back={paneShown} hints={rules.hints} />
                {toast ? (
                  <box position="absolute" bottom={2} right={2} zIndex={10}>
                    {/* @bodyshell-example toast */}
                    <Toast message={toast.message} tone={toast.tone} maxWidth={toastMax} />
                    {/* @bodyshell-example-end */}
                  </box>
                ) : null}
                {overlay ? (
                  <box position="absolute" top={0} left={0} width={columns} height={rows} alignItems="center" justifyContent="center" zIndex={20}>
                    {target ? (
                      <ActionList width={dialogWidth} large={columns >= 120 && rows >= 40}
                        page={current} target={target} cursor={cursor} onClose={() => setTarget(null)}
                        openPage={(index) => open(index, 'content')} togglePane={togglePane}
                        toggleTheme={() => update({ theme: mode === 'dark' ? 'light' : 'dark' })}
                        toggleLanguage={() => update({ language: language === 'en' ? 'fr' : 'en' })}
                        showHelp={() => setHelp(true)} quit={quit} />
                    ) : help ? (
                      <HelpDialog width={dialogWidth} maxHeight={rows - 2} scroll={helpScroll} onScrollable={setHelpScrolls} />
                    ) : dialog ? (
                      // @bodyshell-example dialog
                      <Dialog
                        title={dialog.title}
                        width={confirmWidth}
                        actions={dialog.actions}
                        initial={dialog.initial ?? 0}
                        danger={dialog.danger}
                        onChoose={closeDialog}
                        onCancel={() => closeDialog(null)}
                      >
                        <T width={confirmWidth - 4}>{dialog.message}</T>
                      </Dialog>
                      // @bodyshell-example-end
                    ) : null}
                  </box>
                ) : null}
              </box>
            ),
          )}
        </PageFocusContext.Provider>
      </ShellContext.Provider>
    </UiContext.Provider>
  );
}
