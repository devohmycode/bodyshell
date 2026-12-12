# Text field

A one-line text field in a titled box, on Terminal.Gui's TextField (TextBox): it takes every printable key while it has the focus, q and ? too; Enter sends its text, Tab or Esc leaves it.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/text-field.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/TextBox.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 67:

```csharp
Field = Control(new TextBox(Theme, I18n.T("gallery.field.title"), Greet));
Append(Field, height: 3, width: 40);
```
