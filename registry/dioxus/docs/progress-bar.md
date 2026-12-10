# Progress bar

A progressbar with its label and value ("40 %"), or a running stripe while the total is unknown; under reduced motion the stripe stands still.

## Installing

```bash
npx create-bodyshell add progress-bar                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/progress-bar.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/progress_bar.css`
- `src/components/progress_bar.rs`
- 1 text in `locales/fr.toml`
- `mod progress_bar;` in `src/components/mod.rs`
- `pub use progress_bar::ProgressBar;` in `src/components/mod.rs`
- `include_str!("progress_bar.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 541:

```rust
#[component]
fn ProgressDemo() -> Element {
    let mut copied = use_signal(|| 40u32);
    rsx! {
        SettingCard {
            icon: IconName::Layers,
            title: tr("Progress bar"),
            description: tr("Its value, or a running stripe while the total is unknown"),
            below: rsx! {
                div { class: "gallery-grid",
                    ProgressBar { label: tr("Copying the files"), value: Some(copied()) }
                    ProgressBar { label: tr("Looking for updates"), value: None }
                }
                div { class: "gallery-row",
                    Button { label: tr("Less"), kind: ButtonKind::Subtle, onclick: move |_| copied.set(copied().saturating_sub(10)) }
                    Button { label: tr("More"), kind: ButtonKind::Subtle, onclick: move |_| copied.set((copied() + 10).min(100)) }
                }
            },
        }
    }
}
```
