// The settings' categories as a menu beside the page from the `lg` width and
// as a list above it on a narrower screen: the page shows the chosen category
// alone.
import { Component, computed, input, output } from "@angular/core";
import { cn } from "cn";

import { NativeSelect, type NativeSelectOption } from "../components/ui/native-select";
import { t } from "../i18n/index";

export interface SettingsCategoryEntry {
  readonly id: string;
  readonly label: string;
}

@Component({
  selector: "app-settings-menu",
  imports: [NativeSelect],
  // Its two parts stand in the page's own grid, as if this element was not there.
  host: { class: "contents" },
  template: `
    <div class="lg:hidden">
      <label class="grid gap-1 text-xs text-muted-foreground">
        {{ t().settings.category }}
        <app-native-select [value]="active()" [options]="options()" (valueChange)="choose.emit($event)" />
      </label>
    </div>
    <nav
      [attr.aria-label]="t().settings.menu"
      class="sticky top-8 hidden max-h-[calc(100vh-4rem)] self-start overflow-y-auto lg:block"
    >
      <ul class="grid gap-0.5 text-sm">
        @for (category of categories(); track category.id) {
          <li>
            <button
              type="button"
              [attr.aria-current]="category.id === active() ? 'page' : null"
              [class]="entry(category.id === active())"
              (click)="choose.emit(category.id)"
            >
              {{ category.label }}
            </button>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class SettingsMenu {
  readonly categories = input.required<ReadonlyArray<SettingsCategoryEntry>>();
  /** The id of the category shown. */
  readonly active = input.required<string>();
  /** A category was chosen: its id. */
  readonly choose = output<string>();

  protected readonly t = t;

  protected readonly options = computed<ReadonlyArray<NativeSelectOption>>(() =>
    this.categories().map((category) => ({ value: category.id, label: category.label })),
  );

  protected entry(active: boolean): string {
    return cn(
      "block w-full rounded-md px-2 py-1.5 text-start text-muted-foreground hover:bg-muted hover:text-foreground",
      "outline-none focus-visible:ring-2 focus-visible:ring-ring",
      active && "bg-muted font-medium text-foreground",
    );
  }
}
