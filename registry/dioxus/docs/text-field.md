# Text field

An <input> under its label (a click on the label focuses it), with a placeholder, a hint under the field, what is wrong in the danger colour when invalid, and a disabled state; Enter can keep its text.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/text-field.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/text_field.rs`
- `mod text_field;` in `src/components/mod.rs`
- `pub use text_field::TextField;` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 86:

```rust
#[component]
fn Fields() -> Element {
    let mut name = use_signal(String::new);
    let mut email = use_signal(String::new);
    let mut sent = use_signal(String::new);
    let email_now = email();
    let email_invalid = !email_now.is_empty() && !email_now.contains('@');
    rsx! {
        SettingCard {
            icon: IconName::FileText,
            title: tr("Text fields"),
            description: tr("A label, a hint under the field, and what is wrong in red"),
            below: rsx! {
                div { class: "gallery-grid",
                    TextField {
                        label: tr("Name"),
                        value: name(),
                        placeholder: tr("Ada Lovelace"),
                        hint: tr("Enter keeps it"),
                        oninput: move |text| name.set(text),
                        onenter: move |text| sent.set(text),
                    }
                    TextField {
                        label: tr("Email"),
                        value: email_now,
                        placeholder: "ada@example.com",
                        hint: if email_invalid { tr("An email address holds an @") } else { tr("Checked as you type") },
                        invalid: email_invalid,
                        oninput: move |text| email.set(text),
                    }
                    TextField {
                        label: tr("Unavailable"),
                        value: tr("Read only"),
                        disabled: true,
                        oninput: move |_| {},
                    }
                }
                if !sent().is_empty() {
                    p { class: "gallery-output", {tr_with("Kept: {text}", &[("text", &sent())])} }
                }
            },
        }
    }
}
```
