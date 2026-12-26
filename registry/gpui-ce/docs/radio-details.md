# Radio group with details

One choice among a few, each on a line of its own with what it does under it; the keys are those of the radio group (`radio_details`).

## Installing

```bash
npx create-bodyshell add radio-details                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/radio-details.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/radio_details.rs`
- the components it uses: [radio-group](radio-group.md)
- `mod radio_details;` in `src/controls.rs`
- `pub use radio_details::radio_details;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 202:

```rust
let choices = REPLACED.map(|(label, detail)| (tr(label), tr(detail)));
let details = controls::panel(p)
    .child(div().text_sm().font_weight(FontWeight::MEDIUM).child(tr("When the name of a file is taken")))
    .child(controls::radio_details("demo-replaced", p, tr("When the name of a file is taken"), &choices, replaced, pick(cx, |this, i: usize| this.demo.replaced = i)));
```
