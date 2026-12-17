// The page of command-parity.spec.ts: the thousand commands of dataset.ts in one catalogue, shown by the real
// context menu, dropdown menu and command palette, and run by the real shortcut router. Nine panels of rows
// give each panel's commands a selection; the workspace's commands act on every selected row.
import "../../../src/index.css";

import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { Button } from "../../../src/components/ui/button.tsx";
import { CommandPalette } from "../../../src/components/ui/command-palette.tsx";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "../../../src/components/ui/context-menu.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../../../src/components/ui/dropdown-menu.tsx";
import {
  type CommandDefinition,
  createCommandCatalog,
  createShortcutRouter,
  type ShortcutArea,
  type ShortcutLayer,
  sameShortcut,
  shortcutOf,
  shortcutText,
} from "../../../src/components/ui/lib/commands.ts";
import {
  allows,
  type CommandRun,
  type CommandSpec,
  commandSpecs,
  PANELS,
  type ParityRecords,
  ROWS,
  rowId,
  scopes,
  scopeTitle,
} from "./dataset.ts";

// The commands of the modules the project kept: the generator removes the block of a module left out.
const modules = new Set<CommandSpec["module"]>(["core"]);
// @bodyshell:if agents
modules.add("agents");
// @bodyshell:end
const kept = commandSpecs().filter((spec) => modules.has(spec.module));

const records: ParityRecords = { runs: [], keys: [] };
Object.assign(window, { parity: records });

const router = createShortcutRouter();
router.listen();
// Listening after the router: whether a binding took the key.
window.addEventListener("keydown", (event) => {
  const keys = shortcutOf(event);
  if (keys !== undefined) records.keys.push({ keys: keys.join("+"), taken: event.defaultPrevented });
});

const PALETTE = ["Mod", "K"];
const panels = Array.from({ length: PANELS }, (_, panel) => panel);
const labels = { title: "Command palette", placeholder: "Search commands", empty: "No command matches." };

function Parity() {
  const [selection, setSelection] = useState<readonly (readonly number[])[]>(() => panels.map(() => [0]));
  const [palette, setPalette] = useState(false);
  const via = useRef<CommandRun["surface"]>("palette");
  const lists = useRef<(HTMLDivElement | null)[]>([]);
  const opener = useRef<HTMLElement | null>(null);
  const paletteOpen = useRef(palette);
  useEffect(() => {
    paletteOpen.current = palette;
  }, [palette]);

  const catalog = useMemo(() => {
    const rows = (scope: string) => {
      const panel = scopes.indexOf(scope);
      const of = (index: number) => (selection[index] ?? []).map((row) => rowId(index, row));
      return panel < PANELS ? of(panel) : panels.flatMap(of);
    };
    return createCommandCatalog(
      kept.map((spec): CommandDefinition<never> => ({
        id: spec.id,
        scope: spec.scope,
        group: spec.group,
        label: spec.label,
        keywords: spec.keywords,
        surfaces: spec.scope === "workspace" ? ["palette", "dropdown"] : ["palette", "context"],
        ...(spec.shortcut && { shortcut: spec.shortcut }),
        available: () => allows(spec.rule, rows(spec.scope).length),
        run: () => records.runs.push({ id: spec.id, surface: via.current, rows: rows(spec.scope) }),
      })),
    );
  }, [selection]);

  useEffect(() => {
    const scoped = (layer: ShortcutLayer, scope: string, element?: () => ShortcutArea | null) => {
      const binding = catalog.binding(layer, scope, element === undefined ? {} : { element });
      return router.add({
        ...binding,
        run: (keys) => {
          via.current = "shortcut";
          return binding.run(keys);
        },
      });
    };
    const isPalette = (keys: readonly string[]) => sameShortcut(keys, PALETTE, router.platform);
    const remove = [
      router.add({
        layer: "dialog",
        active: () => paletteOpen.current,
        claims: isPalette,
        run: () => {
          setPalette(false);
          return true;
        },
      }),
      scoped("app", "workspace"),
      router.add({
        layer: "page",
        claims: isPalette,
        run: () => {
          setPalette(true);
          return true;
        },
      }),
      ...panels.map((panel) => scoped("component", `panel-${panel}`, () => lists.current[panel] ?? null)),
    ];
    return () => remove.forEach((stop) => stop());
  }, [catalog]);

  const select = (panel: number, rows: readonly number[]) =>
    setSelection((current) => current.map((old, index) => (index === panel ? rows : old)));

  return (
    <main className="space-y-4 p-4 text-sm">
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setPalette(true)}>
          Open the palette
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" />}>Workspace actions</DropdownMenuTrigger>
          <DropdownMenuContent aria-label="Workspace">
            {catalog.items("workspace", "dropdown").map((item) => (
              <DropdownMenuItem
                key={item.id}
                disabled={item.disabled}
                onClick={() => {
                  via.current = "dropdown";
                  catalog.run("workspace", "dropdown", item.id);
                }}
              >
                <span>{item.label}</span>
                {item.shortcut && <DropdownMenuShortcut>{shortcutText(item.shortcut)}</DropdownMenuShortcut>}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {panels.map((panel) => {
          const scope = `panel-${panel}`;
          const chosen = selection[panel] ?? [];
          return (
            <ContextMenu
              key={panel}
              onOpenChange={(open, { event }) => {
                if (!open) return;
                // As in a file list: a right click on a row outside the selection selects that row alone.
                const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-row]") : null;
                const row = Number(button?.dataset["row"]);
                opener.current = button;
                if (button !== null && !chosen.includes(row)) select(panel, [row]);
              }}
            >
              <ContextMenuTrigger tabIndex={-1} className="rounded-lg border p-2">
                <div
                  ref={(element) => {
                    lists.current[panel] = element;
                  }}
                  role="group"
                  aria-label={scopeTitle(scope)}
                  className="grid gap-1"
                >
                  {Array.from({ length: ROWS }, (_, row) => (
                    <Button
                      key={row}
                      data-row={row}
                      variant={chosen.includes(row) ? "secondary" : "ghost"}
                      aria-pressed={chosen.includes(row)}
                      onClick={() => {
                        if (!chosen.includes(row)) select(panel, [...chosen, row]);
                        else if (chosen.length > 1)
                          select(
                            panel,
                            chosen.filter((other) => other !== row),
                          );
                      }}
                    >
                      {rowId(panel, row)}
                    </Button>
                  ))}
                </div>
              </ContextMenuTrigger>
              <ContextMenuContent aria-label={scopeTitle(scope)} finalFocus={() => opener.current}>
                {catalog.items(scope, "context").map((item) => (
                  <ContextMenuItem
                    key={item.id}
                    disabled={item.disabled}
                    onClick={() => {
                      via.current = "context";
                      catalog.run(scope, "context", item.id);
                    }}
                  >
                    <span>{item.label}</span>
                    {item.shortcut && <ContextMenuShortcut>{shortcutText(item.shortcut)}</ContextMenuShortcut>}
                  </ContextMenuItem>
                ))}
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </div>
      <CommandPalette
        groups={scopes.flatMap((scope) => catalog.groups(scope))}
        open={palette}
        onOpenChange={setPalette}
        onSelect={(id) => {
          via.current = "palette";
          scopes.some((scope) => catalog.run(scope, "palette", id));
        }}
        labels={labels}
      />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<Parity />);
