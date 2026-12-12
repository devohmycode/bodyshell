# Progress bar

A progress bar with its percentage, `████████  50%` (`########` in ASCII), on Terminal.Gui's ProgressBar (Progress): ← → change it by a tenth, Enter fills it little by little, or stops it.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/progress-bar.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `Components/Progress.cs`

## Example

From `src/Bodyshell/Pages/ComponentsPage.cs`, line 110:

```csharp
Progress = Control(new Progress(Theme));
Append(Progress);
```
