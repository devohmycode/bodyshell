// The components' gallery: each component of src/components/ui in use, as a
// reference to copy from, every text in the language in use. Not part of an
// application: remove the page and its route once it has served.
import { Component } from "@angular/core";

import { t } from "../i18n/index";
import { DataSections } from "./gallery/data-sections";
import { InterfaceSections } from "./gallery/interface-sections";
import { MoreSections } from "./gallery/more-sections";

/** Where the components live, as the reader finds it in the project. */
const UI_FOLDER = "src/components/ui";

@Component({
  imports: [DataSections, InterfaceSections, MoreSections],
  host: { class: "block h-full overflow-y-auto" },
  template: `
    <div class="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8">
      <header class="grid gap-2">
        <h1 class="text-2xl font-semibold tracking-tight">{{ t().pages.components }}</h1>
        <p class="max-w-prose text-sm text-muted-foreground">
          {{ t().gallery.leadBefore }}
          <code class="font-mono text-[0.9em]">{{ uiFolder }}</code
          >{{ t().gallery.leadAfter }}
        </p>
      </header>
      <app-gallery-interface-sections />
      <app-gallery-more-sections />
      <app-gallery-data-sections />
    </div>
  `,
})
export class ComponentsPage {
  protected readonly t = t;
  protected readonly uiFolder = UI_FOLDER;
}
