// The components' gallery: each component of src/components/ui in use, as a
// reference to copy from, every text in the language in use, one family per
// tab. Not part of an application: remove the page and its route once it has
// served.
import { Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";

import { Tabs, TabsList, TabsPanel, TabsTab } from "../components/ui/tabs";
import { t } from "../i18n/index";
import { DataSections } from "./gallery/data-sections";
// @bodyshell:if glass
import { GlassSections } from "./gallery/glass-sections";
// @bodyshell:end
import { InterfaceSections } from "./gallery/interface-sections";
import { MoreSections } from "./gallery/more-sections";

/** Where the components live, as the reader finds it in the project. */
const UI_FOLDER = "src/components/ui";

/** The gallery's families; the address keeps the one in view (`?family=`). */
const FAMILIES = [
  "interface",
  // @bodyshell:if glass
  "glass",
  // @bodyshell:end
] as const;

/** A family's sections, shown when its tab is chosen: they stand apart by the space between them. */
const FAMILY = "grid grid-cols-[minmax(0,1fr)] gap-8";

@Component({
  imports: [
    DataSections,
    // @bodyshell:if glass
    GlassSections,
    // @bodyshell:end
    InterfaceSections,
    MoreSections,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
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
      <div appTabs class="gap-6" [value]="active()" (valueChange)="choose($event)">
        <div appTabsList variant="pill" [attr.aria-label]="t().gallery.families">
          <button appTabsTab="interface">{{ t().gallery.interface }}</button>
          <!-- @bodyshell:if glass -->
          <button appTabsTab="glass">{{ t().gallery.glass }}</button>
          <!-- @bodyshell:end -->
        </div>
        <div appTabsPanel="interface" [class]="familyLook">
          <app-gallery-interface-sections />
          <app-gallery-more-sections />
          <app-gallery-data-sections />
        </div>
        <!-- @bodyshell:if glass -->
        <!-- Its stages watch what they show and take pictures of it: on the page only while its tab is open, its
             components and their engine loaded when it first opens. -->
        <div appTabsPanel="glass" [class]="familyLook">
          @if (active() === "glass") {
            @defer (on immediate) {
              <app-gallery-glass-sections />
            }
          }
        </div>
        <!-- @bodyshell:end -->
      </div>
    </div>
  `,
})
export class ComponentsPage {
  /** What follows `?family=` in the address: the family to show. */
  readonly family = input<string>();

  protected readonly t = t;
  protected readonly uiFolder = UI_FOLDER;
  protected readonly familyLook = FAMILY;
  private readonly router = inject(Router);

  protected readonly active = computed(
    () => FAMILIES.find((family) => family === this.family()) ?? "interface",
  );

  protected choose(family: string | undefined): void {
    if (family === undefined || family === this.active()) return;
    void this.router.navigate([], { queryParams: { family }, replaceUrl: true });
  }
}
