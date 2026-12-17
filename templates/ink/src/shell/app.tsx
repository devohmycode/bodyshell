// The shell: header, navigation pane, content area and status bar, the keys that work everywhere, the settings,
// notifications and dialogs: the layout and keys shared by the terminal templates of create-bodyshell.

import { Box, useApp, useInput, useWindowSize } from 'ink';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Dialog } from '../components/dialog.js';
import { Toast, useToast } from '../components/toast.js';
import { translator } from '../i18n/index.js';
import { DEPTH_NAME, LANGUAGE_NAME, MODE_NAME, resolveLanguage } from '../i18n/names.js';
import { PAGES } from '../pages/index.js';
import { saveSettings, type Settings } from '../settings.js';
import type { Environment } from '../terminal.js';
import { makeTheme } from '../theme/palette.js';
import { ASCII, UNICODE } from '../theme/symbols.js';
import { Frame, T, UiContext, type Ui } from '../ui.js';
import { PageFocusContext, ShellContext, type ControlKind, type DialogRequest, type KeyRules, type PageFocus, type PageOptions, type Shell } from './context.js';
import { Header } from './header.js';
import { ActionList } from './actions.js';
import { HelpDialog } from './help.js';
import { NavPane } from './nav-pane.js';
import { ScrollView } from './scroll-view.js';
import { StatusBar, type FocusKind } from './status-bar.js';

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
  /** The terminal's size; the app follows the terminal's own when it is left out (tests give one). */
  size?: { columns: number; rows: number };
  /** Called on q; the app exits through Ink when it is left out. */
  onExit?: () => void;
  /** Writes the settings; settings.toml when it is left out. */
  save?: (file: string, settings: Settings) => void;
  /** The page open at launch, by id; Home when it is left out. */
  initialPage?: string;
}

export function App({ env, settingsPath, initialSettings, size, onExit, save = saveSettings, initialPage }: AppProps) {
  const { exit } = useApp();
  const windowSize = useWindowSize();
  const { columns, rows } = size ?? windowSize;

  const [settings, setSettings] = useState<Settings>(initialSettings);
  const settingsRef = useRef(settings);
  const { toast, notify } = useToast();
  const start = Math.max(0, PAGES.findIndex((p) => p.id === initialPage));
  const [page, setPage] = useState(start);
  const [cursor, setCursor] = useState(start);
  const [focusState, setFocus] = useState(0);
  const [controls, setControls] = useState<Controls>({ kinds: [], options: {}, key: '' });
  const [help, setHelp] = useState(false);
  const [target, setTarget] = useState<FocusKind | null>(null);
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [narrowPane, setNarrowPane] = useState(false);
  const [marks, setMarks] = useState({ up: false, down: false });

  const language = resolveLanguage(settings.language, env.systemLanguage);
  const t = useMemo(() => translator(language), [language]);
  const mode = settings.theme === 'system' ? env.systemTheme : settings.theme;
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
  const overlay = help || dialog !== null || target !== null;
  const focusKind: FocusKind = target ? 'actions' : help ? 'help' : dialog ? 'dialog' : focus === 0 ? 'pane' : (kinds[focus - 1] ?? 'scroll');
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

  const open = (index: number, intoContent: boolean) => {
    setPage(index);
    setCursor(index);
    setFocus(intoContent ? 1 : focus);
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

  useInput((input, key) => {
    if (help) {
      if (key.escape || key.return || input === '?' || input === 'q') setHelp(false);
      return;
    }
    if (dialog || tooSmall || target) return;
    if (key.ctrl && input === 'p') return setTarget(focusKind);
    if (key.tab) return moveFocus(key.shift ? -1 : 1);
    if (key.ctrl && input === 'b') return togglePane();
    if (key.escape) {
      if (!rules.esc && focus !== 0 && paneShown) {
        setFocus(0);
        setCursor(page);
      }
      return;
    }
    if (input === '?') {
      if (rules.help ?? true) setHelp(true);
      return;
    }
    if (input === 'q') {
      if (rules.quit ?? true) {
        if (onExit) onExit();
        else exit();
      }
      return;
    }
    if (/^[1-9]$/.test(input)) {
      const index = Number(input) - 1;
      if ((rules.pages ?? true) && index < PAGES.length) open(index, focus !== 0);
      return;
    }
    if (focus !== 0) return;
    const last = PAGES.length - 1;
    if (key.upArrow || input === 'k') setCursor(Math.max(0, cursor - 1));
    else if (key.downArrow || input === 'j') setCursor(Math.min(last, cursor + 1));
    else if (key.home) setCursor(0);
    else if (key.end) setCursor(last);
    else if (key.return || input === ' ') open(cursor, true);
  });

  const onMarks = useCallback((up: boolean, down: boolean) => {
    setMarks((now) => (now.up === up && now.down === down ? now : { up, down }));
  }, []);

  const Page = current.Component;
  const status = [t(MODE_NAME[mode]), t(LANGUAGE_NAME[language]), ...(current.id === 'appearance' ? [t(DEPTH_NAME[env.depth])] : [])];
  const toastMax = Math.max(20, Math.min(60, contentWidth - 4));
  const dialogWidth = Math.min(columns - 4, 72);
  const shownMarks = current.fill ? { up: false, down: false } : marks;

  const body = tooSmall ? (
    <Box width={columns} height={rows} alignItems="center" justifyContent="center" backgroundColor={theme.color.background}>
      <T>{t('shell.tooSmall', { size: `${MIN_COLUMNS} ${sym.times} ${MIN_ROWS}` })}</T>
    </Box>
  ) : (
    <Box width={columns} height={rows} flexDirection="column" backgroundColor={theme.color.background}>
      <Header columns={columns} page={t(current.title)} status={status} />
      <Box height={bodyHeight} flexShrink={0}>
        {paneShown ? (
          <NavPane width={paneWidth} height={bodyHeight} titles={PAGES.map((p) => t(p.title))} current={page} cursor={cursor} focused={focusKind === 'pane'} />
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
            <Box height={textHeight} flexDirection="column" overflow="hidden">
              <Page />
            </Box>
          ) : (
            <ScrollView height={textHeight} arrows={focusKind === 'scroll'} paging={focus > 0 && !overlay} resetKey={current.id} onMarks={onMarks}>
              <Page />
            </ScrollView>
          )}
        </Frame>
      </Box>
      <StatusBar columns={columns} kind={focusKind} back={paneShown} hints={rules.hints} />
      {toast ? (
        <Box position="absolute" bottom={2} right={2}>
          {/* @bodyshell-example toast */}
          <Toast message={toast.message} tone={toast.tone} maxWidth={toastMax} />
          {/* @bodyshell-example-end */}
        </Box>
      ) : null}
      {overlay ? (
        <Box position="absolute" top={0} left={0} width={columns} height={rows} alignItems="center" justifyContent="center">
          {target ? (
            <ActionList
              width={dialogWidth}
              large={columns >= 120 && rows >= 40}
              page={current}
              target={target}
              cursor={cursor}
              onClose={() => setTarget(null)}
              openPage={(index) => open(index, true)}
              togglePane={togglePane}
              toggleTheme={() => update({ theme: mode === 'dark' ? 'light' : 'dark' })}
              toggleLanguage={() => update({ language: language === 'en' ? 'fr' : 'en' })}
              showHelp={() => setHelp(true)}
              quit={() => onExit ? onExit() : exit()}
            />
          ) : help ? (
            <HelpDialog width={dialogWidth} onClose={() => setHelp(false)} />
          ) : dialog ? (
            // @bodyshell-example dialog
            <Dialog
              title={dialog.title}
              width={Math.min(dialogWidth, 60)}
              actions={dialog.actions}
              initial={dialog.initial ?? 0}
              danger={dialog.danger}
              onChoose={closeDialog}
              onCancel={() => closeDialog(null)}
            >
              <T>{dialog.message}</T>
            </Dialog>
            // @bodyshell-example-end
          ) : null}
        </Box>
      ) : null}
    </Box>
  );

  // The kept providers stay mounted whatever the page and the size, so that their state lives as long as the app.
  const kept = KEEPERS.reduceRight<ReactNode>((inner, Keep) => <Keep>{inner}</Keep>, body);
  return (
    <UiContext.Provider value={ui}>
      <ShellContext.Provider value={shell}>
        <PageFocusContext.Provider value={pageFocus}>{kept}</PageFocusContext.Provider>
      </ShellContext.Provider>
    </UiContext.Provider>
  );
}
