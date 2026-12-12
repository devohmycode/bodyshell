# Progress bar

A progress bar with its percentage (Progress), `████████░░░░  40%` (`####----` in ASCII): ← → change it by a tenth, Enter or Space runs it to the end as a task would, its owner moving it on at regular times.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (tview)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/tview/progress-bar.json   # in any github.com/rivo/tview v0.42.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `internal/components/progress.go`
- `internal/components/progress_test.go`

## Example

From `internal/ui/gallery.go`, line 117:

```go
g.progress.SetRunFunc(func(running bool) {
	if g.stopProgress != nil {
		g.stopProgress()
		g.stopProgress = nil
	}
	if running {
		g.stopProgress = c.Every(progressEvery, g.progress.Advance)
	}
})
```
