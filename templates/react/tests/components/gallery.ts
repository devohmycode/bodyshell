// Where the base components' samples are on this app's Components page
// (src/pages/ComponentsPage.tsx and src/pages/gallery). The checks they go
// through are in base-components.spec.ts.
import { expect, type Page } from "@playwright/test";

import type { Gallery } from "./checks.ts";

/** A section of the page, by its title. */
const section = (page: Page, title: string) =>
  page.locator("section").filter({ has: page.getByRole("heading", { name: title, exact: true }) });

export const gallery: Gallery = {
  command(page) {
    return {
      address: "/#/components?family=interface",
      trigger: page.getByRole("button", { name: "Open the command palette", exact: true }),
      search: page.locator("[data-slot=command-palette]").getByRole("combobox"),
      query: "rename",
      receipts: page.locator("[data-slot=toast-host]").getByText("Renamed", { exact: true }),
    };
  },
  // @bodyshell:if agents
  approval(page) {
    const review = page.locator("[data-slot=edit-approval]");
    return {
      address: "/#/components?family=agents",
      review,
      accept: review.getByRole("button", { name: "Allow once" }),
      result: review.getByRole("group", { name: "Applied changes" }),
      changeScope: page.getByRole("button", { name: "Include the settings file" }),
    };
  },
  // @bodyshell:end

  // Every base component is in the page's first family.
  address: () => "/#/components",

  async ready(page) {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(section(page, "Buttons")).toBeVisible();
  },

  samples(page) {
    const buttons = section(page, "Buttons");
    const fields = section(page, "Fields");
    const signs = section(page, "Signs");
    const overlays = section(page, "Overlays");
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    return {
      button: {
        enabled: buttons.getByRole("button", { name: "Save", exact: true }),
        disabled: buttons.getByRole("button", { name: "Unavailable", exact: true }),
        iconOnly: buttons.getByRole("button", { name: "Add", exact: true }),
        looks: buttons.getByRole("button", { name: /^(Save|Secondary|Ghost|Delete)$/ }),
      },
      "text-field": {
        field: fields.getByRole("textbox", { name: "Project name" }),
        label: fields.getByText("Project name", { exact: true }),
        hint: "At least three characters.",
        wrongText: "ab",
        error: "This name is too short.",
        disabled: fields.getByRole("textbox", { name: "Project ID" }),
      },
      textarea: {
        field: fields.getByRole("textbox", { name: /^Notes/ }),
        label: fields.locator("label").filter({ hasText: /^Notes/ }),
        hint: "Shown to everyone on the project.",
        wrongText: "x".repeat(281),
        error: "Keep the notes under 280 characters.",
        disabled: fields.getByRole("textbox", { name: /^Archived notes/ }),
      },
      checkbox: {
        mixed: page.getByRole("checkbox", { name: "All notifications" }),
        box: page.getByRole("checkbox", { name: "Replies", exact: true }),
        label: page.locator("label").filter({ hasText: /^Replies$/ }),
      },
      switch: {
        control: page.getByRole("switch", { name: "Interface sounds" }),
        label: page.locator("label").filter({ hasText: /^Interface sounds$/ }),
        disabled: page.getByRole("switch", { name: "Sync (unavailable)" }),
      },
      "radio-group": { group: page.getByRole("radiogroup", { name: "Sync", exact: true }) },
      select: {
        kind: "native",
        control: fields.locator("select#sample-language"),
        letter: "d",
        valueAfterLetter: "de",
      },
      slider: {
        slider: page.getByRole("slider", { name: "Volume" }),
        output: page.getByText(/^Volume: \d+%$/),
      },
      tabs: { list: page.getByRole("tablist", { name: "Project views" }) },
      list: {
        listbox: page.getByRole("listbox", { name: "Documents", exact: true }),
        opened: page.getByText(/^One at a time:/),
      },
      table: { table: page.getByRole("grid", { name: "The members of the team" }) },
      dialog: { trigger: button("Open a dialog") },
      "confirm-dialog": {
        trigger: button("Delete the project"),
        safe: "Cancel",
        destructive: "Delete",
        dangerLook: buttons.getByRole("button", { name: "Delete", exact: true }),
      },
      "dropdown-menu": {
        trigger: overlays.getByRole("button", { name: "Actions", exact: true }),
        shortcut: "F2",
      },
      tooltip: { trigger: button("Hover"), text: "Saves the draft" },
      "progress-bar": {
        determinate: page.locator("[data-slot=progress]").filter({ hasText: "Download" }),
        indeterminate: page.locator("[data-slot=progress][aria-label=Preparing]"),
      },
      spinner: { spinner: signs.locator("[data-slot=spinner]") },
      toast: {
        notices: [
          { tone: "info", trigger: button("Information"), text: "A new version is ready" },
          { tone: "success", trigger: button("Success"), text: "Settings saved" },
          { tone: "warning", trigger: button("Warning"), text: "The disk is almost full" },
          { tone: "error", trigger: button("Error"), text: "The file could not be saved" },
        ],
        lifetime: 4000,
        withAction: {
          tone: "info",
          trigger: button("With an action"),
          text: "The draft was deleted",
          action: "Undo",
        },
      },
      alert: { alerts: signs.locator("[data-slot=alert]") },
      badge: { badges: signs.locator("[data-slot=badge]") },
      "empty-state": {
        root: page.locator("[data-slot=empty]").filter({ hasText: "No projects" }),
        title: "No projects",
      },
      card: { root: page.locator("[data-slot=card]").filter({ hasText: "Weekly report" }), title: "Weekly report" },
      separator: {
        horizontal: signs.locator("[data-slot=separator][data-orientation=horizontal]").first(),
        vertical: signs.locator("[data-slot=separator][data-orientation=vertical]").first(),
      },
      collapsible: {
        trigger: button("Advanced options"),
        content: "The block opens and closes in height",
      },
    };
  },
};
