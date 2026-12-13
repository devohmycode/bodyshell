// The start page: what the template holds, and the look in use. Replace it
// with the application's own.
import { A } from "@solidjs/router";
import ArrowRightIcon from "lucide-solid/icons/arrow-right";
// @bodyshell:if gallery
import LayoutGridIcon from "lucide-solid/icons/layout-grid";
// @bodyshell:end
import PaletteIcon from "lucide-solid/icons/palette";
import { For, type JSX } from "solid-js";

import { Badge } from "../components/ui/badge.tsx";
import { buttonVariants } from "../components/ui/button.tsx";
import { t } from "../i18n/index.ts";
import { preferences } from "../preferences.ts";
import { PaletteSample } from "../settings/ThemePreview.tsx";
import { shownPalette, themeName } from "../theme/theme.ts";

const CHART = [1, 2, 3, 4, 5, 6, 7] as const;
/** A chart colour's token, as components/ui/theme.css names it. */
const chartToken = (index: number) => `chart-${index}`;
// @bodyshell:if gallery
/** Where the components live, as the reader finds it in the project. */
const UI_FOLDER = "src/components/ui";
// @bodyshell:end

function Card(props: { readonly children: JSX.Element }) {
  return (
    <article class="grid content-start gap-3 rounded-xl border bg-card p-4">
      {props.children}
    </article>
  );
}

const LINK = buttonVariants({ variant: "outline", size: "sm", class: "w-fit" });

export function HomePage() {
  return (
    <div class="h-full overflow-y-auto">
      <div class="mx-auto grid max-w-4xl gap-8 px-4 py-8">
        <header class="grid gap-2">
          <h1 class="text-2xl font-semibold tracking-tight">{t().pages.home}</h1>
          <p class="max-w-prose text-sm text-muted-foreground">{t().home.intro}</p>
        </header>

        <div class="grid gap-4 sm:grid-cols-2">
          <Card>
            <div class="flex items-center gap-2">
              <PaletteIcon class="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 class="text-sm font-semibold">{t().home.appearance}</h2>
              <Badge variant="secondary" class="ms-auto">
                {t().modes[preferences().mode]}
              </Badge>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div class="grid gap-1 text-xs text-muted-foreground">
                <PaletteSample
                  palette={shownPalette(preferences(), "light")}
                  label={t().themes.light}
                />
                <span class="truncate">
                  {themeName(preferences().lightTheme) ?? t().themes.builtin}
                </span>
              </div>
              <div class="grid gap-1 text-xs text-muted-foreground">
                <PaletteSample
                  palette={shownPalette(preferences(), "dark")}
                  label={t().themes.dark}
                />
                <span class="truncate">
                  {themeName(preferences().darkTheme) ?? t().themes.builtin}
                </span>
              </div>
            </div>
            <A href="/settings?category=appearance" class={LINK}>
              {t().home.adjust}
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </A>
          </Card>

          {/* @bodyshell:if gallery */}
          <Card>
            <div class="flex items-center gap-2">
              <LayoutGridIcon class="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 class="text-sm font-semibold">{t().home.components}</h2>
            </div>
            <p class="text-sm text-muted-foreground">
              {t().home.componentsBefore}{" "}
              <code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{UI_FOLDER}</code>{" "}
              {t().home.componentsAfter}
            </p>
            <A href="/components" class={LINK}>
              {t().home.seeComponents}
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </A>
          </Card>
          {/* @bodyshell:end */}
        </div>

        <section class="grid gap-3">
          <h2 class="text-sm font-semibold">{t().home.chart}</h2>
          <p class="max-w-prose text-sm text-muted-foreground">{t().home.chartHint}</p>
          <ul class="flex flex-wrap gap-2">
            <For each={CHART}>
              {(index) => (
                <li class="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs">
                  <span
                    aria-hidden="true"
                    class="size-3 rounded-full"
                    style={{ background: `var(--chart-${index})` }}
                  />
                  <span class="font-mono">{chartToken(index)}</span>
                </li>
              )}
            </For>
          </ul>
        </section>
      </div>
    </div>
  );
}
