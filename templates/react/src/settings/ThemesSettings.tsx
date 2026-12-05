// Appearance's themes: the theme of light and the one of dark, kept by this
// browser (theme/theme.ts), among the built-in one and the bundled ones
// (theme/bundledThemes.ts), each with a sample of its palette.
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { NativeSelect, NativeSelectOption } from "../components/ui/native-select.tsx";
import { useI18n } from "../i18n/index.ts";
import { preferences, setPreferences } from "../preferences.ts";
import {
  appearancesOf,
  BUILTIN_PALETTES,
  BUILTIN_THEME_ID,
  paletteOf,
  type Theme,
  type ThemeAppearance,
} from "../theme/palette.ts";
import { shownPalette, THEMES } from "../theme/theme.ts";
import { PaletteSample } from "./ThemePreview.tsx";

const slotOf = (appearance: ThemeAppearance) =>
  appearance === "dark" ? ("darkTheme" as const) : ("lightTheme" as const);

const covering = (appearance: ThemeAppearance): ReadonlyArray<Theme> =>
  THEMES.filter((theme) => appearancesOf(theme).includes(appearance));

/** The theme of one appearance, among the built-in one and those that cover it. */
function ThemeSlot({ appearance }: { readonly appearance: ThemeAppearance }) {
  const { t } = useI18n();
  const prefs = useSyncExternalStore(preferences.subscribe, preferences.get);
  const slot = slotOf(appearance);
  const chosen = prefs[slot];
  const id = `setting-${appearance}-theme`;
  const label = appearance === "dark" ? t.themes.dark : t.themes.light;
  return (
    <div className="grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-start sm:gap-4">
      <label htmlFor={id} className="pt-1.5 text-sm font-medium">
        {label}
      </label>
      <div className="flex flex-wrap items-start gap-3">
        <NativeSelect
          id={id}
          value={chosen ?? BUILTIN_THEME_ID}
          onChange={(event) => {
            const value = event.target.value;
            setPreferences({ [slot]: value === BUILTIN_THEME_ID ? null : value });
          }}
        >
          <NativeSelectOption value={BUILTIN_THEME_ID}>{t.themes.builtin}</NativeSelectOption>
          {covering(appearance).map((theme) => (
            <NativeSelectOption key={theme.id} value={theme.id}>
              {theme.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <div className="w-36">
          <PaletteSample palette={shownPalette(prefs, appearance)} label={t.themes.preview(label)} />
        </div>
      </div>
    </div>
  );
}

/** Every theme of one appearance as a card painted with its own colours: a click chooses it. */
function ThemeCards({ appearance }: { readonly appearance: ThemeAppearance }) {
  const { t } = useI18n();
  const slot = slotOf(appearance);
  const chosen = useSyncExternalStore(preferences.subscribe, () => preferences.get()[slot]);
  const cards = [
    { id: null, name: t.themes.builtin, palette: BUILTIN_PALETTES[appearance] },
    ...covering(appearance).map((theme) => ({
      id: theme.id,
      name: theme.name,
      palette: paletteOf(theme, appearance) ?? BUILTIN_PALETTES[appearance],
    })),
  ];
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
      {cards.map((card) => {
        const active = card.id === chosen;
        return (
          <li key={card.id ?? BUILTIN_THEME_ID}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => setPreferences({ [slot]: card.id })}
              className={cn(
                "grid w-full gap-1.5 rounded-lg border p-1.5 text-start text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                active && "border-primary",
              )}
            >
              <PaletteSample palette={card.palette} label="" />
              <span className="flex items-center gap-1 px-0.5">
                <span className="min-w-0 flex-1 truncate">{card.name}</span>
                {active ? <CheckIcon className="size-3.5 shrink-0 text-primary" aria-hidden /> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function ThemesSettings() {
  const { t } = useI18n();
  return (
    <>
      <ThemeSlot appearance="light" />
      <ThemeSlot appearance="dark" />
      <p className="text-xs text-muted-foreground sm:ps-52">{t.themes.hint}</p>
      {(["light", "dark"] as const).map((appearance) => (
        <details key={appearance} className="group">
          <summary className="cursor-pointer text-sm text-muted-foreground">
            {appearance === "dark"
              ? t.themes.seeDark(covering("dark").length + 1)
              : t.themes.seeLight(covering("light").length + 1)}
          </summary>
          <div className="mt-2">
            <ThemeCards appearance={appearance} />
          </div>
        </details>
      ))}
    </>
  );
}
