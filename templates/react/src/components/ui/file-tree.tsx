// The files a run touched, as a folder tree: folders open and shut, each
// file says how many lines it gained and lost, and a folder sums up its
// files. The arrow keys walk the tree as in a file explorer. After the
// File Tree of shadcn/ui (MIT) and of assistant-ui (MIT).
import { cn } from "cn";
import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon } from "lucide-react";
import { useRef, useState } from "react";

type FileChange = "added" | "modified" | "deleted";

interface FileTreeNode {
  readonly name: string;
  /** A folder's content; a node without children is a file. */
  readonly children?: ReadonlyArray<FileTreeNode>;
  readonly added?: number;
  readonly removed?: number;
  readonly change?: FileChange;
}

interface FileTreeLabels {
  /** What the tree holds: "Changed files". */
  readonly tree: string;
  readonly added: (count: number) => string;
  readonly removed: (count: number) => string;
  readonly change: Readonly<Record<FileChange, string>>;
}

interface Row {
  readonly node: FileTreeNode;
  readonly path: string;
  readonly parent: string | undefined;
  readonly level: number;
  readonly position: number;
  readonly size: number;
  readonly folder: boolean;
  readonly open: boolean;
  readonly added: number;
  readonly removed: number;
}

const isFolder = (node: FileTreeNode): boolean => node.children !== undefined;

// A folder's lines are those of everything under it.
function churn(node: FileTreeNode): { readonly added: number; readonly removed: number } {
  if (node.children === undefined) return { added: node.added ?? 0, removed: node.removed ?? 0 };
  let added = 0;
  let removed = 0;
  for (const child of node.children) {
    const sum = churn(child);
    added += sum.added;
    removed += sum.removed;
  }
  return { added, removed };
}

function folderPaths(nodes: ReadonlyArray<FileTreeNode>, parent = ""): Array<string> {
  return nodes.flatMap((node) => {
    if (node.children === undefined) return [];
    const path = `${parent}${node.name}`;
    return [path, ...folderPaths(node.children, `${path}/`)];
  });
}

// The rows in view, from top to bottom: a shut folder hides what is under it.
function visibleRows(
  nodes: ReadonlyArray<FileTreeNode>,
  opened: ReadonlySet<string>,
  parent: string | undefined = undefined,
  level = 1,
): Array<Row> {
  return nodes.flatMap((node, index) => {
    const path = parent === undefined ? node.name : `${parent}/${node.name}`;
    const folder = isFolder(node);
    const open = folder && opened.has(path);
    const row: Row = {
      node,
      path,
      parent,
      level,
      position: index + 1,
      size: nodes.length,
      folder,
      open,
      ...churn(node),
    };
    return open ? [row, ...visibleRows(node.children ?? [], opened, path, level + 1)] : [row];
  });
}

const CHANGE_TEXT: Readonly<Record<FileChange, string>> = {
  added: "text-[color-mix(in_oklch,var(--success),var(--foreground)_30%)]",
  modified: "",
  deleted: "text-muted-foreground line-through",
};

function FileTree({
  nodes,
  defaultExpanded,
  selected,
  onSelect,
  labels,
  className,
}: {
  readonly nodes: ReadonlyArray<FileTreeNode>;
  /** The folders open at first, by path ("src/components"); by default, all of them. */
  readonly defaultExpanded?: ReadonlyArray<string>;
  /** The path of the file in view. */
  readonly selected?: string;
  /** Called with a file's path; without it, the files cannot be chosen. */
  readonly onSelect?: (path: string) => void;
  readonly labels: FileTreeLabels;
  readonly className?: string;
}) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(
    () => new Set(defaultExpanded ?? folderPaths(nodes)),
  );
  const rows = visibleRows(nodes, opened);
  // The row the Tab key lands on; the arrows move it.
  const [active, setActive] = useState<string | undefined>(undefined);
  const current = rows.some((row) => row.path === active) ? active : (selected ?? rows[0]?.path);
  const items = useRef(new Map<string, HTMLLIElement>());

  const toggle = (path: string, open: boolean): void => {
    setOpened((before) => {
      const next = new Set(before);
      if (open) next.add(path);
      else next.delete(path);
      return next;
    });
  };
  const focus = (path: string | undefined): void => {
    if (path === undefined) return;
    setActive(path);
    items.current.get(path)?.focus();
  };
  const activate = (row: Row): void => {
    setActive(row.path);
    if (row.folder) toggle(row.path, !row.open);
    else onSelect?.(row.path);
  };

  const onKeyDown = (event: React.KeyboardEvent, row: Row, index: number): void => {
    let handled = true;
    if (event.key === "ArrowDown") focus(rows[index + 1]?.path);
    else if (event.key === "ArrowUp") focus(rows[index - 1]?.path);
    else if (event.key === "Home") focus(rows[0]?.path);
    else if (event.key === "End") focus(rows.at(-1)?.path);
    else if (event.key === "ArrowRight") {
      if (row.folder && !row.open) toggle(row.path, true);
      else if (row.folder) focus(rows[index + 1]?.path);
    } else if (event.key === "ArrowLeft") {
      if (row.folder && row.open) toggle(row.path, false);
      else focus(row.parent);
    } else if (event.key === "Enter" || event.key === " ") activate(row);
    else handled = false;
    if (handled) event.preventDefault();
  };

  return (
    <ul
      data-slot="file-tree"
      role="tree"
      aria-label={labels.tree}
      className={cn("grid grid-cols-[minmax(0,1fr)] rounded-xl border bg-card p-1 text-sm", className)}
    >
      {rows.map((row, index) => {
        const Icon = row.folder ? (row.open ? FolderOpenIcon : FolderIcon) : FileIcon;
        const isSelected = !row.folder && row.path === selected;
        return (
          <li
            key={row.path}
            ref={(element) => {
              if (element === null) items.current.delete(row.path);
              else items.current.set(row.path, element);
            }}
            role="treeitem"
            aria-level={row.level}
            aria-posinset={row.position}
            aria-setsize={row.size}
            {...(row.folder ? { "aria-expanded": row.open } : { "aria-selected": isSelected })}
            data-slot="file-tree-item"
            data-change={row.node.change}
            tabIndex={row.path === current ? 0 : -1}
            onClick={() => activate(row)}
            onKeyDown={(event) => onKeyDown(event, row, index)}
            style={{ paddingLeft: `${(row.level - 1) * 0.875 + 0.375}rem` }}
            className={cn(
              "flex h-7 cursor-default items-center gap-1.5 rounded-md pr-2 outline-none select-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
              isSelected && "bg-accent text-accent-foreground hover:bg-accent",
            )}
          >
            <ChevronRightIcon
              aria-hidden
              className={cn(
                "size-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
                row.open && "rotate-90",
                !row.folder && "invisible",
              )}
            />
            <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                row.node.change !== undefined && CHANGE_TEXT[row.node.change],
              )}
            >
              {row.node.name}
              {row.node.change !== undefined && (
                <span className="sr-only"> ({labels.change[row.node.change]})</span>
              )}
            </span>
            {(row.added > 0 || row.removed > 0) && (
              <span
                className={cn(
                  "flex shrink-0 gap-1.5 font-mono text-[0.7rem] tabular-nums",
                  row.folder && "opacity-70",
                )}
              >
                {row.added > 0 && (
                  <span className="text-[color-mix(in_oklch,var(--success),var(--foreground)_30%)]">
                    <span aria-hidden>+{row.added}</span>
                    <span className="sr-only">{labels.added(row.added)}</span>
                  </span>
                )}
                {row.removed > 0 && (
                  <span className="text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]">
                    <span aria-hidden>−{row.removed}</span>
                    <span className="sr-only">{labels.removed(row.removed)}</span>
                  </span>
                )}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export { type FileChange, FileTree, type FileTreeLabels, type FileTreeNode };
