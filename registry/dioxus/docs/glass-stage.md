# Glass stage

A stage for liquid glass: its children are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them in WebGL2, which the glass bends, magnifies and frosts; GlassConfig gives the stages inside it their lens, pull and label tempo; without WebGL2 every component falls back on CSS.

## Installing

```bash
npx create-bodyshell add glass-stage                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-stage.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/api.js`
- `src/components/glass/js/lens.js`
- `src/components/glass/js/motion.js`
- `src/components/glass/js/popup.js`
- `src/components/glass/js/press.js`
- `src/components/glass/js/snapshot.js`
- `src/components/glass/js/stage.js`
- `src/components/glass/js/sweep.js`
- `src/components/glass/mod.rs`
- `src/components/glass/stage.rs`
- `src/styles/glass.css`
- `pub mod glass;` in `src/components/mod.rs`
- `glass::STYLE,` in `src/components/mod.rs`
- `glass::HEAD,` in `src/components/mod.rs`

## Example

From `src/pages/glass.rs`, line 298:

```rust
#[component]
fn ButtonDemo(moving: bool, home: u32) -> Element {
    let mut count = use_signal(|| 0u32);
    let mut done = use_signal(|| [false, false]);
    let mut timers = use_signal(|| [None::<Task>, None::<Task>]);
    let mut answer = move |which: usize| {
        count += 1;
        done.write()[which] = true;
        if let Some(task) = timers.write()[which].take() {
            task.cancel();
        }
        let task = spawn(async move {
            tokio::time::sleep(Duration::from_millis(1600)).await;
            done.write()[which] = false;
        });
        timers.write()[which] = Some(task);
    };
    let [wide, round] = done();
    let pressed = count();
    let times = if pressed == 1 { tr_with("Pressed {count} time", &[("count", &pressed)]) } else { tr_with("Pressed {count} times", &[("count", &pressed)]) };
    rsx! {
        Demo {
            caption: format!(
                "{} {times}",
                tr("Hold a button and drag: it follows a little and swings back. Pull the round one towards the wide one and they melt."),
            ),
            GlassStage { class: "glass-demo__stage glass-demo__stage--320",
                Backdrop {
                    Shape { tone: "accent", style: "top: 12%; left: 8%; width: 112px; height: 112px; border-radius: 50%" }
                    Shape { tone: "success", style: "top: 52%; left: 30%; width: 160px; height: 96px; rotate: -12deg; border-radius: 16px" }
                    Shape { tone: "warning", style: "top: 14%; right: 10%; width: 128px; height: 128px; border-radius: 24px" }
                    Shape { tone: "danger", style: "right: 22%; bottom: 10%; width: 80px; height: 80px; border-radius: 50%" }
                    Shape { tone: "fg", style: "bottom: 8%; left: 6%; width: 96px; height: 40px; border-radius: 6px" }
                }
                PairMover { moving, home,
                    GlassButton { class: "glass-demo__wide", onclick: move |_| answer(0),
                        GlassSwap { text: if wide { tr("Pressed") } else { tr("Press me") } }
                    }
                    GlassButton {
                        class: "glass-demo__round",
                        label: if round { tr("Added") } else { tr("Add") },
                        onclick: move |_| answer(1),
                        GlassSwap { swap_key: if round { "check" } else { "plus" },
                            Icon { name: if round { IconName::Check } else { IconName::Plus }, size: 24 }
                        }
                    }
                }
            }
        }
    }
}
```
