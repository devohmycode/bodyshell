// The gallery's sections for actions and entry: buttons, fields, signs,
// overlays and notifications, and selectors.
import CircleCheckIcon from "lucide-solid/icons/circle-check";
import CircleAlertIcon from "lucide-solid/icons/circle-exclamation-point";
import CopyIcon from "lucide-solid/icons/copy";
import DownloadIcon from "lucide-solid/icons/download";
import EllipsisIcon from "lucide-solid/icons/ellipsis";
import InfoIcon from "lucide-solid/icons/info";
import PencilIcon from "lucide-solid/icons/pencil";
import PlusIcon from "lucide-solid/icons/plus";
import Trash2Icon from "lucide-solid/icons/trash";
import TriangleAlertIcon from "lucide-solid/icons/triangle-exclamation-point";
import { createSignal, For, Show } from "solid-js";

import { Alert, AlertDescription, AlertTitle } from "../../components/ui/alert.tsx";
import { Badge } from "../../components/ui/badge.tsx";
import { Button, buttonVariants } from "../../components/ui/button.tsx";
import { ConfirmDialog } from "../../components/ui/confirm-dialog.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog.tsx";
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
} from "../../components/ui/dropdown-menu.tsx";
import { ChoiceField, TextField } from "../../components/ui/form-field.tsx";
import { Input } from "../../components/ui/input.tsx";
import { Kbd } from "../../components/ui/kbd.tsx";
import { Label } from "../../components/ui/label.tsx";
import { NativeSelect } from "../../components/ui/native-select.tsx";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover.tsx";
import { Separator } from "../../components/ui/separator.tsx";
import { SlidingMarker } from "../../components/ui/sliding-marker.tsx";
import { Spinner } from "../../components/ui/spinner.tsx";
import { notify, type ToastTone } from "../../components/ui/toast.tsx";
import { t } from "../../i18n/index.ts";
import { Row, Section } from "./parts.tsx";

const VIEWS = ["list", "board", "calendar"] as const;
const DENSITIES = ["compact", "normal", "roomy"] as const;
const LANGUAGES = ["en", "fr", "de"] as const;
const TONES: ReadonlyArray<ToastTone> = ["info", "success", "warning", "error"];
/** The key of F2, the usual shortcut for renaming. */
const RENAME_KEY = "F2";

/**
 * The arrow keys of a row of tabs or of radio buttons: they choose the
 * previous or next option and move the focus to it, Home and End the first
 * and the last.
 */
function arrows<T extends string>(
  options: ReadonlyArray<T>,
  current: T,
  choose: (next: T) => void,
) {
  return (event: KeyboardEvent & { currentTarget: HTMLElement }) => {
    const at = options.indexOf(current);
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? options[(at + 1) % options.length]
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? options[(at - 1 + options.length) % options.length]
          : event.key === "Home"
            ? options[0]
            : event.key === "End"
              ? options[options.length - 1]
              : undefined;
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-option="${next}"]`)?.focus();
  };
}

function Buttons() {
  const [busy, setBusy] = createSignal(false);
  return (
    <Section title={t().gallery.sections.buttons}>
      {/* @bodyshell-example button */}
      <Row>
        <Button>{t().gallery.buttons.save}</Button>
        <Button variant="outline">{t().gallery.buttons.cancel}</Button>
        <Button variant="secondary">{t().gallery.buttons.secondary}</Button>
        <Button variant="ghost">{t().gallery.buttons.ghost}</Button>
        <Button variant="destructive">{t().gallery.buttons.delete}</Button>
        <Button variant="link">{t().gallery.buttons.link}</Button>
      </Row>
      {/* @bodyshell-example-end */}
      <Row>
        <Button size="xs">{t().gallery.buttons.extraSmall}</Button>
        <Button size="sm">{t().gallery.buttons.small}</Button>
        <Button>{t().gallery.buttons.normal}</Button>
        <Button size="lg">{t().gallery.buttons.large}</Button>
        <Button
          size="icon"
          variant="outline"
          aria-label={t().gallery.buttons.add}
          title={t().gallery.buttons.add}
        >
          <PlusIcon aria-hidden="true" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={t().gallery.buttons.edit}
          title={t().gallery.buttons.edit}
        >
          <PencilIcon aria-hidden="true" />
        </Button>
      </Row>
      <Row>
        <Button variant="outline">
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          {t().gallery.buttons.download}
        </Button>
        <Button disabled>{t().gallery.buttons.unavailable}</Button>
        {/* @bodyshell-example spinner */}
        <Button
          variant="outline"
          disabled={busy()}
          onClick={() => {
            setBusy(true);
            window.setTimeout(() => setBusy(false), 1500);
          }}
        >
          <Show when={busy()}>
            <Spinner labels={t().ui.spinner} data-icon="inline-start" />
          </Show>
          {busy() ? t().gallery.buttons.running : t().gallery.buttons.start}
        </Button>
        {/* @bodyshell-example-end */}
      </Row>
    </Section>
  );
}

function Fields() {
  const [name, setName] = createSignal("");
  const [notify, setNotify] = createSignal<ReadonlyArray<string>>(["mail"]);
  const [plan, setPlan] = createSignal("team");
  const [language, setLanguage] = createSignal<string>("en");
  const [notes, setNotes] = createSignal("");
  const tooShort = () => name() !== "" && name().trim().length < 3;
  return (
    <Section title={t().gallery.sections.fields}>
      <div class="grid items-start gap-4 sm:grid-cols-2">
        {/* @bodyshell-example form-field */}
        <TextField
          label={t().gallery.fields.name}
          description={t().gallery.fields.nameHint}
          error={tooShort() ? t().gallery.fields.nameShort : undefined}
          value={name()}
          onChange={setName}
          placeholder={t().gallery.fields.namePlaceholder}
          labels={t().ui.field}
        />
        <TextField
          label={t().gallery.fields.repository}
          optional
          type="url"
          placeholder={t().gallery.fields.repositoryPlaceholder}
          labels={t().ui.field}
        />
        <TextField
          label={t().gallery.fields.workspace}
          description={t().gallery.fields.workspaceHint}
          value={t().gallery.fields.workspaceValue}
          disabled
          labels={t().ui.field}
        />
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example label input */}
        <div class="grid gap-1.5">
          <Label for="sample-search">{t().gallery.fields.search}</Label>
          <Input id="sample-search" type="search" placeholder={t().gallery.fields.search} />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example native-select */}
        <div class="grid gap-1.5">
          <Label for="sample-language">{t().gallery.fields.language}</Label>
          <NativeSelect
            id="sample-language"
            value={language()}
            options={LANGUAGES.map((id) => ({
              value: id,
              label: t().gallery.fields.languages[id],
              lang: id,
            }))}
            onValueChange={setLanguage}
          />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example textarea */}
        <div class="grid gap-1.5 sm:col-span-2">
          <TextField
            multiline
            label={t().gallery.fields.notes}
            optional
            description={t().gallery.fields.notesHint}
            error={notes().length > 280 ? t().gallery.fields.notesTooLong : undefined}
            value={notes()}
            onChange={setNotes}
            placeholder={t().gallery.fields.notesPlaceholder}
            labels={t().ui.field}
          />
          <TextField
            multiline
            label={t().gallery.fields.archivedNotes}
            optional
            value={t().gallery.fields.archivedNotesValue}
            disabled
            labels={t().ui.field}
          />
        </div>
        {/* @bodyshell-example-end */}
        {/* @bodyshell-example form-field */}
        <ChoiceField
          legend={t().gallery.fields.plan}
          options={[
            {
              id: "solo",
              label: t().gallery.fields.solo,
              description: t().gallery.fields.soloHint,
              checked: plan() === "solo",
            },
            {
              id: "team",
              label: t().gallery.fields.team,
              description: t().gallery.fields.teamHint,
              checked: plan() === "team",
            },
          ]}
          onChoose={setPlan}
          labels={t().ui.field}
        />
        {/* @bodyshell-example-end */}
        <ChoiceField
          legend={t().gallery.fields.notifications}
          optional
          multiple
          options={[
            { id: "mail", label: t().gallery.fields.byEmail, checked: notify().includes("mail") },
            {
              id: "desktop",
              label: t().gallery.fields.onDesktop,
              checked: notify().includes("desktop"),
            },
          ]}
          onChoose={(id) =>
            setNotify((current) =>
              current.includes(id) ? current.filter((each) => each !== id) : [...current, id],
            )
          }
          labels={t().ui.field}
        />
      </div>
    </Section>
  );
}

function Signs() {
  return (
    <Section title={t().gallery.sections.signs}>
      {/* @bodyshell-example badge kbd */}
      <Row>
        <Badge>{t().gallery.signs.new}</Badge>
        <Badge variant="secondary">{t().gallery.signs.draft}</Badge>
        <Badge variant="outline">{t().gallery.signs.archived}</Badge>
        <Badge variant="success">{t().gallery.signs.published}</Badge>
        <Badge variant="warning">{t().gallery.signs.pending}</Badge>
        <Badge variant="destructive">{t().gallery.signs.error}</Badge>
        <Kbd class="px-1.5 text-xs max-sm:inline">{t().gallery.signs.shortcut}</Kbd>
        <Spinner labels={t().ui.spinner} />
      </Row>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example alert */}
      <Alert>
        <InfoIcon aria-hidden="true" />
        <AlertTitle>{t().gallery.signs.keptTitle}</AlertTitle>
        <AlertDescription>{t().gallery.signs.keptText}</AlertDescription>
      </Alert>
      <Alert variant="success">
        <CircleCheckIcon aria-hidden="true" />
        <AlertTitle>{t().gallery.signs.savedTitle}</AlertTitle>
        <AlertDescription>{t().gallery.signs.savedText}</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>{t().gallery.signs.quotaTitle}</AlertTitle>
        <AlertDescription>{t().gallery.signs.quotaText}</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>{t().gallery.signs.failedTitle}</AlertTitle>
        <AlertDescription>{t().gallery.signs.failedText}</AlertDescription>
      </Alert>
      {/* @bodyshell-example-end */}
      {/* @bodyshell-example separator */}
      <Separator />
      <div class="flex h-5 items-center gap-3 text-sm">
        <span>{t().gallery.signs.draft}</span>
        <Separator orientation="vertical" />
        <span>{t().gallery.signs.pending}</span>
        <Separator orientation="vertical" />
        <span>{t().gallery.signs.published}</span>
      </div>
      {/* @bodyshell-example-end */}
      <Row>
        <span class="text-sm text-success">{t().gallery.signs.success}</span>
        <span class="text-sm text-warning">{t().gallery.signs.warning}</span>
        <span class="text-sm text-destructive">{t().gallery.signs.failure}</span>
        <span class="text-sm text-muted-foreground">{t().gallery.signs.secondary}</span>
      </Row>
    </Section>
  );
}

function Overlays() {
  const [grid, setGrid] = createSignal(true);
  const [hidden, setHidden] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [removed, setRemoved] = createSignal(false);
  const [restored, setRestored] = createSignal(false);
  return (
    <Section title={t().gallery.sections.overlays}>
      <Row>
        {/* @bodyshell-example dialog */}
        <Dialog>
          <DialogTrigger class={buttonVariants({ variant: "outline" })}>
            {t().gallery.overlays.openDialog}
          </DialogTrigger>
          <DialogContent labels={t().ui.dialog}>
            <DialogHeader>
              <DialogTitle>{t().gallery.overlays.renameTitle}</DialogTitle>
              <DialogDescription>{t().gallery.overlays.renameText}</DialogDescription>
            </DialogHeader>
            <TextField
              label={t().gallery.overlays.name}
              defaultValue={t().gallery.overlays.defaultName}
              labels={t().ui.field}
            />
            <DialogFooter>
              <DialogClose class={buttonVariants({ variant: "outline" })}>
                {t().gallery.overlays.cancel}
              </DialogClose>
              <DialogClose class={buttonVariants()}>{t().gallery.overlays.rename}</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example confirm-dialog */}
        <ConfirmDialog
          trigger={t().gallery.overlays.deleteProject}
          title={t().gallery.overlays.deleteTitle}
          description={t().gallery.overlays.deleteText}
          confirm={t().gallery.overlays.delete}
          destructive
          pending={pending()}
          error={undefined}
          onConfirm={async () => {
            setPending(true);
            await new Promise((resolve) => window.setTimeout(resolve, 600));
            setPending(false);
            setRemoved(true);
            return true;
          }}
          labels={t().ui.confirm}
        />
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example dropdown-menu */}
        <DropdownMenu placement="bottom-start">
          <DropdownMenuTrigger
            class={buttonVariants({ variant: "outline", size: "icon" })}
            aria-label={t().gallery.overlays.actions}
            title={t().gallery.overlays.actions}
          >
            <EllipsisIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent class="min-w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t().gallery.overlays.project}</DropdownMenuLabel>
              <DropdownMenuItem>
                <PencilIcon aria-hidden="true" />
                {t().gallery.overlays.renameItem}
                <DropdownMenuShortcut>{RENAME_KEY}</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <CopyIcon aria-hidden="true" />
                {t().gallery.overlays.duplicate}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={grid()} onChange={setGrid}>
              {t().gallery.overlays.showGrid}
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem checked={hidden()} onChange={setHidden}>
              {t().gallery.overlays.showHidden}
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>{t().gallery.overlays.moveItem}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem class="text-destructive focus:text-destructive">
              <Trash2Icon aria-hidden="true" />
              {t().gallery.overlays.deleteItem}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {/* @bodyshell-example-end */}

        {/* @bodyshell-example popover */}
        <Popover placement="bottom-start">
          <PopoverTrigger class={buttonVariants({ variant: "outline" })}>
            {t().gallery.overlays.openPopover}
          </PopoverTrigger>
          <PopoverContent>
            <PopoverTitle class="font-medium">{t().gallery.overlays.share}</PopoverTitle>
            <PopoverDescription class="text-muted-foreground">
              {t().gallery.overlays.shareText}
            </PopoverDescription>
            <Input
              readOnly
              value={t().gallery.overlays.shareAddress}
              aria-label={t().gallery.overlays.shareLink}
            />
          </PopoverContent>
        </Popover>
        {/* @bodyshell-example-end */}
      </Row>
      <Show when={removed()}>
        <p role="status" class="text-xs text-muted-foreground">
          {t().gallery.overlays.deleted}
        </p>
      </Show>
      {/* @bodyshell-example toast */}
      <Row>
        <For each={TONES}>
          {(tone) => (
            <Button
              variant="outline"
              onClick={() =>
                notify({
                  tone,
                  title: t().gallery.overlays.toasts[tone].title,
                  description: t().gallery.overlays.toasts[tone].text,
                })
              }
            >
              {t().gallery.overlays.toasts[tone].button}
            </Button>
          )}
        </For>
        <Button
          variant="outline"
          onClick={() => {
            setRestored(false);
            notify({
              tone: "success",
              title: t().gallery.overlays.archived,
              action: { label: t().gallery.overlays.undo, run: () => setRestored(true) },
              duration: 8000,
            });
          }}
        >
          {t().gallery.overlays.withAction}
        </Button>
      </Row>
      <Show when={restored()}>
        <p role="status" class="text-xs text-muted-foreground">
          {t().gallery.overlays.restored}
        </p>
      </Show>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function Selectors() {
  const [view, setView] = createSignal<(typeof VIEWS)[number]>("list");
  const [density, setDensity] = createSignal<(typeof DENSITIES)[number]>("normal");
  return (
    <Section title={t().gallery.sections.selectors}>
      <div class="grid gap-1.5">
        <span class="text-sm font-medium">{t().gallery.selectors.underlined}</span>
        {/* @bodyshell-example sliding-marker */}
        <div
          role="tablist"
          aria-label={t().gallery.selectors.view}
          class="relative flex w-fit gap-1 border-b"
          onKeyDown={(event) => arrows(VIEWS, view(), setView)(event)}
        >
          <For each={VIEWS}>
            {(each) => (
              <button
                type="button"
                role="tab"
                data-option={each}
                aria-selected={view() === each}
                tabIndex={view() === each ? 0 : -1}
                onClick={() => setView(each)}
                class="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
              >
                {t().gallery.selectors.views[each]}
              </button>
            )}
          </For>
          <SlidingMarker chosen={view()} />
        </div>
        {/* @bodyshell-example-end */}
      </div>
      <div class="grid gap-1.5">
        <span class="text-sm font-medium">{t().gallery.selectors.segmented}</span>
        <div
          role="radiogroup"
          aria-label={t().gallery.selectors.density}
          class="relative flex w-fit gap-0.5 rounded-lg border bg-muted/50 p-0.5"
          onKeyDown={(event) => arrows(DENSITIES, density(), setDensity)(event)}
        >
          <SlidingMarker
            chosen={density()}
            selector="[aria-checked='true']"
            kind="fill"
            class="bg-background shadow-xs ring-1 ring-foreground/10"
          />
          <For each={DENSITIES}>
            {(each) => (
              <button
                type="button"
                role="radio"
                data-option={each}
                aria-checked={density() === each}
                tabIndex={density() === each ? 0 : -1}
                onClick={() => setDensity(each)}
                class="relative rounded-md px-3 py-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:text-foreground"
              >
                {t().gallery.selectors.densities[each]}
              </button>
            )}
          </For>
        </div>
      </div>
    </Section>
  );
}

export function InterfaceSections() {
  return (
    <>
      <Buttons />
      <Fields />
      <Signs />
      <Overlays />
      <Selectors />
    </>
  );
}
