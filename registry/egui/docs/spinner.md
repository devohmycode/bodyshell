# Spinner

Something is going on: egui's Spinner through widgets::spinner, which gives it a label for assistive technology and draws it still where the system asks for less motion; shown only while the task runs.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/spinner.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/spinner.rs`
- `mod spinner;` in `src/widgets.rs`
- `pub use spinner::spinner;` in `src/widgets.rs`

## Example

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
