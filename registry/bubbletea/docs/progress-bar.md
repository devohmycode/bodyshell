# Progress bar

A progress bar with its percentage, drawn by Bubbles' progress (Progress), `████████░░░░  40%` (`####----` in ASCII): ← → change it by a tenth, Enter or Space runs it to the end as a task would.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (bubbletea)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/bubbletea/progress-bar.json   # in any charm.land/bubbletea/v2 v2.2.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/progress.go`
- `internal/components/progress_test.go`
- the Go module `charm.land/bubbles/v2` v2.2.2

## Example

From `internal/ui/gallery.go`, line 282:

```go
section(gProgress, c.T("gallery.progress"), []string{g.progress.View(t, min(w, 40))}, c.T("gallery.progress.hint"))
```
