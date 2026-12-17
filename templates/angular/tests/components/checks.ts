// What the tests of the 24 base components ask of a Components page, and the
// helpers they share. This file and base-components.spec.ts are the same in
// every web template; gallery.ts, which finds each sample on this app's page,
// is the only part of its own.
import type { Locator, Page } from "@playwright/test";

/** The 24 base components, under the names every template gives them. */
export const BASE_COMPONENTS = [
  "button",
  "text-field",
  "textarea",
  "checkbox",
  "switch",
  "radio-group",
  "select",
  "slider",
  "tabs",
  "list",
  "table",
  "dialog",
  "confirm-dialog",
  "dropdown-menu",
  "tooltip",
  "progress-bar",
  "spinner",
  "toast",
  "alert",
  "badge",
  "empty-state",
  "card",
  "separator",
  "collapsible",
] as const;

export type BaseComponent = (typeof BASE_COMPONENTS)[number];

/** A field and its notes: a text field or a text area. */
export interface FieldSample {
  readonly field: Locator;
  /** Its label: a click on it focuses the field. */
  readonly label: Locator;
  /** The hint under it, which is also its description. */
  readonly hint: string;
  /** A text the field refuses, and the error it shows then. */
  readonly wrongText: string;
  readonly error: string;
  /** A field of the same kind that cannot be used. */
  readonly disabled: Locator;
}

/** A notice, and the button that shows it. */
export interface ToastSample {
  readonly tone: "info" | "success" | "warning" | "error";
  readonly trigger: Locator;
  readonly text: string;
}

export type SelectSample =
  | {
      /** A `<select>`: the browser opens it, moves in it and closes it. */
      readonly kind: "native";
      readonly control: Locator;
      /** A letter, and the value the select takes when it is typed. */
      readonly letter: string;
      readonly valueAfterLetter: string;
    }
  | {
      /** A button that opens a list of options. */
      readonly kind: "list";
      readonly trigger: Locator;
      /** A letter, and the option it moves to when it is typed in the open list. */
      readonly letter: string;
      readonly optionAfterLetter: string;
    };

/** Where each base component's sample is on the Components page. */
export interface Samples {
  readonly button: {
    /** A button that runs an action, and one that cannot be used. */
    readonly enabled: Locator;
    readonly disabled: Locator;
    /** A button that holds an icon alone. */
    readonly iconOnly: Locator;
    /** Buttons in the primary, secondary, quiet and danger looks. */
    readonly looks: Locator;
  };
  readonly "text-field": FieldSample;
  readonly textarea: FieldSample;
  readonly checkbox: {
    /** A box in the mixed state. */
    readonly mixed: Locator;
    /** A box that is on or off, and its label. */
    readonly box: Locator;
    readonly label: Locator;
  };
  readonly switch: {
    readonly control: Locator;
    readonly label: Locator;
    readonly disabled: Locator;
  };
  readonly "radio-group": { readonly group: Locator };
  readonly select: SelectSample;
  readonly slider: {
    readonly slider: Locator;
    /** Where the slider's value shows. */
    readonly output: Locator;
  };
  readonly tabs: { readonly list: Locator };
  readonly list: {
    /** A list where one item at a time is selected. */
    readonly listbox: Locator;
    /** What tells which item was opened last. */
    readonly opened: Locator;
  };
  readonly table: {
    /** A table whose rows scroll under its header, sort and select. */
    readonly table: Locator;
  };
  readonly dialog: { readonly trigger: Locator };
  readonly "confirm-dialog": {
    readonly trigger: Locator;
    /** The names of its safe and its destructive answers. */
    readonly safe: string;
    readonly destructive: string;
    /** A button in the danger look, beside it. */
    readonly dangerLook: Locator;
  };
  readonly "dropdown-menu": {
    readonly trigger: Locator;
    /** A shortcut one of its items shows. */
    readonly shortcut: string;
  };
  readonly tooltip: {
    readonly trigger: Locator;
    readonly text: string;
  };
  readonly "progress-bar": {
    readonly determinate: Locator;
    readonly indeterminate: Locator;
  };
  readonly spinner: { readonly spinner: Locator };
  readonly toast: {
    /** One notice of each look. */
    readonly notices: ReadonlyArray<ToastSample>;
    /** How long a notice stays, in milliseconds. */
    readonly lifetime: number;
    /** A notice with an action, and the action's name. */
    readonly withAction: ToastSample & { readonly action: string };
  };
  readonly alert: {
    /** The alerts in their four looks. */
    readonly alerts: Locator;
  };
  readonly badge: {
    /** The badges in their five looks. */
    readonly badges: Locator;
  };
  readonly "empty-state": {
    readonly root: Locator;
    readonly title: string;
  };
  readonly card: {
    readonly root: Locator;
    readonly title: string;
  };
  readonly separator: {
    readonly horizontal: Locator;
    readonly vertical: Locator;
  };
  readonly collapsible: {
    readonly trigger: Locator;
    /** A text of what it shows when open. */
    readonly content: string;
  };
}

/** Only adapters for features present in the generated app opt into these scenarios. */
export interface InteractionCapabilities {
  command?: (page: Page) => { address: string; trigger: Locator; search: Locator; query: string; receipts: Locator };
  approval?: (page: Page) => { address: string; review: Locator; accept: Locator; result: Locator; changeScope: Locator };
}

export type Observation =
  | { kind: "focus"; inside: boolean; restored: boolean }
  | { kind: "command"; receipts: number }
  | { kind: "approval"; status: string | null; expected: "pending" | "approved"; results: number };

export function checkInteraction(observation: Observation) {
  switch (observation.kind) {
    case "focus":
      if (!observation.inside || !observation.restored) {
        throw new Error("Focus did not enter the surface and return to the opener");
      }
      break;
    case "command":
      if (observation.receipts !== 1) throw new Error("Expected one command receipt, got " + observation.receipts);
      break;
    case "approval":
      if (
        observation.status !== observation.expected ||
        observation.results !== (observation.expected === "approved" ? 1 : 0)
      ) {
        throw new Error("Inconsistent approval and result: " + JSON.stringify(observation));
      }
  }
}

/** This app's Components page. */
export interface Gallery extends InteractionCapabilities {
  /** The address of the part of the page that shows a component. */
  address(component: BaseComponent): string;
  /** Waits until the page shows its samples. */
  ready(page: Page): Promise<void>;
  /** Makes the app follow the system's light or dark theme, where it does not by default. */
  followSystemTheme?(page: Page): Promise<void>;
  samples(page: Page): Samples;
}

/** A text to look for as it is, in a regular expression. */
export function literally(text: string): RegExp {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
}

/** A number on its own in a text: 0 in "0%", not in "100%". */
export function number(value: number): RegExp {
  return new RegExp(`(^|[^\\d.])${String(value).replace(".", "\\.")}($|[^\\d.])`);
}

/** Where the focus is among some elements: its index, or -1. */
export function focusedIndex(elements: Locator): Promise<number> {
  return elements.evaluateAll((all) => all.findIndex((element) => element === document.activeElement));
}

/** Whether the focus is inside an element. */
export function holdsFocus(container: Locator): Promise<boolean> {
  return container.evaluate((element) => element.contains(document.activeElement));
}

/**
 * The active option of a list: the one with the focus, or the one its list
 * points at with `aria-activedescendant`. Its index, or -1.
 */
export function activeIndex(options: Locator): Promise<number> {
  return options.evaluateAll((all) => {
    const focused = all.findIndex((element) => element === document.activeElement);
    if (focused !== -1) return focused;
    const id = document.activeElement?.getAttribute("aria-activedescendant");
    return id ? all.findIndex((option) => option.id === id) : -1;
  });
}

/** A range control's value, minimum and maximum: a native input or an ARIA slider. */
export function rangeOf(slider: Locator): Promise<{ value: number; min: number; max: number }> {
  return slider.evaluate((element) => {
    if (element instanceof HTMLInputElement) {
      return { value: Number(element.value), min: Number(element.min), max: Number(element.max) };
    }
    return {
      value: Number(element.getAttribute("aria-valuenow")),
      min: Number(element.getAttribute("aria-valuemin")),
      max: Number(element.getAttribute("aria-valuemax")),
    };
  });
}

/** What an element looks like: its colours and its border, as one string to compare. */
export function lookOf(element: Locator): Promise<string> {
  return element.evaluate((node) => {
    const style = getComputedStyle(node);
    const icon = node.querySelector("svg");
    const iconColour = icon === null ? "" : getComputedStyle(icon).color;
    return [style.backgroundColor, style.color, style.borderColor, iconColour].join(" | ");
  });
}

/** Whether a computed colour is fully transparent. */
export function isTransparent(colour: string): boolean {
  return colour === "transparent" || /^rgba\(.*,\s*0\)$/.test(colour) || /\/\s*0\)$/.test(colour);
}

/** How the element, or the first of its children that moves, is animated. */
export function motionOf(element: Locator): Promise<{ name: string; seconds: number; iterations: string }> {
  return element.evaluate((node) => {
    const moving = [node, ...node.querySelectorAll("*")].find(
      (each) => getComputedStyle(each).animationName !== "none",
    );
    if (moving === undefined) return { name: "none", seconds: 0, iterations: "1" };
    const style = getComputedStyle(moving);
    const duration = style.animationDuration.split(",")[0]?.trim() ?? "0s";
    const seconds = duration.endsWith("ms") ? Number.parseFloat(duration) / 1000 : Number.parseFloat(duration);
    return { name: style.animationName, seconds, iterations: style.animationIterationCount };
  });
}

/**
 * The lightness of what the page shows under its middle, from 0 (black) to 1
 * (white): the first background that is not transparent, going up from there.
 */
export function pageLightness(page: Page): Promise<number> {
  return page.evaluate(() => {
    let node: Element | null = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    let colour = "";
    while (node !== null) {
      const background = getComputedStyle(node).backgroundColor;
      if (!/^rgba\(.*,\s*0\)$/.test(background) && !/\/\s*0\)$/.test(background) && background !== "transparent") {
        colour = background;
        break;
      }
      node = node.parentElement;
    }
    // The browser may give a colour in its own space: draw it to read it in sRGB.
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    if (context === null) return 1;
    context.fillStyle = colour || getComputedStyle(document.documentElement).backgroundColor || "#fff";
    context.fillRect(0, 0, 1, 1);
    const [red = 255, green = 255, blue = 255] = context.getImageData(0, 0, 1, 1).data;
    return (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  });
}
