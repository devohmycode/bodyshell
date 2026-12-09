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

const VIEWS = ["list", "board", "calendar"] as const;

const DENSITIES = ["compact", "normal", "roomy"] as const;

// Each language named in its own language, as a language menu shows them.
const SAMPLE_LANGUAGES = [
  { id: "en", name: "English" },
  { id: "fr", name: "Français" },
  { id: "de", name: "Deutsch" },
] as const;

const REPOSITORY = "https://example.com/repo.git";
const SHARE_LINK = "https://example.com/p/lighthouse";

function Buttons() {
  const { t } = useI18n();
  const spinnerLabels = t.ui.spinner;
  const texts = t.gallery.interfaceDemo.buttons;
  const [busy, setBusy] = useState(false);
  return (
    <Section title={t.gallery.interfaceDemo.sections.buttons}>
      {/* @bodyshell-example button */}
      <Row>
        <Button>{texts.save}</Button>
        <Button variant="outline">{texts.cancel}</Button>
        <Button variant="secondary">{texts.secondary}</Button>
        <Button variant="ghost">{texts.ghost}</Button>
        <Button variant="destructive">{texts.delete}</Button>
        <Button variant="link">{texts.link}</Button>
      </Row>
      {/* @bodyshell-example-end */}
      <Row>
        <Button size="xs">{texts.extraSmall}</Button>
        <Button size="sm">{texts.small}</Button>
        <Button>{texts.normal}</Button>
        <Button size="lg">{texts.large}</Button>
        <Button size="icon" variant="outline" aria-label={texts.add} title={texts.add}>
          <PlusIcon />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label={texts.edit} title={texts.edit}>
          <PencilIcon />
        </Button>
      </Row>
      <Row>
        <Button variant="outline">
          <DownloadIcon data-icon="inline-start" />
          {texts.download}
        </Button>
        <Button disabled>{texts.unavailable}</Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            window.setTimeout(() => setBusy(false), 1500);
          }}
        >
          {busy ? <Spinner labels={spinnerLabels} data-icon="inline-start" /> : null}
          {busy ? texts.running : texts.start}
        </Button>
      </Row>
    </Section>
  );
}

function Fields() {
  const { t } = useI18n();
  const fieldLabels = t.ui.field;
  const texts = t.gallery.interfaceDemo.fields;
  const [name, setName] = useState("");
  const [notify, setNotify] = useState<ReadonlyArray<string>>(["mail"]);
  const [plan, setPlan] = useState("team");
  const [language, setLanguage] = useState("en");
  const [notes, setNotes] = useState("");
  const tooShort = name !== "" && name.trim().length < 3;
  return (
    <Section title={t.gallery.interfaceDemo.sections.fields}>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        {/* @bodyshell-example form-field */}
        <TextField
          label={texts.projectName}
          description={texts.projectHint}
          error={tooShort ? texts.projectTooShort : undefined}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={texts.projectPlaceholder}
          labels={fieldLabels}
        />
        <TextField label={texts.repository} optional placeholder={REPOSITORY} labels={fieldLabels} />
        <TextField label={texts.projectId} value="prj-2041" disabled readOnly labels={fieldLabels} />
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example label input */}
        <div className="grid gap-1.5">
          <Label htmlFor="sample-search">{texts.search}</Label>
          <Input id="sample-search" type="search" placeholder={texts.searchPlaceholder} />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example native-select */}
        <div className="grid gap-1.5">
          <Label htmlFor="sample-language">{texts.language}</Label>
          <NativeSelect
            id="sample-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            {SAMPLE_LANGUAGES.map((entry) => (
              <NativeSelectOption key={entry.id} value={entry.id}>
                {entry.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example textarea */}
        <div className="grid gap-4 sm:col-span-2">
          <TextAreaField
            label={texts.notes}
            optional
            description={texts.notesHint}
            error={notes.length > 280 ? texts.notesTooLong : undefined}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={texts.notesPlaceholder}
            labels={fieldLabels}
          />
          <TextAreaField
            label={texts.archivedNotes}
            optional
            defaultValue={texts.archivedValue}
            disabled
            labels={fieldLabels}
          />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example form-field */}
        <ChoiceField
          legend={texts.plan}
          options={[
            { id: "solo", label: texts.solo, description: texts.soloHint, checked: plan === "solo" },
            {
              id: "team",
              label: texts.team,
              description: texts.teamHint,
              checked: plan === "team",
            },
          ]}
          onChoose={setPlan}
          labels={fieldLabels}
        />
        {/* @bodyshell-example-end */}
        <ChoiceField
          legend={texts.notifications}
          optional
          multiple
          options={[
            { id: "mail", label: texts.byEmail, checked: notify.includes("mail") },
            { id: "desktop", label: texts.onDesktop, checked: notify.includes("desktop") },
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
  const { t } = useI18n();
  const spinnerLabels = t.ui.spinner;
  const texts = t.gallery.interfaceDemo.signs;
  return (
    <Section title={t.gallery.interfaceDemo.sections.signs}>
      {/* @bodyshell-example badge kbd spinner */}
      <Row>
        <Badge>{texts.badges.new}</Badge>
        <Badge variant="secondary">{texts.badges.draft}</Badge>
        <Badge variant="outline">{texts.badges.archived}</Badge>
        <Badge variant="success">{texts.badges.published}</Badge>
        <Badge variant="warning">{texts.badges.pending}</Badge>
        <Badge variant="destructive">{texts.badges.error}</Badge>
        <Kbd className="px-1.5 text-xs max-sm:inline">Ctrl+B</Kbd>
        <Spinner labels={spinnerLabels} />
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example alert */}
      <Alert>
        <InfoIcon />
        <AlertTitle>{texts.info.title}</AlertTitle>
        <AlertDescription>{texts.info.text}</AlertDescription>
      </Alert>
      <Alert variant="success">
        <CircleCheckIcon aria-hidden />
        <AlertTitle>{texts.success.title}</AlertTitle>
        <AlertDescription>{texts.success.text}</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <TriangleAlertIcon aria-hidden />
        <AlertTitle>{texts.warning.title}</AlertTitle>
        <AlertDescription>{texts.warning.text}</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>{texts.failure.title}</AlertTitle>
        <AlertDescription>{texts.failure.text}</AlertDescription>
      </Alert>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example separator */}
      <Separator />
      <div className="flex h-5 items-center gap-3 text-sm">
        <span>{texts.stages.draft}</span>
        <Separator orientation="vertical" />
        <span>{texts.stages.review}</span>
        <Separator orientation="vertical" />
        <span>{texts.stages.published}</span>
      </div>
      {/* @bodyshell-example-end */}
      <Row>
        <span className="text-sm text-success">{texts.tones.success}</span>
        <span className="text-sm text-warning">{texts.tones.warning}</span>
        <span className="text-sm text-destructive">{texts.tones.failure}</span>
        <span className="text-sm text-muted-foreground">{texts.tones.secondary}</span>
      </Row>
    </Section>
  );
}

function Overlays() {
  const { t } = useI18n();
  const { confirm: confirmLabels, dialog: dialogLabels, field: fieldLabels } = t.ui;
  const texts = t.gallery.interfaceDemo.overlays;
  const [grid, setGrid] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [pending, setPending] = useState(false);
  const [removed, setRemoved] = useState(false);
  return (
    <Section title={t.gallery.interfaceDemo.sections.overlays}>
      <Row>
        {/* @bodyshell-example dialog */}
        <Dialog>
          <DialogTrigger render={<Button variant="outline" />}>{texts.openDialog}</DialogTrigger>
          <DialogContent labels={dialogLabels}>
            <DialogHeader>
              <DialogTitle>{texts.renameTitle}</DialogTitle>
              <DialogDescription>{texts.renameText}</DialogDescription>
            </DialogHeader>
            <TextField label={texts.name} defaultValue={texts.nameValue} labels={fieldLabels} />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>{texts.cancel}</DialogClose>
              <DialogClose render={<Button />}>{texts.rename}</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example confirm-dialog */}
        <ConfirmDialog
          trigger={<Button variant="destructive">{texts.deleteProject}</Button>}
          title={texts.deleteTitle}
          description={texts.deleteText}
          confirm={texts.delete}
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
            render={<Button variant="outline" size="icon" aria-label={texts.actions} title={texts.actions} />}
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{texts.project}</DropdownMenuLabel>
              <DropdownMenuItem>
                <PencilIcon />
                {texts.rename}
                <DropdownMenuShortcut>F2</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CopyIcon />
                {texts.duplicate}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={grid} onCheckedChange={setGrid}>
              {texts.showGrid}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={hidden} onCheckedChange={setHidden}>
              {texts.showHidden}
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>{texts.move}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive">
              <Trash2Icon />
              {texts.delete}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example popover */}
        <Popover>
          <PopoverTrigger render={<Button variant="outline" />}>{texts.openPopover}</PopoverTrigger>
          <PopoverContent align="start">
            <p className="font-medium">{texts.share}</p>
            <p className="text-muted-foreground">{texts.shareText}</p>
            <Input readOnly value={SHARE_LINK} aria-label={texts.shareLink} />
          </PopoverContent>
        </Popover>
        {/* @bodyshell-example-end */}
      </Row>
      {removed ? (
        <p role="status" className="text-xs text-muted-foreground">
          {texts.deleted}
        </p>
      ) : null}
    </Section>
  );
}

function Selectors() {
  const { t } = useI18n();
  const colorPickerLabels = t.ui.colorPicker;
  const texts = t.gallery.interfaceDemo.selectors;
  const presets: ReadonlyArray<ColorPreset> = [
    { value: "#425bdd", label: texts.presets.indigo },
    { value: "#1baf7a", label: texts.presets.green },
    { value: "#eda100", label: texts.presets.yellow },
    { value: "#eb6834", label: texts.presets.orange },
    { value: "#e87ba4", label: texts.presets.pink },
  ];
  const [view, setView] = useState<string>("list");
  const [density, setDensity] = useState<string>("normal");
  const [accent, setAccent] = useState("#425bdd");
  const [tint, setTint] = useState("#070709a6");
  return (
    <Section title={t.gallery.interfaceDemo.sections.selectors}>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">{texts.underlined}</span>
        {/* @bodyshell-example sliding-marker */}
        <div role="tablist" aria-label={texts.view} className="relative flex w-fit gap-1 border-b">
          {VIEWS.map((each) => (
            <button
              key={each}
              type="button"
              role="tab"
              aria-selected={view === each}
              onClick={() => setView(each)}
              className="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
            >
              {texts.views[each]}
            </button>
          ))}
          <SlidingMarker chosen={view} />
        </div>
        {/* @bodyshell-example-end */}
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">{texts.segmented}</span>
        <div
          role="radiogroup"
          aria-label={texts.density}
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
              key={each}
              type="button"
              role="radio"
              aria-checked={density === each}
              onClick={() => setDensity(each)}
              className="relative rounded-md px-3 py-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:text-foreground"
            >
              {texts.densities[each]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">{texts.colourPicker}</span>
        {/* @bodyshell-example color-picker */}
        <Row>
          <ColorPicker
            label={texts.accent}
            labels={colorPickerLabels}
            value={accent}
            onValueChange={setAccent}
            presets={presets}
          />
          <ColorPicker
            label={texts.tint}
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
