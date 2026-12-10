# Glass dialog

A dialog of liquid glass: a glass button opens a pane of frosted glass over the stage; it closes with Escape or a press outside.

## Installing

```bash
npx create-bodyshell add glass-dialog                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-dialog.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/dialog.rs`
- `src/components/glass/js/dialog.js`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- `mod dialog;` in `src/components/glass/mod.rs`
- `pub use dialog::GlassDialog;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/dialog.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 732:

```rust
#[component]
fn DialogDemo() -> Element {
    let mut open = use_signal(|| false);
    let mut name = use_signal(|| None::<String>);
    // The field's text: the board's name again each time the dialog opens.
    let mut draft = use_signal(String::new);
    let shown = name().unwrap_or_else(|| tr("Spring launch").to_string());
    let opening = shown.clone();
    rsx! {
        Demo {
            caption: tr("A pane of glass rises over the stage, a little past its size, then settles; the stage dims behind it. Escape, Cancel or a press outside closes it."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "success", style: "top: 32px; left: 14%; width: 128px; height: 80px; rotate: -6deg; border-radius: 16px" }
                    Shape { tone: "warning", style: "right: 12%; bottom: 24px; width: 80px; height: 80px; border-radius: 50%" }
                }
                GlassDialog {
                    open: open(),
                    onchange: move |next: bool| {
                        if next {
                            draft.set(opening.clone());
                        }
                        open.set(next);
                    },
                    trigger: rsx! {
                        Icon { name: IconName::Pencil, size: 16 }
                        GlassSwap { text: shown }
                    },
                    title: tr("Rename board"),
                    description: tr("Everyone on the team will see the new name."),
                    form {
                        class: "glass-demo__rename",
                        onsubmit: move |e| {
                            e.prevent_default();
                            let value = draft().trim().to_string();
                            if !value.is_empty() {
                                name.set(Some(value));
                                open.set(false);
                            }
                        },
                        input {
                            class: "glass-demo__name",
                            name: "name",
                            aria_label: tr("Board name"),
                            required: true,
                            value: "{draft}",
                            oninput: move |e| draft.set(e.value()),
                        }
                        div { class: "glass-demo__choices",
                            button { r#type: "button", class: "glass-demo__choice", "data-glass-close": "", onclick: move |_| open.set(false),
                                {tr("Cancel")}
                            }
                            button { r#type: "submit", class: "glass-demo__choice glass-demo__choice--main", "data-glass-close": "", {tr("Save")} }
                        }
                    }
                }
            }
        }
    }
}
```
