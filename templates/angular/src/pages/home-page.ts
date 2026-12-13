// The start page: what the template holds, and the look in use. Replace it
// with the application's own.
import { Component, computed } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  ArrowRight,
  // @bodyshell:if gallery
  LayoutGrid,
  // @bodyshell:end
  Palette,
} from "lucide";

import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Icon } from "../components/ui/icon";
import { t } from "../i18n/index";
import { preferences } from "../preferences";
import { PaletteSample } from "../settings/theme-preview";
import { shownPalette, themeName } from "../theme/theme";

/** A chart colour's token, as components/ui/theme.css names it, and the colour itself. */
const CHART = [1, 2, 3, 4, 5, 6, 7].map((index) => ({
  token: `chart-${index}`,
  color: `var(--chart-${index})`,
}));
// @bodyshell:if gallery
/** Where the components live, as the reader finds it in the project. */
const UI_FOLDER = "src/components/ui";
// @bodyshell:end

@Component({
  imports: [Badge, Button, Icon, PaletteSample, RouterLink],
  host: { class: "block h-full overflow-y-auto" },
  template: `
    <div class="mx-auto grid max-w-4xl gap-8 px-4 py-8">
      <header class="grid gap-2">
        <h1 class="text-2xl font-semibold tracking-tight">{{ t().pages.home }}</h1>
        <p class="max-w-prose text-sm text-muted-foreground">{{ t().home.intro }}</p>
      </header>

      <div class="grid gap-4 sm:grid-cols-2">
        <article [class]="card">
          <div class="flex items-center gap-2">
            <svg [appIcon]="icons.palette" class="size-4 text-muted-foreground"></svg>
            <h2 class="text-sm font-semibold">{{ t().home.appearance }}</h2>
            <span appBadge variant="secondary" class="ms-auto">{{ t().modes[mode()] }}</span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="grid gap-1 text-xs text-muted-foreground">
              <app-palette-sample [palette]="light().palette" [label]="t().themes.light" />
              <span class="truncate">{{ light().name ?? t().themes.builtin }}</span>
            </div>
            <div class="grid gap-1 text-xs text-muted-foreground">
              <app-palette-sample [palette]="dark().palette" [label]="t().themes.dark" />
              <span class="truncate">{{ dark().name ?? t().themes.builtin }}</span>
            </div>
          </div>
          <a
            appButton
            variant="outline"
            size="sm"
            class="w-fit"
            routerLink="/settings"
            [queryParams]="{ category: 'appearance' }"
          >
            {{ t().home.adjust }}
            <svg [appIcon]="icons.arrow" data-icon="inline-end"></svg>
          </a>
        </article>

        <!-- @bodyshell:if gallery -->
        <article [class]="card">
          <div class="flex items-center gap-2">
            <svg [appIcon]="icons.grid" class="size-4 text-muted-foreground"></svg>
            <h2 class="text-sm font-semibold">{{ t().home.components }}</h2>
          </div>
          <p class="text-sm text-muted-foreground">
            {{ t().home.componentsBefore }}
            <code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{{ uiFolder }}</code>
            {{ t().home.componentsAfter }}
          </p>
          <a appButton variant="outline" size="sm" class="w-fit" routerLink="/components">
            {{ t().home.seeComponents }}
            <svg [appIcon]="icons.arrow" data-icon="inline-end"></svg>
          </a>
        </article>
        <!-- @bodyshell:end -->
      </div>

      <section class="grid gap-3">
        <h2 class="text-sm font-semibold">{{ t().home.chart }}</h2>
        <p class="max-w-prose text-sm text-muted-foreground">{{ t().home.chartHint }}</p>
        <ul class="flex flex-wrap gap-2">
          @for (series of chart; track series.token) {
            <li class="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs">
              <span
                aria-hidden="true"
                class="size-3 rounded-full"
                [style.background]="series.color"
              ></span>
              <span class="font-mono">{{ series.token }}</span>
            </li>
          }
        </ul>
      </section>
    </div>
  `,
})
export class HomePage {
  protected readonly t = t;
  protected readonly chart = CHART;
  protected readonly card = "grid content-start gap-3 rounded-xl border bg-card p-4";
  protected readonly icons = {
    arrow: ArrowRight,
    // @bodyshell:if gallery
    grid: LayoutGrid,
    // @bodyshell:end
    palette: Palette,
  };
  // @bodyshell:if gallery
  protected readonly uiFolder = UI_FOLDER;
  // @bodyshell:end

  protected readonly mode = computed(() => preferences().mode);
  /** The theme shown in light: its palette, and its name unless it is the built-in one. */
  protected readonly light = computed(() => ({
    palette: shownPalette(preferences(), "light"),
    name: themeName(preferences().lightTheme),
  }));
  protected readonly dark = computed(() => ({
    palette: shownPalette(preferences(), "dark"),
    name: themeName(preferences().darkTheme),
  }));
}
