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
import { Caption, Row, Section } from "./parts.tsx";

// A portrait drawn here, so that the gallery loads nothing from the network.
const PORTRAIT = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#c9b8a4"/><circle cx="32" cy="26" r="12" fill="#6e5a48"/><path d="M8 64c2-16 12-22 24-22s22 6 24 22z" fill="#3f4a5a"/></svg>',
)}`;

const PEOPLE = ["Lina Morel", "Hugo Bernard", "Aya Diallo", "Noah Fabre"] as const;

const NOTIFICATIONS = [
  { id: "mentions", label: "Mentions" },
  { id: "replies", label: "Replies" },
  { id: "digest", label: "Weekly digest" },
] as const;

const CHANGES = [
  "Dark theme: higher badge contrast",
  "Sidebar: width remembered",
  "Settings: search in the categories",
  "Veil: adjustable grain",
  "Menus: hover that slides",
  "Dialogs: close from the keyboard",
  "Fields: linked error messages",
  "Fonts: the system's choice",
] as const;

function Contents() {
  const [loading, setLoading] = useState(true);
  return (
    <Section title="Content">
      <div className="grid gap-2">
        <Caption>Avatars</Caption>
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
            <AvatarStatus status="online" label="Online" />
          </Avatar>
          <Avatar size="lg">
            <AvatarFallback>{initialsOf("Noah Fabre")}</AvatarFallback>
            <AvatarStatus status="away" label="Away" />
          </Avatar>
          <Avatar size="lg" shape="square">
            <AvatarFallback className="bg-primary/15 text-foreground">
              <SparklesIcon aria-hidden />
            </AvatarFallback>
            <AvatarStatus status="busy" label="Busy" />
          </Avatar>
          {/* @bodyshell-example-end */}
          <AvatarGroup aria-label="Team: 7 people" role="group" className="ml-2">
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
          <Caption>Card</Caption>
          {/* @bodyshell-example card */}
          <Card>
            <CardHeader>
              <CardTitle>Weekly report</CardTitle>
              <CardDescription>Sent every Monday at 9 am.</CardDescription>
              <CardAction>
                <Button variant="ghost" size="icon-sm" aria-label="Actions" title="Actions">
                  <MoreHorizontalIcon />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                12 tasks closed, 3 overdue. The details go by email to the project members.
              </p>
            </CardContent>
            <CardFooter>
              <Button size="sm">Open</Button>
              <Button size="sm" variant="ghost">
                Pause
              </Button>
            </CardFooter>
          </Card>
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between">
            <Caption>Loading</Caption>
            <Button size="xs" variant="ghost" onClick={() => setLoading((now) => !now)}>
              {loading ? "Show the content" : "Reload"}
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
                    <p className="text-muted-foreground">Design, Product team</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          <Caption>Empty state</Caption>
          {/* @bodyshell-example empty-state */}
          <Empty className="py-6">
            <EmptyIcon>
              <InboxIcon />
            </EmptyIcon>
            <EmptyTitle>No projects</EmptyTitle>
            <EmptyDescription>Create a project to keep your conversations in.</EmptyDescription>
            <EmptyActions>
              <Button size="sm">
                <PlusIcon data-icon="inline-start" />
                New project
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
    <Section title="Choices and cues">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>Checkboxes</Caption>
          {/* @bodyshell-example checkbox */}
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={all}
              indeterminate={checked.length > 0 && !all}
              onCheckedChange={(next) => setChecked(next ? NOTIFICATIONS.map((entry) => entry.id) : [])}
            />
            All notifications
          </label>
          {/* @bodyshell-example-end */}
          <div className="grid gap-2 pl-6">
            {NOTIFICATIONS.map((entry) => (
              <label key={entry.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={checked.includes(entry.id)}
                  onCheckedChange={(next) =>
                    setChecked((now) =>
                      next ? [...now, entry.id] : now.filter((id) => id !== entry.id),
                    )
                  }
                />
                {entry.label}
              </label>
            ))}
          </div>
        </div>
        <div className="grid content-start gap-2">
          <Caption>Switches</Caption>
          {/* @bodyshell-example switch */}
          <label className="flex items-center justify-between gap-3 text-sm">
            Interface sounds
            <Switch checked={sounds} onCheckedChange={setSounds} />
          </label>
          {/* @bodyshell-example-end */}
          <label className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
            Sync (unavailable)
            <Switch disabled />
          </label>
          <Caption>Tooltips</Caption>
          <Row>
            {/* @bodyshell-example tooltip */}
            <Tooltip>
              <TooltipTrigger render={<Button variant="outline" size="sm" />}>Hover</TooltipTrigger>
              <TooltipContent>Saves the draft</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={<Button variant="outline" size="icon-sm" aria-label="New" />}
              >
                <PlusIcon />
              </TooltipTrigger>
              <TooltipContent side="right">
                New
                <Kbd className="border-background/30 bg-background/15 text-background">Ctrl N</Kbd>
              </TooltipContent>
            </Tooltip>
            {/* @bodyshell-example-end */}
          </Row>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>Tabs</Caption>
          {/* @bodyshell-example tabs */}
          <Tabs defaultValue="summary">
            <TabsList aria-label="Project views">
              <TabsTab value="summary">Summary</TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
              <TabsTab value="files">Files</TabsTab>
              <TabsTab value="archive" disabled>
                Archive
              </TabsTab>
            </TabsList>
            <TabsPanel value="summary" className="text-sm text-muted-foreground">
              An overview of the project and its deadlines.
            </TabsPanel>
            <TabsPanel value="activity" className="text-sm text-muted-foreground">
              What changed since your last visit.
            </TabsPanel>
            <TabsPanel value="files" className="text-sm text-muted-foreground">
              Documents attached to the project.
            </TabsPanel>
          </Tabs>
          {/* @bodyshell-example-end */}
          <Tabs defaultValue="week">
            <TabsList variant="pill" aria-label="Period">
              <TabsTab value="day">Day</TabsTab>
              <TabsTab value="week">Week</TabsTab>
              <TabsTab value="month">Month</TabsTab>
            </TabsList>
          </Tabs>
        </div>
        <div className="grid content-start gap-3">
          <Caption>Progress</Caption>
          {/* @bodyshell-example progress */}
          <Progress value={share}>
            <div className="flex items-baseline justify-between">
              <ProgressLabel>Download</ProgressLabel>
              <ProgressValue />
            </div>
          </Progress>
          <Progress value={null} aria-label="Preparing" />
          {/* @bodyshell-example-end */}
          <Row>
            <ProgressRing value={share} size={20} label="Download" className="text-primary" />
            <ProgressRing value={null} size={20} label="Preparing" className="text-primary" />
            <span className="text-sm text-muted-foreground">As a ring, for one line</span>
          </Row>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Caption>Collapsible block</Caption>
          {/* @bodyshell-example collapsible */}
          <Collapsible className="rounded-lg border">
            <CollapsibleTrigger className="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              Advanced options
              <ChevronDownIcon
                aria-hidden
                className="size-4 text-muted-foreground transition-transform duration-200 group-data-panel-open/trigger:rotate-180"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <p className="border-t px-3 py-2 text-sm text-muted-foreground">
                The block opens and closes in height, without a jump. Under “reduce
                motion”, it changes state at once.
              </p>
            </CollapsibleContent>
          </Collapsible>
          {/* @bodyshell-example-end */}
        </div>
        <div className="grid content-start gap-2">
          <Caption>Scroll area</Caption>
          {/* @bodyshell-example scroll-area */}
          <ScrollArea className="h-32 rounded-lg border" viewportClassName="p-3">
            <ul className="grid gap-2 text-sm">
              {CHANGES.map((change) => (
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
