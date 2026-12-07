// The components' gallery: each component of src/components/ui in use, as a
// reference to copy from. Not part of an application: remove the page and its
// route once it has served.
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CopyIcon,
  DownloadIcon,
  InfoIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from "lucide-react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert.tsx";
import { Badge } from "../components/ui/badge.tsx";
import { Button } from "../components/ui/button.tsx";
import { ColorPicker, type ColorPreset } from "../components/ui/color-picker.tsx";
import { ConfirmDialog } from "../components/ui/confirm-dialog.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog.tsx";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu.tsx";
import { ChoiceField, TextAreaField, TextField } from "../components/ui/form-field.tsx";
import { Input } from "../components/ui/input.tsx";
import { Kbd } from "../components/ui/kbd.tsx";
import { Label } from "../components/ui/label.tsx";
import { NativeSelect, NativeSelectOption } from "../components/ui/native-select.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover.tsx";
import { Separator } from "../components/ui/separator.tsx";
import { SlidingMarker } from "../components/ui/sliding-marker.tsx";
import { Spinner } from "../components/ui/spinner.tsx";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../components/ui/tabs.tsx";
import { useI18n } from "../i18n/index.ts";
// @bodyshell:if agents
import { AgentsGallery } from "./gallery/AgentsGallery.tsx";
import { AgentsMore } from "./gallery/AgentsMore.tsx";
// @bodyshell:end
import { ControlsMore } from "./gallery/ControlsMore.tsx";
// @bodyshell:if editor
import { EditorGallery } from "./gallery/EditorGallery.tsx";
// @bodyshell:end
// @bodyshell:if media
import { MediaGallery } from "./gallery/MediaGallery.tsx";
// @bodyshell:end
// @bodyshell:if generate
import { GenerateGallery } from "./gallery/GenerateGallery.tsx";
// @bodyshell:end
// @bodyshell:if glass
import { GlassGallery } from "./gallery/GlassGallery.tsx";
// @bodyshell:end
import { MoreSections } from "./gallery/MoreSections.tsx";
import { Row, Section } from "./gallery/parts.tsx";
// @bodyshell:if usage
import { UsageGallery } from "./gallery/UsageGallery.tsx";
// @bodyshell:end

// The gallery's families; the address keeps the one in view (`family`).
const FAMILIES = [
  "interface",
  // @bodyshell:if agents
  "agents",
  // @bodyshell:end
  // @bodyshell:if usage
  "usage",
  // @bodyshell:end
  // @bodyshell:if media
  "media",
  // @bodyshell:end
  // @bodyshell:if generate
  "generate",
  // @bodyshell:end
  // @bodyshell:if glass
  "glass",
  // @bodyshell:end
] as const;

const VIEWS = [
  { id: "list", label: "List" },
  { id: "board", label: "Board" },
  { id: "calendar", label: "Calendar" },
] as const;

const DENSITIES = [
  { id: "compact", label: "Compact" },
  { id: "normal", label: "Normal" },
  { id: "roomy", label: "Roomy" },
] as const;

const PRESETS: ReadonlyArray<ColorPreset> = [
  { value: "#425bdd", label: "Indigo" },
  { value: "#1baf7a", label: "Green" },
  { value: "#eda100", label: "Yellow" },
  { value: "#eb6834", label: "Orange" },
  { value: "#e87ba4", label: "Pink" },
];

function Buttons() {
  const { spinner: spinnerLabels } = useI18n().t.ui;
  const [busy, setBusy] = useState(false);
  return (
    <Section title="Buttons">
      {/* @bodyshell-example button */}
      <Row>
        <Button>Save</Button>
        <Button variant="outline">Cancel</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
        <Button variant="link">Link</Button>
      </Row>
      {/* @bodyshell-example-end */}
      <Row>
        <Button size="xs">Extra small</Button>
        <Button size="sm">Small</Button>
        <Button>Normal</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Add" title="Add">
          <PlusIcon />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Edit" title="Edit">
          <PencilIcon />
        </Button>
      </Row>
      <Row>
        <Button variant="outline">
          <DownloadIcon data-icon="inline-start" />
          Download
        </Button>
        <Button disabled>Unavailable</Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            window.setTimeout(() => setBusy(false), 1500);
          }}
        >
          {busy ? <Spinner labels={spinnerLabels} data-icon="inline-start" /> : null}
          {busy ? "Running" : "Start a task"}
        </Button>
      </Row>
    </Section>
  );
}

function Fields() {
  const { field: fieldLabels } = useI18n().t.ui;
  const [name, setName] = useState("");
  const [notify, setNotify] = useState<ReadonlyArray<string>>(["mail"]);
  const [plan, setPlan] = useState("team");
  const [language, setLanguage] = useState("en");
  const [notes, setNotes] = useState("");
  const tooShort = name !== "" && name.trim().length < 3;
  return (
    <Section title="Fields">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {/* @bodyshell-example form-field */}
        <TextField
          label="Project name"
          description="At least three characters."
          error={tooShort ? "This name is too short." : undefined}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Bodyshell"
          labels={fieldLabels}
        />
        <TextField
          label="Repository address"
          optional
          placeholder="https://example.com/repo.git"
          labels={fieldLabels}
        />
        <TextField label="Project ID" value="prj-2041" disabled readOnly labels={fieldLabels} />
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example label input */}
        <div className="grid gap-1.5">
          <Label htmlFor="sample-search">Search</Label>
          <Input id="sample-search" type="search" placeholder="Search" />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example native-select */}
        <div className="grid gap-1.5">
          <Label htmlFor="sample-language">Language</Label>
          <NativeSelect
            id="sample-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            <NativeSelectOption value="en">English</NativeSelectOption>
            <NativeSelectOption value="fr">Français</NativeSelectOption>
            <NativeSelectOption value="de">Deutsch</NativeSelectOption>
          </NativeSelect>
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example textarea */}
        <div className="grid gap-4 sm:col-span-2">
          <TextAreaField
            label="Notes"
            optional
            description="Shown to everyone on the project."
            error={notes.length > 280 ? "Keep the notes under 280 characters." : undefined}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="A few lines: it grows to about nine, then scrolls"
            labels={fieldLabels}
          />
          <TextAreaField
            label="Archived notes"
            optional
            defaultValue="Moved to the 2026 archive."
            disabled
            labels={fieldLabels}
          />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example form-field */}
        <ChoiceField
          legend="Plan"
          options={[
            { id: "solo", label: "Solo", description: "One seat.", checked: plan === "solo" },
            {
              id: "team",
              label: "Team",
              description: "Up to ten seats.",
              checked: plan === "team",
            },
          ]}
          onChoose={setPlan}
          labels={fieldLabels}
        />
        {/* @bodyshell-example-end */}
        <ChoiceField
          legend="Notifications"
          optional
          multiple
          options={[
            { id: "mail", label: "By email", checked: notify.includes("mail") },
            { id: "desktop", label: "On the desktop", checked: notify.includes("desktop") },
          ]}
          onChoose={(id) =>
            setNotify((current) =>
              current.includes(id) ? current.filter((each) => each !== id) : [...current, id],
            )
          }
          labels={fieldLabels}
        />
      </div>
    </Section>
  );
}

function Signs() {
  const { spinner: spinnerLabels } = useI18n().t.ui;
  return (
    <Section title="Signs">
      {/* @bodyshell-example badge kbd spinner */}
      <Row>
        <Badge>New</Badge>
        <Badge variant="secondary">Draft</Badge>
        <Badge variant="outline">Archived</Badge>
        <Badge variant="success">Published</Badge>
        <Badge variant="warning">Pending</Badge>
        <Badge variant="destructive">Error</Badge>
        <Kbd className="px-1.5 text-xs max-sm:inline">Ctrl+B</Kbd>
        <Spinner labels={spinnerLabels} />
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example alert */}
      <Alert>
        <InfoIcon />
        <AlertTitle>Settings stay in this browser</AlertTitle>
        <AlertDescription>
          Nothing is sent anywhere: the appearance is kept in local storage.
        </AlertDescription>
      </Alert>
      <Alert variant="success">
        <CircleCheckIcon aria-hidden />
        <AlertTitle>Changes saved</AlertTitle>
        <AlertDescription>The project is up to date on every device.</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <TriangleAlertIcon aria-hidden />
        <AlertTitle>Storage almost full</AlertTitle>
        <AlertDescription>
          Nine tenths of the space is used: the oldest versions go first.
        </AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>Saving failed</AlertTitle>
        <AlertDescription>The file is open in another application.</AlertDescription>
      </Alert>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example separator */}
      <Separator />
      <div className="flex h-5 items-center gap-3 text-sm">
        <span>Draft</span>
        <Separator orientation="vertical" />
        <span>Review</span>
        <Separator orientation="vertical" />
        <span>Published</span>
      </div>
      {/* @bodyshell-example-end */}
      <Row>
        <span className="text-sm text-success">Success</span>
        <span className="text-sm text-warning">Warning</span>
        <span className="text-sm text-destructive">Failure</span>
        <span className="text-sm text-muted-foreground">Secondary text</span>
      </Row>
    </Section>
  );
}

function Overlays() {
  const { confirm: confirmLabels, dialog: dialogLabels, field: fieldLabels } = useI18n().t.ui;
  const [grid, setGrid] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [pending, setPending] = useState(false);
  const [removed, setRemoved] = useState(false);
  return (
    <Section title="Overlays">
      <Row>
        {/* @bodyshell-example dialog */}
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>Open a dialog</DialogTrigger>
          <DialogContent labels={dialogLabels}>
            <DialogHeader>
              <DialogTitle>Rename the project</DialogTitle>
              <DialogDescription>The new name shows in the sidebar.</DialogDescription>
            </DialogHeader>
            <TextField label="Name" defaultValue="Bodyshell" labels={fieldLabels} />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <DialogClose render={<Button />}>Rename</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example confirm-dialog */}
        <ConfirmDialog
          trigger={<Button variant="destructive">Delete the project</Button>}
          title="Delete this project?"
          description="This cannot be undone."
          confirm="Delete"
          destructive
          pending={pending}
          error={undefined}
          onConfirm={async () => {
            setPending(true);
            await new Promise((resolve) => window.setTimeout(resolve, 600));
            setPending(false);
            setRemoved(true);
            return true;
          }}
          labels={confirmLabels}
        />
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example dropdown-menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="icon" aria-label="Actions" title="Actions" />}
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Project</DropdownMenuLabel>
              <DropdownMenuItem>
                <PencilIcon />
                Rename
                <DropdownMenuShortcut>F2</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CopyIcon />
                Duplicate
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={grid} onCheckedChange={setGrid}>
              Show the grid
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={hidden} onCheckedChange={setHidden}>
              Show hidden files
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>
              Move to another team
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive">
              <Trash2Icon />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example popover */}
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>Open a popover</PopoverTrigger>
          <PopoverContent align="start">
            <p className="font-medium">Share</p>
            <p className="text-muted-foreground">
              Anyone with the link can view the project.
            </p>
            <Input readOnly value="https://example.com/p/bodyshell" aria-label="Share link" />
          </PopoverContent>
        </Popover>
        {/* @bodyshell-example-end */}
      </Row>
      {removed ? (
        <p role="status" className="text-xs text-muted-foreground">
          The sample project was “deleted”. Nothing changed.
        </p>
      ) : null}
    </Section>
  );
}

function Selectors() {
  const { colorPicker: colorPickerLabels } = useI18n().t.ui;
  const [view, setView] = useState<string>("list");
  const [density, setDensity] = useState<string>("normal");
  const [accent, setAccent] = useState("#425bdd");
  const [tint, setTint] = useState("#070709a6");
  return (
    <Section title="Selectors">
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Underlined tabs</span>
        {/* @bodyshell-example sliding-marker */}
        <div role="tablist" aria-label="View" className="relative flex w-fit gap-1 border-b">
          {VIEWS.map((each) => (
            <button
              key={each.id}
              type="button"
              role="tab"
              aria-selected={view === each.id}
              onClick={() => setView(each.id)}
              className="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
            >
              {each.label}
            </button>
          ))}
          <SlidingMarker chosen={view} />
        </div>
        {/* @bodyshell-example-end */}
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Segmented choice</span>
        <div
          role="radiogroup"
          aria-label="Density"
          className="relative flex w-fit gap-0.5 rounded-lg border bg-muted/50 p-0.5"
        >
          <SlidingMarker
            chosen={density}
            selector="[aria-checked='true']"
            kind="fill"
            className="bg-background shadow-xs ring-1 ring-foreground/10"
          />
          {DENSITIES.map((each) => (
            <button
              key={each.id}
              type="button"
              role="radio"
              aria-checked={density === each.id}
              onClick={() => setDensity(each.id)}
              className="relative rounded-md px-3 py-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:text-foreground"
            >
              {each.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Colour picker</span>
        {/* @bodyshell-example color-picker */}
        <Row>
          <ColorPicker
            label="Accent"
            labels={colorPickerLabels}
            value={accent}
            onValueChange={setAccent}
            presets={PRESETS}
          />
          <ColorPicker
            label="Tint with opacity"
            labels={colorPickerLabels}
            value={tint}
            onValueChange={setTint}
            alpha
          />
        </Row>
        {/* @bodyshell-example-end */}
      </div>
    </Section>
  );
}

export function ComponentsPage() {
  const { t } = useI18n();
  const search = useSearch({ from: "/components" });
  const navigate = useNavigate();
  const family = FAMILIES.find((entry) => entry === search.family) ?? "interface";

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t.pages.components}</h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            {t.gallery.leadBefore} <code className="font-mono text-[0.9em]">src/components/ui</code>
            {t.gallery.leadAfter}
          </p>
        </header>
        <Tabs
          value={family}
          onValueChange={(next: string) => {
            void navigate({ to: "/components", search: { family: next }, replace: true });
          }}
          className="gap-6"
        >
          <TabsList variant="pill" aria-label={t.gallery.families}>
            {FAMILIES.map((entry) => (
              <TabsTab key={entry} value={entry}>
                {t.gallery[entry]}
              </TabsTab>
            ))}
          </TabsList>
          <TabsPanel value="interface" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <Buttons />
            <Fields />
            <Signs />
            <Overlays />
            <Selectors />
            <MoreSections />
            <ControlsMore />
            {/* @bodyshell:if editor */}
            <EditorGallery />
            {/* @bodyshell:end */}
            {/* New components above (create-bodyshell new component). */}
          </TabsPanel>
          {/* @bodyshell:if agents */}
          <TabsPanel value="agents" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <AgentsGallery />
            <AgentsMore />
          </TabsPanel>
          {/* @bodyshell:end */}
          {/* @bodyshell:if usage */}
          <TabsPanel value="usage" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <UsageGallery />
          </TabsPanel>
          {/* @bodyshell:end */}
          {/* @bodyshell:if media */}
          <TabsPanel value="media" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <MediaGallery />
          </TabsPanel>
          {/* @bodyshell:end */}
          {/* @bodyshell:if generate */}
          <TabsPanel value="generate" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <GenerateGallery />
          </TabsPanel>
          {/* @bodyshell:end */}
          {/* @bodyshell:if glass */}
          <TabsPanel value="glass" className="grid grid-cols-[minmax(0,1fr)] gap-8">
            <GlassGallery />
          </TabsPanel>
          {/* @bodyshell:end */}
        </Tabs>
      </div>
    </div>
  );
}
