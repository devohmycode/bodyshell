# Progress bar

How far a task has gone: egui's ProgressBar for a known total, and widgets::busy_bar for a task whose end is unknown (still where the system asks for less motion).

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/progress-bar.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/progress_bar.rs`
- `mod progress_bar;` in `src/widgets.rs`
- `pub use progress_bar::busy_bar;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 292:

```rust
ui.add(egui::ProgressBar::new(state.volume / 100.0).desired_width(220.0).desired_height(6.0));
```

From `src/pages/gallery.rs`, line 433:

```rust
widgets::card(ui, look, |ui| {
    let now = ui.input(|i| i.time);
    if state.task.is_some_and(|start| now - start >= TASK_SECONDS) {
        (state.task, state.task_done) = (None, true);
    }
    ui.horizontal(|ui| match state.task {
        Some(start) => {
            // shown while the task runs, and so gone when it ends
            widgets::spinner(ui, look, tr("Working"));
            widgets::busy_bar(ui, look, tr("Working"), 160.0);
            ui.label(tr("Working"));
            ui.ctx().request_repaint_after_secs((start + TASK_SECONDS - now) as f32);
        }
        None => {
            if ui.button(tr("Start a task")).clicked() {
                state.task = Some(now);
            }
            let what = if state.task_done { tr("The task is done.") } else { tr("A task whose end is unknown") };
            ui.label(RichText::new(what).color(look.p.text_muted));
        }
    });
});
```
