# Text field

TextField: one line of text under its label, with a placeholder, a hint or an error message under the field and a disabled state; a click on the label puts the focus in it (`label-shown: false` keeps the label for screen readers only); Enter calls `accepted`.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/text-field.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/text-field.slint`
- `export { TextField } from "components/text-field.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 205:

```slint
TextField {
    label: @tr("Your name");
    placeholder: @tr("First and last name");
    hint: @tr("As the others will see it.");
    // a name without a single letter
    error: root.name != "" && root.name.to-lowercase() == root.name.to-uppercase() ? @tr("A name is written with letters.") : "";
    text <=> root.name;
}
Text {
    text: root.name == "" ? @tr("Type your name above.") : @tr("Hello, {}!", root.name);
    color: Theme.c.text-secondary;
}
TextField {
    label: @tr("Plan");
    text: @tr("Personal");
    hint: @tr("Set by the account's owner.");
    enabled: false;
}
```
