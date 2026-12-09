# Alert

Alert: a message inside the page, as Windows' info bar, with info, success, warning and error looks and their icons, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/alert.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/alert.slint`
- `ui/icons/error.svg`
- `ui/icons/info.svg`
- `ui/icons/success.svg`
- `ui/icons/warning.svg`
- the components it uses: [button](button.md)
- 5 texts in `locales/fr/LC_MESSAGES/{slug}.po`
- `export { Severity, SeverityStyle, Alert } from "components/alert.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 566:

```slint
Alert {
    severity: Severity.info;
    title: @tr("A new version is ready");
    text: @tr("It installs at the next start.");
    action-text: @tr("Restart now");
}
Alert {
    severity: Severity.success;
    title: @tr("Saved");
    text: @tr("Your changes are on the server.");
}
Alert {
    severity: Severity.warning;
    title: @tr("Battery low");
    text: @tr("Plug in the computer to keep working.");
}
Alert {
    severity: Severity.error;
    title: @tr("No connection");
    text: @tr("Check the network, then try again.");
}
```
