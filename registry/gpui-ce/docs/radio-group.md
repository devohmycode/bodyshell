# Radio group

One choice among a few: one Tab stop for the group, the arrows move the choice (`radio_group`).

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/radio-group.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/radio_group.rs`
- `mod radio_group;` in `src/controls.rs`
- `pub use radio_group::radio_group;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 152:

```rust
let radios = controls::card(
    p,
    L::MousePointerClick,
    tr("Radio buttons"),
    Some(tr("One choice among a few: one Tab stop, the arrows choose")),
    controls::radio_group("demo-radio", p, &RADIO_LABELS.map(tr), radio, pick(cx, |this, i: usize| this.demo.radio = i)),
);
```
