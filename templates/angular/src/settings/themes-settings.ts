// Appearance's themes: the theme of light and the one of dark, kept by this
// browser (theme/theme.ts), among the built-in one and the bundled ones
// (theme/bundled-themes.ts), each with a sample of its palette.
import { CdkListbox, CdkOption } from "@angular/cdk/listbox";
import { Component, computed } from "@angular/core";
import { Check } from "lucide";

import { Icon } from "../components/ui/icon";
import { NativeSelect, type NativeSelectOption } from "../components/ui/native-select";
import { t } from "../i18n/index";
import { preferences, setPreferences } from "../preferences";
import {
  appearancesOf,
  BUILTIN_PALETTES,
  BUILTIN_THEME_ID,
  paletteOf,
  THEME_APPEARANCES,
  type Theme,
  type ThemeAppearance,
  type ThemePalette,
} from "../theme/palette";
import { shownPalette, THEMES } from "../theme/theme";
import { PaletteSample } from "./theme-preview";

const slotOf = (appearance: ThemeAppearance) =>
  appearance === "dark" ? ("darkTheme" as const) : ("lightTheme" as const);

const covering = (appearance: ThemeAppearance): ReadonlyArray<Theme> =>
  THEMES.filter((theme) => appearancesOf(theme).includes(appearance));

/** A theme as a card painted with its own colours; the built-in one has the id `BUILTIN_THEME_ID`. */
interface ThemeCard {
  readonly id: string;
  readonly name: string;
  readonly palette: ThemePalette;
}

@Component({
  selector: "app-themes-settings",
  imports: [CdkListbox, CdkOption, Icon, NativeSelect, PaletteSample],
  host: { class: "contents" },
  template: `
    <!-- The theme of one appearance, among the built-in one and those that cover it. -->
    @for (slot of slots(); track slot.appearance) {
      <div class="grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-start sm:gap-4">
        <label [attr.for]="slot.id" class="pt-1.5 text-sm font-medium">{{ slot.label }}</label>
        <div class="flex flex-wrap items-start gap-3">
          <app-native-select
            [id]="slot.id"
            [value]="slot.chosen"
            [options]="slot.options"
            (valueChange)="choose(slot.appearance, $event)"
          />
          <div class="w-36">
            <app-palette-sample [palette]="slot.palette" [label]="t().themes.preview(slot.label)" />
          </div>
        </div>
      </div>
    }
    <p class="text-xs text-muted-foreground sm:ps-52">{{ t().themes.hint }}</p>
    <!--
      Every theme of one appearance as a card painted with its own colours. A list
      of options on the CDK's listbox: the arrow keys move from card to card, a
      click or Space chooses one.
    -->
    @for (slot of slots(); track slot.appearance) {
      <details class="group">
        <summary class="cursor-pointer text-sm text-muted-foreground">{{ slot.summary }}</summary>
        <ul
          cdkListbox
          cdkListboxOrientation="horizontal"
          [cdkListboxValue]="[slot.chosen]"
          (cdkListboxValueChange)="choose(slot.appearance, $event.value[0])"
          [aria-label]="slot.label"
          class="mt-2 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2"
        >
          @for (card of slot.cards; track card.id) {
            <li
              [cdkOption]="card.id"
              [cdkOptionTypeaheadLabel]="card.name"
              class="grid cursor-default gap-1.5 rounded-lg border p-1.5 text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-selected:border-primary"
            >
              <app-palette-sample [palette]="card.palette" label="" />
              <span class="flex items-center gap-1 px-0.5">
                <span class="min-w-0 flex-1 truncate">{{ card.name }}</span>
                @if (card.id === slot.chosen) {
                  <svg [appIcon]="check" class="size-3.5 shrink-0 text-primary"></svg>
                }
              </span>
            </li>
          }
        </ul>
      </details>
    }
  `,
})
export class ThemesSettings {
  protected readonly t = t;
  protected readonly check = Check;

  /** What each appearance shows: its select, its sample and its cards. */
  protected readonly slots = computed(() =>
    THEME_APPEARANCES.map((appearance) => {
      const cards: ReadonlyArray<ThemeCard> = [
        { id: BUILTIN_THEME_ID, name: t().themes.builtin, palette: BUILTIN_PALETTES[appearance] },
        ...covering(appearance).map((theme) => ({
          id: theme.id,
          name: theme.name,
          palette: paletteOf(theme, appearance) ?? BUILTIN_PALETTES[appearance],
        })),
      ];
      const options: ReadonlyArray<NativeSelectOption> = cards.map((card) => ({
        value: card.id,
        label: card.name,
      }));
      return {
        appearance,
        id: `setting-${appearance}-theme`,
        label: appearance === "dark" ? t().themes.dark : t().themes.light,
        chosen: preferences()[slotOf(appearance)] ?? BUILTIN_THEME_ID,
        palette: shownPalette(preferences(), appearance),
        options,
        cards,
        summary:
          appearance === "dark"
            ? t().themes.seeDark(cards.length)
            : t().themes.seeLight(cards.length),
      };
    }),
  );

  /** A theme was chosen for an appearance, by its id; the built-in one is kept as none. */
  protected choose(appearance: ThemeAppearance, id: string | undefined): void {
    if (id === undefined) return;
    setPreferences({ [slotOf(appearance)]: id === BUILTIN_THEME_ID ? null : id });
  }
}
