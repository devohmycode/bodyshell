// The gallery's sections for actions and entry: buttons, fields, signs,
// overlays and selectors.
import { CdkListbox, CdkOption } from "@angular/cdk/listbox";
import { Component, computed, signal } from "@angular/core";
import {
  CircleCheck,
  CircleExclamationPoint,
  Copy,
  Download,
  Ellipsis,
  Info,
  Pencil,
  Plus,
  Trash,
  TriangleAlert,
} from "lucide";

import { Alert, AlertDescription, AlertTitle } from "../../components/ui/alert";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { ChoiceField, type ChoiceOption, TextField } from "../../components/ui/form-field";
import { Icon } from "../../components/ui/icon";
import { Input } from "../../components/ui/input";
import { Kbd } from "../../components/ui/kbd";
import { Label } from "../../components/ui/label";
import { NativeSelect, type NativeSelectOption } from "../../components/ui/native-select";
import {
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "../../components/ui/popover";
import { Separator } from "../../components/ui/separator";
import { SlidingMarker } from "../../components/ui/sliding-marker";
import { Spinner } from "../../components/ui/spinner";
import { t } from "../../i18n/index";
import { Row, Section } from "./parts";

const VIEWS = ["list", "board", "calendar"] as const;
const DENSITIES = ["compact", "normal", "roomy"] as const;
const LANGUAGES = ["en", "fr", "de"] as const;
/** The key of F2, the usual shortcut for renaming. */
const RENAME_KEY = "F2";

/**
 * The arrow keys of a row of tabs: they choose the previous or next option
 * and move the focus to it, Home and End the first and the last.
 */
function arrows<T extends string>(
  event: KeyboardEvent,
  options: ReadonlyArray<T>,
  current: T,
  choose: (next: T) => void,
): void {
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
  (event.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-option="${next}"]`)?.focus();
}

@Component({
  selector: "app-gallery-buttons",
  imports: [Button, Icon, Row, Section, Spinner],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.buttons">
      <!-- @bodyshell-example button -->
      <div appGalleryRow>
        <button appButton>{{ t().gallery.buttons.save }}</button>
        <button appButton variant="outline">{{ t().gallery.buttons.cancel }}</button>
        <button appButton variant="secondary">{{ t().gallery.buttons.secondary }}</button>
        <button appButton variant="ghost">{{ t().gallery.buttons.ghost }}</button>
        <button appButton variant="destructive">{{ t().gallery.buttons.delete }}</button>
        <button appButton variant="link">{{ t().gallery.buttons.link }}</button>
      </div>
      <!-- @bodyshell-example-end -->
      <div appGalleryRow>
        <button appButton size="xs">{{ t().gallery.buttons.extraSmall }}</button>
        <button appButton size="sm">{{ t().gallery.buttons.small }}</button>
        <button appButton>{{ t().gallery.buttons.normal }}</button>
        <button appButton size="lg">{{ t().gallery.buttons.large }}</button>
        <button
          appButton
          size="icon"
          variant="outline"
          [aria-label]="t().gallery.buttons.add"
          [title]="t().gallery.buttons.add"
        >
          <svg [appIcon]="icons.plus"></svg>
        </button>
        <button
          appButton
          size="icon-sm"
          variant="ghost"
          [aria-label]="t().gallery.buttons.edit"
          [title]="t().gallery.buttons.edit"
        >
          <svg [appIcon]="icons.pencil"></svg>
        </button>
      </div>
      <div appGalleryRow>
        <!-- @bodyshell-example icon -->
        <button appButton variant="outline">
          <svg [appIcon]="icons.download" data-icon="inline-start"></svg>
          {{ t().gallery.buttons.download }}
        </button>
        <!-- @bodyshell-example-end -->
        <button appButton disabled>{{ t().gallery.buttons.unavailable }}</button>
        <!-- @bodyshell-example spinner -->
        <!-- While it works, it keeps the focus: aria-disabled, not disabled, which would drop it. -->
        <button appButton variant="outline" [attr.aria-disabled]="busy() || null" (click)="start()">
          @if (busy()) {
            <app-spinner [labels]="t().ui.spinner" data-icon="inline-start" />
          }
          {{ busy() ? t().gallery.buttons.running : t().gallery.buttons.start }}
        </button>
        <!-- @bodyshell-example-end -->
      </div>
    </app-gallery-section>
  `,
})
class Buttons {
  protected readonly t = t;
  protected readonly icons = { download: Download, pencil: Pencil, plus: Plus };
  protected readonly busy = signal(false);

  protected start(): void {
    if (this.busy()) return;
    this.busy.set(true);
    window.setTimeout(() => this.busy.set(false), 1500);
  }
}

@Component({
  selector: "app-gallery-fields",
  imports: [ChoiceField, Input, Label, NativeSelect, Section, TextField],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.fields">
      <div class="grid items-start gap-4 sm:grid-cols-2">
        <!-- @bodyshell-example form-field -->
        <app-text-field
          [label]="t().gallery.fields.name"
          [description]="t().gallery.fields.nameHint"
          [error]="tooShort() ? t().gallery.fields.nameShort : undefined"
          [(value)]="name"
          [placeholder]="t().gallery.fields.namePlaceholder"
          [labels]="t().ui.field"
        />
        <app-text-field
          [label]="t().gallery.fields.repository"
          optional
          type="url"
          [placeholder]="t().gallery.fields.repositoryPlaceholder"
          [labels]="t().ui.field"
        />
        <app-text-field
          [label]="t().gallery.fields.identifier"
          [description]="t().gallery.fields.identifierHint"
          [value]="t().gallery.fields.identifierValue"
          disabled
          [labels]="t().ui.field"
        />
        <!-- @bodyshell-example-end -->
        <!-- @bodyshell-example label input -->
        <div class="grid gap-1.5">
          <label appLabel for="sample-search">{{ t().gallery.fields.search }}</label>
          <input
            appInput
            id="sample-search"
            type="search"
            [placeholder]="t().gallery.fields.search"
          />
        </div>
        <!-- @bodyshell-example-end -->
        <!-- @bodyshell-example native-select -->
        <div class="grid gap-1.5">
          <label appLabel for="sample-language">{{ t().gallery.fields.language }}</label>
          <app-native-select id="sample-language" [(value)]="language" [options]="languages()" />
        </div>
        <!-- @bodyshell-example-end -->
        <!-- @bodyshell-example textarea -->
        <div class="grid gap-4 sm:col-span-2">
          <app-text-field
            multiline
            [label]="t().gallery.fields.notes"
            optional
            [description]="t().gallery.fields.notesHint"
            [error]="notes().length > 280 ? t().gallery.fields.notesTooLong : undefined"
            [(value)]="notes"
            [placeholder]="t().gallery.fields.notesPlaceholder"
            [labels]="t().ui.field"
          />
          <app-text-field
            multiline
            [label]="t().gallery.fields.archivedNotes"
            optional
            [value]="t().gallery.fields.archivedNotesValue"
            disabled
            [labels]="t().ui.field"
          />
        </div>
        <!-- @bodyshell-example-end -->
        <!-- @bodyshell-example form-field -->
        <app-choice-field
          [legend]="t().gallery.fields.plan"
          [options]="plans()"
          (choose)="plan.set($event)"
          [labels]="t().ui.field"
        />
        <!-- @bodyshell-example-end -->
        <app-choice-field
          [legend]="t().gallery.fields.notifications"
          optional
          multiple
          [options]="channels()"
          (choose)="toggleChannel($event)"
          [labels]="t().ui.field"
        />
      </div>
    </app-gallery-section>
  `,
})
class Fields {
  protected readonly t = t;
  protected readonly name = signal("");
  protected readonly plan = signal("team");
  protected readonly language = signal<string>("en");
  protected readonly notes = signal("");
  private readonly notify = signal<ReadonlyArray<string>>(["mail"]);

  protected readonly tooShort = computed(() => this.name() !== "" && this.name().trim().length < 3);

  protected readonly languages = computed<ReadonlyArray<NativeSelectOption>>(() =>
    LANGUAGES.map((id) => ({ value: id, label: t().gallery.fields.languages[id], lang: id })),
  );

  protected readonly plans = computed<ReadonlyArray<ChoiceOption>>(() => [
    {
      id: "solo",
      label: t().gallery.fields.solo,
      description: t().gallery.fields.soloHint,
      checked: this.plan() === "solo",
    },
    {
      id: "team",
      label: t().gallery.fields.team,
      description: t().gallery.fields.teamHint,
      checked: this.plan() === "team",
    },
  ]);

  protected readonly channels = computed<ReadonlyArray<ChoiceOption>>(() => [
    { id: "mail", label: t().gallery.fields.byEmail, checked: this.notify().includes("mail") },
    {
      id: "desktop",
      label: t().gallery.fields.onDesktop,
      checked: this.notify().includes("desktop"),
    },
  ]);

  protected toggleChannel(id: string): void {
    this.notify.update((current) =>
      current.includes(id) ? current.filter((each) => each !== id) : [...current, id],
    );
  }
}

@Component({
  selector: "app-gallery-signs",
  imports: [Alert, AlertDescription, AlertTitle, Badge, Icon, Kbd, Row, Section, Separator, Spinner],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.signs">
      <!-- @bodyshell-example badge kbd -->
      <div appGalleryRow>
        <span appBadge>{{ t().gallery.signs.new }}</span>
        <span appBadge variant="secondary">{{ t().gallery.signs.draft }}</span>
        <span appBadge variant="outline">{{ t().gallery.signs.archived }}</span>
        <span appBadge variant="success">{{ t().gallery.signs.online }}</span>
        <span appBadge variant="warning">{{ t().gallery.signs.expiring }}</span>
        <span appBadge variant="destructive">{{ t().gallery.signs.error }}</span>
        <kbd appKbd class="px-1.5 text-xs max-sm:inline">{{ t().gallery.signs.shortcut }}</kbd>
        <app-spinner [labels]="t().ui.spinner" />
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example alert -->
      <div appAlert>
        <svg [appIcon]="icons.info"></svg>
        <div appAlertTitle>{{ t().gallery.signs.keptTitle }}</div>
        <div appAlertDescription>{{ t().gallery.signs.keptText }}</div>
      </div>
      <div appAlert variant="success">
        <svg [appIcon]="icons.saved"></svg>
        <div appAlertTitle>{{ t().gallery.signs.savedTitle }}</div>
        <div appAlertDescription>{{ t().gallery.signs.savedText }}</div>
      </div>
      <div appAlert variant="warning">
        <svg [appIcon]="icons.warning"></svg>
        <div appAlertTitle>{{ t().gallery.signs.spaceTitle }}</div>
        <div appAlertDescription>{{ t().gallery.signs.spaceText }}</div>
      </div>
      <div appAlert variant="destructive">
        <svg [appIcon]="icons.failed"></svg>
        <div appAlertTitle>{{ t().gallery.signs.failedTitle }}</div>
        <div appAlertDescription>{{ t().gallery.signs.failedText }}</div>
      </div>
      <!-- @bodyshell-example-end -->
      <!-- @bodyshell-example separator -->
      <hr appSeparator />
      <div class="flex h-5 items-center gap-3 text-sm">
        <span>{{ t().gallery.signs.draft }}</span>
        <div appSeparator orientation="vertical"></div>
        <span>{{ t().gallery.signs.online }}</span>
        <div appSeparator orientation="vertical"></div>
        <span>{{ t().gallery.signs.archived }}</span>
      </div>
      <!-- @bodyshell-example-end -->
      <div appGalleryRow>
        <span class="text-sm text-success">{{ t().gallery.signs.success }}</span>
        <span class="text-sm text-warning">{{ t().gallery.signs.warning }}</span>
        <span class="text-sm text-destructive">{{ t().gallery.signs.failure }}</span>
        <span class="text-sm text-muted-foreground">{{ t().gallery.signs.secondary }}</span>
      </div>
    </app-gallery-section>
  `,
})
class Signs {
  protected readonly t = t;
  protected readonly icons = {
    failed: CircleExclamationPoint,
    info: Info,
    saved: CircleCheck,
    warning: TriangleAlert,
  };
}

@Component({
  selector: "app-gallery-overlays",
  imports: [
    Button,
    ConfirmDialog,
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuTrigger,
    Icon,
    Input,
    PopoverContent,
    PopoverDescription,
    PopoverTitle,
    PopoverTrigger,
    Row,
    Section,
    TextField,
  ],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.overlays">
      <div appGalleryRow>
        <!-- @bodyshell-example dialog -->
        <button appButton variant="outline" [appDialogTrigger]="rename">
          {{ t().gallery.overlays.openDialog }}
        </button>
        <ng-template appDialog #rename="appDialog">
          <app-dialog-content [labels]="t().ui.dialog">
            <div appDialogHeader>
              <h2 appDialogTitle>{{ t().gallery.overlays.renameTitle }}</h2>
              <p appDialogDescription>{{ t().gallery.overlays.renameText }}</p>
            </div>
            <app-text-field
              [label]="t().gallery.overlays.name"
              [value]="t().gallery.overlays.defaultName"
              [labels]="t().ui.field"
            />
            <div appDialogFooter>
              <button appButton variant="outline" appDialogClose>
                {{ t().gallery.overlays.cancel }}
              </button>
              <button appButton appDialogClose>{{ t().gallery.overlays.rename }}</button>
            </div>
          </app-dialog-content>
        </ng-template>
        <!-- @bodyshell-example-end -->

        <!-- @bodyshell-example confirm-dialog -->
        <app-confirm-dialog
          [trigger]="t().gallery.overlays.deleteProject"
          [title]="t().gallery.overlays.deleteTitle"
          [description]="t().gallery.overlays.deleteText"
          [confirm]="t().gallery.overlays.delete"
          destructive
          [pending]="pending()"
          [action]="remove"
          [labels]="t().ui.confirm"
        />
        <!-- @bodyshell-example-end -->

        <!-- @bodyshell-example dropdown-menu -->
        <button
          appButton
          variant="outline"
          size="icon"
          [appDropdownMenuTrigger]="actions"
          [aria-label]="t().gallery.overlays.actions"
          [title]="t().gallery.overlays.actions"
        >
          <svg [appIcon]="icons.more"></svg>
        </button>
        <ng-template #actions>
          <div appDropdownMenuContent class="min-w-52">
            <div appDropdownMenuGroup>
              <span appDropdownMenuLabel>{{ t().gallery.overlays.project }}</span>
              <button appDropdownMenuItem>
                <svg [appIcon]="icons.pencil"></svg>
                {{ t().gallery.overlays.renameItem }}
                <span appDropdownMenuShortcut>{{ renameKey }}</span>
              </button>
              <button appDropdownMenuItem>
                <svg [appIcon]="icons.copy"></svg>
                {{ t().gallery.overlays.duplicate }}
              </button>
            </div>
            <hr appDropdownMenuSeparator />
            <button appDropdownMenuCheckboxItem [(checked)]="grid">
              {{ t().gallery.overlays.showGrid }}
            </button>
            <button appDropdownMenuCheckboxItem [(checked)]="hidden">
              {{ t().gallery.overlays.showHidden }}
            </button>
            <button appDropdownMenuItem disabled>{{ t().gallery.overlays.moveItem }}</button>
            <hr appDropdownMenuSeparator />
            <button appDropdownMenuItem class="text-destructive focus:text-destructive">
              <svg [appIcon]="icons.trash"></svg>
              {{ t().gallery.overlays.deleteItem }}
            </button>
          </div>
        </ng-template>
        <!-- @bodyshell-example-end -->

        <!-- @bodyshell-example popover -->
        <button appButton variant="outline" [appPopoverTrigger]="share" placement="bottom-start">
          {{ t().gallery.overlays.openPopover }}
        </button>
        <ng-template #share>
          <div appPopoverContent>
            <div appPopoverTitle class="font-medium">{{ t().gallery.overlays.share }}</div>
            <p appPopoverDescription class="text-muted-foreground">
              {{ t().gallery.overlays.shareText }}
            </p>
            <input
              appInput
              readonly
              [value]="t().gallery.overlays.shareAddress"
              [aria-label]="t().gallery.overlays.shareLink"
            />
          </div>
        </ng-template>
        <!-- @bodyshell-example-end -->
      </div>
      @if (removed()) {
        <p role="status" class="text-xs text-muted-foreground">
          {{ t().gallery.overlays.deleted }}
        </p>
      }
    </app-gallery-section>
  `,
})
class Overlays {
  protected readonly t = t;
  protected readonly renameKey = RENAME_KEY;
  protected readonly icons = { copy: Copy, more: Ellipsis, pencil: Pencil, trash: Trash };
  protected readonly grid = signal(true);
  protected readonly hidden = signal(false);
  protected readonly pending = signal(false);
  protected readonly removed = signal(false);

  /** The sample action the confirm dialog asks about: it takes a moment, then "works". */
  protected readonly remove = async (): Promise<boolean> => {
    this.pending.set(true);
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    this.pending.set(false);
    this.removed.set(true);
    return true;
  };
}

@Component({
  selector: "app-gallery-selectors",
  imports: [CdkListbox, CdkOption, Section, SlidingMarker],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.selectors">
      <div class="grid gap-1.5">
        <span class="text-sm font-medium">{{ t().gallery.selectors.underlined }}</span>
        <!-- @bodyshell-example sliding-marker -->
        <div
          role="tablist"
          [aria-label]="t().gallery.selectors.view"
          class="relative flex w-fit gap-1 border-b"
          (keydown)="moveView($event)"
        >
          @for (each of views; track each) {
            <button
              type="button"
              role="tab"
              [attr.data-option]="each"
              [aria-selected]="view() === each"
              [tabindex]="view() === each ? 0 : -1"
              (click)="view.set(each)"
              class="rounded-t-md px-3 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
            >
              {{ t().gallery.selectors.views[each] }}
            </button>
          }
          <span appSlidingMarker [chosen]="view()"></span>
        </div>
        <!-- @bodyshell-example-end -->
      </div>
      <div class="grid gap-1.5">
        <span class="text-sm font-medium">{{ t().gallery.selectors.segmented }}</span>
        <!-- One choice in a row, on the CDK's listbox: the arrows move, Space or a click chooses. -->
        <div
          cdkListbox
          cdkListboxOrientation="horizontal"
          [cdkListboxValue]="[density()]"
          (cdkListboxValueChange)="setDensity($event.value[0])"
          [aria-label]="t().gallery.selectors.density"
          class="relative flex w-fit gap-0.5 rounded-lg border bg-muted/50 p-0.5"
        >
          <span
            appSlidingMarker
            [chosen]="density()"
            kind="fill"
            class="bg-background shadow-xs ring-1 ring-foreground/10"
          ></span>
          @for (each of densities; track each) {
            <button
              type="button"
              [cdkOption]="each"
              class="relative rounded-md px-3 py-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-selected:text-foreground"
            >
              {{ t().gallery.selectors.densities[each] }}
            </button>
          }
        </div>
      </div>
    </app-gallery-section>
  `,
})
class Selectors {
  protected readonly t = t;
  protected readonly views = VIEWS;
  protected readonly densities = DENSITIES;
  protected readonly view = signal<(typeof VIEWS)[number]>("list");
  protected readonly density = signal<(typeof DENSITIES)[number]>("normal");

  protected moveView(event: KeyboardEvent): void {
    arrows(event, VIEWS, this.view(), (next) => this.view.set(next));
  }

  protected setDensity(next: (typeof DENSITIES)[number] | undefined): void {
    if (next !== undefined) this.density.set(next);
  }
}

@Component({
  selector: "app-gallery-interface-sections",
  imports: [Buttons, Fields, Overlays, Selectors, Signs],
  host: { class: "contents" },
  template: `
    <app-gallery-buttons />
    <app-gallery-fields />
    <app-gallery-signs />
    <app-gallery-overlays />
    <app-gallery-selectors />
  `,
})
export class InterfaceSections {}
