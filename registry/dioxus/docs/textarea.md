# Text area

A <textarea> under its label that grows with its text from `rows` to `max_rows` lines, then scrolls, with the same placeholder, hint, error and disabled state as the text field.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/textarea.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/textarea.css`
- `src/components/textarea.rs`
- `mod textarea;` in `src/components/mod.rs`
- `pub use textarea::TextArea;` in `src/components/mod.rs`
- `include_str!("textarea.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 133:

```rust
#[component]
fn TextAreaDemo() -> Element {
    const LIMIT: usize = 200;
    let mut message = use_signal(String::new);
    let length = message().chars().count();
    let too_long = length > LIMIT;
    rsx! {
        SettingCard {
            icon: IconName::FileText,
            title: tr("Text area"),
            description: tr("It grows with its text up to eight lines, then scrolls"),
            below: rsx! {
                div { class: "gallery-grid",
                    TextArea {
                        label: tr("Message"),
                        value: message(),
                        placeholder: tr("Write a few lines…"),
                        hint: if too_long {
                            tr_with("At most {limit} characters", &[("limit", &LIMIT)])
                        } else {
                            tr_with("{count} characters", &[("count", &length)])
                        },
                        invalid: too_long,
                        oninput: move |text| message.set(text),
                    }
                    TextArea {
                        label: tr("Unavailable"),
                        value: tr("Read only"),
                        rows: 2,
                        disabled: true,
                        oninput: move |_| {},
                    }
                }
            },
        }
    }
}
```
