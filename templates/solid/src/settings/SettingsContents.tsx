// The settings in categories, a menu beside the page from the `lg` width and
// a list above it on a narrower screen: the page shows the chosen category
// alone.
import { cn } from "cn";
import { For, type JSX } from "solid-js";

import { NativeSelect } from "../components/ui/native-select.tsx";
import { t } from "../i18n/index.ts";

export interface SettingsCategoryEntry {
  readonly id: string;
  readonly label: string;
}

/** One category of sections, shown when it is the one chosen. */
export function SettingsCategory(props: {
  readonly id: string;
  readonly active: boolean;
  readonly children: JSX.Element;
}) {
  return (
    <div
      data-settings-category={props.id}
      hidden={!props.active}
      // Its sections stand apart by the space between them.
      class="grid grid-cols-[minmax(0,1fr)] gap-8"
    >
      {props.children}
    </div>
  );
}

export function SettingsMenu(props: {
  readonly categories: ReadonlyArray<SettingsCategoryEntry>;
  readonly active: string;
  readonly onChoose: (id: string) => void;
}) {
  return (
    <>
      <div class="lg:hidden">
        <label class="grid gap-1 text-xs text-muted-foreground">
          {t().settings.category}
          <NativeSelect
            value={props.active}
            options={props.categories.map((category) => ({
              value: category.id,
              label: category.label,
            }))}
            onValueChange={(value) => props.onChoose(value)}
          />
        </label>
      </div>
      <nav
        aria-label={t().settings.menu}
        class="sticky top-8 hidden max-h-[calc(100vh-4rem)] self-start overflow-y-auto lg:block"
      >
        <ul class="grid gap-0.5 text-sm">
          <For each={props.categories}>
            {(category) => (
              <li>
                <button
                  type="button"
                  aria-current={category.id === props.active ? "page" : undefined}
                  class={cn(
                    "block w-full rounded-md px-2 py-1.5 text-start text-muted-foreground hover:bg-muted hover:text-foreground",
                    "outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    category.id === props.active && "bg-muted font-medium text-foreground",
                  )}
                  onClick={() => props.onChoose(category.id)}
                >
                  {category.label}
                </button>
              </li>
            )}
          </For>
        </ul>
      </nav>
    </>
  );
}
