// The settings, in categories: a menu beside the page, the chosen category
// alone in the page. Add a category to `CATEGORIES`, its name to
// `settings.categories` in the messages, and its content below.
import { useNavigate, useSearch } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Kbd } from "../components/ui/kbd.tsx";
import { useI18n } from "../i18n/index.ts";
import { AppearanceSettings } from "../settings/AppearanceSettings.tsx";
import { LanguageSettings } from "../settings/LanguageSettings.tsx";
import {
  SettingsCategory,
  type SettingsCategoryEntry,
  SettingsMenu,
} from "../settings/SettingsContents.tsx";
import { APP_NAME } from "../Sidebar.tsx";

const CATEGORIES = ["general", "appearance", "shortcuts", "about"] as const;

const apple = /Mac OS X|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "");

function Shortcut({ keys, children }: { readonly keys: string; readonly children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-2 text-sm last:border-b-0">
      <span>{children}</span>
      <Kbd className="px-1.5 text-xs max-sm:inline">{keys}</Kbd>
    </div>
  );
}

export function SettingsPage() {
  const { t } = useI18n();
  const search = useSearch({ from: "/settings" });
  const navigate = useNavigate();
  const entries: ReadonlyArray<SettingsCategoryEntry> = CATEGORIES.map((id) => ({
    id,
    label: t.settings.categories[id],
  }));
  const active = CATEGORIES.find((category) => category === search.category) ?? "general";
  const choose = (id: string) =>
    void navigate({ to: "/settings", search: { category: id }, replace: true });
  return (
    <div data-settings-page className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
        <SettingsMenu categories={entries} active={active} onChoose={choose} />
        {/* A string with no place to break (a folder's path) breaks anywhere rather than widen the page. */}
        <div className="grid min-w-0 max-w-2xl grid-cols-[minmax(0,1fr)] content-start gap-10 wrap-anywhere">
          <h1 className="text-lg font-semibold">{t.settings.title}</h1>

          <SettingsCategory id="general" active={active === "general"}>
            <section id="general" className="grid scroll-mt-4 gap-4">
              <h2 className="text-base font-semibold">{t.settings.categories.general}</h2>
              <LanguageSettings />
            </section>
          </SettingsCategory>

          <SettingsCategory id="appearance" active={active === "appearance"}>
            <AppearanceSettings />
          </SettingsCategory>

          <SettingsCategory id="shortcuts" active={active === "shortcuts"}>
            <section id="shortcuts" className="grid scroll-mt-4 gap-4">
              <h2 className="text-base font-semibold">{t.settings.categories.shortcuts}</h2>
              <div className="rounded-lg border bg-card px-3">
                <Shortcut keys={apple ? "⌘B" : "Ctrl+B"}>{t.settings.toggleSidebar}</Shortcut>
                <Shortcut keys={t.settings.escape}>{t.settings.closeOverlay}</Shortcut>
              </div>
            </section>
          </SettingsCategory>

          <SettingsCategory id="about" active={active === "about"}>
            <section id="about" className="grid scroll-mt-4 gap-3">
              <h2 className="text-base font-semibold">{t.settings.categories.about}</h2>
              <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">{t.settings.application}</dt>
                <dd>{APP_NAME}</dd>
                <dt className="text-muted-foreground">{t.settings.version}</dt>
                <dd className="font-mono text-xs leading-5">{__APP_VERSION__}</dd>
                <dt className="text-muted-foreground">{t.settings.interface}</dt>
                <dd>React, Tailwind CSS, Base UI</dd>
              </dl>
            </section>
          </SettingsCategory>
        </div>
      </div>
    </div>
  );
}
