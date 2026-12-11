# Text field

One line of text: egui's TextEdit::singleline inside widgets::field, which puts the label over it (a click on the label focuses the field), a placeholder, a hint or an error message under it (read as its description, the error marking it invalid), and a disabled state.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/text-field.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/field.rs`
- `mod field;` in `src/widgets.rs`
- `pub use field::field;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 196:

```rust
widgets::card(ui, look, |ui| {
    let error = state.name.chars().any(|c| c.is_ascii_digit()).then(|| tr("A first name has no digits."));
    let hint = tr("As it will show on your profile.");
    widgets::field(ui, look, tr("Your first name"), Some(hint), error, |ui| {
        ui.add(egui::TextEdit::singleline(&mut state.name).hint_text("Ada"))
    });
    let name = state.name.trim();
    let greeting = if name.is_empty() {
        tr("Type a first name to see the text follow what you type").to_string()
    } else {
        tr_with("Hello, {name}!", &[("name", &name)])
    };
    ui.label(RichText::new(greeting).color(look.p.text_muted));
    ui.add_space(4.0);
    // a field that cannot be changed (a `&str` is a text egui shows but does not edit)
    ui.add_enabled_ui(false, |ui| {
        let mut account = "BS-2041";
        let hint = tr("Given with the account; it does not change.");
        widgets::field(ui, look, tr("Account number"), Some(hint), None, |ui| {
            ui.add(egui::TextEdit::singleline(&mut account))
        });
    });
});
```
