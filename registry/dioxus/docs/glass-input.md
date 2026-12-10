# Glass input

A text field of liquid glass: as you type, its clear button pinches off its end as a droplet; clear it and the droplet melts back; what is wrong shows under it.

## Installing

```bash
npx create-bodyshell add glass-input                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-input.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/input.rs`
- `src/components/glass/js/input.js`
- the components it uses: [glass-stage](glass-stage.md)
- `mod input;` in `src/components/glass/mod.rs`
- `pub use input::GlassInput;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/input.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 683:

```rust
#[component]
fn InputDemo() -> Element {
    let mut email = use_signal(String::new);
    let mut done = use_signal(|| false);
    rsx! {
        Demo {
            caption: tr("Type and the clear button pinches off as a droplet; clear it and it melts back. Subscribe with a wrong address and the field shakes while a message rises under it."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "accent", style: "top: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%" }
                    Shape { tone: "danger", style: "right: 10%; bottom: 32px; width: 112px; height: 48px; border-radius: 9999px" }
                }
                // (the web view checks the address before the submit: a wrong one makes the field shake and say why)
                form {
                    class: "glass-demo__subscribe",
                    onsubmit: move |e| {
                        e.prevent_default();
                        done.set(true);
                    },
                    GlassInput {
                        class: "glass-demo__grow",
                        name: "email",
                        kind: "email",
                        required: true,
                        autocomplete: "email",
                        label: tr("Email"),
                        placeholder: tr("you@example.com"),
                        clear_label: tr("Clear email"),
                        icon: IconName::Mail,
                        value: email(),
                        invalid_message: tr("Enter a valid email address."),
                        missing_message: tr("Enter your email address."),
                        oninput: move |text| {
                            email.set(text);
                            done.set(false);
                        },
                    }
                    GlassButton { submit: true, cover: 0.6, class: "glass-demo__submit",
                        GlassSwap { text: if done() { tr("Subscribed") } else { tr("Subscribe") } }
                    }
                }
            }
        }
    }
}
```
