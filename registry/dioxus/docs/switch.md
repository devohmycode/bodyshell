# Switch

A native checkbox with the switch role, read as on or off: Space or a click on its label turns it at once; disabled.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/switch.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/switch.css`
- `src/components/switch.rs`
- `mod switch;` in `src/components/mod.rs`
- `pub use switch::Switch;` in `src/components/mod.rs`
- `include_str!("switch.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 208:

```rust
#[component]
fn SwitchDemo() -> Element {
    let mut sync = use_signal(|| true);
    rsx! {
        SettingCard {
            icon: IconName::Layers,
            title: tr("Switch"),
            description: if sync() { tr("Synchronisation is on") } else { tr("Synchronisation is off") },
            Switch { label: tr("Synchronise"), checked: sync(), onchange: move |v| sync.set(v) }
            Switch { label: tr("Unavailable"), checked: false, disabled: true, onchange: move |_| {} }
        }
    }
}
```
