// The components' gallery: each component of src/components/ui in use, as a
// reference to copy from, every text in the language in use, one family per
// tab. Not part of an application: remove the page and its route once it has
// served.
import { useSearchParams } from "@solidjs/router";
// @bodyshell:if glass
import { lazy } from "solid-js";
// @bodyshell:end

import { Tabs, TabsList, TabsPanel, TabsTab } from "../components/ui/tabs.tsx";
import { Toaster } from "../components/ui/toast.tsx";
import { t } from "../i18n/index.ts";
import { CollectionSections } from "./gallery/CollectionSections.tsx";
import { InterfaceSections } from "./gallery/InterfaceSections.tsx";
import { MoreSections } from "./gallery/MoreSections.tsx";

/** Where the components live, as the reader finds it in the project. */
const UI_FOLDER = "src/components/ui";

// @bodyshell:if glass
// The Glass tab, its components and their engine come in a file of their own, loaded when the tab first opens.
const GlassSections = lazy(async () => ({
  default: (await import("./gallery/GlassSections.tsx")).GlassSections,
}));
// @bodyshell:end

/** The gallery's families; the address keeps the one in view (`family`). */
const FAMILIES = [
  "interface",
  // @bodyshell:if glass
  "glass",
  // @bodyshell:end
] as const;

export function ComponentsPage() {
  const [search, setSearch] = useSearchParams<{ family?: string }>();
  const family = () => FAMILIES.find((entry) => entry === search.family) ?? "interface";
  return (
    <div class="h-full overflow-y-auto">
      <div class="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8">
        <header class="grid gap-2">
          <h1 class="text-2xl font-semibold tracking-tight">{t().pages.components}</h1>
          <p class="max-w-prose text-sm text-muted-foreground">
            {t().gallery.leadBefore} <code class="font-mono text-[0.9em]">{UI_FOLDER}</code>
            {t().gallery.leadAfter}
          </p>
        </header>
        <Tabs
          value={family()}
          onChange={(next: string) => setSearch({ family: next }, { replace: true })}
          class="gap-6"
        >
          <TabsList variant="pill" aria-label={t().gallery.families}>
            <TabsTab value="interface">{t().gallery.interface}</TabsTab>
            {/* @bodyshell:if glass */}
            <TabsTab value="glass">{t().gallery.glass}</TabsTab>
            {/* @bodyshell:end */}
          </TabsList>
          <TabsPanel value="interface" class="grid grid-cols-[minmax(0,1fr)] gap-8">
            <InterfaceSections />
            <MoreSections />
            <CollectionSections />
          </TabsPanel>
          {/* @bodyshell:if glass */}
          {/* Its stages watch what they show and take pictures of it: mounted only while its tab is open. */}
          <TabsPanel value="glass" class="grid grid-cols-[minmax(0,1fr)] gap-8">
            <GlassSections />
          </TabsPanel>
          {/* @bodyshell:end */}
        </Tabs>
      </div>
      {/* The notifications of the page; an app places its Toaster once, in its layout. */}
      <Toaster labels={t().ui.toast} />
    </div>
  );
}
