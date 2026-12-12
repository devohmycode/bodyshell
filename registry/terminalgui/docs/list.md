# Selectable list

A selectable list in a titled box, on Terminal.Gui's ListView (SelectList): ↑ ↓ (k j), Home and End move, Enter or Space picks the row, a click picks the row under it.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/list.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/SelectList.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 43:

```csharp
Paragraph picked = new(I18n.T("gallery.list.none"), Theme.Page, Theme.Page.Muted);
List = Control(new SelectList(Theme, I18n.T("gallery.list.title"), folders, row =>
{
    picked.Content = I18n.T("gallery.list.picked", ("folder", folders[row]));
    picked.Paint(Theme.Page.Text);
}));
Append(List, height: folders.Length + 2, width: 32);
Append(picked);
```
