// The gallery's sections for contents and choices: avatars, cards, loading
// and empty states, then checkboxes, switches, radio buttons, sliders, tabs,
// hints, progress and blocks that fold or scroll.
import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { ChevronDown, Ellipsis, Inbox, Plus, Sparkles } from "lucide";

import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
  AvatarStatus,
  initialsOf,
} from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Checkbox } from "../../components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible";
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyIcon,
  EmptyTitle,
} from "../../components/ui/empty-state";
import { Icon } from "../../components/ui/icon";
import { Kbd } from "../../components/ui/kbd";
import {
  Progress,
  ProgressLabel,
  ProgressRing,
  ProgressValue,
} from "../../components/ui/progress";
import { Radio, RadioGroup } from "../../components/ui/radio-group";
import { ScrollArea } from "../../components/ui/scroll-area";
import { Skeleton } from "../../components/ui/skeleton";
import { Slider } from "../../components/ui/slider";
import { Switch } from "../../components/ui/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../../components/ui/tabs";
import { Tooltip } from "../../components/ui/tooltip";
import { t } from "../../i18n/index";
import { Caption, Row, Section } from "./parts";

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
const FREQUENCIES = ["hourly", "daily", "live", "never"] as const;
const ALIGNMENTS = ["start", "center", "end"] as const;
type Notification = (typeof NOTIFICATIONS)[number];

@Component({
  selector: "app-gallery-contents",
  imports: [
    Avatar,
    AvatarFallback,
    AvatarGroup,
    AvatarGroupCount,
    AvatarImage,
    AvatarStatus,
    Button,
    Caption,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Empty,
    EmptyActions,
    EmptyDescription,
    EmptyIcon,
    EmptyTitle,
    Icon,
    Row,
    Section,
    Skeleton,
  ],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.content">
      <div class="grid gap-2">
        <p appGalleryCaption>{{ t().gallery.content.avatars }}</p>
        <div appGalleryRow>
          <!-- @bodyshell-example avatar -->
          <span appAvatar size="xs">
            <span appAvatarFallback>{{ initials(people[0]) }}</span>
          </span>
          <span appAvatar size="sm">
            <span appAvatarFallback>{{ initials(people[1]) }}</span>
          </span>
          <span appAvatar>
            <img appAvatarImage [src]="portrait" [alt]="lead" />
            <span appAvatarFallback>{{ initials(lead) }}</span>
            <span appAvatarStatus status="online" [label]="t().gallery.content.online"></span>
          </span>
          <span appAvatar size="lg">
            <span appAvatarFallback>{{ initials(people[3]) }}</span>
            <span appAvatarStatus status="away" [label]="t().gallery.content.away"></span>
          </span>
          <span appAvatar size="lg" shape="square">
            <span appAvatarFallback class="bg-primary/15 text-foreground">
              <svg [appIcon]="icons.sparkles"></svg>
            </span>
            <span appAvatarStatus status="busy" [label]="t().gallery.content.busy"></span>
          </span>
          <!-- @bodyshell-example-end -->
          <div
            appAvatarGroup
            role="group"
            [aria-label]="t().gallery.content.team(people.length + more)"
            class="ml-2"
          >
            @for (name of people; track name) {
              <span appAvatar [title]="name">
                <span appAvatarFallback>{{ initials(name) }}</span>
              </span>
            }
            <span appAvatarGroupCount>{{ extra }}</span>
          </div>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.content.card }}</p>
          <!-- @bodyshell-example card -->
          <div appCard>
            <div appCardHeader>
              <h3 appCardTitle>{{ t().gallery.content.reportTitle }}</h3>
              <p appCardDescription>{{ t().gallery.content.reportWhen }}</p>
              <div appCardAction>
                <button
                  appButton
                  variant="ghost"
                  size="icon-sm"
                  [aria-label]="t().gallery.content.actions"
                  [title]="t().gallery.content.actions"
                >
                  <svg [appIcon]="icons.more"></svg>
                </button>
              </div>
            </div>
            <div appCardContent>
              <p class="text-muted-foreground">{{ t().gallery.content.reportText }}</p>
            </div>
            <div appCardFooter>
              <button appButton size="sm">{{ t().gallery.content.open }}</button>
              <button appButton size="sm" variant="ghost">{{ t().gallery.content.pause }}</button>
            </div>
          </div>
          <!-- @bodyshell-example-end -->
        </div>
        <div class="grid content-start gap-2">
          <div class="flex items-center justify-between">
            <p appGalleryCaption>{{ t().gallery.content.loading }}</p>
            <button appButton size="xs" variant="ghost" (click)="loading.set(!loading())">
              {{ loading() ? t().gallery.content.showContent : t().gallery.content.reload }}
            </button>
          </div>
          <div appCard [aria-busy]="loading()">
            <div appCardContent class="flex items-center gap-3">
              @if (loading()) {
                <!-- @bodyshell-example skeleton -->
                <div appSkeleton class="size-10 rounded-full"></div>
                <div class="grid flex-1 gap-2">
                  <div appSkeleton class="h-3.5 w-2/5"></div>
                  <div appSkeleton class="h-3 w-4/5"></div>
                </div>
                <!-- @bodyshell-example-end -->
              } @else {
                <span appAvatar size="lg">
                  <img appAvatarImage [src]="portrait" alt="" />
                  <span appAvatarFallback>{{ initials(lead) }}</span>
                </span>
                <div class="grid gap-0.5">
                  <p class="font-medium">{{ lead }}</p>
                  <p class="text-muted-foreground">{{ t().gallery.content.role }}</p>
                </div>
              }
            </div>
          </div>
          <p appGalleryCaption>{{ t().gallery.content.empty }}</p>
          <!-- @bodyshell-example empty-state -->
          <div appEmpty class="py-6">
            <div appEmptyIcon>
              <svg [appIcon]="icons.inbox"></svg>
            </div>
            <h3 appEmptyTitle>{{ t().gallery.content.emptyTitle }}</h3>
            <p appEmptyDescription>{{ t().gallery.content.emptyText }}</p>
            <div appEmptyActions>
              <button appButton size="sm">
                <svg [appIcon]="icons.plus" data-icon="inline-start"></svg>
                {{ t().gallery.content.newProject }}
              </button>
            </div>
          </div>
          <!-- @bodyshell-example-end -->
        </div>
      </div>
    </app-gallery-section>
  `,
})
class Contents {
  protected readonly t = t;
  protected readonly portrait = PORTRAIT;
  protected readonly people = PEOPLE;
  protected readonly lead = LEAD;
  protected readonly more = MORE;
  /** The group's count, as it is written: "+3". */
  protected readonly extra = `+${MORE}`;
  protected readonly initials = initialsOf;
  protected readonly icons = { inbox: Inbox, more: Ellipsis, plus: Plus, sparkles: Sparkles };
  protected readonly loading = signal(true);
}

@Component({
  selector: "app-gallery-choices",
  imports: [
    Button,
    Caption,
    Checkbox,
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    Icon,
    Kbd,
    Progress,
    ProgressLabel,
    ProgressRing,
    ProgressValue,
    Radio,
    RadioGroup,
    Row,
    ScrollArea,
    Section,
    Slider,
    Switch,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    Tooltip,
  ],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.choices">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.choices.checkboxes }}</p>
          <!-- @bodyshell-example checkbox -->
          <app-checkbox
            class="font-medium"
            [checked]="all()"
            [indeterminate]="checked().length > 0 && !all()"
            (checkedChange)="setAll($event)"
          >
            {{ t().gallery.choices.all }}
          </app-checkbox>
          <!-- @bodyshell-example-end -->
          <div class="grid gap-2 pl-6">
            @for (entry of notifications; track entry) {
              <app-checkbox
                [checked]="checked().includes(entry)"
                (checkedChange)="setOne(entry, $event)"
              >
                {{ t().gallery.choices.notifications[entry] }}
              </app-checkbox>
            }
          </div>
        </div>
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.choices.switches }}</p>
          <!-- @bodyshell-example switch -->
          <app-switch class="justify-between" [(checked)]="sounds">
            {{ t().gallery.choices.sounds }}
          </app-switch>
          <!-- @bodyshell-example-end -->
          <app-switch class="justify-between text-muted-foreground" disabled>
            {{ t().gallery.choices.sync }}
          </app-switch>
          <p appGalleryCaption>{{ t().gallery.choices.tooltips }}</p>
          <div appGalleryRow>
            <!-- @bodyshell-example tooltip -->
            <button
              appButton
              variant="outline"
              size="sm"
              [appTooltip]="t().gallery.choices.hoverHint"
            >
              {{ t().gallery.choices.hover }}
            </button>
            <button
              appButton
              variant="outline"
              size="icon-sm"
              [appTooltip]="newHint"
              placement="right"
              [aria-label]="t().gallery.choices.new"
            >
              <svg [appIcon]="icons.plus"></svg>
            </button>
            <ng-template #newHint>
              {{ t().gallery.choices.new }}
              <kbd appKbd class="border-background/30 bg-background/15 text-background">
                {{ t().gallery.choices.newShortcut }}
              </kbd>
            </ng-template>
            <!-- @bodyshell-example-end -->
          </div>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.choices.radios }}</p>
          <!-- @bodyshell-example radio-group -->
          <div appRadioGroup [(value)]="frequency" [aria-label]="t().gallery.choices.frequency">
            @for (each of frequencies; track each) {
              <app-radio
                [value]="each"
                [description]="t().gallery.choices.frequencyHints[each]"
                [disabled]="each === 'live'"
              >
                {{ t().gallery.choices.frequencies[each] }}
              </app-radio>
            }
          </div>
          <!-- @bodyshell-example-end -->
          <div
            appRadioGroup
            orientation="horizontal"
            disabled
            value="start"
            [aria-label]="t().gallery.choices.alignment"
            class="mt-2"
          >
            @for (each of alignments; track each) {
              <app-radio [value]="each">{{ t().gallery.choices.alignments[each] }}</app-radio>
            }
          </div>
        </div>
        <div class="grid content-start gap-3">
          <p appGalleryCaption>{{ t().gallery.choices.sliders }}</p>
          <!-- @bodyshell-example slider -->
          <app-slider [(value)]="volume" [step]="5" [format]="t().gallery.choices.volumeValue">
            {{ t().gallery.choices.volume }}
          </app-slider>
          <app-slider
            [(value)]="spacing"
            [min]="1"
            [max]="2"
            [step]="0.1"
            [format]="t().gallery.choices.spacingValue"
          >
            {{ t().gallery.choices.spacing }}
          </app-slider>
          <!-- @bodyshell-example-end -->
          <app-slider [value]="60" disabled>{{ t().gallery.choices.contrast }}</app-slider>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.choices.tabs }}</p>
          <!-- @bodyshell-example tabs -->
          <div appTabs value="summary">
            <div appTabsList [aria-label]="t().gallery.choices.projectViews">
              <button appTabsTab="summary">{{ t().gallery.choices.summary }}</button>
              <button appTabsTab="activity">{{ t().gallery.choices.activity }}</button>
              <button appTabsTab="files">{{ t().gallery.choices.files }}</button>
              <button appTabsTab="archive" disabled>{{ t().gallery.choices.archive }}</button>
            </div>
            <div appTabsPanel="summary" class="text-sm text-muted-foreground">
              {{ t().gallery.choices.summaryText }}
            </div>
            <div appTabsPanel="activity" class="text-sm text-muted-foreground">
              {{ t().gallery.choices.activityText }}
            </div>
            <div appTabsPanel="files" class="text-sm text-muted-foreground">
              {{ t().gallery.choices.filesText }}
            </div>
          </div>
          <!-- @bodyshell-example-end -->
          <div appTabs value="week">
            <div appTabsList variant="pill" [aria-label]="t().gallery.choices.period">
              <button appTabsTab="day">{{ t().gallery.choices.day }}</button>
              <button appTabsTab="week">{{ t().gallery.choices.week }}</button>
              <button appTabsTab="month">{{ t().gallery.choices.month }}</button>
            </div>
          </div>
        </div>
        <div class="grid content-start gap-3">
          <p appGalleryCaption>{{ t().gallery.choices.progress }}</p>
          <!-- @bodyshell-example progress -->
          <app-progress [value]="share()" [labels]="t().ui.progress">
            <div class="flex items-baseline justify-between">
              <span appProgressLabel>{{ t().gallery.choices.download }}</span>
              <app-progress-value />
            </div>
          </app-progress>
          <app-progress
            indeterminate
            [aria-label]="t().gallery.choices.preparing"
            [labels]="t().ui.progress"
          />
          <!-- @bodyshell-example-end -->
          <div appGalleryRow>
            <svg
              appProgressRing
              [value]="share()"
              [size]="20"
              [label]="t().gallery.choices.download"
              class="text-primary"
            ></svg>
            <svg
              appProgressRing
              [value]="null"
              [size]="20"
              [label]="t().gallery.choices.preparing"
              class="text-primary"
            ></svg>
            <span class="text-sm text-muted-foreground">{{ t().gallery.choices.ring }}</span>
          </div>
        </div>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.choices.collapsible }}</p>
          <!-- @bodyshell-example collapsible -->
          <div appCollapsible class="rounded-lg border">
            <button
              appCollapsibleTrigger
              class="group/trigger flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {{ t().gallery.choices.advanced }}
              <svg
                [appIcon]="icons.chevron"
                class="size-4 text-muted-foreground transition-transform duration-200 group-data-expanded/trigger:rotate-180"
              ></svg>
            </button>
            <div appCollapsibleContent>
              <p class="border-t px-3 py-2 text-sm text-muted-foreground">
                {{ t().gallery.choices.advancedText }}
              </p>
            </div>
          </div>
          <!-- @bodyshell-example-end -->
        </div>
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.choices.scrollArea }}</p>
          <!-- @bodyshell-example scroll-area -->
          <app-scroll-area
            class="h-32 rounded-lg border"
            viewportClass="p-3"
            [aria-label]="t().gallery.choices.scrollArea"
          >
            <ul class="grid gap-2 text-sm">
              @for (change of changes(); track change) {
                <li>{{ change }}</li>
              }
            </ul>
          </app-scroll-area>
          <!-- @bodyshell-example-end -->
        </div>
      </div>
    </app-gallery-section>
  `,
})
class Choices {
  protected readonly t = t;
  protected readonly notifications = NOTIFICATIONS;
  protected readonly frequencies = FREQUENCIES;
  protected readonly alignments = ALIGNMENTS;
  protected readonly icons = { chevron: ChevronDown, plus: Plus };
  protected readonly frequency = signal<string | undefined>("daily");
  protected readonly volume = signal(40);
  protected readonly spacing = signal(1.4);
  protected readonly checked = signal<ReadonlyArray<Notification>>(["mentions"]);
  protected readonly sounds = signal(true);
  protected readonly share = signal(35);

  protected readonly all = computed(() => this.checked().length === NOTIFICATIONS.length);
  protected readonly changes = computed(() => Object.values(t().gallery.choices.changes));

  constructor() {
    // The bar fills, then starts over: a download that never ends.
    const id = window.setInterval(
      () => this.share.update((now) => (now >= 100 ? 0 : now + 5)),
      600,
    );
    inject(DestroyRef).onDestroy(() => window.clearInterval(id));
  }

  protected setAll(next: boolean): void {
    this.checked.set(next ? [...NOTIFICATIONS] : []);
  }

  protected setOne(entry: Notification, next: boolean): void {
    this.checked.update((now) => (next ? [...now, entry] : now.filter((id) => id !== entry)));
  }
}

@Component({
  selector: "app-gallery-more-sections",
  imports: [Choices, Contents],
  host: { class: "contents" },
  template: `
    <app-gallery-contents />
    <app-gallery-choices />
  `,
})
export class MoreSections {}
