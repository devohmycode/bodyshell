// The settings, in categories: a menu beside the page, the chosen category
// alone in the page, and a button that restores the defaults. Add a category
// to `CATEGORIES`, its name to `settings.categories` in the messages, and its
// content below.
import { Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";

import { Button } from "../components/ui/button";
import { Kbd } from "../components/ui/kbd";
import { t } from "../i18n/index";
import { resetPreferences } from "../preferences";
import { AppearanceSettings } from "../settings/appearance-settings";
import { LanguageSettings } from "../settings/language-settings";
import { SettingsMenu } from "../settings/settings-menu";

const CATEGORIES = ["general", "appearance", "shortcuts"] as const;
type Category = (typeof CATEGORIES)[number];

const apple = /Mac OS X|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "");
/** How the sidebar's shortcut shows. */
const SIDEBAR_SHORTCUT = apple ? "⌘B" : "Ctrl+B";

/** One category of sections, shown when it is the one chosen: its sections stand apart by the space between them. */
const CATEGORY = "grid grid-cols-[minmax(0,1fr)] gap-8";
const SHORTCUT = "flex items-center justify-between gap-4 border-b py-2 text-sm last:border-b-0";

@Component({
  imports: [AppearanceSettings, Button, Kbd, LanguageSettings, SettingsMenu],
  host: {
    "data-settings-page": "",
    class: "block h-full overflow-y-auto",
  },
  template: `
    <div
      class="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10"
    >
      <app-settings-menu [categories]="entries()" [active]="active()" (choose)="choose($event)" />
      <!-- A string with no place to break breaks anywhere rather than widen the page. -->
      <div
        class="grid max-w-2xl min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-10 wrap-anywhere"
      >
        <h1 class="text-lg font-semibold">{{ t().settings.title }}</h1>

        <div data-settings-category="general" [hidden]="active() !== 'general'" [class]="categoryLook">
          <section id="general" class="grid scroll-mt-4 gap-4">
            <h2 class="text-base font-semibold">{{ t().settings.categories.general }}</h2>
            <app-language-settings />
          </section>
        </div>

        <div
          data-settings-category="appearance"
          [hidden]="active() !== 'appearance'"
          [class]="categoryLook"
        >
          <app-appearance-settings />
        </div>

        <div
          data-settings-category="shortcuts"
          [hidden]="active() !== 'shortcuts'"
          [class]="categoryLook"
        >
          <section id="shortcuts" class="grid scroll-mt-4 gap-4">
            <h2 class="text-base font-semibold">{{ t().settings.categories.shortcuts }}</h2>
            <div class="rounded-lg border bg-card px-3">
              <div [class]="shortcutLook">
                <span>{{ t().settings.toggleSidebar }}</span>
                <kbd appKbd class="px-1.5 text-xs max-sm:inline">{{ sidebarShortcut }}</kbd>
              </div>
              <div [class]="shortcutLook">
                <span>{{ t().settings.closeOverlay }}</span>
                <kbd appKbd class="px-1.5 text-xs max-sm:inline">{{ t().settings.escape }}</kbd>
              </div>
            </div>
          </section>
        </div>

        <section class="grid gap-2 border-t pt-6">
          <div>
            <button appButton variant="outline" size="sm" (click)="reset()">
              {{ t().settings.reset }}
            </button>
          </div>
          <p class="text-xs text-muted-foreground">{{ t().settings.resetHint }}</p>
        </section>
      </div>
    </div>
  `,
})
export class SettingsPage {
  /** What follows `?category=` in the address: the category to show. */
  readonly category = input<string>();

  protected readonly t = t;
  protected readonly sidebarShortcut = SIDEBAR_SHORTCUT;
  protected readonly categoryLook = CATEGORY;
  protected readonly shortcutLook = SHORTCUT;
  private readonly router = inject(Router);

  protected readonly active = computed<Category>(
    () => CATEGORIES.find((category) => category === this.category()) ?? "general",
  );

  protected readonly entries = computed(() =>
    CATEGORIES.map((id) => ({ id, label: t().settings.categories[id] })),
  );

  protected choose(id: string): void {
    void this.router.navigate([], { queryParams: { category: id }, replaceUrl: true });
  }

  protected reset(): void {
    resetPreferences();
  }
}
