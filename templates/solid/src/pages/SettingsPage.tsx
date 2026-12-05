// The settings, in categories: a menu beside the page, the chosen category
// alone in the page, and a button that restores the defaults. Add a category
// to `CATEGORIES`, its name to `settings.categories` in the messages, and its
// content below.
import { useSearchParams } from "@solidjs/router";
import type { JSX } from "solid-js";

import { Button } from "../components/ui/button.tsx";
import { Kbd } from "../components/ui/kbd.tsx";
import { t } from "../i18n/index.ts";
import { resetPreferences } from "../preferences.ts";
import { AppearanceSettings } from "../settings/AppearanceSettings.tsx";
import { LanguageSettings } from "../settings/LanguageSettings.tsx";
import { SettingsCategory, SettingsMenu } from "../settings/SettingsContents.tsx";

const CATEGORIES = ["general", "appearance", "shortcuts"] as const;
type Category = (typeof CATEGORIES)[number];

const apple = /Mac OS X|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "");

function Shortcut(props: { readonly keys: string; readonly children: JSX.Element }) {
  return (
    <div class="flex items-center justify-between gap-4 border-b py-2 text-sm last:border-b-0">
      <span>{props.children}</span>
      <Kbd class="px-1.5 text-xs max-sm:inline">{props.keys}</Kbd>
    </div>
  );
}

export function SettingsPage() {
  const [search, setSearch] = useSearchParams<{ category?: string }>();
  const active = (): Category =>
    CATEGORIES.find((category) => category === search.category) ?? "general";
  const entries = () => CATEGORIES.map((id) => ({ id, label: t().settings.categories[id] }));
  return (
    <div data-settings-page class="h-full overflow-y-auto">
      <div class="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
        <SettingsMenu
          categories={entries()}
          active={active()}
          onChoose={(id) => setSearch({ category: id }, { replace: true })}
        />
        {/* A string with no place to break breaks anywhere rather than widen the page. */}
        <div class="grid min-w-0 max-w-2xl grid-cols-[minmax(0,1fr)] content-start gap-10 wrap-anywhere">
          <h1 class="text-lg font-semibold">{t().settings.title}</h1>

          <SettingsCategory id="general" active={active() === "general"}>
            <section id="general" class="grid scroll-mt-4 gap-4">
              <h2 class="text-base font-semibold">{t().settings.categories.general}</h2>
              <LanguageSettings />
            </section>
          </SettingsCategory>

          <SettingsCategory id="appearance" active={active() === "appearance"}>
            <AppearanceSettings />
          </SettingsCategory>

          <SettingsCategory id="shortcuts" active={active() === "shortcuts"}>
            <section id="shortcuts" class="grid scroll-mt-4 gap-4">
              <h2 class="text-base font-semibold">{t().settings.categories.shortcuts}</h2>
              <div class="rounded-lg border bg-card px-3">
                <Shortcut keys={apple ? "⌘B" : "Ctrl+B"}>{t().settings.toggleSidebar}</Shortcut>
                <Shortcut keys={t().settings.escape}>{t().settings.closeOverlay}</Shortcut>
              </div>
            </section>
          </SettingsCategory>

          <section class="grid gap-2 border-t pt-6">
            <div>
              <Button variant="outline" size="sm" onClick={() => resetPreferences()}>
                {t().settings.reset}
              </Button>
            </div>
            <p class="text-xs text-muted-foreground">{t().settings.resetHint}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
