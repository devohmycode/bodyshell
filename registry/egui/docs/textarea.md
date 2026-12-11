# Text area

Several lines of text: egui's TextEdit::multiline in a ScrollArea that grows with the text up to a height and then scrolls, inside widgets::field for the same label, hint and error as the text field. It brings no file of its own: the text field's.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/textarea.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- the components it uses: [text-field](text-field.md)

## Example

From `src/pages/gallery.rs`, line 221:

```rust
widgets::card(ui, look, |ui| {
    // it grows with its text up to five lines or so, then scrolls
    let length = state.about.chars().count();
    let count = tr_with("{count} of {max} characters", &[("count", &length), ("max", &ABOUT_MAX)]);
    let too_long = tr_with("At most {max} characters: {count} now.", &[("count", &length), ("max", &ABOUT_MAX)]);
    let error = (length > ABOUT_MAX).then_some(too_long.as_str());
    widgets::field(ui, look, tr("About you"), Some(&count), error, |ui| {
        egui::ScrollArea::vertical()
            .id_salt("about you")
            .max_height(110.0)
            .show(ui, |ui| {
                let editor = egui::TextEdit::multiline(&mut state.about)
                    .hint_text(tr("A few lines about yourself"))
                    .desired_rows(2)
                    .desired_width(f32::INFINITY);
                ui.add(editor)
            })
            .inner
    });
});
```
