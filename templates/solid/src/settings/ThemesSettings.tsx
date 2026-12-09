// Appearance's themes: the theme of light and the one of dark, kept by this
// browser (theme/theme.ts), among the built-in one and the bundled ones
// (theme/bundledThemes.ts), each with a sample of its palette.
import { cn } from "cn";
import CheckIcon from "lucide-solid/icons/check";
import { For, Show } from "solid-js";

import { NativeSelect } from "../components/ui/native-select.tsx";
import { t } from "../i18n/index.ts";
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

const label = (appearance: ThemeAppearance) =>
  appearance === "dark" ? t().themes.dark : t().themes.light;

/** The theme of one appearance, among the built-in one and those that cover it. */
function ThemeSlot(props: { readonly appearance: ThemeAppearance }) {
  const id = () => `setting-${props.appearance}-theme`;
  const chosen = () => preferences()[slotOf(props.appearance)];
  return (
    <div class="grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-start sm:gap-4">
      <label for={id()} class="pt-1.5 text-sm font-medium">
        {label(props.appearance)}
      </label>
      <div class="flex flex-wrap items-start gap-3">
        <NativeSelect
          id={id()}
          value={chosen() ?? BUILTIN_THEME_ID}
          options={[
            { value: BUILTIN_THEME_ID, label: t().themes.builtin },
            ...covering(props.appearance).map((theme) => ({ value: theme.id, label: theme.name })),
          ]}
          onValueChange={(value) =>
            setPreferences({
              [slotOf(props.appearance)]: value === BUILTIN_THEME_ID ? null : value,
            })
          }
        />
        <div class="w-36">
          <PaletteSample
            palette={shownPalette(preferences(), props.appearance)}
            label={t().themes.preview(label(props.appearance))}
          />
        </div>
      </div>
    </div>
  );
}

/** Every theme of one appearance as a card painted with its own colours: a click chooses it. */
function ThemeCards(props: { readonly appearance: ThemeAppearance }) {
  const chosen = () => preferences()[slotOf(props.appearance)];
  const cards = () => [
    { id: null, name: t().themes.builtin, palette: BUILTIN_PALETTES[props.appearance] },
    ...covering(props.appearance).map((theme) => ({
      id: theme.id,
      name: theme.name,
      palette: paletteOf(theme, props.appearance) ?? BUILTIN_PALETTES[props.appearance],
    })),
  ];
  return (
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
      <For each={cards()}>
        {(card) => (
          <li>
            <button
              type="button"
              aria-pressed={card.id === chosen()}
              onClick={() => setPreferences({ [slotOf(props.appearance)]: card.id })}
              class={cn(
                "grid w-full gap-1.5 rounded-lg border p-1.5 text-start text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                card.id === chosen() && "border-primary",
              )}
            >
              <PaletteSample palette={card.palette} label="" />
              <span class="flex items-center gap-1 px-0.5">
                <span class="min-w-0 flex-1 truncate">{card.name}</span>
                <Show when={card.id === chosen()}>
                  <CheckIcon class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                </Show>
              </span>
            </button>
          </li>
        )}
      </For>
    </ul>
  );
}

export function ThemesSettings() {
  return (
    <>
      <ThemeSlot appearance="light" />
      <ThemeSlot appearance="dark" />
      <p class="text-xs text-muted-foreground sm:ps-52">{t().themes.hint}</p>
      <For each={["light", "dark"] as const}>
        {(appearance) => (
          <details class="group">
            <summary class="cursor-pointer text-sm text-muted-foreground">
              {appearance === "dark"
                ? t().themes.seeDark(covering("dark").length + 1)
                : t().themes.seeLight(covering("light").length + 1)}
            </summary>
            <div class="mt-2">
              <ThemeCards appearance={appearance} />
            </div>
          </details>
        )}
      </For>
    </>
  );
}
