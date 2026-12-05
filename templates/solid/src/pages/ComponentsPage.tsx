// The components' gallery: each component of src/components/ui in use, as a
// reference to copy from, every text in the language in use. Not part of an
// application: remove the page and its route once it has served.
import { Toaster } from "../components/ui/toast.tsx";
import { t } from "../i18n/index.ts";
import { CollectionSections } from "./gallery/CollectionSections.tsx";
import { InterfaceSections } from "./gallery/InterfaceSections.tsx";
import { MoreSections } from "./gallery/MoreSections.tsx";

/** Where the components live, as the reader finds it in the project. */
const UI_FOLDER = "src/components/ui";

export function ComponentsPage() {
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
        <InterfaceSections />
        <MoreSections />
        <CollectionSections />
      </div>
      {/* The notifications of the page; an app places its Toaster once, in its layout. */}
      <Toaster labels={t().ui.toast} />
    </div>
  );
}
