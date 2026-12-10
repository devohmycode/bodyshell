# Spinner

A turning ring with its label, shown or only read aloud (role status); the caller removes it when the task ends; it turns slower where the system asks for less motion.

## Installing

```bash
npx create-bodyshell add spinner                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/spinner.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/spinner.css`
- `src/components/spinner.rs`
- `mod spinner;` in `src/components/mod.rs`
- `pub use spinner::Spinner;` in `src/components/mod.rs`
- `include_str!("spinner.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 565:

```rust
#[component]
fn SpinnerDemo() -> Element {
    let mut running = use_signal(|| false);
    let mut done = use_signal(|| false);
    let start = move |_: MouseEvent| {
        running.set(true);
        done.set(false);
        spawn(async move {
            tokio::time::sleep(Duration::from_secs(3)).await;
            running.set(false);
            done.set(true);
        });
    };
    rsx! {
        SettingCard {
            icon: IconName::Reset,
            title: tr("Spinner"),
            description: tr("It turns while a task runs and stops when it ends"),
            if running() {
                Spinner { label: tr("Loading…"), show_label: true }
            } else if done() {
                span { class: "gallery-output", {tr("The task is done")} }
            }
            Button { label: tr("Start a task"), disabled: running(), onclick: start }
        }
    }
}
```
