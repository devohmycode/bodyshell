// Where the base components' samples are on this app's Components page
// (src/pages/ComponentsPage.tsx and src/pages/gallery), found by their English
// texts. The checks they go through are in base-components.spec.ts.
import { expect, type Page } from "@playwright/test";

import { en } from "../../src/i18n/en.ts";
import type { Gallery } from "./checks.ts";

const { gallery: texts, ui } = en;

/** A section of the page, by its title. */
const section = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

export const gallery: Gallery = {
  // Every base component is on the one page.
  address: () => "/#/components",

  async ready(page) {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(section(page, texts.sections.buttons)).toBeVisible();
  },

  samples(page) {
    const buttons = section(page, texts.sections.buttons);
    const fields = section(page, texts.sections.fields);
    const signs = section(page, texts.sections.signs);
    const overlays = section(page, texts.sections.overlays);
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const { choices, collections, content } = texts;
    return {
      button: {
        enabled: buttons.getByRole("button", { name: texts.buttons.save, exact: true }),
        disabled: buttons.getByRole("button", { name: texts.buttons.unavailable, exact: true }),
        iconOnly: buttons.getByRole("button", { name: texts.buttons.add, exact: true }),
        looks: buttons.getByRole("button").filter({
          hasText: new RegExp(
            `^(${[texts.buttons.save, texts.buttons.secondary, texts.buttons.ghost, texts.buttons.delete].join("|")})$`,
          ),
        }),
      },
      "text-field": {
        field: fields.getByRole("textbox", { name: texts.fields.name }),
        label: fields.getByText(texts.fields.name, { exact: true }),
        hint: texts.fields.nameHint,
        wrongText: "ab",
        error: texts.fields.nameShort,
        disabled: fields.getByRole("textbox", { name: texts.fields.workspace }),
      },
      textarea: {
        field: fields.getByRole("textbox", { name: new RegExp(`^${texts.fields.notes}`) }),
        label: fields
          .locator("label")
          .filter({ hasText: new RegExp(`^\\s*${texts.fields.notes}`) }),
        hint: texts.fields.notesHint,
        wrongText: "x".repeat(281),
        error: texts.fields.notesTooLong,
        disabled: fields.getByRole("textbox", {
          name: new RegExp(`^${texts.fields.archivedNotes}`),
        }),
      },
      checkbox: {
        mixed: page.getByRole("checkbox", { name: choices.all }),
        box: page.getByRole("checkbox", { name: choices.notifications.replies, exact: true }),
        label: page.getByText(choices.notifications.replies, { exact: true }),
      },
      switch: {
        control: page.getByRole("switch", { name: choices.sounds }),
        label: page.getByText(choices.sounds, { exact: true }),
        disabled: page.getByRole("switch", { name: choices.sync }),
      },
      "radio-group": { group: page.getByRole("radiogroup", { name: choices.delivery }) },
      select: {
        kind: "native",
        control: fields.locator("select#sample-language"),
        letter: "d",
        valueAfterLetter: "de",
      },
      slider: {
        slider: page.getByRole("slider", { name: choices.volume }),
        output: page.locator("[data-slot=slider]").filter({ hasText: choices.volume }),
      },
      tabs: { list: page.getByRole("tablist", { name: choices.projectViews }) },
      list: {
        listbox: page.getByRole("listbox", { name: collections.folders, exact: true }),
        opened: page
          .getByRole("status")
          .filter({ hasText: collections.openHint })
          .or(page.getByRole("status").filter({ hasText: collections.opened("") })),
      },
      table: { table: page.getByRole("grid", { name: collections.files, exact: true }) },
      dialog: { trigger: button(texts.overlays.openDialog) },
      "confirm-dialog": {
        trigger: button(texts.overlays.deleteProject),
        safe: ui.confirm.cancel,
        destructive: texts.overlays.delete,
        dangerLook: buttons.getByRole("button", { name: texts.buttons.delete, exact: true }),
      },
      "dropdown-menu": {
        trigger: overlays.getByRole("button", { name: texts.overlays.actions, exact: true }),
        shortcut: "F2",
      },
      tooltip: { trigger: button(choices.hover), text: choices.hoverHint },
      "progress-bar": {
        determinate: page.getByRole("progressbar", { name: choices.download }).first(),
        indeterminate: page.getByRole("progressbar", { name: choices.preparing }).first(),
      },
      spinner: { spinner: signs.locator("[data-slot=spinner]") },
      toast: {
        notices: [
          {
            tone: "info",
            trigger: button(texts.overlays.toasts.info.button),
            text: texts.overlays.toasts.info.title,
          },
          {
            tone: "success",
            trigger: button(texts.overlays.toasts.success.button),
            text: texts.overlays.toasts.success.title,
          },
          {
            tone: "warning",
            trigger: button(texts.overlays.toasts.warning.button),
            text: texts.overlays.toasts.warning.title,
          },
          {
            tone: "error",
            trigger: button(texts.overlays.toasts.error.button),
            text: texts.overlays.toasts.error.title,
          },
        ],
        lifetime: 5000,
        withAction: {
          tone: "success",
          trigger: button(texts.overlays.withAction),
          text: texts.overlays.archived,
          action: texts.overlays.undo,
        },
      },
      alert: { alerts: signs.locator("[data-slot=alert]") },
      badge: { badges: signs.locator("[data-slot=badge]") },
      "empty-state": {
        root: page.locator("[data-slot=empty]").filter({ hasText: content.emptyTitle }),
        title: content.emptyTitle,
      },
      card: {
        root: page.locator("[data-slot=card]").filter({ hasText: content.reportTitle }),
        title: content.reportTitle,
      },
      separator: {
        horizontal: signs.locator("[data-slot=separator][data-orientation=horizontal]").first(),
        vertical: signs.locator("[data-slot=separator][data-orientation=vertical]").first(),
      },
      collapsible: { trigger: button(choices.advanced), content: choices.advancedText },
    };
  },
};
