# Glass search

A search field of liquid glass that finds in the layers it is given: its layers bud off as droplets and the results open under it.

## Installing

```bash
npx create-bodyshell add glass-search                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-search.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/search.js`
- `src/components/glass/search.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod search;` in `src/components/glass/mod.rs`
- `pub use search::{GlassSearch, GlassSearchItem, GlassSearchLayer};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/search.js"), "}\n",` in `src/components/glass/mod.rs`
- `Search,` in `src/components/icons.rs`
- `IconName::Search => rsx! { path { d: "m21 21-4.34-4.34" } circle { cx: "11", cy: "11", r: "8" } },` in `src/components/icons.rs`

## Example

From `src/pages/glass.rs`, line 980:

```rust
#[component]
fn SearchDemo() -> Element {
    let mut opened = use_signal(|| None::<String>);
    let placeholder = match opened() {
        Some(name) => tr_with("Opened {name}. Search again", &[("name", &name)]),
        None => tr("Search").to_string(),
    };
    rsx! {
        Demo {
            caption: tr("Hover or focus the empty field for two seconds and its layers bud off its end as droplets; type and they melt back while the field grows down into its results."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330 glass-demo__stage--top",
                Backdrop {
                    Shape { tone: "accent", style: "bottom: 40px; left: 16%; width: 80px; height: 80px; border-radius: 50%" }
                    Shape { tone: "success", style: "right: 12%; bottom: 24px; width: 144px; height: 96px; rotate: 6deg; border-radius: 24px" }
                }
                GlassSearch {
                    layers: search_layers(),
                    label: tr("Search"),
                    placeholder,
                    results_label: tr("Results"),
                    empty_text: tr("No results"),
                    onrun: move |(item, _): (GlassSearchItem, String)| opened.set(Some(item.label)),
                }
            }
        }
    }
}
```
