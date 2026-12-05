// The settings in categories, a menu beside the page from the `lg` width and
// a list above it on a narrower screen: the page shows the chosen category
// alone.
import { cn } from "cn";
import type { ReactNode } from "react";

import { NativeSelect, NativeSelectOption } from "../components/ui/native-select.tsx";
import { useI18n } from "../i18n/index.ts";

export interface SettingsCategoryEntry {
  readonly id: string;
  readonly label: string;
}

/** One category of sections, shown when it is the one chosen. */
export function SettingsCategory({
  id,
  active,
  children,
}: {
  readonly id: string;
  readonly active: boolean;
  readonly children: ReactNode;
}) {
  return (
    <div
      data-settings-category={id}
      hidden={!active}
      // Its sections stand apart by the space between them.
      className="grid grid-cols-[minmax(0,1fr)] gap-8"
    >
      {children}
    </div>
  );
}

export function SettingsMenu({
  categories,
  active,
  onChoose,
}: {
  readonly categories: ReadonlyArray<SettingsCategoryEntry>;
  readonly active: string;
  readonly onChoose: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <div className="lg:hidden">
        <label className="grid gap-1 text-xs text-muted-foreground">
          {t.settings.category}
          <NativeSelect value={active} onChange={(event) => onChoose(event.target.value)}>
            {categories.map((category) => (
              <NativeSelectOption key={category.id} value={category.id}>
                {category.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </div>
      <nav
        aria-label={t.settings.menu}
        className="sticky top-8 hidden max-h-[calc(100vh-4rem)] self-start overflow-y-auto lg:block"
      >
        <ul className="grid gap-0.5 text-sm">
          {categories.map((category) => (
            <li key={category.id}>
              <button
                type="button"
                aria-current={category.id === active ? "page" : undefined}
                className={cn(
                  "block w-full rounded-md px-2 py-1.5 text-start text-muted-foreground hover:bg-muted hover:text-foreground",
                  "outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  category.id === active && "bg-muted font-medium text-foreground",
                )}
                onClick={() => onChoose(category.id)}
              >
                {category.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
