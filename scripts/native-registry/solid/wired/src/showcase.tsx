// Every component of the registry on one page, as an app written by hand uses them: its own words, in English or in
// French, given to each component in its labels property, and the theme switched by the class dark on <html>. Each
// sample sits in an element marked data-sample="<item>", which the tests find it by.
import CircleCheckIcon from "lucide-solid/icons/circle-check";
import EllipsisIcon from "lucide-solid/icons/ellipsis";
import InboxIcon from "lucide-solid/icons/inbox";
import InfoIcon from "lucide-solid/icons/info";
import PencilIcon from "lucide-solid/icons/pencil";
import PlusIcon from "lucide-solid/icons/plus";
import TrashIcon from "lucide-solid/icons/trash";
import { createEffect, createSignal, For, type JSX, Show } from "solid-js";

import { Alert, AlertDescription, AlertTitle } from "./components/ui/alert.tsx";
import { Avatar, AvatarFallback, AvatarStatus, initialsOf } from "./components/ui/avatar.tsx";
import { Badge } from "./components/ui/badge.tsx";
import { Button, buttonVariants } from "./components/ui/button.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./components/ui/card.tsx";
import { Checkbox } from "./components/ui/checkbox.tsx";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./components/ui/collapsible.tsx";
import { ConfirmDialog } from "./components/ui/confirm-dialog.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./components/ui/dialog.tsx";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./components/ui/dropdown-menu.tsx";
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyIcon,
  EmptyTitle,
} from "./components/ui/empty-state.tsx";
import { ChoiceField, TextField } from "./components/ui/form-field.tsx";
import { GlassAccordion } from "./components/ui/glass-accordion.tsx";
import { GlassAccordionTiles } from "./components/ui/glass-accordion-tiles.tsx";
import { GlassActionButton } from "./components/ui/glass-action-button.tsx";
import { GlassBadge } from "./components/ui/glass-badge.tsx";
import { GlassButton } from "./components/ui/glass-button.tsx";
import {
  GlassButtonGroup,
  GlassButtonGroupBody,
  GlassButtonGroupItem,
} from "./components/ui/glass-button-group.tsx";
import { GlassCard } from "./components/ui/glass-card.tsx";
import { GlassCheckbox } from "./components/ui/glass-checkbox.tsx";
import { GlassDialog } from "./components/ui/glass-dialog.tsx";
import { GlassDropdownMenu } from "./components/ui/glass-dropdown-menu.tsx";
import { GlassInput } from "./components/ui/glass-input.tsx";
import { GlassMenu } from "./components/ui/glass-menu.tsx";
import { GlassPopover } from "./components/ui/glass-popover.tsx";
import { GlassSearch } from "./components/ui/glass-search.tsx";
import { GlassSelect } from "./components/ui/glass-select.tsx";
import { GlassSlideToConfirm } from "./components/ui/glass-slide-to-confirm.tsx";
import { GlassSlider } from "./components/ui/glass-slider.tsx";
import { GlassStage } from "./components/ui/glass-stage.tsx";
import { GlassSwap } from "./components/ui/glass-swap.tsx";
import { GlassSweep } from "./components/ui/glass-sweep.tsx";
import { GlassSwitch } from "./components/ui/glass-switch.tsx";
import { GlassTabs } from "./components/ui/glass-tabs.tsx";
import { GlassToaster, type GlassToasterHandle } from "./components/ui/glass-toast.tsx";
import { Input } from "./components/ui/input.tsx";
import { Kbd } from "./components/ui/kbd.tsx";
import { Label } from "./components/ui/label.tsx";
import { List } from "./components/ui/list.tsx";
import { NativeSelect } from "./components/ui/native-select.tsx";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./components/ui/popover.tsx";
import { Progress, ProgressLabel, ProgressValue } from "./components/ui/progress.tsx";
import { RadioGroup } from "./components/ui/radio-group.tsx";
import { ScrollArea } from "./components/ui/scroll-area.tsx";
import { Separator } from "./components/ui/separator.tsx";
import { Skeleton } from "./components/ui/skeleton.tsx";
import { Slider } from "./components/ui/slider.tsx";
import { SlidingMarker } from "./components/ui/sliding-marker.tsx";
import { Spinner } from "./components/ui/spinner.tsx";
import { Switch } from "./components/ui/switch.tsx";
import { Table } from "./components/ui/table.tsx";
import { Tabs, TabsList, TabsPanel, TabsTab } from "./components/ui/tabs.tsx";
import { Textarea } from "./components/ui/textarea.tsx";
import { notify, Toaster } from "./components/ui/toast.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./components/ui/tooltip.tsx";

/** The words the components show, in the app's two languages. */
const WORDS = {
  en: {
    dialog: { close: "Close" },
    confirm: { cancel: "Cancel", close: "Close" },
    spinner: { loading: "Loading" },
    field: { optional: "(optional)" },
    table: { empty: "Nothing to show" },
    toast: { close: "Close", region: (hotkey: string) => `Notifications (${hotkey})` },
    progress: { value: (value: number) => `${value}%` },
  },
  fr: {
    dialog: { close: "Fermer" },
    confirm: { cancel: "Annuler", close: "Fermer" },
    spinner: { loading: "Chargement" },
    field: { optional: "(facultatif)" },
    table: { empty: "Rien à afficher" },
    toast: { close: "Fermer", region: (hotkey: string) => `Notifications (${hotkey})` },
    progress: { value: (value: number) => `${value} %` },
  },
} as const;

type Language = keyof typeof WORDS;

const FOLDERS = ["Inbox", "Drafts", "Sent", "Archive"] as const;
const VIEWS = ["List", "Board", "Calendar"] as const;

interface File {
  readonly id: string;
  readonly name: string;
  readonly owner: string;
  readonly bytes: number;
}

const FILES: ReadonlyArray<File> = [
  { id: "brief", name: "brief.md", owner: "Lina Morel", bytes: 12_400 },
  { id: "logo", name: "logo.svg", owner: "Tom Garnier", bytes: 48_200 },
  { id: "budget", name: "budget.xlsx", owner: "Aya Diallo", bytes: 1_840_000 },
];

/** A sample, found by its item's name. */
function Sample(props: { readonly name: string; readonly children: JSX.Element }) {
  return (
    <div data-sample={props.name} class="flex flex-wrap items-center gap-3">
      {props.children}
    </div>
  );
}

/** A glass sample on its stage, over shapes for the glass to bend. */
function Stage(props: { readonly name: string; readonly children: JSX.Element }) {
  return (
    <div data-sample={props.name}>
      <GlassStage class="flex h-56 items-center justify-center gap-4 rounded-lg border">
        <div aria-hidden="true" class="absolute inset-0 bg-muted">
          <div class="absolute top-6 left-[10%] size-20 rounded-full bg-chart-1" />
          <div class="absolute right-[12%] bottom-6 h-14 w-32 rounded-full bg-chart-3" />
        </div>
        {props.children}
      </GlassStage>
    </div>
  );
}

function Section(props: { readonly title: string; readonly children: JSX.Element }) {
  return (
    <section class="grid gap-4 rounded-xl border bg-card p-5 text-card-foreground">
      <h2 class="text-base font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

export function Showcase() {
  const [language, setLanguage] = createSignal<Language>("en");
  const [dark, setDark] = createSignal(false);
  const words = () => WORDS[language()];
  createEffect(() => {
    document.documentElement.lang = language();
    document.documentElement.classList.toggle("dark", dark());
  });

  const [pressed, setPressed] = createSignal(0);
  const [name, setName] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [plan, setPlan] = createSignal("team");
  const [all, setAll] = createSignal<boolean | "mixed">("mixed");
  const [sounds, setSounds] = createSignal(true);
  const [delivery, setDelivery] = createSignal<string>("standard");
  const [fruit, setFruit] = createSignal("apple");
  const [volume, setVolume] = createSignal(40);
  const [opened, setOpened] = createSignal<string>();
  const [chosen, setChosen] = createSignal("budget");
  const [confirmed, setConfirmed] = createSignal(false);
  const [grid, setGrid] = createSignal(true);
  const [view, setView] = createSignal<(typeof VIEWS)[number]>("List");
  const [range, setRange] = createSignal("week");
  const [glassOpen, setGlassOpen] = createSignal(false);
  let toaster!: GlassToasterHandle;

  return (
    <main class="mx-auto grid max-w-4xl gap-6 p-6">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-xl font-semibold">Components</h1>
        <div class="flex flex-wrap gap-4">
          <Switch checked={dark()} onChange={setDark}>
            Dark
          </Switch>
          <Switch
            checked={language() === "fr"}
            onChange={(on: boolean) => setLanguage(on ? "fr" : "en")}
          >
            Français
          </Switch>
        </div>
      </header>

      <Section title="Acting and typing">
        <Sample name="button">
          <Button onClick={() => setPressed((count) => count + 1)}>Save</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Quiet</Button>
          <Button variant="destructive">Delete</Button>
          <Button disabled>Unavailable</Button>
          <Button size="icon" variant="outline" aria-label="Add">
            <PlusIcon aria-hidden="true" />
          </Button>
          <span role="status" data-testid="pressed" class="text-sm text-muted-foreground">
            {`Pressed ${pressed()} times`}
          </span>
        </Sample>
        <Sample name="form-field">
          <TextField
            label="Name"
            description="At least three letters."
            error={name() !== "" && name().trim().length < 3 ? "The name is too short." : undefined}
            value={name()}
            onChange={setName}
            placeholder="Ada Lovelace"
            labels={words().field}
          />
          <TextField label="Workspace" value="Main" disabled labels={words().field} />
          <TextField
            multiline
            label="Notes"
            optional
            value={notes()}
            onChange={setNotes}
            labels={words().field}
          />
          <ChoiceField
            legend="Plan"
            options={[
              { id: "solo", label: "Solo", checked: plan() === "solo" },
              { id: "team", label: "Team", checked: plan() === "team" },
            ]}
            onChoose={setPlan}
            labels={words().field}
          />
        </Sample>
        <Sample name="label">
          <Label for="search">Search</Label>
        </Sample>
        <Sample name="input">
          <Input id="search" type="search" placeholder="Search" />
        </Sample>
        <Sample name="textarea">
          <Textarea aria-label="Comment" placeholder="A comment" />
        </Sample>
      </Section>

      <Section title="Choosing">
        <Sample name="checkbox">
          <Checkbox
            checked={all() === true}
            indeterminate={all() === "mixed"}
            onChange={(next: boolean) => setAll(next)}
          >
            Every notification
          </Checkbox>
        </Sample>
        <Sample name="switch">
          <Switch checked={sounds()} onChange={setSounds}>
            Sounds
          </Switch>
          <Switch disabled>Sync</Switch>
        </Sample>
        <Sample name="radio-group">
          <RadioGroup
            label="Delivery"
            value={delivery()}
            onChange={setDelivery}
            options={[
              { value: "standard", label: "Standard" },
              { value: "express", label: "Express" },
              { value: "pickup", label: "Pickup", disabled: true },
            ]}
          />
        </Sample>
        <Sample name="native-select">
          <Label for="fruit">Fruit</Label>
          <NativeSelect
            id="fruit"
            value={fruit()}
            options={[
              { value: "apple", label: "Apple" },
              { value: "pear", label: "Pear" },
              { value: "plum", label: "Plum" },
            ]}
            onValueChange={setFruit}
          />
        </Sample>
        <Sample name="slider">
          <Slider
            label="Volume"
            value={[volume()]}
            onChange={(values) => setVolume(values[0] ?? 0)}
          />
        </Sample>
        <Sample name="tabs">
          <Tabs defaultValue="summary" class="w-full">
            <TabsList aria-label="Project views">
              <TabsTab value="summary">Summary</TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
              <TabsTab value="files">Files</TabsTab>
            </TabsList>
            <TabsPanel value="summary">What the project is.</TabsPanel>
            <TabsPanel value="activity">What changed lately.</TabsPanel>
            <TabsPanel value="files">What it holds.</TabsPanel>
          </Tabs>
        </Sample>
        <Sample name="sliding-marker">
          <div role="tablist" aria-label="View" class="relative flex w-fit gap-1 border-b">
            <For each={VIEWS}>
              {(each) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={view() === each}
                  tabIndex={view() === each ? 0 : -1}
                  onClick={() => setView(each)}
                  class="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground aria-selected:text-foreground"
                >
                  {each}
                </button>
              )}
            </For>
            <SlidingMarker chosen={view()} />
          </div>
        </Sample>
        <Sample name="list">
          <List
            aria-label="Folders"
            defaultValue={["Inbox"]}
            options={FOLDERS.map((folder) => ({ value: folder, label: folder, icon: InboxIcon }))}
            onOpen={setOpened}
          />
          <p role="status" data-testid="opened" class="text-sm text-muted-foreground">
            {opened() ? `Opened ${opened()}` : "Nothing opened"}
          </p>
        </Sample>
        <Sample name="table">
          <Table
            label="Files"
            class="max-h-56 w-full"
            rows={FILES}
            rowKey="id"
            defaultSort={{ key: "name", direction: "ascending" }}
            defaultSelected={chosen()}
            onSelect={setChosen}
            columns={[
              { key: "name", label: "Name", sortable: true },
              { key: "owner", label: "Owner", sortable: true },
              {
                key: "bytes",
                label: "Size",
                align: "end",
                sortable: true,
                sortValue: (file) => file.bytes,
              },
            ]}
            labels={words().table}
          />
        </Sample>
      </Section>

      <Section title="On top of the page">
        <Sample name="dialog">
          <Dialog>
            <DialogTrigger class={buttonVariants({ variant: "outline" })}>Rename</DialogTrigger>
            <DialogContent labels={words().dialog}>
              <DialogHeader>
                <DialogTitle>Rename the project</DialogTitle>
                <DialogDescription>The name shows in the sidebar.</DialogDescription>
              </DialogHeader>
              <TextField label="New name" defaultValue="Atlas" labels={words().field} />
              <DialogFooter>
                <DialogClose class={buttonVariants({ variant: "outline" })}>Cancel</DialogClose>
                <DialogClose class={buttonVariants()}>Rename</DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Sample>
        <Sample name="confirm-dialog">
          <ConfirmDialog
            trigger="Delete the project"
            title="Delete the project?"
            description="It cannot be undone."
            confirm="Delete"
            destructive
            pending={false}
            error={undefined}
            onConfirm={async () => {
              setConfirmed(true);
              return true;
            }}
            labels={words().confirm}
          />
          <Show when={confirmed()}>
            <p role="status" class="text-sm text-muted-foreground">
              Deleted
            </p>
          </Show>
        </Sample>
        <Sample name="dropdown-menu">
          <DropdownMenu placement="bottom-start">
            <DropdownMenuTrigger
              class={buttonVariants({ variant: "outline", size: "icon" })}
              aria-label="Actions"
            >
              <EllipsisIcon aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent class="min-w-52">
              <DropdownMenuItem>
                <PencilIcon aria-hidden="true" />
                Rename
                <DropdownMenuShortcut>F2</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={grid()} onChange={setGrid}>
                Show the grid
              </DropdownMenuCheckboxItem>
              <DropdownMenuItem disabled>Move</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem class="text-destructive focus:text-destructive">
                <TrashIcon aria-hidden="true" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Sample>
        <Sample name="tooltip">
          <Tooltip>
            <TooltipTrigger class={buttonVariants({ variant: "outline", size: "sm" })}>
              Hover me
            </TooltipTrigger>
            <TooltipContent>A short hint</TooltipContent>
          </Tooltip>
        </Sample>
        <Sample name="popover">
          <Popover placement="bottom-start">
            <PopoverTrigger class={buttonVariants({ variant: "outline" })}>Share</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle class="font-medium">Share the project</PopoverTitle>
              <PopoverDescription class="text-muted-foreground">
                Anyone with the link sees it.
              </PopoverDescription>
              <Input readOnly value="https://example.com/atlas" aria-label="Link" />
            </PopoverContent>
          </Popover>
        </Sample>
      </Section>

      <Section title="Telling what happens">
        <Sample name="progress">
          <Progress value={36} labels={words().progress} class="w-64">
            <div class="flex items-baseline justify-between">
              <ProgressLabel>Download</ProgressLabel>
              <ProgressValue />
            </div>
          </Progress>
          <Progress indeterminate aria-label="Preparing" labels={words().progress} class="w-64" />
        </Sample>
        <Sample name="spinner">
          <Spinner labels={words().spinner} />
        </Sample>
        <Sample name="toast">
          <Button
            variant="outline"
            onClick={() =>
              notify({ tone: "success", title: "Saved", description: "The project is saved." })
            }
          >
            Notify
          </Button>
          <Toaster labels={words().toast} />
        </Sample>
        <Sample name="alert">
          <Alert>
            <InfoIcon aria-hidden="true" />
            <AlertTitle>Kept for 30 days</AlertTitle>
            <AlertDescription>Deleted projects can be restored.</AlertDescription>
          </Alert>
          <Alert variant="success">
            <CircleCheckIcon aria-hidden="true" />
            <AlertTitle>Saved</AlertTitle>
            <AlertDescription>Every change is kept.</AlertDescription>
          </Alert>
        </Sample>
        <Sample name="badge">
          <Badge>New</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="success">Published</Badge>
          <Badge variant="warning">Pending</Badge>
          <Badge variant="destructive">Error</Badge>
        </Sample>
        <Sample name="kbd">
          <Kbd>Ctrl K</Kbd>
        </Sample>
        <Sample name="empty-state">
          <Empty class="py-6">
            <EmptyIcon>
              <InboxIcon />
            </EmptyIcon>
            <EmptyTitle>No project yet</EmptyTitle>
            <EmptyDescription>Start one to see it here.</EmptyDescription>
            <EmptyActions>
              <Button size="sm">New project</Button>
            </EmptyActions>
          </Empty>
        </Sample>
        <Sample name="skeleton">
          <Skeleton class="size-10 rounded-full" />
          <Skeleton class="h-3.5 w-40" />
        </Sample>
        <Sample name="avatar">
          <Avatar>
            <AvatarFallback>{initialsOf("Aya Diallo")}</AvatarFallback>
            <AvatarStatus status="online" label="Online" />
          </Avatar>
        </Sample>
      </Section>

      <Section title="Arranging">
        <Sample name="card">
          <Card class="w-72">
            <CardHeader>
              <CardTitle>Weekly report</CardTitle>
              <CardDescription>Every Monday</CardDescription>
            </CardHeader>
            <CardContent>
              <p class="text-muted-foreground">Sent to the whole team.</p>
            </CardContent>
            <CardFooter>
              <Button size="sm">Open</Button>
            </CardFooter>
          </Card>
        </Sample>
        <Sample name="separator">
          <Separator />
          <div class="flex h-5 items-center gap-3 text-sm">
            <span>Draft</span>
            <Separator orientation="vertical" />
            <span>Published</span>
          </div>
        </Sample>
        <Sample name="collapsible">
          <Collapsible class="w-72 rounded-lg border">
            <CollapsibleTrigger class="w-full px-3 py-2 text-left text-sm font-medium">
              Advanced
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p class="border-t px-3 py-2 text-sm text-muted-foreground">More settings.</p>
            </CollapsibleContent>
          </Collapsible>
        </Sample>
        <Sample name="scroll-area">
          <ScrollArea class="h-24 w-72 rounded-lg border" viewportClass="p-3" aria-label="Changes">
            <ul class="grid gap-2 text-sm">
              <For each={["One", "Two", "Three", "Four", "Five", "Six"]}>
                {(change) => <li>{change}</li>}
              </For>
            </ul>
          </ScrollArea>
        </Sample>
      </Section>

      <Section title="Liquid glass">
        <Stage name="glass-stage">
          <GlassButton class="h-12 w-40" onClick={() => setPressed((count) => count + 1)}>
            <GlassSwap>{`Pressed ${pressed()}`}</GlassSwap>
          </GlassButton>
        </Stage>
        <Stage name="glass-button">
          <GlassButton class="h-12 w-32">Glass</GlassButton>
        </Stage>
        <Stage name="glass-swap">
          <GlassSwap class="text-3xl font-semibold">{range()}</GlassSwap>
        </Stage>
        <Stage name="glass-action-button">
          <GlassActionButton
            labels={{ idle: "Send", pending: "Sending", success: "Sent" }}
            onAction={() => Promise.resolve()}
          />
        </Stage>
        <Stage name="glass-button-group">
          <GlassButtonGroup label="Message">
            <GlassButtonGroupBody material="surface">
              <GlassButtonGroupItem icon={<PencilIcon aria-hidden="true" />} label="Edit" />
              <GlassButtonGroupItem icon={<TrashIcon aria-hidden="true" />} label="Delete" />
            </GlassButtonGroupBody>
          </GlassButtonGroup>
        </Stage>
        <Stage name="glass-slide-to-confirm">
          <GlassSlideToConfirm
            label="Slide to pay"
            labels={{ pending: "Paying", success: "Paid" }}
            onConfirm={() => Promise.resolve()}
          />
        </Stage>
        <Stage name="glass-tabs">
          <GlassTabs
            label="Range"
            options={[
              { value: "day", label: "Day" },
              { value: "week", label: "Week" },
              { value: "month", label: "Month" },
            ]}
            value={range()}
            onValueChange={setRange}
          />
        </Stage>
        <Stage name="glass-switch">
          <GlassSwitch class="w-55" defaultChecked label="Notifications" />
        </Stage>
        <Stage name="glass-checkbox">
          <GlassCheckbox class="w-55" defaultChecked label="Remember me" />
        </Stage>
        <Stage name="glass-slider">
          <GlassSlider label="Brightness" defaultValue={60} />
        </Stage>
        <Stage name="glass-card">
          <GlassCard role="group" aria-label="Weather" class="size-40 p-4">
            <p class="text-sm font-semibold">Lyon</p>
            <p class="text-4xl font-light">21°</p>
          </GlassCard>
        </Stage>
        <Stage name="glass-badge">
          <div class="relative size-16 rounded-[20px] bg-chart-4">
            <GlassBadge text="Beta" class="absolute -top-2 -right-3" />
          </div>
        </Stage>
        <Stage name="glass-input">
          <GlassInput
            class="w-64"
            name="email"
            type="email"
            label="Email"
            placeholder="you@example.com"
            clearLabel="Clear"
            invalidMessage={() => "Not an address"}
          />
        </Stage>
        <Stage name="glass-dialog">
          <GlassDialog
            open={glassOpen()}
            onOpenChange={setGlassOpen}
            trigger={<GlassSwap>Rename</GlassSwap>}
            title="Rename the board"
            description="A new name."
          >
            <button
              type="button"
              data-glass-close=""
              class="h-10 rounded-full bg-foreground/10 px-4"
            >
              Done
            </button>
          </GlassDialog>
        </Stage>
        <Stage name="glass-select">
          <GlassSelect
            label="Delivery"
            placeholder="Choose"
            options={[
              { value: "standard", label: "Standard" },
              { value: "express", label: "Express" },
            ]}
          />
        </Stage>
        <Stage name="glass-dropdown-menu">
          <GlassDropdownMenu
            label="Options"
            trigger={<GlassSwap>Options</GlassSwap>}
            items={[
              { label: "Rename", icon: PencilIcon },
              "separator",
              { label: "Delete", icon: TrashIcon, danger: true },
            ]}
          />
        </Stage>
        <Stage name="glass-popover">
          <GlassPopover
            trigger={<GlassSwap>Remind me</GlassSwap>}
            title="Remind me"
            description="When?"
          >
            <button
              type="button"
              data-glass-close=""
              class="h-10 rounded-full bg-foreground/10 px-4"
            >
              Tonight
            </button>
          </GlassPopover>
        </Stage>
        <Stage name="glass-menu">
          <GlassMenu
            label="More"
            icon={<EllipsisIcon aria-hidden="true" />}
            items={[
              { label: "Save", icon: PlusIcon },
              {
                label: "Move",
                icon: InboxIcon,
                items: [{ label: "Archive" }, { label: "Favourites" }],
              },
              "separator",
              { label: "Delete", icon: TrashIcon, danger: true },
            ]}
          />
        </Stage>
        <Stage name="glass-search">
          <GlassSearch
            layers={[
              {
                value: "apps",
                label: "Apps",
                icon: InboxIcon,
                items: [{ label: "Mail" }, { label: "Calendar" }],
              },
              {
                value: "people",
                label: "People",
                icon: PencilIcon,
                items: [{ label: "Aya Diallo", description: "Product" }],
              },
            ]}
            label="Search"
            placeholder="Search"
            resultsLabel="Results"
            emptyText="Nothing found"
          />
        </Stage>
        <Stage name="glass-accordion">
          <GlassAccordion
            label="Steps"
            labels={{ previous: "Previous", next: "Next", close: "Close" }}
            items={[
              { value: "0", label: "Plan", icon: PlusIcon, content: <p>Plan the work.</p> },
              { value: "1", label: "Build", icon: PlusIcon, content: <p>Build it.</p> },
            ]}
          />
        </Stage>
        <Stage name="glass-accordion-tiles">
          <GlassAccordionTiles
            defaultValue="0"
            items={[
              { value: "0", title: "Fast", content: <p>It starts at once.</p> },
              { value: "1", title: "Light", content: <p>It weighs little.</p> },
            ]}
          />
        </Stage>
        <Stage name="glass-toast">
          <GlassButton
            class="h-12 px-5"
            onClick={() => toaster.notify({ title: "Saved", description: "All done." })}
          >
            Notify
          </GlassButton>
          <GlassToaster
            ref={toaster}
            label="Glass notifications"
            labels={{ title: "Notifications", showLess: "Show less", clear: "Clear" }}
          />
        </Stage>
        <Stage name="glass-sweep">
          <GlassSweep onAction={() => Promise.resolve()}>
            <GlassSwap>Pay</GlassSwap>
          </GlassSweep>
        </Stage>
      </Section>
    </main>
  );
}
