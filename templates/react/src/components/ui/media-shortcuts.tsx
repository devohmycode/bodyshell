// The keyboard shortcuts of a player, and the sheet that lists them. Space or
// K plays and pauses, J and L move ten seconds, the arrows a step (with
// Shift, a second), Home and End go to the ends, 0 to 9 to a tenth of the
// length, I and O set the loop's ends and X clears it, [ and ] change the
// speed, M and F mute and fill the screen when the player can. `?` opens the
// sheet; `mediaShortcuts` (lib/media-shortcuts.ts) gives the same list to a
// command palette.
import { useEffect, useMemo, useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./dialog.tsx";
import { Kbd } from "./kbd.tsx";
import type { MediaClock } from "./lib/media.ts";
import {
  inDialog,
  type MediaShortcut,
  type MediaShortcutActions,
  mediaShortcuts,
  type MediaShortcutTexts,
  ownsKey,
  symbol,
} from "./lib/media-shortcuts.ts";

export interface MediaShortcutsLabels extends MediaShortcutTexts {
  /** The title of the sheet. */
  readonly title: string;
  readonly close: string;
  /** Names the row of the digits in the sheet. */
  readonly jumpRange: string;
  readonly help: string;
}

/**
 * Listens to the keys on `target` (the window when it is not given; null
 * while the element is not there) and runs the shortcut they match. `?`
 * calls `onHelp`. On the window, the keys typed in a dialog are left to it:
 * a player inside a dialog gives its `target`. Returns the shortcuts.
 */
export function useMediaShortcuts(
  clock: MediaClock | null,
  {
    labels,
    actions,
    target,
    onHelp,
  }: {
    readonly labels: MediaShortcutTexts;
    readonly actions?: MediaShortcutActions;
    readonly target?: HTMLElement | null;
    readonly onHelp?: () => void;
  },
): MediaShortcut[] {
  const shortcuts = useMemo(
    () => (clock === null ? [] : mediaShortcuts(clock, labels, actions)),
    [clock, labels, actions],
  );
  useEffect(() => {
    const host = target === undefined ? window : target;
    if (host === null) return undefined;
    const onKey = (event: Event) => {
      if (!(event instanceof KeyboardEvent) || event.defaultPrevented || ownsKey(event.target, event.key)) return;
      if (host === window && inDialog(event.target)) return;
      if (onHelp !== undefined && symbol("?")(event)) {
        event.preventDefault();
        onHelp();
        return;
      }
      const shortcut = shortcuts.find((entry) => entry.matches(event));
      if (shortcut === undefined) return;
      event.preventDefault();
      if (!(shortcut.once === true && event.repeat)) shortcut.run();
    };
    host.addEventListener("keydown", onKey);
    return () => host.removeEventListener("keydown", onKey);
  }, [shortcuts, target, onHelp]);
  return shortcuts;
}

/** A row of the sheet: keys, then what stands between them and the other keys. */
interface SheetRow {
  readonly id: string;
  readonly label: string;
  readonly keys: ReadonlyArray<string>;
  readonly alternate?: ReadonlyArray<string>;
  /** "/" between keys that do the same, "…" between the ends of a range. */
  readonly between?: string;
}

/**
 * The shortcuts of a player and the sheet that lists them, opened with `?`
 * or through `open`. The digits show as one row.
 */
function MediaShortcuts({
  clock,
  labels,
  actions,
  target,
  open,
  onOpenChange,
}: {
  readonly clock: MediaClock | null;
  readonly labels: MediaShortcutsLabels;
  readonly actions?: MediaShortcutActions;
  /** Where the keys are listened to: the window when it is not given. */
  readonly target?: HTMLElement | null;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
}) {
  const [shown, setShown] = useState(false);
  const isOpen = open ?? shown;
  const setOpen = (next: boolean) => {
    setShown(next);
    onOpenChange?.(next);
  };
  const shortcuts = useMediaShortcuts(clock, {
    labels,
    ...(actions === undefined ? {} : { actions }),
    ...(target === undefined ? {} : { target }),
    onHelp: () => setOpen(true),
  });
  const rows: SheetRow[] = [
    ...shortcuts.filter((entry) => !entry.id.startsWith("jump-")),
    ...(shortcuts.some((entry) => entry.id.startsWith("jump-"))
      ? [{ id: "jump", keys: ["0"], alternate: ["9"], between: "…", label: labels.jumpRange }]
      : []),
    { id: "help", keys: ["?"], label: labels.help },
  ];
  // The keys are what the sheet is for: they show on a small screen too.
  const keysOf = (keys: ReadonlyArray<string>) =>
    keys.map((key) => (
      <Kbd key={key} className="max-sm:inline">
        {key}
      </Kbd>
    ));
  return (
    <Dialog open={isOpen} onOpenChange={(next) => setOpen(next)}>
      <DialogContent labels={{ close: labels.close }} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
        </DialogHeader>
        <dl data-slot="media-shortcuts" className="grid max-h-[60vh] gap-1.5 overflow-y-auto text-sm">
          {rows.map((row) => (
            <div key={row.id} className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="flex shrink-0 items-center gap-1">
                {keysOf(row.keys)}
                {row.alternate === undefined ? null : (
                  <>
                    <span className="text-xs text-muted-foreground">{row.between ?? "/"}</span>
                    {keysOf(row.alternate)}
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}

export { MediaShortcuts };
