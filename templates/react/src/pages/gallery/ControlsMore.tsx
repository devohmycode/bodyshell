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
import { type ReactNode, useEffect, useState } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../../components/ui/accordion.tsx";
import { Badge } from "../../components/ui/badge.tsx";
import { Breadcrumb, type Crumb } from "../../components/ui/breadcrumb.tsx";
import { Button } from "../../components/ui/button.tsx";
import { Calendar } from "../../components/ui/calendar.tsx";
import { Combobox, type ComboOption } from "../../components/ui/combobox.tsx";
import { type CommandGroup, CommandPalette } from "../../components/ui/command-palette.tsx";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "../../components/ui/context-menu.tsx";
import { DataTable, type TableColumn } from "../../components/ui/data-table.tsx";
import { DatePicker } from "../../components/ui/date-picker.tsx";
import { Dropzone } from "../../components/ui/dropzone.tsx";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../components/ui/hover-card.tsx";
import { Kanban, type KanbanColumn } from "../../components/ui/kanban.tsx";
import { Kbd } from "../../components/ui/kbd.tsx";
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
import { useI18n } from "../../i18n/index.ts";
import { PANELS_KEY } from "../../preferences.ts";
import { Caption, Row, Section } from "./parts.tsx";

const LAYOUTS: ReadonlyArray<SegmentedOption> = [
  { value: "grid", label: "Grid" },
  { value: "list", label: "List" },
  { value: "columns", label: "Columns" },
];

const SYNC: ReadonlyArray<RadioOption> = [
  { value: "always", label: "Always", description: "Also on a metered connection." },
  { value: "wifi", label: "On Wi-Fi only" },
  { value: "never", label: "Never", description: "Sync is started by hand." },
];

const LANGUAGES: ReadonlyArray<ComboOption> = [
  { value: "fr", label: "French" },
  { value: "en", label: "English" },
  { value: "de", label: "German" },
  { value: "es", label: "Spanish" },
  { value: "it", label: "Italian" },
  { value: "ja", label: "Japanese", disabled: true },
];

function FormControls() {
  const { t } = useI18n();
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
    <Section title="Form controls">
      {/* @bodyshell-example number-field */}
      <Row>
        <NumberField label="Quantity" value={quantity} onValueChange={setQuantity} min={0} max={99} labels={t.ui.number} />
        <NumberField
          label="Share"
          value={share}
          onValueChange={setShare}
          min={0}
          max={1}
          step={0.05}
          format={{ style: "percent" }}
          hint="From 0 to 100%."
          labels={t.ui.number}
        />
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example slider */}
      <div className="grid gap-1.5">
        <Caption>Volume: {volume}%</Caption>
        <Slider label="Volume" value={volume} onValueChange={setVolume} min={0} max={100} step={1} />
      </div>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example segmented-control */}
      <SegmentedControl label="Layout" options={LAYOUTS} value={layout} onValueChange={setLayout} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example radio-group */}
      <RadioGroup label="Sync" options={SYNC} value={sync} onValueChange={setSync} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example toggle-button */}
      <Row>
        <ToggleButton size="icon" label="Bold" pressed={bold} onPressedChange={setBold}>
          <BoldIcon />
        </ToggleButton>
        <ToggleButton size="icon" label="Italic" pressed={italic} onPressedChange={setItalic}>
          <ItalicIcon />
        </ToggleButton>
        <ToggleButton pressed={pinned} onPressedChange={setPinned}>
          <PinIcon />
          {pinned ? "Pinned" : "Pin"}
        </ToggleButton>
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example tags-input */}
      <TagsInput
        label="Topics"
        value={topics}
        onValueChange={setTopics}
        placeholder="Add a topic"
        hint="Enter or a comma adds one; five at most."
        max={5}
        labels={t.ui.tags}
      />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example pin-input */}
      <div className="grid gap-1.5">
        <Caption>Verification code{code.length === 6 ? ": complete" : ""}</Caption>
        <PinInput
          label="Verification code"
          value={code}
          onValueChange={setCode}
          onComplete={(value) => notify(`Code ${value} entered`, "success")}
          labels={t.ui.pin}
        />
      </div>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example rating */}
      <div className="grid gap-1.5">
        <Caption>Rating: {rating} of 5</Caption>
        <Rating label="Rating" value={rating} onValueChange={setRating} clearable labels={t.ui.rating} />
      </div>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example combobox */}
      <Combobox label="Language" options={LANGUAGES} value={language} onValueChange={setLanguage} labels={t.ui.combo} />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const TRAIL: ReadonlyArray<Crumb> = [
  { label: "Home" },
  { label: "Projects" },
  { label: "Bodyshell" },
  { label: "Templates" },
  { label: "React" },
  { label: "Components" },
];

const STEPS: ReadonlyArray<StepEntry> = [
  { title: "Account", description: "Name and email" },
  { title: "Workspace", description: "Its name and members" },
  { title: "Billing" },
  { title: "Done" },
];

function Navigation() {
  const { t } = useI18n();
  const [page, setPage] = useState(4);
  const [step, setStep] = useState(2);
  return (
    <Section title="Navigation">
      {/* @bodyshell-example breadcrumb */}
      <Breadcrumb
        items={TRAIL}
        max={4}
        onSelect={(index) => notify(`Go to ${TRAIL[index]?.label ?? ""}`)}
        labels={t.ui.breadcrumb}
      />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example pagination */}
      <Pagination total={230} page={page} onPageChange={setPage} labels={t.ui.pagination} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example stepper */}
      <Stepper label="Set-up" steps={STEPS} value={step} onValueChange={setStep} labels={t.ui.stepper} />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example accordion */}
      <Accordion defaultValue={["shipping"]}>
        <AccordionItem value="shipping">
          <AccordionTrigger>Shipping</AccordionTrigger>
          <AccordionContent>Orders leave within two working days.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>Returns</AccordionTrigger>
          <AccordionContent>Thirty days to change your mind, free of charge.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="support" disabled>
          <AccordionTrigger>Support (soon)</AccordionTrigger>
          <AccordionContent>Opens next month.</AccordionContent>
        </AccordionItem>
      </Accordion>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const COMMANDS: ReadonlyArray<CommandGroup> = [
  {
    label: "Files",
    items: [
      { id: "new-file", label: "New file", icon: <FilePlusIcon />, shortcut: ["Ctrl", "N"] },
      { id: "copy-path", label: "Copy the path", icon: <CopyIcon />, keywords: "clipboard" },
    ],
  },
  {
    label: "App",
    items: [
      { id: "settings", label: "Settings", icon: <SettingsIcon />, shortcut: ["Ctrl", ","] },
      { id: "rename", label: "Rename the workspace", icon: <PencilIcon />, disabled: true },
    ],
  },
];

function Surfaces() {
  const { t } = useI18n();
  const [palette, setPalette] = useState(false);
  // Ctrl+K (⌘K on a Mac) opens the palette.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Section title="Surfaces">
      {/* @bodyshell-example sheet */}
      <Row>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>Open a sheet</SheetTrigger>
          <SheetContent labels={t.ui.sheet}>
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription>Narrow the list down.</SheetDescription>
            </SheetHeader>
            <p className="text-muted-foreground">The content of the sheet goes here.</p>
            <SheetFooter>
              <SheetClose render={<Button />}>Apply</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>From the bottom</SheetTrigger>
          <SheetContent side="bottom" size="40vh" labels={t.ui.sheet}>
            <SheetHeader>
              <SheetTitle>Details</SheetTitle>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example hover-card */}
      <p className="text-sm">
        Built on{" "}
        <HoverCard>
          <HoverCardTrigger href="https://base-ui.com" className="font-medium underline underline-offset-4">
            Base UI
          </HoverCardTrigger>
          <HoverCardContent>
            <p className="font-medium">Base UI</p>
            <p className="text-muted-foreground">Unstyled components for accessible interfaces.</p>
          </HoverCardContent>
        </HoverCard>
        .
      </p>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example context-menu */}
      <ContextMenu>
        <ContextMenuTrigger className="grid h-24 place-items-center rounded-lg border border-dashed text-sm text-muted-foreground">
          Right-click here, or press and hold
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuGroup>
            <ContextMenuLabel>File</ContextMenuLabel>
            <ContextMenuItem onClick={() => notify("Renamed")}>
              <PencilIcon />
              Rename
              <ContextMenuShortcut>F2</ContextMenuShortcut>
            </ContextMenuItem>
            <ContextMenuItem onClick={() => notify("Copied")}>
              <CopyIcon />
              Copy
            </ContextMenuItem>
            <ContextMenuItem disabled>
              <PinIcon />
              Pin
            </ContextMenuItem>
          </ContextMenuGroup>
          <ContextMenuSeparator />
          <ContextMenuItem variant="destructive" onClick={() => notify("Deleted", "danger")}>
            <Trash2Icon />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example command-palette */}
      <Row>
        <Button variant="outline" onClick={() => setPalette(true)}>
          Open the command palette
        </Button>
        <span className="flex gap-1">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </span>
        <CommandPalette
          groups={COMMANDS}
          open={palette}
          onOpenChange={setPalette}
          onSelect={(id) => notify(`Ran ${id}`)}
          labels={t.ui.commandPalette}
        />
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example toast */}
      {/* ToastHost is placed once, in Layout.tsx; notify() shows a notice from anywhere. */}
      <Row>
        <Button variant="outline" onClick={() => notify("Settings saved", "success")}>
          Success
        </Button>
        <Button variant="outline" onClick={() => notify("A new version is ready")}>
          Information
        </Button>
        <Button variant="outline" onClick={() => notify("The disk is almost full", "warning")}>
          Warning
        </Button>
        <Button variant="outline" onClick={() => notify("The file could not be saved", "danger")}>
          Error
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            notify("The draft was deleted", "info", 6000, {
              label: "Undo",
              onClick: () => notify("The draft is back", "success"),
            })
          }
        >
          With an action
        </Button>
      </Row>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

interface Member {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly tasks: number;
  readonly active: boolean;
}

const MEMBERS: ReadonlyArray<Member> = [
  { id: "1", name: "Ada Martin", role: "Design", tasks: 12, active: true },
  { id: "2", name: "Louis Petit", role: "Development", tasks: 8, active: true },
  { id: "3", name: "Chloé Bernard", role: "Research", tasks: 3, active: false },
  { id: "4", name: "Hugo Laurent", role: "Development", tasks: 21, active: true },
  { id: "5", name: "Émilie Roux", role: "Support", tasks: 5, active: true },
  { id: "6", name: "Bruno Garnier", role: "Design", tasks: 0, active: false },
  { id: "7", name: "Inès Faure", role: "Research", tasks: 9, active: true },
  { id: "8", name: "Gabriel Morel", role: "Support", tasks: 14, active: false },
  { id: "9", name: "Diane Lefèvre", role: "Development", tasks: 6, active: true },
  { id: "10", name: "Jules Mercier", role: "Design", tasks: 2, active: true },
];

const COLUMNS: ReadonlyArray<TableColumn<Member>> = [
  { key: "name", label: "Name", sortable: true },
  { key: "role", label: "Role", sortable: true },
  { key: "tasks", label: "Tasks", align: "end", width: "6rem", sortable: true },
  {
    key: "active",
    label: "Status",
    align: "center",
    cell: (member) => (
      <Badge variant={member.active ? "secondary" : "outline"}>{member.active ? "Active" : "Away"}</Badge>
    ),
    sortable: true,
    // Active first, going up.
    compare: (a, b) => Number(b.active) - Number(a.active),
  },
];

function Data() {
  const { t } = useI18n();
  const [member, setMember] = useState<string | null>("2");
  const [opened, setOpened] = useState<string | undefined>(undefined);
  const name = (id: string | null | undefined) => MEMBERS.find((row) => row.id === id)?.name;
  return (
    <Section title="Data">
      {/* @bodyshell-example data-table */}
      <Caption>
        A header sorts the rows, up then down. A click, the arrows, Home or End select a row; Enter or a double
        click opens it; up from the first row reaches the headers. Selected: {name(member) ?? "none"}.
        {opened === undefined ? "" : ` Opened: ${name(opened)}.`}
      </Caption>
      <DataTable
        columns={COLUMNS}
        rows={MEMBERS}
        rowKey="id"
        caption="The members of the team"
        labels={t.ui.table}
        selectable
        selectedKey={member}
        onSelectedKeyChange={setMember}
        onOpen={setOpened}
        className="max-h-64"
      />
      <DataTable columns={COLUMNS.slice(0, 3)} rows={MEMBERS.slice(0, 3)} rowKey="id" labels={t.ui.table} />
      <DataTable columns={COLUMNS} rows={[]} rowKey="id" labels={t.ui.table} />
      {/* @bodyshell-example-end */}
      <Lists />
    </Section>
  );
}

const DOCUMENTS: ReadonlyArray<ListItem> = [
  { value: "report", label: "Annual report", description: "PDF · 2.4 MB", icon: <FileTextIcon /> },
  { value: "brand", label: "Brand guide", description: "PDF · 8.1 MB", icon: <FileTextIcon /> },
  { value: "budget", label: "Budget 2027", description: "Spreadsheet · 180 KB", icon: <FileSpreadsheetIcon /> },
  { value: "contracts", label: "Contracts", description: "Folder · 14 items", icon: <FolderIcon /> },
  { value: "review", label: "Design review", description: "Slides · 5.6 MB", icon: <PresentationIcon /> },
  { value: "expenses", label: "Expenses", description: "Spreadsheet · 96 KB", icon: <FileSpreadsheetIcon /> },
  { value: "notes", label: "Meeting notes", description: "Text · 12 KB", icon: <FileTextIcon /> },
  { value: "old", label: "Old projects", description: "Archive · locked", icon: <FileArchiveIcon />, disabled: true },
  { value: "photos", label: "Team photos", description: "Folder · 212 items", icon: <ImageIcon /> },
];

const TOPICS: ReadonlyArray<ListItem> = [
  { value: "mentions", label: "Mentions" },
  { value: "replies", label: "Replies" },
  { value: "members", label: "New members" },
  { value: "releases", label: "Releases" },
  { value: "security", label: "Security alerts", disabled: true },
  { value: "digest", label: "Weekly digest" },
];

function Lists() {
  const { t } = useI18n();
  const [picked, setPicked] = useState<Array<string>>(["budget"]);
  const [opened, setOpened] = useState<string | undefined>(undefined);
  const [topics, setTopics] = useState<Array<string>>(["mentions", "replies"]);
  const name = (value: string | undefined) => DOCUMENTS.find((item) => item.value === value)?.label;
  return (
    <>
      {/* @bodyshell-example list */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>
            One at a time: arrows, Home, End or first letters; Enter or a double click opens.
            {opened === undefined ? "" : ` Opened: ${name(opened)}.`}
          </Caption>
          <List
            items={DOCUMENTS}
            value={picked}
            onValueChange={setPicked}
            onOpen={setOpened}
            label="Documents"
            labels={t.ui.list}
            className="max-h-56"
          />
        </div>
        <div className="grid content-start gap-2">
          <Caption>Several at a time: Space or a click toggles, Shift adds a range, Ctrl+A takes all.</Caption>
          <List
            items={TOPICS}
            value={topics}
            onValueChange={setTopics}
            multiple
            label="Notify me about"
            labels={t.ui.list}
          />
          <Caption>{topics.length} selected</Caption>
        </div>
      </div>
      <List items={[]} value={[]} onValueChange={() => {}} label="Archived documents" labels={t.ui.list} />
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
  return (
    <Section title="Panels">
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
                  { id: "library", name: "Library", size: 160, min: 120, max: 320, collapsible: true, content: <Pane>Library</Pane> },
                  { id: "preview", name: "Preview", min: 160, content: <Pane>Preview</Pane> },
                  { id: "inspector", name: "Inspector", size: 180, min: 140, max: 280, content: <Pane>Inspector</Pane> },
                ]}
              />
            ),
          },
          { id: "timeline", name: "Timeline", size: 96, min: 64, max: 200, collapsible: true, content: <Pane>Timeline</Pane> },
        ]}
      />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

/** What the example takes: pictures and PDF files, 2 MB each at most, six files in all. */
const UPLOAD_ACCEPT = ["image/*", ".pdf"];
const UPLOAD_RULES: UploadRules = { accept: UPLOAD_ACCEPT, maxSize: 2 * 1024 * 1024, maxFiles: 6 };

/** Stands for the application's own upload: it goes on step by step, and a file named with "fail" fails halfway. */
const pretendSend: SendFile<File> = (file, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    let sent = 0;
    const timer = setInterval(() => {
      sent += 0.1;
      if (file.name.includes("fail") && sent > 0.5) {
        clearInterval(timer);
        reject(new Error("The server refused the file"));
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
const sampleFiles = (): File[] => [
  new File([new Uint8Array(380_000)], "portrait.png", { type: "image/png" }),
  new File([new Uint8Array(1_200_000)], "contract.pdf", { type: "application/pdf" }),
  new File([new Uint8Array(640_000)], "scan-fail.pdf", { type: "application/pdf" }),
  new File([new Uint8Array(3_400_000)], "poster.png", { type: "image/png" }),
  new File(["A few words."], "notes.txt", { type: "text/plain" }),
];

function Uploads() {
  const { t, language } = useI18n();
  const uploads = useUploads(pretendSend, { rules: UPLOAD_RULES, concurrent: 2 });
  return (
    <Section title="Uploads">
      {/* @bodyshell-example dropzone */}
      {/* Every file goes to the queue of uploads, which applies the rules and sends with the application's function. */}
      <Dropzone
        onFiles={uploads.add}
        accept={UPLOAD_ACCEPT}
        hint="Pictures or PDF, up to 2 MB each"
        labels={t.ui.dropzone}
      />
      {/* @bodyshell-example-end */}
      <Row>
        <Button variant="outline" onClick={() => uploads.add(sampleFiles())}>
          Add sample files
        </Button>
        <Button variant="ghost" onClick={uploads.clear}>
          Clear the list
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
    <Section title="Dates">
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

const CHAPTERS: ReadonlyArray<SortableItem> = [
  { id: "intro", label: "Introduction" },
  { id: "setup", label: "Setting up" },
  { id: "project", label: "A first project" },
  { id: "share", label: "Sharing your work" },
];

const BOARD: ReadonlyArray<KanbanColumn<SortableItem>> = [
  {
    id: "todo",
    title: "To do",
    items: [
      { id: "storyboard", label: "Draw the storyboard" },
      { id: "voice", label: "Record the voice" },
      { id: "music", label: "Pick the music" },
    ],
  },
  { id: "doing", title: "In progress", items: [{ id: "script", label: "Write the script" }] },
  { id: "done", title: "Done", items: [{ id: "brief", label: "Agree on the brief" }] },
];

function Ordering() {
  const { t } = useI18n();
  const [chapters, setChapters] = useState(CHAPTERS);
  const [board, setBoard] = useState(BOARD);
  return (
    <Section title="Ordering">
      {/* @bodyshell-example sortable-list */}
      {/* Each item has an id and a label, which names its handle and what is said of its moves. */}
      <SortableList
        items={chapters}
        onItemsChange={setChapters}
        label="Chapters"
        labels={t.ui.sortable}
        className="max-w-sm"
      />
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example kanban */}
      <Kanban columns={board} onColumnsChange={setBoard} labels={t.ui.sortable} />
      {/* @bodyshell-example-end */}
    </Section>
  );
}

const HOUR = 3_600_000;

/** Notifications that came before the page opened: two today, unread, and two older, read. */
function sampleNotifications(now: number): NewNotification[] {
  return [
    {
      title: "Render finished",
      body: "intro.mp4 is ready to download.",
      tone: "success",
      at: now - 0.2 * HOUR,
      actions: [{ id: "open", label: "Open" }],
    },
    {
      title: "Ada Martin mentioned you",
      body: "“Can you check the voice of scene 3?”",
      at: now - 1.5 * HOUR,
      actions: [{ id: "reply", label: "Reply" }],
    },
    { title: "Quota at 80%", body: "Your images will slow down at 100%.", tone: "danger", at: now - 26 * HOUR, read: true },
    { title: "Version 2.4 is out", at: now - 74 * HOUR, read: true },
  ];
}

// One store for the page: the bell and the list below show the same notifications. One added with
// the toast option also shows as a toast.
const notificationStore = createNotificationStore({
  toast: (item) => notify(item.title, item.tone),
  initial: sampleNotifications(Date.now()),
});

function Notifications() {
  const { t, language } = useI18n();
  const items = useNotifications(notificationStore);
  const act = (id: string, action: string) =>
    notify(`${action}: ${items.find((item) => item.id === id)?.title ?? id}`);
  return (
    <Section title="Notifications">
      <Row>
        {/* @bodyshell-example notification-center */}
        {/* The store is the application's; the bell counts its unread notifications. */}
        <NotificationCenter store={notificationStore} onAction={act} locale={language} labels={t.ui.notifications} />
        {/* @bodyshell-example-end */}
        <Button
          variant="outline"
          onClick={() => notificationStore.add({ title: "Export started", body: "The project goes out as a zip." })}
        >
          Add a notification
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            notificationStore.add({ title: "Upload failed", body: "The server refused scan.pdf.", tone: "danger" }, { toast: true })
          }
        >
          Add one shown as a toast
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
