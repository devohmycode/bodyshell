// The gallery's sections for contents and choices: avatars, cards, loading
// and empty states, then checkboxes, switches, tabs, hints, progress and
// blocks that fold or scroll.
import { ChevronDownIcon, InboxIcon, MoreHorizontalIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  AvatarStatus,
  initialsOf,
} from "../../components/ui/avatar.tsx";
import { Button } from "../../components/ui/button.tsx";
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
import { ScrollArea } from "../../components/ui/scroll-area.tsx";
import { Skeleton } from "../../components/ui/skeleton.tsx";
import { Switch } from "../../components/ui/switch.tsx";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../../components/ui/tabs.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

// A portrait drawn here, so that the gallery loads nothing from the network.
const PORTRAIT = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#c9b8a4"/><circle cx="32" cy="26" r="12" fill="#6e5a48"/><path d="M8 64c2-16 12-22 24-22s22 6 24 22z" fill="#3f4a5a"/></svg>',
)}`;

const PEOPLE = ["Lina Morel", "Hugo Bernard", "Aya Diallo", "Noah Fabre"] as const;

const NOTIFICATIONS = ["mentions", "replies", "digest"] as const;

function Contents() {
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.content;
  const [loading, setLoading] = useState(true);
  return (
    <Section title={t.gallery.interfaceDemo.sections.content}>
      <div className="grid gap-2">
        <Caption>{texts.avatars}</Caption>
        <Row>
          {/* @bodyshell-example avatar */}
          <Avatar size="xs">
            <AvatarFallback>{initialsOf("Lina Morel")}</AvatarFallback>
          </Avatar>
          <Avatar size="sm">
            <AvatarFallback>{initialsOf("Hugo Bernard")}</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarImage src={PORTRAIT} alt="Aya Diallo" />
            <AvatarFallback>{initialsOf("Aya Diallo")}</AvatarFallback>
            <AvatarStatus status="online" label={texts.online} />
          </Avatar>
          <Avatar size="lg">
            <AvatarFallback>{initialsOf("Noah Fabre")}</AvatarFallback>
            <AvatarStatus status="away" label={texts.away} />
          </Avatar>
          <Avatar size="lg" shape="square">
            <AvatarFallback className="bg-primary/15 text-foreground">
              <SparklesIcon aria-hidden />
            </AvatarFallback>
            <AvatarStatus status="busy" label={texts.busy} />
          </Avatar>
          {/* @bodyshell-example-end */}
          <AvatarGroup aria-label={texts.team(7)} role="group" className="ml-2">
            {PEOPLE.map((name) => (
              <Avatar key={name} title={name}>
                <AvatarFallback>{initialsOf(name)}</AvatarFallback>
              </Avatar>
            ))}
            <AvatarGroupCount>+3</AvatarGroupCount>
          </AvatarGroup>
        </Row>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>{texts.card}</Caption>
          {/* @bodyshell-example card */}
          <Card>
            <CardHeader>
              <CardTitle>{texts.report}</CardTitle>
              <CardDescription>{texts.reportWhen}</CardDescription>
              <CardAction>
                <Button variant="ghost" size="icon-sm" aria-label={texts.actions} title={texts.actions}>
                  <MoreHorizontalIcon />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{texts.reportText}</p>
            </CardContent>
            <CardFooter>
              <Button size="sm">{texts.open}</Button>
              <Button size="sm" variant="ghost">
                {texts.pause}
              </Button>
            </CardFooter>
          </Card>
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between">
            <Caption>{texts.loading}</Caption>
            <Button size="xs" variant="ghost" onClick={() => setLoading((now) => !now)}>
              {loading ? texts.showContent : texts.reload}
            </Button>
          </div>
          <Card aria-busy={loading}>
            <CardContent className="flex items-center gap-3">
              {loading ? (
                <>
                  {/* @bodyshell-example skeleton */}
                  <Skeleton className="size-10 rounded-full" />
                  <div className="grid flex-1 gap-2">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                  {/* @bodyshell-example-end */}
                </>
              ) : (
                <>
                  <Avatar size="lg">
                    <AvatarImage src={PORTRAIT} alt="" />
                    <AvatarFallback>{initialsOf("Aya Diallo")}</AvatarFallback>
                  </Avatar>
                  <div className="grid gap-0.5">
                    <p className="font-medium">Aya Diallo</p>
                    <p className="text-muted-foreground">{texts.role}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          <Caption>{texts.empty}</Caption>
          {/* @bodyshell-example empty-state */}
          <Empty className="py-6">
            <EmptyIcon>
              <InboxIcon />
            </EmptyIcon>
            <EmptyTitle>{texts.noProjects}</EmptyTitle>
            <EmptyDescription>{texts.noProjectsText}</EmptyDescription>
            <EmptyActions>
              <Button size="sm">
                <PlusIcon data-icon="inline-start" />
                {texts.newProject}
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
  const { t } = useI18n();
  const texts = t.gallery.interfaceDemo.choices;
  const [checked, setChecked] = useState<ReadonlyArray<string>>(["mentions"]);
  const [sounds, setSounds] = useState(true);
  const [share, setShare] = useState(35);
  const all = checked.length === NOTIFICATIONS.length;

  // The bar fills, then starts over: a download that never ends.
  useEffect(() => {
    const id = window.setInterval(() => setShare((now) => (now >= 100 ? 0 : now + 5)), 600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <Section title={t.gallery.interfaceDemo.sections.choices}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>{texts.checkboxes}</Caption>
          {/* @bodyshell-example checkbox */}
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={all}
              indeterminate={checked.length > 0 && !all}
              onCheckedChange={(next) => setChecked(next ? [...NOTIFICATIONS] : [])}
            />
            {texts.all}
          </label>
          {/* @bodyshell-example-end */}
          <div className="grid gap-2 pl-6">
            {NOTIFICATIONS.map((entry) => (
              <label key={entry} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={checked.includes(entry)}
                  onCheckedChange={(next) =>
                    setChecked((now) => (next ? [...now, entry] : now.filter((id) => id !== entry)))
                  }
                />
                {texts.topics[entry]}
              </label>
            ))}
          </div>
        </div>
        <div className="grid content-start gap-2">
          <Caption>{texts.switches}</Caption>
          {/* @bodyshell-example switch */}
          <label className="flex items-center justify-between gap-3 text-sm">
            {texts.sounds}
            <Switch checked={sounds} onCheckedChange={setSounds} />
          </label>
          {/* @bodyshell-example-end */}
          <label className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            {texts.sync}
            <Switch disabled />
          </label>
          <Caption>{texts.tooltips}</Caption>
          <Row>
            {/* @bodyshell-example tooltip */}
            <Tooltip>
              <TooltipTrigger render={<Button variant="outline" size="sm" />}>{texts.hover}</TooltipTrigger>
              <TooltipContent>{texts.savesDraft}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={<Button variant="outline" size="icon-sm" aria-label={texts.new} />}
              >
                <PlusIcon />
              </TooltipTrigger>
              <TooltipContent side="right">
                {texts.new}
                <Kbd className="border-background/30 bg-background/15 text-background">Ctrl N</Kbd>
              </TooltipContent>
            </Tooltip>
            {/* @bodyshell-example-end */}
          </Row>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>{texts.tabs}</Caption>
          {/* @bodyshell-example tabs */}
          <Tabs defaultValue="summary">
            <TabsList aria-label={texts.projectViews}>
              <TabsTab value="summary">{texts.views.summary}</TabsTab>
              <TabsTab value="activity">{texts.views.activity}</TabsTab>
              <TabsTab value="files">{texts.views.files}</TabsTab>
              <TabsTab value="archive" disabled>
                {texts.views.archive}
              </TabsTab>
            </TabsList>
            <TabsPanel value="summary" className="text-sm text-muted-foreground">
              {texts.panels.summary}
            </TabsPanel>
            <TabsPanel value="activity" className="text-sm text-muted-foreground">
              {texts.panels.activity}
            </TabsPanel>
            <TabsPanel value="files" className="text-sm text-muted-foreground">
              {texts.panels.files}
            </TabsPanel>
          </Tabs>
          {/* @bodyshell-example-end */}
          <Tabs defaultValue="week">
            <TabsList variant="pill" aria-label={texts.period}>
              <TabsTab value="day">{texts.periods.day}</TabsTab>
              <TabsTab value="week">{texts.periods.week}</TabsTab>
              <TabsTab value="month">{texts.periods.month}</TabsTab>
            </TabsList>
          </Tabs>
        </div>
        <div className="grid content-start gap-3">
          <Caption>{texts.progress}</Caption>
          {/* @bodyshell-example progress */}
          <Progress value={share}>
            <div className="flex items-baseline justify-between">
              <ProgressLabel>{texts.download}</ProgressLabel>
              <ProgressValue />
            </div>
          </Progress>
          <Progress value={null} aria-label={texts.preparing} />
          {/* @bodyshell-example-end */}
          <Row>
            <ProgressRing value={share} size={20} label={texts.download} className="text-primary" />
            <ProgressRing value={null} size={20} label={texts.preparing} className="text-primary" />
            <span className="text-sm text-muted-foreground">{texts.ring}</span>
          </Row>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>{texts.collapsible}</Caption>
          {/* @bodyshell-example collapsible */}
          <Collapsible className="rounded-lg border">
            <CollapsibleTrigger className="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              {texts.advanced}
              <ChevronDownIcon
                aria-hidden
                className="size-4 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p className="border-t px-3 py-2 text-sm text-muted-foreground">{texts.advancedText}</p>
            </CollapsibleContent>
          </Collapsible>
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-2">
          <Caption>{texts.scrollArea}</Caption>
          {/* @bodyshell-example scroll-area */}
          <ScrollArea className="h-32 rounded-lg border" viewportClassName="p-3">
            <ul className="grid gap-2 text-sm">
              {texts.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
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
