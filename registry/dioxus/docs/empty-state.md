# Empty state

What a page shows when it has nothing yet: an icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/empty-state.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/empty_state.css`
- `src/components/empty_state.rs`
- `mod empty_state;` in `src/components/mod.rs`
- `pub use empty_state::EmptyState;` in `src/components/mod.rs`
- `include_str!("empty_state.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 667:

```rust
#[component]
fn EmptyDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Inbox,
            title: tr("Empty state"),
            description: tr("What a page shows when it has nothing yet"),
            below: rsx! {
                EmptyState { icon: IconName::Inbox, title: tr("No messages yet"), text: tr("The messages you receive will show here."),
                    Button { label: tr("Write a message"), kind: ButtonKind::Accent, onclick: move |_| {} }
                }
            },
        }
    }
}
```
