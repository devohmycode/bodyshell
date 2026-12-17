// The gallery's sections for the controls the React and Vue templates share:
// form controls (numbers, a slider, choices, tags, codes, a rating and a list
// to filter), navigation (a breadcrumb, pages, steps and folding headings),
// surfaces (a sheet, a hover card, a context menu, the command palette and
// notices), a data table and lists to choose from, panels to resize, a drop
// zone with its uploads,
// dates (a calendar, a date picker and a strip of days), a list and a board
// whose items are moved, and the notifications with their bell.
import {
  BoldIcon,
  CheckIcon,
  CopyIcon,
  FileArchiveIcon,
  FilePlusIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FolderIcon,
  ImageIcon,
  ItalicIcon,
  PencilIcon,
  PinIcon,
  PresentationIcon,
  SettingsIcon,
  Trash2Icon,
} from "lucide-react";
import { Fragment, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../components/ui/accordion.tsx";
import { Badge } from "../../components/ui/badge.tsx";
import { Breadcrumb, type Crumb } from "../../components/ui/breadcrumb.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Calendar } from "../../components/ui/calendar.tsx";
import { Combobox, type ComboOption } from "../../components/ui/combobox.tsx";
import { CommandPalette } from "../../components/ui/command-palette.tsx";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSubmenu,
  ContextMenuSubmenuTrigger,
  ContextMenuTrigger,
} from "../../components/ui/context-menu.tsx";
import { DataTable, type TableColumn } from "../../components/ui/data-table.tsx";
import { DatePicker } from "../../components/ui/date-picker.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx";
import { Dropzone } from "../../components/ui/dropzone.tsx";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../components/ui/hover-card.tsx";
import { Kanban, type KanbanColumn } from "../../components/ui/kanban.tsx";
import { Kbd } from "../../components/ui/kbd.tsx";
import {
  createCommandCatalog,
  createCommandMemory,
  formatShortcut,
  sameShortcut,
  shortcutText,
} from "../../components/ui/lib/commands.ts";
import { shortcuts as router } from "../../shortcuts.ts";
import { List, type ListItem } from "../../components/ui/list.tsx";
import { type DateRange, firstDayOfWeek, type IsoDate, presetRange, today } from "../../components/ui/lib/dates.ts";
import { createNotificationStore, type NewNotification } from "../../components/ui/lib/notifications.ts";
import type { SendFile, UploadRules } from "../../components/ui/lib/uploads.ts";
import { useUploads } from "../../components/ui/lib/use-uploads.ts";
import { MiniCalendar } from "../../components/ui/mini-calendar.tsx";
import { NotificationCenter, useNotifications } from "../../components/ui/notification-center.tsx";
import { NotificationList } from "../../components/ui/notification-list.tsx";
import { NumberField } from "../../components/ui/number-field.tsx";
import { Pagination } from "../../components/ui/pagination.tsx";
import { PinInput } from "../../components/ui/pin-input.tsx";
import { RadioGroup, type RadioOption } from "../../components/ui/radio-group.tsx";
import { Rating } from "../../components/ui/rating.tsx";
import { ResizablePanels } from "../../components/ui/resizable.tsx";
import { SegmentedControl, type SegmentedOption } from "../../components/ui/segmented-control.tsx";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet.tsx";
import { Slider } from "../../components/ui/slider.tsx";
import { type SortableItem, SortableList } from "../../components/ui/sortable-list.tsx";
import { type StepEntry, Stepper } from "../../components/ui/stepper.tsx";
import { TagsInput } from "../../components/ui/tags-input.tsx";
import { notify } from "../../components/ui/toast.tsx";
import { ToggleButton } from "../../components/ui/toggle-button.tsx";
import { UploadList } from "../../components/ui/upload-list.tsx";
import { type Messages, useI18n } from "../../i18n/index.ts";
import { PANELS_KEY } from "../../preferences.ts";
import { Caption, Row, Section } from "./parts.tsx";

type Texts = Messages["gallery"]["interfaceDemo"];

/** Items whose labels come from the messages, by id; an id the messages do not know keeps its label. */
function relabel<Item extends { readonly id: string; readonly label: string }>(
  items: ReadonlyArray<Item>,
  names: object,
): Array<Item> {
  const known = names as Readonly<Record<string, string>>;
  return items.map((item) => ({ ...item, label: known[item.id] ?? item.label }));
}

function FormControls() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.formControls;
  const layouts: ReadonlyArray<SegmentedOption> = [
    { value: "grid", label: texts.layouts.grid },
    { value: "list", label: texts.layouts.list },
    { value: "columns", label: texts.layouts.columns },
  ];
  const syncs: ReadonlyArray<RadioOption> = [
    { value: "always", label: texts.syncs.always, description: texts.syncs.alwaysHint },
    { value: "wifi", label: texts.syncs.wifi },
    { value: "never", label: texts.syncs.never, description: texts.syncs.neverHint },
  ];
  const languages: ReadonlyArray<ComboOption> = [
    { value: "fr", label: texts.languages.fr },
    { value: "en", label: texts.languages.en },
    { value: "de", label: texts.languages.de },
    { value: "es", label: texts.languages.es },
    { value: "it", label: texts.languages.it },
    { value: "ja", label: texts.languages.ja, disabled: true },
  ];
  const [quantity, setQuantity] = useState<number | null>(3);
  const [share, setShare] = useState<number | null>(0.25);
  const [volume, setVolume] = useState(40);
  const [layout, setLayout] = useState("grid");
  const [sync, setSync] = useState("wifi");
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [topics, setTopics] = useState<string[]>(["design", "react"]);
  const [code, setCode] = useState("");
  const [rating, setRating] = useState(3);
  const [language, setLanguage] = useState<string | undefined>("fr");
  return (
    <Section title={t.gallery.interfaceDemo.sections.formControls}>
      {/* @bodyshell-example number-field */}
      <Row>
        <NumberField
          label={texts.quantity}
          value={quantity}
          onValueChange={setQuantity}
          min={0}
          max={99}
          labels={t.ui.number}
        />
        <NumberField
          label={texts.share}
          value={share}
          onValueChange={setShare}
          min={0}
          max={1}
          step={0.05}
          format={{ style: "percent" }}
          hint={texts.shareHint}
          labels={t.ui.number}
        />
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example slider */}
      <div className="grid gap-1.5">
        <Caption>{texts.volume(volume)}</Caption>
        <Slider label={texts.volumeLabel} value={volume} onValueChange={setVolume} min={0} max={100} step={1} />
      </div>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example segmented-control */}
      <SegmentedControl label={texts.layout} options={layouts} value={layout} onValueChange={setLayout} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example radio-group */}
      <RadioGroup label={texts.sync} options={syncs} value={sync} onValueChange={setSync} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example toggle-button */}
      <Row>
        <ToggleButton size="icon" label={texts.bold} pressed={bold} onPressedChange={setBold}>
          <BoldIcon />
        </ToggleButton>
        <ToggleButton size="icon" label={texts.italic} pressed={italic} onPressedChange={setItalic}>
          <ItalicIcon />
        </ToggleButton>
        <ToggleButton pressed={pinned} onPressedChange={setPinned}>
          <PinIcon />
          {pinned ? texts.pinned : texts.pin}
        </ToggleButton>
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example tags-input */}
      <TagsInput
        label={texts.topics}
        value={topics}
        onValueChange={setTopics}
        placeholder={texts.addTopic}
        hint={texts.topicsHint}
        max={5}
        labels={t.ui.tags}
      />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example pin-input */}
      <div className="grid gap-1.5">
        <Caption>{code.length === 6 ? texts.codeComplete : texts.code}</Caption>
        <PinInput
          label={texts.code}
          value={code}
          onValueChange={setCode}
          onComplete={(value) => notify(texts.codeEntered(value), "success")}
          labels={t.ui.pin}
        />
      </div>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example rating */}
      <div className="grid gap-1.5">
        <Caption>{texts.rating(rating, 5)}</Caption>
        <Rating label={texts.ratingLabel} value={rating} onValueChange={setRating} clearable labels={t.ui.rating} />
      </div>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example combobox */}
      <Combobox
        label={texts.language}
        options={languages}
        value={language}
        onValueChange={setLanguage}
        labels={t.ui.combo}
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function Navigation() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.navigation;
  const trail: ReadonlyArray<Crumb> = texts.trail.map((label) => ({ label }));
  const steps: ReadonlyArray<StepEntry> = [
    { title: texts.steps.account, description: texts.steps.accountHint },
    { title: texts.steps.workspace, description: texts.steps.workspaceHint },
    { title: texts.steps.billing },
    { title: texts.steps.done },
  ];
  const [page, setPage] = useState(4);
  const [step, setStep] = useState(2);
  return (
    <Section title={t.gallery.interfaceDemo.sections.navigation}>
      {/* @bodyshell-example breadcrumb */}
      <Breadcrumb
        items={trail}
        max={4}
        onSelect={(index) => notify(texts.goTo(trail[index]?.label ?? ""))}
        labels={t.ui.breadcrumb}
      />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example pagination */}
      <Pagination total={230} page={page} onPageChange={setPage} labels={t.ui.pagination} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example stepper */}
      <Stepper label={texts.setup} steps={steps} value={step} onValueChange={setStep} labels={t.ui.stepper} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example accordion */}
      <Accordion defaultValue={["shipping"]}>
        <AccordionItem value="shipping">
          <AccordionTrigger>{texts.shipping}</AccordionTrigger>
          <AccordionContent>{texts.shippingText}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>{texts.returns}</AccordionTrigger>
          <AccordionContent>{texts.returnsText}</AccordionContent>
        </AccordionItem>
        <AccordionItem value="support" disabled>
          <AccordionTrigger>{texts.support}</AccordionTrigger>
          <AccordionContent>{texts.supportText}</AccordionContent>
        </AccordionItem>
      </Accordion>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const samples = ["brief", "notes", "draft"] as const;
type Sample = (typeof samples)[number];

// The palette's favourites and history, by command ID only.
const COMMANDS_KEY = "bodyshell-react.commands";
// Mod is ⌘ on a Mac and Ctrl elsewhere.
const PALETTE_SHORTCUT = ["Mod", "K"];
const scopes = ["files", "app"] as const;
type PaletteFilter = "all" | (typeof scopes)[number];
const browserStorage = () => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

function commandsOf(texts: Texts["surfaces"], selected: readonly Sample[], requestDelete: () => void) {
  const { commands } = texts;
  const files = { scope: "files", group: commands.files, surfaces: ["palette"] } as const;
  const menu = { scope: "files", group: texts.file, surfaces: ["context"] } as const;
  return createCommandCatalog<ReactNode>([
    {
      ...files,
      id: "new-file",
      label: commands.newFile,
      icon: <FilePlusIcon />,
      // Ctrl+N belongs to the browser, which opens a window with it.
      shortcut: ["Mod", "Alt", "N"],
      run: () => notify(texts.ran(commands.newFile)),
    },
    {
      ...files,
      id: "copy-path",
      label: commands.copyPath,
      icon: <CopyIcon />,
      keywords: commands.copyKeywords,
      run: () => notify(texts.ran(commands.copyPath)),
    },
    {
      ...files,
      id: "rename-file",
      label: texts.rename,
      icon: <PencilIcon />,
      shortcut: ["F2"],
      surfaces: ["context", "palette"],
      available: () => selected.length === 1,
      run: () => notify(texts.renamed),
    },
    {
      ...menu,
      id: "copy",
      label: texts.copy,
      icon: <CopyIcon />,
      run: () => notify(texts.copied(selected.map((id) => texts.samples[id]).join(", "))),
    },
    {
      ...menu,
      id: "pin",
      label: texts.pin,
      icon: <PinIcon />,
      available: () => false,
      run: () => notify(texts.ran(texts.pin)),
    },
    {
      ...menu,
      id: "delete",
      label: texts.delete,
      icon: <Trash2Icon />,
      shortcut: ["Del"],
      danger: true,
      separated: true,
      run: requestDelete,
    },
    {
      ...files,
      scope: "app",
      group: commands.app,
      id: "settings",
      label: commands.settings,
      icon: <SettingsIcon />,
      shortcut: ["Mod", ","],
      run: () => notify(texts.ran(commands.settings)),
    },
    {
      ...files,
      scope: "app",
      group: commands.app,
      id: "rename",
      label: commands.rename,
      icon: <PencilIcon />,
      // F2 also renames the selected file: the file list has the key first while it has the focus.
      shortcut: ["F2"],
      available: () => false,
      run: () => notify(texts.ran(commands.rename)),
    },
  ]);
}

function FileActions() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.surfaces;
  const [files, setFiles] = useState<readonly Sample[]>(samples);
  const [selected, setSelected] = useState<readonly Sample[]>([samples[0]]);
  const [pending, setPending] = useState<readonly Sample[]>();
  const [target, setTarget] = useState<readonly Sample[]>();
  const [extensions, setExtensions] = useState(true);
  const [layout, setLayout] = useState("list");
  const opener = useRef<HTMLElement | null>(null);
  const fallback = useRef<HTMLButtonElement>(null);
  const finalFocus = () => (opener.current?.isConnected ? opener.current : fallback.current);
  const names = (ids: readonly Sample[]) => ids.map((id) => texts.samples[id]).join(", ");
  const catalog = useMemo(() => commandsOf(texts, selected, () => setPending(selected)), [texts, selected]);
  const [palette, setPalette] = useState(false);
  const [filter, setFilter] = useState<PaletteFilter>("all");
  // Only the IDs of the palette's commands are remembered.
  const allowed = useMemo(
    () => scopes.flatMap((scope) => catalog.items(scope, "palette").map((item) => item.id)),
    [catalog],
  );
  const [memory] = useState(() => createCommandMemory(browserStorage(), COMMANDS_KEY));
  const [remembered, setRemembered] = useState(() => memory.read(allowed));
  const keyNames = t.ui.commandPalette.keys;
  // One key runs one action at most. The open palette holds the keys and closes on Ctrl+K or ⌘K; another open
  // dialog or menu holds them too. Then the file list while it has the focus, then the page, which opens the
  // palette, then the app. Fields keep the keys that edit text.
  const fileList = useRef<HTMLDivElement>(null);
  const paletteOpen = useRef(palette);
  useEffect(() => {
    paletteOpen.current = palette;
  }, [palette]);
  useEffect(() => {
    const remove = [
      router.add({
        layer: "dialog",
        active: () => paletteOpen.current,
        claims: (keys) => sameShortcut(keys, PALETTE_SHORTCUT, router.platform),
        run: () => {
          setPalette(false);
          return true;
        },
      }),
      router.add(catalog.binding("app", "app")),
      router.add({
        layer: "page",
        claims: (keys) => sameShortcut(keys, PALETTE_SHORTCUT, router.platform),
        run: () => {
          setPalette(true);
          return true;
        },
      }),
      router.add(catalog.binding("component", "files", { element: () => fileList.current })),
    ];
    return () => remove.forEach((stop) => stop());
  }, [catalog]);
  return (
    <>
      {/* @bodyshell-example context-menu */}
      <ContextMenu
        disabled={!files.length}
        onOpenChange={(open, { event }) => {
          if (!open) {
            setTarget(undefined);
            return;
          }
          const button =
            event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-file-id]") : null;
          const id = files.find((file) => file === button?.dataset.fileId);
          const next = id && !selected.includes(id) ? [id] : selected;
          opener.current = button ?? fallback.current;
          setSelected(next);
          setTarget(next);
        }}
      >
        {files.length > 0 && (
          <ContextMenuTrigger tabIndex={-1} className="space-y-2 rounded-lg border border-dashed p-3 text-sm">
            <p className="font-medium">{texts.rightClick}</p>
            <p className="text-xs text-muted-foreground">{texts.selectionHint}</p>
            <div ref={fileList} className={layout === "grid" ? "grid grid-cols-3 gap-1" : "grid gap-1"}>
              {files.map((id) => (
                <Button
                  key={id}
                  ref={id === selected[0] ? fallback : undefined}
                  data-file-id={id}
                  variant={selected.includes(id) ? "secondary" : "ghost"}
                  aria-pressed={selected.includes(id)}
                  className={layout === "grid" ? "h-auto min-w-0 flex-col" : "justify-start"}
                  onClick={() => {
                    if (target) return;
                    if (!selected.includes(id)) setSelected([...selected, id]);
                    else if (selected.length > 1) setSelected(selected.filter((file) => file !== id));
                  }}
                >
                  {selected.includes(id) ? <CheckIcon /> : <FileTextIcon />}
                  <span className="truncate">{extensions ? texts.samples[id] : texts.samples[id].split(".")[0]}</span>
                </Button>
              ))}
            </div>
          </ContextMenuTrigger>
        )}
        <ContextMenuContent finalFocus={() => (pending ? false : finalFocus())}>
          <ContextMenuGroup>
            <ContextMenuLabel>{names(target ?? selected)}</ContextMenuLabel>
            <ContextMenuSubmenu>
              <ContextMenuSubmenuTrigger>{texts.view}</ContextMenuSubmenuTrigger>
              <ContextMenuContent aria-label={texts.view}>
                <ContextMenuCheckboxItem checked={extensions} onCheckedChange={setExtensions} closeOnClick={false}>
                  {texts.extensions}
                </ContextMenuCheckboxItem>
                <ContextMenuSeparator />
                <ContextMenuRadioGroup value={layout} onValueChange={setLayout} aria-label={texts.view}>
                  <ContextMenuRadioItem value="list">{texts.list}</ContextMenuRadioItem>
                  <ContextMenuRadioItem value="grid">{texts.grid}</ContextMenuRadioItem>
                </ContextMenuRadioGroup>
              </ContextMenuContent>
            </ContextMenuSubmenu>
            {catalog.items("files", "context").map((item) => (
              <Fragment key={item.id}>
                {item.separated && <ContextMenuSeparator />}
                <ContextMenuItem
                  disabled={item.disabled}
                  disabledReason={item.id === "pin" ? texts.pinReason : texts.oneFile}
                  variant={item.danger ? "destructive" : "default"}
                  onClick={() => {
                    if (target !== selected) notify(texts.stale, "warning");
                    else catalog.run("files", "context", item.id);
                  }}
                >
                  {item.icon}
                  {item.label}
                  {item.shortcut && (
                    <ContextMenuShortcut>{shortcutText(item.shortcut, { names: keyNames })}</ContextMenuShortcut>
                  )}
                </ContextMenuItem>
              </Fragment>
            ))}
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>
      <Dialog open={!!pending} onOpenChange={(open) => !open && setPending(undefined)}>
        <DialogContent labels={t.ui.dialog} finalFocus={finalFocus}>
          <DialogHeader>
            <DialogTitle>{texts.confirmDelete}</DialogTitle>
            <DialogDescription>{texts.deleteWarning(names(pending ?? []))}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t.ui.confirm.cancel}</DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                setPending(undefined);
                if (pending !== selected) {
                  notify(texts.stale, "warning");
                  return;
                }
                const remaining = files.filter((file) => !pending.includes(file));
                const index = files.indexOf(selected[0]!);
                const next = remaining.find((file) => files.indexOf(file) > index) ?? remaining.at(-1);
                setFiles(remaining);
                setSelected(next ? [next] : []);
                notify(texts.deleted);
              }}
            >
              {texts.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {files.length < samples.length && (
        <Button
          variant="outline"
          ref={files.length ? undefined : fallback}
          onClick={() => {
            setFiles(samples);
            setSelected([samples[0]]);
            requestAnimationFrame(() => fallback.current?.focus());
          }}
        >
          {texts.restore}
        </Button>
      )}
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example command-palette */}
      <Row>
        <Button variant="outline" onClick={() => setPalette(true)}>
          {texts.openPalette}
        </Button>
        <span className="flex gap-1">
          {formatShortcut(PALETTE_SHORTCUT, { names: keyNames }).map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
        <CommandPalette
          groups={filter === "all" ? scopes.flatMap((scope) => catalog.groups(scope)) : catalog.groups(filter)}
          open={palette}
          onOpenChange={setPalette}
          onSelect={(id) => {
            if (scopes.some((scope) => catalog.run(scope, "palette", id))) setRemembered(memory.record(id, allowed));
          }}
          labels={t.ui.commandPalette}
          favourites={remembered.favourites}
          recent={remembered.recent}
          onToggleFavourite={(id) => setRemembered(memory.toggleFavourite(id, allowed))}
          onClearHistory={() => setRemembered(memory.clearHistory(allowed))}
          filters={[
            { id: "all", label: texts.commands.all },
            { id: "files", label: texts.commands.files },
            { id: "app", label: texts.commands.app },
          ]}
          filter={filter}
          onFilterChange={(id) => setFilter(id === "files" || id === "app" ? id : "all")}
        />
      </Row>
      {/* @bodyshell-example-end */}
    </>
  );
}

function Surfaces() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.surfaces;
  return (
    <Section title={t.gallery.interfaceDemo.sections.surfaces}>
      {/* @bodyshell-example sheet */}
      <Row>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>{texts.openSheet}</SheetTrigger>
          <SheetContent labels={t.ui.sheet}>
            <SheetHeader>
              <SheetTitle>{texts.filters}</SheetTitle>
              <SheetDescription>{texts.filtersText}</SheetDescription>
            </SheetHeader>
            <p className="text-muted-foreground">{texts.sheetContent}</p>
            <SheetFooter>
              <SheetClose render={<Button />}>{texts.apply}</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>{texts.fromBottom}</SheetTrigger>
          <SheetContent side="bottom" size="40vh" labels={t.ui.sheet}>
            <SheetHeader>
              <SheetTitle>{texts.details}</SheetTitle>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example hover-card */}
      <p className="text-sm">
        {texts.builtOn}{" "}
        <HoverCard>
          <HoverCardTrigger href="https://base-ui.com" className="font-medium underline underline-offset-4">
            Base UI
          </HoverCardTrigger>
          <HoverCardContent>
            <p className="font-medium">Base UI</p>
            <p className="text-muted-foreground">{texts.baseUi}</p>
          </HoverCardContent>
        </HoverCard>
        .
      </p>
      {/* @bodyshell-example-end */}
      <FileActions />
      {/* @bodyshell-example toast */}
      {/* ToastHost is placed once, in Layout.tsx; notify() shows a notice from anywhere. */}
      <Row>
        <Button variant="outline" onClick={() => notify(texts.toasts.saved, "success")}>
          {texts.toasts.success}
        </Button>
        <Button variant="outline" onClick={() => notify(texts.toasts.ready)}>
          {texts.toasts.info}
        </Button>
        <Button variant="outline" onClick={() => notify(texts.toasts.full, "warning")}>
          {texts.toasts.warning}
        </Button>
        <Button variant="outline" onClick={() => notify(texts.toasts.failed, "danger")}>
          {texts.toasts.error}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            notify(texts.toasts.draftDeleted, "info", 6000, {
              label: texts.toasts.undo,
              onClick: () => notify(texts.toasts.draftBack, "success"),
            })
          }
        >
          {texts.toasts.withAction}
        </Button>
      </Row>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

type Role = keyof Texts["data"]["roles"];

interface Member {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
  readonly tasks: number;
  readonly active: boolean;
}

const MEMBERS: ReadonlyArray<Member> = [
  { id: "1", name: "Ada Martin", role: "design", tasks: 12, active: true },
  { id: "2", name: "Louis Petit", role: "development", tasks: 8, active: true },
  { id: "3", name: "Chloé Bernard", role: "research", tasks: 3, active: false },
  { id: "4", name: "Hugo Laurent", role: "development", tasks: 21, active: true },
  { id: "5", name: "Émilie Roux", role: "support", tasks: 5, active: true },
  { id: "6", name: "Bruno Garnier", role: "design", tasks: 0, active: false },
  { id: "7", name: "Inès Faure", role: "research", tasks: 9, active: true },
  { id: "8", name: "Gabriel Morel", role: "support", tasks: 14, active: false },
  { id: "9", name: "Diane Lefèvre", role: "development", tasks: 6, active: true },
  { id: "10", name: "Jules Mercier", role: "design", tasks: 2, active: true },
];

/** A member as the table shows it: the role in the language in use, so that it sorts in that language. */
type MemberRow = Omit<Member, "role"> & { readonly role: string };

function columnsOf(texts: Texts["data"]): ReadonlyArray<TableColumn<MemberRow>> {
  return [
    { key: "name", label: texts.columns.name, sortable: true },
    { key: "role", label: texts.columns.role, sortable: true },
    { key: "tasks", label: texts.columns.tasks, align: "end", width: "6rem", sortable: true },
    {
      key: "active",
      label: texts.columns.status,
      align: "center",
      cell: (member) => (
        <Badge variant={member.active ? "secondary" : "outline"}>{member.active ? texts.active : texts.away}</Badge>
      ),
      sortable: true,
      // Active first, going up.
      compare: (a, b) => Number(b.active) - Number(a.active),
    },
  ];
}

function Data() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.data;
  const columns = columnsOf(texts);
  const rows: ReadonlyArray<MemberRow> = MEMBERS.map((member) => ({ ...member, role: texts.roles[member.role] }));
  const [member, setMember] = useState<string | null>("2");
  const [opened, setOpened] = useState<string | undefined>(undefined);
  const name = (id: string | null | undefined) => MEMBERS.find((row) => row.id === id)?.name;
  return (
    <Section title={t.gallery.interfaceDemo.sections.data}>
      {/* @bodyshell-example data-table */}
      <Caption>{texts.tableHint(name(member), opened === undefined ? undefined : name(opened))}</Caption>
      <DataTable
        columns={columns}
        rows={rows}
        rowKey="id"
        caption={texts.caption}
        labels={t.ui.table}
        selectable
        selectedKey={member}
        onSelectedKeyChange={setMember}
        onOpen={setOpened}
        className="max-h-64"
      />
      <DataTable columns={columns.slice(0, 3)} rows={rows.slice(0, 3)} rowKey="id" labels={t.ui.table} />
      <DataTable columns={columns} rows={[]} rowKey="id" labels={t.ui.table} />
      {/* @bodyshell-example-end */}
      <Lists />
    </Section>
  );
}

function documentsOf(texts: Texts["data"]["documentItems"]): ReadonlyArray<ListItem> {
  return [
    { value: "report", ...texts.report, icon: <FileTextIcon /> },
    { value: "brand", ...texts.brand, icon: <FileTextIcon /> },
    { value: "budget", ...texts.budget, icon: <FileSpreadsheetIcon /> },
    { value: "contracts", ...texts.contracts, icon: <FolderIcon /> },
    { value: "review", ...texts.review, icon: <PresentationIcon /> },
    { value: "expenses", ...texts.expenses, icon: <FileSpreadsheetIcon /> },
    { value: "notes", ...texts.notes, icon: <FileTextIcon /> },
    { value: "old", ...texts.old, icon: <FileArchiveIcon />, disabled: true },
    { value: "photos", ...texts.photos, icon: <ImageIcon /> },
  ];
}

function topicsOf(texts: Texts["data"]["topicItems"]): ReadonlyArray<ListItem> {
  return [
    { value: "mentions", label: texts.mentions },
    { value: "replies", label: texts.replies },
    { value: "members", label: texts.members },
    { value: "releases", label: texts.releases },
    { value: "security", label: texts.security, disabled: true },
    { value: "digest", label: texts.digest },
  ];
}

function Lists() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.data;
  const documents = documentsOf(texts.documentItems);
  const [picked, setPicked] = useState<Array<string>>(["budget"]);
  const [hidden, setHidden] = useState<string>();
  const [swapped, setSwapped] = useState(false);
  const visible = documents.filter((item) => item.value !== hidden);
  if (swapped) visible.unshift(...visible.splice(0, 2).reverse());
  const [opened, setOpened] = useState<string | undefined>(undefined);
  const [topics, setTopics] = useState<Array<string>>(["mentions", "replies"]);
  const name = (value: string | undefined) => documents.find((item) => item.value === value)?.label;
  return (
    <>
      {/* @bodyshell-example list */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>{texts.oneHint(opened === undefined ? undefined : name(opened))}</Caption>
          <List
            items={visible}
            value={picked}
            onValueChange={setPicked}
            onOpen={setOpened}
            label={texts.documents}
            labels={t.ui.list}
            className="max-h-56"
          />
          <Row>
            <Button size="sm" variant="outline" onClick={() => setSwapped(!swapped)}>
              {texts.swap}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setHidden(hidden ? undefined : visible.find((item) => !picked.includes(item.value))?.value)
              }
            >
              {hidden ? texts.restoreRow : texts.hideRow}
            </Button>
          </Row>
        </div>
        <div className="grid content-start gap-2">
          <Caption>{texts.severalHint}</Caption>
          <List
            items={topicsOf(texts.topicItems)}
            value={topics}
            onValueChange={setTopics}
            multiple
            label={texts.notifyAbout}
            labels={t.ui.list}
          />
          <Caption>{texts.selected(topics.length)}</Caption>
        </div>
      </div>
      <List items={[]} value={[]} onValueChange={() => {}} label={texts.archived} labels={t.ui.list} />
      {/* @bodyshell-example-end */}
    </>
  );
}

/** What stands for a panel's content in the example. */
function Pane({ children }: { readonly children: ReactNode }) {
  return <div className="grid h-full place-items-center p-2 text-sm text-muted-foreground">{children}</div>;
}

function Panels() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.panels;
  return (
    <Section title={t.gallery.interfaceDemo.sections.panels}>
      {/* @bodyshell-example resizable */}
      {/* A panel with no size shares the room the sized ones leave; a group in a panel splits it the other way. */}
      <ResizablePanels
        direction="vertical"
        storageKey={`${PANELS_KEY}.gallery`}
        labels={t.ui.resizable}
        className="h-72 rounded-lg border"
        panels={[
          {
            id: "top",
            min: 96,
            content: (
              <ResizablePanels
                storageKey={`${PANELS_KEY}.gallery.top`}
                labels={t.ui.resizable}
                className="h-full"
                panels={[
                  {
                    id: "library",
                    name: texts.library,
                    size: 160,
                    min: 120,
                    max: 320,
                    collapsible: true,
                    content: <Pane>{texts.library}</Pane>,
                  },
                  { id: "preview", name: texts.preview, min: 160, content: <Pane>{texts.preview}</Pane> },
                  {
                    id: "inspector",
                    name: texts.inspector,
                    size: 180,
                    min: 140,
                    max: 280,
                    content: <Pane>{texts.inspector}</Pane>,
                  },
                ]}
              />
            ),
          },
          {
            id: "timeline",
            name: texts.timeline,
            size: 96,
            min: 64,
            max: 200,
            collapsible: true,
            content: <Pane>{texts.timeline}</Pane>,
          },
        ]}
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

/** What the example takes: pictures and PDF files, 2 MB each at most, six files in all. */
const UPLOAD_ACCEPT = ["image/*", ".pdf"];
const UPLOAD_RULES: UploadRules = { accept: UPLOAD_ACCEPT, maxSize: 2 * 1024 * 1024, maxFiles: 6 };

type UploadTexts = Texts["uploads"];

/**
 * Stands for the application's own upload: it goes on step by step, and a file whose name holds the word for
 * "fail" of the language in use (`failWord`) fails halfway. The queue reads the function once, so it reads the
 * texts when a file is sent.
 */
const pretendSend =
  (texts: () => UploadTexts): SendFile<File> =>
  (file, { onProgress, signal }) =>
    new Promise((resolve, reject) => {
      let sent = 0;
      const timer = setInterval(() => {
        sent += 0.1;
        if (file.name.includes(texts().failWord) && sent > 0.5) {
          clearInterval(timer);
          reject(new Error(texts().refused));
        } else if (sent >= 1) {
          clearInterval(timer);
          resolve();
        } else {
          onProgress(sent);
        }
      }, 200);
      signal.addEventListener("abort", () => {
        clearInterval(timer);
        reject(new DOMException("Stopped", "AbortError"));
      });
    });

/** Files made here, so that the example needs none of yours: two go through, one fails, the rules refuse two. */
const sampleFiles = (names: UploadTexts["files"]): File[] => [
  new File([new Uint8Array(380_000)], names.portrait, { type: "image/png" }),
  new File([new Uint8Array(1_200_000)], names.contract, { type: "application/pdf" }),
  new File([new Uint8Array(640_000)], names.failing, { type: "application/pdf" }),
  new File([new Uint8Array(3_400_000)], names.poster, { type: "image/png" }),
  new File(["A few words."], names.notes, { type: "text/plain" }),
];

function Uploads() {
  const { t, language } = useI18n();
  const texts = t.gallery.interfaceDemo.uploads;
  const current = useRef(texts);
  useEffect(() => {
    current.current = texts;
  }, [texts]);
  const uploads = useUploads(
    pretendSend(() => current.current),
    { rules: UPLOAD_RULES, concurrent: 2 },
  );
  return (
    <Section title={t.gallery.interfaceDemo.sections.uploads}>
      {/* @bodyshell-example dropzone */}
      {/* Every file goes to the queue of uploads, which applies the rules and sends with the application's function. */}
      <Dropzone onFiles={uploads.add} accept={UPLOAD_ACCEPT} hint={texts.hint} labels={t.ui.dropzone} />
      {/* @bodyshell-example-end */}
      <Row>
        <Button variant="outline" onClick={() => uploads.add(sampleFiles(texts.files))}>
          {texts.addSamples}
        </Button>
        <Button variant="ghost" onClick={uploads.clear}>
          {texts.clear}
        </Button>
      </Row>
      {/* @bodyshell-example upload-list */}
      <UploadList
        items={uploads.items}
        onCancel={uploads.cancel}
        onRetry={uploads.retry}
        onRemove={uploads.remove}
        locale={language}
        labels={t.ui.uploads}
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

/** The ranges the period picker offers beside its calendar: it names them and counts their days itself. */
const PRESETS = ["today", "last7Days", "last30Days", "thisMonth", "lastMonth"] as const;

function Dates() {
  const { t, language } = useI18n();
  const now = today();
  const [day, setDay] = useState<IsoDate | null>(now);
  const [period, setPeriod] = useState<DateRange | null>(null);
  const [due, setDue] = useState<IsoDate | null>(null);
  const [stay, setStay] = useState<DateRange | null>(() => presetRange("last7Days", now, firstDayOfWeek(language)));
  return (
    <Section title={t.gallery.interfaceDemo.sections.dates}>
      <div className="flex flex-wrap items-start gap-6">
        {/* @bodyshell-example calendar */}
        {/* A day is written "2026-12-04"; with mode="range", two picks make a range. */}
        <Calendar value={day} onValueChange={setDay} locale={language} labels={t.ui.calendar} />
        <Calendar mode="range" value={period} onValueChange={setPeriod} locale={language} labels={t.ui.calendar} />
        {/* @bodyshell-example-end */}
      </div>
      <Row>
        {/* @bodyshell-example date-picker */}
        <DatePicker value={due} onValueChange={setDue} clearable locale={language} labels={t.ui.datePicker} />
        <DatePicker
          mode="range"
          value={stay}
          onValueChange={setStay}
          presets={PRESETS}
          clearable
          locale={language}
          labels={t.ui.datePicker}
        />
        {/* @bodyshell-example-end */}
      </Row>
      {/* @bodyshell-example mini-calendar */}
      <MiniCalendar value={day} onValueChange={setDay} locale={language} labels={t.ui.miniCalendar} />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

// The order is kept by id; the labels come from the messages when the lists are drawn.
const CHAPTERS: ReadonlyArray<SortableItem> = [
  { id: "intro", label: "intro" },
  { id: "setup", label: "setup" },
  { id: "project", label: "project" },
  { id: "share", label: "share" },
];

const BOARD: ReadonlyArray<KanbanColumn<SortableItem>> = [
  {
    id: "todo",
    title: "todo",
    items: [
      { id: "storyboard", label: "storyboard" },
      { id: "voice", label: "voice" },
      { id: "music", label: "music" },
    ],
  },
  { id: "doing", title: "doing", items: [{ id: "script", label: "script" }] },
  { id: "done", title: "done", items: [{ id: "brief", label: "brief" }] },
];

function Ordering() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.ordering;
  const [chapters, setChapters] = useState(CHAPTERS);
  const [board, setBoard] = useState(BOARD);
  const columnNames = texts.columns as Readonly<Record<string, string>>;
  const named = board.map((column) => ({
    ...column,
    title: columnNames[column.id] ?? column.title,
    items: relabel(column.items, texts.cards),
  }));
  return (
    <Section title={t.gallery.interfaceDemo.sections.ordering}>
      {/* @bodyshell-example sortable-list */}
      {/* Each item has an id and a label, which names its handle and what is said of its moves. */}
      <SortableList
        items={relabel(chapters, texts.chapterItems)}
        onItemsChange={setChapters}
        label={texts.chapters}
        labels={t.ui.sortable}
        className="max-w-sm"
      />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example kanban */}
      <Kanban columns={named} onColumnsChange={setBoard} labels={t.ui.sortable} />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const HOUR = 3_600_000;

/** Notifications that came before the page opened: two today, unread, and two older, read. */
type NotificationTexts = Texts["notifications"];

function sampleNotifications(now: number, texts: NotificationTexts): NewNotification[] {
  return [
    {
      ...texts.render,
      tone: "success",
      at: now - 0.2 * HOUR,
      actions: [{ id: "open", label: texts.actions.open }],
    },
    {
      ...texts.mention,
      at: now - 1.5 * HOUR,
      actions: [{ id: "reply", label: texts.actions.reply }],
    },
    { ...texts.quota, tone: "danger", at: now - 26 * HOUR, read: true },
    { ...texts.version, at: now - 74 * HOUR, read: true },
  ];
}

function Notifications() {
  const { t, language } = useI18n();
  const texts = t.gallery.interfaceDemo.notifications;
  // One store for the section: the bell and the list below show the same notifications. One added with
  // the toast option also shows as a toast. The samples are in the language in use: a new language
  // starts the store over.
  const notificationStore = useMemo(
    () =>
      createNotificationStore({
        toast: (item) => notify(item.title, item.tone),
        initial: sampleNotifications(Date.now(), texts),
      }),
    [texts],
  );
  const items = useNotifications(notificationStore);
  const actions = texts.actions as Readonly<Record<string, string>>;
  const act = (id: string, action: string) =>
    notify(texts.acted(actions[action] ?? action, items.find((item) => item.id === id)?.title ?? id));
  return (
    <Section title={t.gallery.interfaceDemo.sections.notifications}>
      <Row>
        {/* @bodyshell-example notification-center */}
        {/* The store is the application's; the bell counts its unread notifications. */}
        <NotificationCenter store={notificationStore} onAction={act} locale={language} labels={t.ui.notifications} />
        {/* @bodyshell-example-end */}
        <Button variant="outline" onClick={() => notificationStore.add(texts.exported)}>
          {texts.add}
        </Button>
        <Button
          variant="outline"
          onClick={() => notificationStore.add({ ...texts.failed, tone: "danger" }, { toast: true })}
        >
          {texts.addToast}
        </Button>
      </Row>
      {/* @bodyshell-example notification-list */}
      <NotificationList
        items={items}
        onMarkRead={notificationStore.markRead}
        onMarkAllRead={notificationStore.markAllRead}
        onRemove={notificationStore.remove}
        onAction={act}
        locale={language}
        labels={t.ui.notifications}
        className="max-w-md rounded-lg border p-3"
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

export function ControlsMore() {
  return (
    <>
      <FormControls />
      <Navigation />
      <Surfaces />
      <Data />
      <Panels />
      <Uploads />
      <Dates />
      <Ordering />
      <Notifications />
    </>
  );
}
