# Slider

A native range input with a step, its value shown beside it and given as aria-valuetext; the arrows, Page Up, Page Down, Home and End move it.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/slider.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/slider.css`
- `src/components/slider.rs`
- `mod slider;` in `src/components/mod.rs`
- `pub use slider::Slider;` in `src/components/mod.rs`
- `include_str!("slider.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 290:

```rust
#[component]
fn SliderDemo() -> Element {
    let mut volume = use_signal(|| 60u32);
    rsx! {
        SettingCard {
            icon: IconName::Droplet,
            title: tr("Slider"),
            description: tr("The arrows, Page Up, Page Down, Home and End move it"),
            Slider { label: tr("Volume"), value: volume(), step: 5, suffix: " %", oninput: move |v| volume.set(v) }
        }
    }
}
```
