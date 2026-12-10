// The gallery's sections for contents and choices: avatars, cards, loading
// and empty states, then checkboxes, switches, hints, radio buttons,
// sliders, tabs, progress and blocks that fold or scroll.
import ChevronDownIcon from "lucide-solid/icons/chevron-down";
import EllipsisIcon from "lucide-solid/icons/ellipsis";
import InboxIcon from "lucide-solid/icons/inbox";
import PlusIcon from "lucide-solid/icons/plus";
import SparklesIcon from "lucide-solid/icons/sparkles";
import { createSignal, For, onCleanup, onMount, Show } from "solid-js";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  AvatarStatus,
  initialsOf,
} from "../../components/ui/avatar.tsx";
import { Button, buttonVariants } from "../../components/ui/button.tsx";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx";
import { Checkbox } from "../../components/ui/checkbox.tsx";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx";
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyIcon,
  EmptyTitle,
} from "../../components/ui/empty-state.tsx";
import { Kbd } from "../../components/ui/kbd.tsx";
import {
  Progress,
  ProgressLabel,
  ProgressRing,
  ProgressValue,
} from "../../components/ui/progress.tsx";
import { RadioGroup } from "../../components/ui/radio-group.tsx";
import { ScrollArea } from "../../components/ui/scroll-area.tsx";
import { Skeleton } from "../../components/ui/skeleton.tsx";
import { Slider } from "../../components/ui/slider.tsx";
import { Switch } from "../../components/ui/switch.tsx";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../../components/ui/tabs.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip.tsx";
import { t } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

// A portrait drawn here, so that the gallery loads nothing from the network.
const PORTRAIT = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#c9b8a4"/><circle cx="32" cy="26" r="12" fill="#6e5a48"/><path d="M8 64c2-16 12-22 24-22s22 6 24 22z" fill="#3f4a5a"/></svg>',
)}`;

// Sample people: names, which no language translates.
const PEOPLE = ["Lina Morel", "Hugo Bernard", "Aya Diallo", "Noah Fabre"] as const;
const LEAD = "Aya Diallo";
/** The avatars a group leaves out, beside its four. */
const MORE = 3;

const NOTIFICATIONS = ["mentions", "replies", "digest"] as const;
const DELIVERIES = ["standard", "express", "pickup"] as const;
const SIZES = ["small", "medium", "large"] as const;

function Contents() {
  const [loading, setLoading] = createSignal(true);
  return (
    <Section title={t().gallery.sections.content}>
      <div class="grid gap-2">
        <Caption>{t().gallery.content.avatars}</Caption>
        <Row>
          {/* @bodyshell-example avatar */}
          <Avatar size="xs">
            <AvatarFallback>{initialsOf(PEOPLE[0])}</AvatarFallback>
          </Avatar>
          <Avatar size="sm">
            <AvatarFallback>{initialsOf(PEOPLE[1])}</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarImage src={PORTRAIT} alt={LEAD} />
            <AvatarFallback>{initialsOf(LEAD)}</AvatarFallback>
            <AvatarStatus status="online" label={t().gallery.content.online} />
          </Avatar>
          <Avatar size="lg">
            <AvatarFallback>{initialsOf(PEOPLE[3])}</AvatarFallback>
            <AvatarStatus status="away" label={t().gallery.content.away} />
          </Avatar>
          <Avatar size="lg" shape="square">
            <AvatarFallback class="bg-primary/15 text-foreground">
              <SparklesIcon aria-hidden="true" />
            </AvatarFallback>
            <AvatarStatus status="busy" label={t().gallery.content.busy} />
          </Avatar>
          {/* @bodyshell-example-end */}
          <AvatarGroup
            aria-label={t().gallery.content.team(PEOPLE.length + MORE)}
            role="group"
            class="ml-2"
          >
            <For each={PEOPLE}>
              {(name) => (
                <Avatar title={name}>
                  <AvatarFallback>{initialsOf(name)}</AvatarFallback>
                </Avatar>
              )}
            </For>
            <AvatarGroupCount>{`+${MORE}`}</AvatarGroupCount>
          </AvatarGroup>
        </Row>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <Caption>{t().gallery.content.card}</Caption>
          {/* @bodyshell-example card */}
          <Card>
            <CardHeader>
              <CardTitle>{t().gallery.content.reportTitle}</CardTitle>
              <CardDescription>{t().gallery.content.reportWhen}</CardDescription>
              <CardAction>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t().gallery.content.actions}
                  title={t().gallery.content.actions}
                >
                  <EllipsisIcon aria-hidden="true" />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <p class="text-muted-foreground">{t().gallery.content.reportText}</p>
            </CardContent>
            <CardFooter>
              <Button size="sm">{t().gallery.content.open}</Button>
              <Button size="sm" variant="ghost">
                {t().gallery.content.pause}
              </Button>
            </CardFooter>
          </Card>
          {/* @bodyshell-example-end */}
        </div>
        <div class="grid content-start gap-2">
          <div class="flex items-center justify-between">
            <Caption>{t().gallery.content.loading}</Caption>
            <Button size="xs" variant="ghost" onClick={() => setLoading((now) => !now)}>
              {loading() ? t().gallery.content.showContent : t().gallery.content.reload}
            </Button>
          </div>
          <Card aria-busy={loading()}>
            <CardContent class="flex items-center gap-3">
              <Show
                when={loading()}
                fallback={
                  <>
                    <Avatar size="lg">
                      <AvatarImage src={PORTRAIT} alt="" />
                      <AvatarFallback>{initialsOf(LEAD)}</AvatarFallback>
                    </Avatar>
                    <div class="grid gap-0.5">
                      <p class="font-medium">{LEAD}</p>
                      <p class="text-muted-foreground">{t().gallery.content.role}</p>
                    </div>
                  </>
                }
              >
                {/* @bodyshell-example skeleton */}
                <Skeleton class="size-10 rounded-full" />
                <div class="grid flex-1 gap-2">
                  <Skeleton class="h-3.5 w-2/5" />
                  <Skeleton class="h-3 w-4/5" />
                </div>
                {/* @bodyshell-example-end */}
              </Show>
            </CardContent>
          </Card>
          <Caption>{t().gallery.content.empty}</Caption>
          {/* @bodyshell-example empty-state */}
          <Empty class="py-6">
            <EmptyIcon>
              <InboxIcon />
            </EmptyIcon>
            <EmptyTitle>{t().gallery.content.emptyTitle}</EmptyTitle>
            <EmptyDescription>{t().gallery.content.emptyText}</EmptyDescription>
            <EmptyActions>
              <Button size="sm">
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                {t().gallery.content.newProject}
              </Button>
            </EmptyActions>
          </Empty>
          {/* @bodyshell-example-end */}
        </div>
      </div>
    </Section>
  );
}

function Choices() {
  const [checked, setChecked] = createSignal<ReadonlyArray<string>>(["mentions"]);
  const [sounds, setSounds] = createSignal(true);
  const [share, setShare] = createSignal(35);
  const [delivery, setDelivery] = createSignal<string>("standard");
  const [size, setSize] = createSignal<string>();
  const [volume, setVolume] = createSignal(40);
  const all = () => checked().length === NOTIFICATIONS.length;

  // The bar fills, then starts over: a download that never ends.
  onMount(() => {
    const id = window.setInterval(() => setShare((now) => (now >= 100 ? 0 : now + 5)), 600);
    onCleanup(() => window.clearInterval(id));
  });

  return (
    <Section title={t().gallery.sections.choices}>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <Caption>{t().gallery.choices.checkboxes}</Caption>
          {/* @bodyshell-example checkbox */}
          <Checkbox
            class="font-medium"
            checked={all()}
            indeterminate={checked().length > 0 && !all()}
            onChange={(next: boolean) => setChecked(next ? [...NOTIFICATIONS] : [])}
          >
            {t().gallery.choices.all}
          </Checkbox>
          {/* @bodyshell-example-end */}
          <div class="grid gap-2 pl-6">
            <For each={NOTIFICATIONS}>
              {(entry) => (
                <Checkbox
                  checked={checked().includes(entry)}
                  onChange={(next: boolean) =>
                    setChecked((now) => (next ? [...now, entry] : now.filter((id) => id !== entry)))
                  }
                >
                  {t().gallery.choices.notifications[entry]}
                </Checkbox>
              )}
            </For>
          </div>
        </div>
        <div class="grid content-start gap-2">
          <Caption>{t().gallery.choices.switches}</Caption>
          {/* @bodyshell-example switch */}
          <Switch class="justify-between" checked={sounds()} onChange={setSounds}>
            {t().gallery.choices.sounds}
          </Switch>
          {/* @bodyshell-example-end */}
          <Switch class="justify-between text-muted-foreground" disabled>
            {t().gallery.choices.sync}
          </Switch>
          <Caption>{t().gallery.choices.tooltips}</Caption>
          <Row>
            {/* @bodyshell-example tooltip */}
            <Tooltip>
              <TooltipTrigger class={buttonVariants({ variant: "outline", size: "sm" })}>
                {t().gallery.choices.hover}
              </TooltipTrigger>
              <TooltipContent>{t().gallery.choices.hoverHint}</TooltipContent>
            </Tooltip>
            <Tooltip placement="right">
              <TooltipTrigger
                class={buttonVariants({ variant: "outline", size: "icon-sm" })}
                aria-label={t().gallery.choices.new}
              >
                <PlusIcon aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>
                {t().gallery.choices.new}
                <Kbd class="border-background/30 bg-background/15 text-background">
                  {t().gallery.choices.newShortcut}
                </Kbd>
              </TooltipContent>
            </Tooltip>
            {/* @bodyshell-example-end */}
          </Row>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-3">
          <Caption>{t().gallery.choices.radios}</Caption>
          {/* @bodyshell-example radio-group */}
          <RadioGroup
            label={t().gallery.choices.delivery}
            value={delivery()}
            onChange={setDelivery}
            options={DELIVERIES.map((id) => ({
              value: id,
              label: t().gallery.choices.deliveries[id],
              description: t().gallery.choices.deliveryHints[id],
              disabled: id === "pickup",
            }))}
          />
          <RadioGroup
            label={t().gallery.choices.size}
            orientation="horizontal"
            onChange={setSize}
            options={SIZES.map((id) => ({ value: id, label: t().gallery.choices.sizes[id] }))}
            error={size() === undefined ? t().gallery.choices.sizeMissing : undefined}
          />
          {/* @bodyshell-example-end */}
        </div>
        <div class="grid content-start gap-4">
          <Caption>{t().gallery.choices.sliders}</Caption>
          {/* @bodyshell-example slider */}
          <Slider
            label={t().gallery.choices.volume}
            value={[volume()]}
            onChange={(values) => setVolume(values[0] ?? 0)}
            format={(value) => t().gallery.choices.percent(value)}
          />
          <Slider
            label={t().gallery.choices.textSize}
            defaultValue={[16]}
            minValue={12}
            maxValue={24}
            step={2}
            format={(value) => t().gallery.choices.pixels(value)}
          />
          <Slider
            label={t().gallery.choices.price}
            defaultValue={[20, 80]}
            maxValue={200}
            step={5}
            minStepsBetweenThumbs={2}
            format={(value) => t().gallery.choices.amount(value)}
          />
          <Slider
            label={t().gallery.choices.brightness}
            defaultValue={[70]}
            disabled
            format={(value) => t().gallery.choices.percent(value)}
          />
          {/* @bodyshell-example-end */}
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <Caption>{t().gallery.choices.tabs}</Caption>
          {/* @bodyshell-example tabs */}
          <Tabs defaultValue="summary">
            <TabsList aria-label={t().gallery.choices.projectViews}>
              <TabsTab value="summary">{t().gallery.choices.summary}</TabsTab>
              <TabsTab value="activity">{t().gallery.choices.activity}</TabsTab>
              <TabsTab value="files">{t().gallery.choices.files}</TabsTab>
              <TabsTab value="archive" disabled>
                {t().gallery.choices.archive}
              </TabsTab>
            </TabsList>
            <TabsPanel value="summary" class="text-sm text-muted-foreground">
              {t().gallery.choices.summaryText}
            </TabsPanel>
            <TabsPanel value="activity" class="text-sm text-muted-foreground">
              {t().gallery.choices.activityText}
            </TabsPanel>
            <TabsPanel value="files" class="text-sm text-muted-foreground">
              {t().gallery.choices.filesText}
            </TabsPanel>
          </Tabs>
          {/* @bodyshell-example-end */}
          <Tabs defaultValue="week">
            <TabsList variant="pill" aria-label={t().gallery.choices.period}>
              <TabsTab value="day">{t().gallery.choices.day}</TabsTab>
              <TabsTab value="week">{t().gallery.choices.week}</TabsTab>
              <TabsTab value="month">{t().gallery.choices.month}</TabsTab>
            </TabsList>
          </Tabs>
        </div>
        <div class="grid content-start gap-3">
          <Caption>{t().gallery.choices.progress}</Caption>
          {/* @bodyshell-example progress */}
          <Progress value={share()} labels={t().ui.progress}>
            <div class="flex items-baseline justify-between">
              <ProgressLabel>{t().gallery.choices.download}</ProgressLabel>
              <ProgressValue />
            </div>
          </Progress>
          <Progress
            indeterminate
            aria-label={t().gallery.choices.preparing}
            labels={t().ui.progress}
          />
          {/* @bodyshell-example-end */}
          <Row>
            <ProgressRing
              value={share()}
              size={20}
              label={t().gallery.choices.download}
              class="text-primary"
            />
            <ProgressRing
              value={null}
              size={20}
              label={t().gallery.choices.preparing}
              class="text-primary"
            />
            <span class="text-sm text-muted-foreground">{t().gallery.choices.ring}</span>
          </Row>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <Caption>{t().gallery.choices.collapsible}</Caption>
          {/* @bodyshell-example collapsible */}
          <Collapsible class="rounded-lg border">
            <CollapsibleTrigger class="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              {t().gallery.choices.advanced}
              <ChevronDownIcon
                aria-hidden="true"
                class="size-4 text-muted-foreground transition-transform duration-200 group-data-expanded/trigger:rotate-180"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p class="border-t px-3 py-2 text-sm text-muted-foreground">
                {t().gallery.choices.advancedText}
              </p>
            </CollapsibleContent>
          </Collapsible>
          {/* @bodyshell-example-end */}
        </div>
        <div class="grid content-start gap-2">
          <Caption>{t().gallery.choices.scrollArea}</Caption>
          {/* @bodyshell-example scroll-area */}
          <ScrollArea
            class="h-32 rounded-lg border"
            viewportClass="p-3"
            aria-label={t().gallery.choices.scrollArea}
          >
            <ul class="grid gap-2 text-sm">
              <For each={Object.values(t().gallery.choices.changes)}>
                {(change) => <li>{change}</li>}
              </For>
            </ul>
          </ScrollArea>
          {/* @bodyshell-example-end */}
        </div>
      </div>
    </Section>
  );
}

export function MoreSections() {
  return (
    <>
      <Contents />
      <Choices />
    </>
  );
}
