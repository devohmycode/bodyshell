// The start page: what the template holds, and the look in use. Replace it
// with the application's own.
import { Link } from "@tanstack/react-router";
import {
  ArrowRightIcon,
  // @bodyshell:if gallery
  LayoutGridIcon,
  // @bodyshell:end
  PaletteIcon,
} from "lucide-react";
import { type ReactNode, useSyncExternalStore } from "react";

import { Badge } from "../components/ui/badge.tsx";
import { buttonVariants } from "../components/ui/button.tsx";
import { type Messages, useI18n } from "../i18n/index.ts";
import { preferences } from "../preferences.ts";
import { PaletteSample } from "../settings/ThemePreview.tsx";
import { BUILTIN_THEME_ID } from "../theme/palette.ts";
import { shownPalette, THEMES } from "../theme/theme.ts";

const CHART = [1, 2, 3, 4, 5, 6, 7] as const;

function Card({ children }: { readonly children: ReactNode }) {
  return <article className="grid content-start gap-3 rounded-xl border bg-card p-4">{children}</article>;
}

const themeName = (t: Messages, id: string | null) =>
  id === null || id === BUILTIN_THEME_ID
    ? t.themes.builtin
    : (THEMES.find((theme) => theme.id === id)?.name ?? t.themes.builtin);

export function HomePage() {
  const { t } = useI18n();
  const prefs = useSyncExternalStore(preferences.subscribe, preferences.get);
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-4xl gap-8 px-4 py-8">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t.pages.home}</h1>
          <p className="max-w-prose text-sm text-muted-foreground">{t.home.intro}</p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <div className="flex items-center gap-2">
              <PaletteIcon className="size-4 text-muted-foreground" aria-hidden />
              <h2 className="text-sm font-semibold">{t.home.appearance}</h2>
              <Badge variant="secondary" className="ms-auto">
                {t.modes[prefs.mode]}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1 text-xs text-muted-foreground">
                <PaletteSample palette={shownPalette(prefs, "light")} label={t.themes.light} />
                <span className="truncate">{themeName(t, prefs.lightTheme)}</span>
              </div>
              <div className="grid gap-1 text-xs text-muted-foreground">
                <PaletteSample palette={shownPalette(prefs, "dark")} label={t.themes.dark} />
                <span className="truncate">{themeName(t, prefs.darkTheme)}</span>
              </div>
            </div>
            <Link
              to="/settings"
              search={{ category: "appearance" }}
              className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit" })}
            >
              {t.home.adjust}
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Card>

          {/* @bodyshell:if gallery */}
          <Card>
            <div className="flex items-center gap-2">
              <LayoutGridIcon className="size-4 text-muted-foreground" aria-hidden />
              <h2 className="text-sm font-semibold">{t.home.components}</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {t.home.componentsBefore}{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
                src/components/ui
              </code>{" "}
              {t.home.componentsAfter}
            </p>
            <Link
              to="/components"
              className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit" })}
            >
              {t.home.seeComponents}
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Card>
          {/* @bodyshell:end */}
        </div>

        <section className="grid gap-3">
          <h2 className="text-sm font-semibold">{t.home.chart}</h2>
          <p className="max-w-prose text-sm text-muted-foreground">{t.home.chartHint}</p>
          <ul className="flex flex-wrap gap-2">
            {CHART.map((index) => (
              <li
                key={index}
                className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs"
              >
                <span
                  aria-hidden
                  className="size-3 rounded-full"
                  style={{ background: `var(--chart-${index})` }}
                />
                <span className="font-mono">chart-{index}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
