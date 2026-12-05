// An answer tied to its sources: small numbered marks in the text, and
// under it a list that folds. A press on a mark opens the list and picks
// out its source. After the Citations of beUI (MIT), on this folder's
// collapsible.
import { cn } from "cn";
import { ChevronDownIcon, ExternalLinkIcon } from "lucide-react";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.tsx";

interface CitationSource {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  /** The site's name, shown beside the title. Default: the address's host. */
  readonly site?: string;
}

interface CitationsState {
  readonly open: boolean;
  readonly setOpen: (open: boolean) => void;
  /** The source the last pressed mark points at. */
  readonly active: string | null;
  readonly cite: (sourceId: string) => void;
  readonly listId: string;
}

const CitationsContext = createContext<CitationsState | null>(null);

function useCitations(): CitationsState {
  const state = useContext(CitationsContext);
  if (state === null) throw new Error("Citation parts must stand inside <Citations>.");
  return state;
}

/** Holds what the marks and the list share: around an answer and its sources. */
function Citations({
  defaultOpen = false,
  className,
  children,
}: {
  readonly defaultOpen?: boolean;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [active, setActive] = useState<string | null>(null);
  const listId = useId();
  const state = useMemo<CitationsState>(
    () => ({
      open,
      setOpen,
      active,
      cite: (sourceId) => {
        setActive(sourceId);
        setOpen(true);
      },
      listId,
    }),
    [open, active, listId],
  );
  return (
    <CitationsContext.Provider value={state}>
      <div data-slot="citations" className={cn("grid grid-cols-[minmax(0,1fr)] gap-3", className)}>
        {children}
      </div>
    </CitationsContext.Provider>
  );
}

/** A numbered mark after a claim; `label` names it: "Source 1: its title". */
function CitationMarker({
  sourceId,
  index,
  label,
  className,
}: {
  readonly sourceId: string;
  /** The number shown, as in the list. */
  readonly index: number;
  readonly label: string;
  readonly className?: string;
}) {
  const { cite, active, listId } = useCitations();
  return (
    <button
      data-slot="citation-marker"
      type="button"
      aria-label={label}
      aria-controls={listId}
      data-active={active === sourceId || undefined}
      onClick={() => cite(sourceId)}
      className={cn(
        "ml-0.5 inline-flex h-4 min-w-4 -translate-y-px items-center justify-center rounded-full bg-muted px-1 align-middle text-[0.65rem] leading-none font-medium text-muted-foreground tabular-nums transition-colors outline-none hover:bg-primary/15 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-active:bg-primary/15 data-active:text-foreground",
        className,
      )}
    >
      {index}
    </button>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** The sources, folded under a title with their count. */
function CitationSources({
  title,
  sources,
  className,
}: {
  readonly title: string;
  readonly sources: ReadonlyArray<CitationSource>;
  readonly className?: string;
}) {
  const { open, setOpen, active, listId } = useCitations();
  const list = useRef<HTMLOListElement>(null);

  // The picked source comes into view once the list has opened.
  useEffect(() => {
    if (!open || active === null) return;
    const row = list.current?.querySelector(`[data-source="${CSS.escape(active)}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  return (
    <Collapsible
      data-slot="citation-sources"
      open={open}
      onOpenChange={setOpen}
      className={cn("grid grid-cols-[minmax(0,1fr)]", className)}
    >
      <CollapsibleTrigger className="group/trigger flex w-fit items-center gap-1.5 rounded-md py-0.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <span>{title}</span>
        <span className="grid h-4 min-w-4 place-items-center rounded-full bg-muted px-1 text-[0.65rem] font-medium tabular-nums">
          {sources.length}
        </span>
        <ChevronDownIcon
          aria-hidden
          className="size-3.5 transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent id={listId}>
        <ol ref={list} className="grid gap-0.5 pt-1.5">
          {sources.map((source, index) => (
            <li key={source.id} data-source={source.id}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                data-active={active === source.id || undefined}
                className="group/source flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-active:bg-primary/10"
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[0.65rem] font-medium text-muted-foreground tabular-nums group-data-active/source:bg-primary/15 group-data-active/source:text-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate">{source.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {source.site ?? hostOf(source.url)}
                </span>
                <ExternalLinkIcon
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/source:opacity-100 group-focus-visible/source:opacity-100"
                />
              </a>
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

export { CitationMarker, Citations, type CitationSource, CitationSources };
