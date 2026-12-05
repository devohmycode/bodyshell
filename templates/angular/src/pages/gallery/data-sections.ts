// The gallery's sections for collections and notices: lists, a table whose
// header stays in sight, and notifications that go away by themselves.
import { Component, computed, signal } from "@angular/core";
import { Archive, FileSpreadsheet, FileText, Image } from "lucide";

import { Button } from "../../components/ui/button";
import { Icon } from "../../components/ui/icon";
import { List, ListItem, ListItemMeta } from "../../components/ui/list";
import {
  sortRows,
  Table,
  TableCell,
  TableHead,
  TableRow,
  type TableSort,
} from "../../components/ui/table";
import { toast, Toaster, type ToastVariant } from "../../components/ui/toast";
import { t } from "../../i18n/index";
import { Caption, Row, Section } from "./parts";

type Kind = "document" | "spreadsheet" | "image" | "archive";

interface SampleFile {
  /** A file's name, which no language translates. */
  readonly name: string;
  readonly kind: Kind;
  /** In kilobytes. */
  readonly size: number;
  /** How many days ago it changed. */
  readonly days: number;
  readonly locked?: boolean;
}

const FILES: ReadonlyArray<SampleFile> = [
  { name: "roadmap.md", kind: "document", size: 12, days: 0 },
  { name: "budget-2027.xlsx", kind: "spreadsheet", size: 248, days: 1 },
  { name: "brief.pdf", kind: "document", size: 1830, days: 3 },
  { name: "logo.svg", kind: "image", size: 9, days: 12 },
  { name: "archive-2025.zip", kind: "archive", size: 52400, days: 340, locked: true },
  { name: "notes.txt", kind: "document", size: 3, days: 2 },
  { name: "cover.png", kind: "image", size: 640, days: 5 },
  { name: "invoices.xlsx", kind: "spreadsheet", size: 96, days: 8 },
  { name: "contract.pdf", kind: "document", size: 410, days: 21 },
  { name: "photos-2026.zip", kind: "archive", size: 18300, days: 30 },
  { name: "team.png", kind: "image", size: 1210, days: 45 },
  { name: "minutes.md", kind: "document", size: 7, days: 4 },
];

const ICONS = {
  document: FileText,
  spreadsheet: FileSpreadsheet,
  image: Image,
  archive: Archive,
} as const;

const TEAMS = ["design", "product", "research", "support", "sales"] as const;

@Component({
  selector: "app-gallery-lists",
  imports: [
    Caption,
    Icon,
    List,
    ListItem,
    ListItemMeta,
    Section,
    Table,
    TableCell,
    TableHead,
    TableRow,
  ],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.lists">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.lists.list }}</p>
          <!-- @bodyshell-example list -->
          <div
            appList
            [(value)]="chosen"
            (open)="opened.set($event)"
            [aria-label]="t().gallery.lists.files"
            class="h-56"
          >
            @for (file of files.slice(0, 7); track file.name) {
              <div [appListItem]="file.name" [disabled]="file.locked === true">
                <svg [appIcon]="icons[file.kind]"></svg>
                <span class="truncate">{{ file.name }}</span>
                <span appListItemMeta>{{ t().gallery.lists.kilobytes(file.size) }}</span>
              </div>
            }
          </div>
          <!-- @bodyshell-example-end -->
          <p role="status" class="text-xs text-muted-foreground">
            {{ opened() ? t().gallery.lists.opened(opened()) : t().gallery.lists.openHint }}
          </p>
        </div>
        <div class="grid content-start gap-2">
          <p appGalleryCaption>{{ t().gallery.lists.several }}</p>
          <div appList multiple [(value)]="teams" [aria-label]="t().gallery.lists.teams">
            @for (team of teamIds; track team) {
              <div [appListItem]="team">{{ t().gallery.lists.teamNames[team] }}</div>
            }
          </div>
        </div>
      </div>
      <div class="grid gap-2">
        <p appGalleryCaption>{{ t().gallery.lists.table }}</p>
        <!-- @bodyshell-example table -->
        <app-table
          [(sort)]="sort"
          [(selected)]="row"
          [aria-label]="t().gallery.lists.tableName"
          class="h-60"
        >
          <thead>
            <tr>
              <th appTableHead="name">{{ t().gallery.lists.name }}</th>
              <th appTableHead="kind">{{ t().gallery.lists.kind }}</th>
              <th appTableHead="size" class="text-right">{{ t().gallery.lists.size }}</th>
              <th appTableHead="days">{{ t().gallery.lists.changed }}</th>
            </tr>
          </thead>
          <tbody>
            @for (file of rows(); track file.name) {
              <tr [appTableRow]="file.name">
                <td appTableCell class="font-medium">{{ file.name }}</td>
                <td appTableCell>{{ t().gallery.lists.kinds[file.kind] }}</td>
                <td appTableCell class="text-right">{{ t().gallery.lists.kilobytes(file.size) }}</td>
                <td appTableCell>{{ t().gallery.lists.daysAgo(file.days) }}</td>
              </tr>
            }
          </tbody>
        </app-table>
        <!-- @bodyshell-example-end -->
      </div>
    </app-gallery-section>
  `,
})
class Lists {
  protected readonly t = t;
  protected readonly files = FILES;
  protected readonly teamIds = TEAMS;
  protected readonly icons = ICONS;
  protected readonly chosen = signal<ReadonlyArray<string>>(["roadmap.md"]);
  protected readonly opened = signal("");
  protected readonly teams = signal<ReadonlyArray<string>>(["design", "research"]);
  protected readonly sort = signal<TableSort | undefined>({ key: "days", direction: "ascending" });
  protected readonly row = signal<string | undefined>(undefined);

  /** The rows in the order the header asks for; a kind sorts by its name in the language in use. */
  protected readonly rows = computed(() => {
    const kinds = t().gallery.lists.kinds;
    return sortRows(FILES, this.sort(), (file, key) =>
      key === "kind" ? kinds[file.kind] : key === "size" ? file.size : key === "days" ? file.days : file.name,
    );
  });
}

@Component({
  selector: "app-gallery-notifications",
  imports: [Button, Caption, Row, Section, Toaster],
  host: { class: "contents" },
  template: `
    <app-gallery-section [heading]="t().gallery.sections.notifications">
      <p appGalleryCaption>{{ t().gallery.notifications.show }}</p>
      <!-- @bodyshell-example toast -->
      <div appGalleryRow>
        @for (variant of variants; track variant) {
          <button appButton variant="outline" size="sm" (click)="show(variant)">
            {{ t().gallery.notifications[variant] }}
          </button>
        }
        <button appButton variant="outline" size="sm" (click)="trash()">
          {{ t().gallery.notifications.withAction }}
        </button>
      </div>
      <app-toaster [labels]="t().ui.toast" />
      <!-- @bodyshell-example-end -->
      <p class="text-xs text-muted-foreground">{{ t().gallery.notifications.hint }}</p>
    </app-gallery-section>
  `,
})
class Notifications {
  protected readonly t = t;
  protected readonly variants: ReadonlyArray<ToastVariant> = ["info", "success", "warning", "error"];

  protected show(variant: ToastVariant): void {
    const texts = t().gallery.notifications;
    const notice = {
      info: { title: texts.infoTitle, description: texts.infoText },
      success: { title: texts.successTitle, description: texts.successText },
      warning: { title: texts.warningTitle, description: texts.warningText },
      error: { title: texts.errorTitle, description: texts.errorText },
    }[variant];
    toast({ ...notice, variant });
  }

  protected trash(): void {
    const texts = t().gallery.notifications;
    toast({
      title: texts.trashedTitle,
      action: {
        label: texts.undo,
        run: () => toast({ title: t().gallery.notifications.restoredTitle, variant: "success" }),
      },
    });
  }
}

@Component({
  selector: "app-gallery-data-sections",
  imports: [Lists, Notifications],
  host: { class: "contents" },
  template: `
    <app-gallery-lists />
    <app-gallery-notifications />
  `,
})
export class DataSections {}
