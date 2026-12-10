# Glass sweep

A glass button that turns its stage behind a wave of colour (use_glass_sweep).

## Installing

```bash
npx create-bodyshell add glass-sweep                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-sweep.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/sweeper.js`
- `src/components/glass/sweep.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod sweep;` in `src/components/glass/mod.rs`
- `// (the handles' types: for a component that takes one in its props; the Glass page only makes them)` in `src/components/glass/mod.rs`
- `#[allow(unused_imports)] pub use sweep::GlassSweepHandle;` in `src/components/glass/mod.rs`
- `pub use sweep::{GlassSweep, GlassSweepFrom, use_glass_sweep};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/sweeper.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 1176:

```rust
#[component]
fn SweepDemo() -> Element {
    let sweep = use_glass_sweep();
    let mut payment = use_signal(|| Payment::Due);
    let mut settled = use_signal(|| false);
    let word = match payment() {
        Payment::Due => tr("Pay now"),
        Payment::Paying => tr("Paying"),
        Payment::Paid => tr("Paid"),
    };
    rsx! {
        Demo {
            caption: tr("While the payment runs the stage leans in towards the button; when it is done a ring of colour opens from under it, the new page behind it. The payment is simulated. The wave follows Distortion Waves by Jakub Antalik (MIT)."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--300 glass-demo__stage--bottom glass-demo__stage--sweep",
                Backdrop {}
                div { class: "glass-demo__receipt",
                    if payment() == Payment::Paid {
                        p { class: "glass-demo__price glass-demo__price--paid", {tr("Paid")} }
                    } else {
                        p { class: "glass-demo__price", {tr("$48.00")} }
                        p { class: "glass-demo__order", {tr("Two tickets, Friday at 20:00")} }
                    }
                }
                if payment() == Payment::Paid && settled() {
                    button {
                        r#type: "button",
                        class: "glass-demo__back",
                        "data-glass-skip": "",
                        onclick: move |_| {
                            settled.set(false);
                            sweep.turn(GlassSweepFrom::Top, Duration::from_millis(300));
                        },
                        {tr("Back to the order")}
                    }
                }
                GlassSweep {
                    handle: sweep,
                    colors: SUCCESS.map(String::from),
                    disabled: payment() == Payment::Paid,
                    onaction: move |done| {
                        payment.set(Payment::Paying);
                        simulate(done);
                    },
                    onturn: move |from| payment.set(if from == GlassSweepFrom::Center { Payment::Paid } else { Payment::Due }),
                    onsettled: move |_| settled.set(true),
                    GlassSwap { text: word }
                }
            }
        }
    }
}
```
