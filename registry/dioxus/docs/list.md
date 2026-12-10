# List

A listbox to choose one item: the arrows, Home, End and the first letters move the choice, Enter or a double click opens the item; the chosen one is shown in the accent colour and announced through aria-activedescendant.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/list.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/list.css`
- `src/components/list.rs`
- `mod list;` in `src/components/mod.rs`
- `pub use list::ListBox;` in `src/components/mod.rs`
- `include_str!("list.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 330:

```rust
#[component]
fn Lists() -> Element {
    let mut selected = use_signal(|| 0usize);
    let items: Vec<String> = [tr("Inbox"), tr("Drafts"), tr("Sent items"), tr("Archives"), tr("Bin")].iter().map(|s| s.to_string()).collect();
    let chosen = items.get(selected()).cloned().unwrap_or_default();
    let names = items.clone();
    rsx! {
        SettingCard {
            icon: IconName::Folder,
            title: tr("A list to choose from"),
            description: tr("The arrows and the first letters choose; Enter or a double click opens"),
            below: rsx! {
                ListBox {
                    id: "gallery-list",
                    label: tr("Folders"),
                    items,
                    selected: selected(),
                    onselect: move |i| selected.set(i),
                    onopen: move |i: usize| notify(ToastKind::Info, tr_with("Opened: {item}", &[("item", &names[i])])),
                }
                p { class: "gallery-output", {tr_with("Chosen: {item}", &[("item", &chosen)])} }
            },
        }
    }
}
```
