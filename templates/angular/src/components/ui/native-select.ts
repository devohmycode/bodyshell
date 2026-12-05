// The system's own select, styled like the fields: a box with a chevron, as
// wide as its longest option, in two sizes, and a `ghost` look with no
// border until hovered. Its options are a list of values and labels.
import { booleanAttribute, Component, computed, input, model } from "@angular/core";
import { cn } from "cn";
import { ChevronDown } from "lucide";

import { Icon } from "./icon";

interface NativeSelectOption {
  readonly value: string;
  readonly label: string;
  /** The option's language, when it differs from the page's (a language's own name). */
  readonly lang?: string | undefined;
  readonly disabled?: boolean | undefined;
}

@Component({
  selector: "app-native-select",
  imports: [Icon],
  host: {
    "data-slot": "native-select-wrapper",
    "[attr.data-size]": "size()",
    "[class]": "classes()",
    // These name the select inside, not the box around it.
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <select
      data-slot="native-select"
      [attr.data-size]="size()"
      [attr.data-variant]="variant()"
      class="h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-[variant=ghost]:border-transparent data-[variant=ghost]:bg-transparent data-[variant=ghost]:text-muted-foreground data-[variant=ghost]:hover:bg-muted data-[variant=ghost]:hover:text-foreground dark:data-[variant=ghost]:bg-transparent dark:data-[variant=ghost]:hover:bg-muted"
      [attr.id]="id()"
      [attr.name]="name()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="ariaDescribedby()"
      [attr.aria-invalid]="invalid() ? 'true' : null"
      [disabled]="disabled()"
      (change)="choose($event)"
    >
      <!--
        The system's colours, for the system's own list. Where the browser draws the
        list in the page (appearance: base-select), styles.css gives the options the
        menus' colours instead.
      -->
      @for (option of options(); track option.value) {
        <option
          data-slot="native-select-option"
          class="bg-[Canvas] text-[CanvasText]"
          [value]="option.value"
          [attr.lang]="option.lang"
          [disabled]="option.disabled === true"
          [selected]="option.value === value()"
          >{{ option.label }}</option
        >
      }
    </select>
    <!--
      As wide as the longest option, as the system's select is: a select the
      browser draws in the page (base-select, styles.css) is as wide as the
      option chosen, and what stands beside it would move.
    -->
    <span
      aria-hidden="true"
      data-slot="native-select-sizer"
      class="pointer-events-none invisible block h-0 overflow-hidden border-x border-transparent pr-8 pl-2.5 text-sm whitespace-pre"
      >{{ widest() }}</span
    >
    <svg
      [appIcon]="chevron"
      class="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground select-none"
      data-slot="native-select-icon"
    ></svg>
  `,
})
class NativeSelect {
  /** The value chosen: `[value]` and `(valueChange)`, or `[(value)]`. */
  readonly value = model.required<string>();
  readonly options = input.required<ReadonlyArray<NativeSelectOption>>();
  readonly size = input<"sm" | "default">("default");
  /** `ghost`: no border nor background until hovered, for a row of choices inside a box. */
  readonly variant = input<"default" | "ghost">("default");
  /** The select's id, which a `<label for>` names. */
  readonly id = input<string>();
  readonly name = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Its value is wrong: it is edged in red (`aria-invalid`). */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input("", { alias: "class" });

  protected readonly chevron = ChevronDown;

  protected readonly classes = computed(() =>
    cn(
      "group/native-select relative block w-fit has-[select:disabled]:opacity-50",
      this.userClass(),
    ),
  );

  /** Every label, one a line: the sizer is as wide as the longest. */
  protected readonly widest = computed(() =>
    this.options()
      .map((option) => option.label)
      .join("\n"),
  );

  protected choose(event: Event): void {
    this.value.set((event.target as HTMLSelectElement).value);
  }
}

export { NativeSelect, type NativeSelectOption };
