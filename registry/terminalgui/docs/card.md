# Card

A titled box on the theme's surface with a short text (Card), and CardRow, which sets cards side by side while each keeps 24 columns, else one under the other.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/card.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Card.cs`

## Example

From `src/Bodyshell/Pages/HomePage.cs`, line 16:

```csharp
Append(
    new CardRow(
        new Card(Theme, I18n.T("home.card.shell.title"), I18n.T("home.card.shell.text")),
        new Card(Theme, I18n.T("home.card.theme.title"), I18n.T("home.card.theme.text"))),
    gap: 1);
```
