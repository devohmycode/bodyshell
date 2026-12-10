//! The Glass page (gallery and glass modules): the liquid glass components, each on its own stage over a backdrop of
//! shapes, after the settings every stage of the page follows (the lens, what a held glass does, the tempo of label
//! changes). Handy while building; it goes with the gallery.
//!
//! Each example sits between two marker comments that name the components it shows: create-bodyshell reads them as
//! those components' examples.

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use dioxus::core::Task;
use dioxus::prelude::*;

use crate::components::glass::{
    GlassAccordion, GlassAccordionItem, GlassAccordionTile, GlassAccordionTiles, GlassActionButton, GlassBadge, GlassButton, GlassButtonGroup,
    GlassButtonGroupBody, GlassButtonGroupItem, GlassCard, GlassCheckbox, GlassConfig, GlassDialog, GlassDone, GlassDropdownMenu, GlassInput,
    GlassMaterial, GlassMenu, GlassMenuItem, GlassPopover, GlassSearch, GlassSearchItem, GlassSearchLayer, GlassSelect, GlassSelectOption,
    GlassSlideToConfirm, GlassSlider, GlassStage, GlassSwap, GlassSweep, GlassSweepFrom, GlassSwitch, GlassTabs, GlassTabsOption, GlassToast,
    GlassToaster, LensPreset, LensSettings, SwapTempo, use_glass_sweep, use_glass_toasts,
};
use crate::components::{Button, Choice, Icon, IconName, PageHeader, Section, SettingCard, Slider};
use crate::i18n::{Lang, lang, tr, tr_key, tr_with};

/// A simulated action: it takes a moment, then succeeds.
fn simulate(done: GlassDone) {
    spawn(async move {
        tokio::time::sleep(Duration::from_millis(1400)).await;
        done.succeed();
    });
}

/// A number as the language writes it (a decimal comma in French).
fn decimal(text: String) -> String {
    if lang() == Lang::Fr { text.replace('.', ",") } else { text }
}

/// What a held glass does: follow the pointer a little (the kit's pull), or carry the pair of buttons.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Drag {
    Pull,
    Move,
}

/// The look of every stage of the page: a preset, or settings of its own (no preset).
#[derive(Clone, Copy, PartialEq, Debug)]
struct Look {
    preset: Option<LensPreset>,
    lens: LensSettings,
}

#[component]
pub fn Glass() -> Element {
    let mut look = use_signal(|| Look { preset: Some(LensPreset::Clear), lens: LensPreset::Clear.settings() });
    let mut drag = use_signal(|| Drag::Pull);
    let mut home = use_signal(|| 0u32);
    let mut tempo = use_signal(SwapTempo::default);
    rsx! {
        div { class: "page",
            PageHeader {
                title: tr("Glass"),
                subtitle: tr("Each component draws its glass on the stage around it, over a picture of what the stage shows."),
            }
            Section { title: tr("Settings") }
            SettingsPanel {
                look: look(),
                drag: drag(),
                tempo: tempo(),
                onlook: move |next| look.set(next),
                ondrag: move |next| drag.set(next),
                onhome: move |_| home += 1,
                ontempo: move |next| tempo.set(next),
            }
            GlassConfig { lens: look().lens, pull: drag() == Drag::Pull, tempo: tempo(),
                Section { title: tr("Button") }
                ButtonDemo { moving: drag() == Drag::Move, home: home() }
                Section { title: tr("Action button") }
                ActionDemo {}
                Section { title: tr("Button group") }
                GroupDemo {}
                Section { title: tr("Slide to confirm") }
                SlideDemo {}
                Section { title: tr("Tabs") }
                TabsDemo {}
                Section { title: tr("Switch") }
                SwitchDemo {}
                Section { title: tr("Checkbox") }
                CheckboxDemo {}
                Section { title: tr("Slider") }
                SliderDemo {}
                Section { title: tr("Card") }
                CardDemo {}
                Section { title: tr("Badge") }
                BadgeDemo {}
                Section { title: tr("Input") }
                InputDemo {}
                Section { title: tr("Dialog") }
                DialogDemo {}
                Section { title: tr("Select") }
                SelectDemo {}
                Section { title: tr("Dropdown menu") }
                DropdownDemo {}
                Section { title: tr("Popover") }
                PopoverDemo {}
                Section { title: tr("Menu") }
                MenuDemo {}
                Section { title: tr("Search") }
                SearchDemo {}
                Section { title: tr("Accordion") }
                AccordionDemo {}
                Section { title: tr("Accordion tiles") }
                TilesDemo {}
                Section { title: tr("Toast") }
                ToastDemo {}
                Section { title: tr("Sweep") }
                SweepDemo {}
            }
        }
    }
}

/// A lens setting the panel offers.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum LensKey {
    Bend,
    Mag,
    Disp,
    Frost,
    Tint,
    Bevel,
}

/// The lens settings of the panel: each with its name, bounds and step (the template's slider counts in steps).
const LENS_SLIDERS: [(LensKey, &str, f64, f64, f64); 6] = [
    (LensKey::Bend, tr_key("Bend at the rim"), 0.0, 48.0, 1.0),
    (LensKey::Mag, tr_key("Magnify the middle"), 0.0, 0.6, 0.01),
    (LensKey::Disp, tr_key("Colour split"), 0.0, 1.0, 0.01),
    (LensKey::Frost, tr_key("Frost"), 0.0, 14.0, 0.5),
    (LensKey::Tint, tr_key("Tint"), 0.0, 0.8, 0.01),
    (LensKey::Bevel, tr_key("Bevel width"), 4.0, 34.0, 1.0),
];

impl LensKey {
    fn of(self, lens: &LensSettings) -> f64 {
        match self {
            LensKey::Bend => lens.bend,
            LensKey::Mag => lens.mag,
            LensKey::Disp => lens.disp,
            LensKey::Frost => lens.frost,
            LensKey::Tint => lens.tint,
            LensKey::Bevel => lens.bevel,
        }
    }

    fn with(self, lens: LensSettings, value: f64) -> LensSettings {
        let mut next = lens;
        match self {
            LensKey::Bend => next.bend = value,
            LensKey::Mag => next.mag = value,
            LensKey::Disp => next.disp = value,
            LensKey::Frost => next.frost = value,
            LensKey::Tint => next.tint = value,
            LensKey::Bevel => next.bevel = value,
        }
        next
    }

    /// The value as the panel shows it: 1.18×, 45%, off, 22 px.
    fn shown(self, value: f64) -> String {
        match self {
            LensKey::Mag => tr_with("{value}×", &[("value", &decimal(format!("{:.2}", 1.0 + value)))]),
            LensKey::Disp | LensKey::Tint => tr_with("{value}%", &[("value", &(value * 100.0).round())]),
            LensKey::Frost if value == 0.0 => tr("off").to_string(),
            _ => tr_with("{value} px", &[("value", &decimal(format!("{value}")))]),
        }
    }
}

/// The settings of every stage of the page: the lens, what a held glass does, the tempo of labels.
#[component]
fn SettingsPanel(
    look: Look,
    drag: Drag,
    tempo: SwapTempo,
    onlook: EventHandler<Look>,
    ondrag: EventHandler<Drag>,
    onhome: EventHandler<()>,
    ontempo: EventHandler<SwapTempo>,
) -> Element {
    let presets: Vec<(String, String)> = [(LensPreset::Clear, tr("Clear")), (LensPreset::Frosted, tr("Frosted")), (LensPreset::Thick, tr("Thick"))]
        .into_iter()
        .map(|(preset, label)| (preset.key().to_string(), label.to_string()))
        .collect();
    rsx! {
        SettingCard {
            icon: IconName::Contrast,
            title: tr("Lens"),
            below: rsx! {
                div { class: "glass-settings",
                    for (key , name , min , max , by) in LENS_SLIDERS {
                        div { key: "{name}", class: "glass-settings__item",
                            span { class: "glass-settings__name", {tr(name)} }
                            Slider {
                                label: tr(name),
                                value: ((key.of(&look.lens) - min) / by).round() as u32,
                                min: 0,
                                max: ((max - min) / by).round() as u32,
                                text: key.shown(key.of(&look.lens)),
                                oninput: move |steps: u32| {
                                    let value = ((min + steps as f64 * by) * 100.0).round() / 100.0;
                                    onlook.call(Look { preset: None, lens: key.with(look.lens, value) });
                                },
                            }
                        }
                    }
                }
            },
            Choice {
                name: "glass-lens",
                label: tr("Lens"),
                options: presets,
                selected: look.preset.map(|p| p.key()).unwrap_or_default(),
                onchange: move |key: String| {
                    if let Some(preset) = LensPreset::ALL.into_iter().find(|p| p.key() == key) {
                        onlook.call(Look { preset: Some(preset), lens: preset.settings() });
                    }
                },
            }
        }
        SettingCard {
            icon: IconName::Layers,
            title: tr("Hold and drag"),
            Choice {
                name: "glass-drag",
                label: tr("Hold and drag"),
                options: vec![("pull".to_string(), tr("Pull, as the kit does").to_string()), ("move".to_string(), tr("Move the pair").to_string())],
                selected: if drag == Drag::Move { "move" } else { "pull" },
                onchange: move |value: String| ondrag.call(if value == "move" { Drag::Move } else { Drag::Pull }),
            }
            Button { label: tr("Put the buttons back"), onclick: move |_| onhome.call(()) }
        }
        SettingCard {
            icon: IconName::FileText,
            title: tr("Label speed"),
            description: tr("Press a button and its label changes, then changes back. Quick plays it in 250 ms instead of about 400."),
            Choice {
                name: "glass-tempo",
                label: tr("Label speed"),
                options: vec![("default".to_string(), tr("Default").to_string()), ("quick".to_string(), tr("Quick").to_string())],
                selected: if tempo == SwapTempo::Quick { "quick" } else { "default" },
                onchange: move |value: String| ontempo.call(if value == "quick" { SwapTempo::Quick } else { SwapTempo::Default }),
            }
        }
    }
}

/// What the glass lies over: a faint grid on the window's deep background, and the shapes given.
#[component]
fn Backdrop(children: Element) -> Element {
    rsx! {
        div { class: "glass-demo__backdrop", "aria-hidden": "true", {children} }
    }
}

/// A shape of the backdrop, in a colour of the theme (`accent`, `success`, `warning`, `danger`, `muted` or `fg`),
/// placed and sized by `style`.
#[component]
fn Shape(tone: &'static str, #[props(into)] style: String) -> Element {
    rsx! {
        div { class: "glass-shape glass-shape--{tone}", style: "{style}" }
    }
}

/// A demo: its stage, then what it shows.
#[component]
fn Demo(#[props(into)] caption: String, children: Element) -> Element {
    rsx! {
        div { class: "glass-demo",
            {children}
            p { class: "glass-demo__caption", "{caption}" }
        }
    }
}

/// Carries the pair of buttons over its stage, on a spring, as the kit's demo does: dragged when "Move the pair" is
/// on, or sent by the arrow keys (Shift for longer steps). `home` counts the presses of "Put the buttons back". Its
/// part is `glass_pair.js`.
#[component]
fn PairMover(moving: bool, home: u32, children: Element) -> Element {
    let id = crate::components::use_id("glass-pair");
    let options = crate::components::glass::Options::new().flag("move", moving).num("home", home).build();
    let mounted = crate::components::glass::use_part("pair", &id, options);
    rsx! {
        div { id: "{id}", class: "glass-demo__pair", "data-glass-skip": "", onmounted: mounted, {children} }
    }
}

/// The two glass buttons: the wide one's label and the round one's icon change when pressed, then come back.
// @bodyshell-example glass-stage glass-button glass-swap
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
// @bodyshell-example-end

// @bodyshell-example glass-action-button
#[component]
fn ActionDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("Its arrow floats apart as a droplet. Hold it and the droplet melts in; press it and the action runs, then the droplet splits off again."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "success", style: "top: 10%; right: 8%; width: 96px; height: 96px; border-radius: 50%" }
                    div { class: "glass-demo__stripes" }
                }
                GlassActionButton { idle: tr("Deploy"), pending: tr("Deploying"), success: tr("Deployed"), onaction: simulate }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example glass-button-group
#[component]
fn GroupDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("One body of glass per group: point at it and the whole body swells; hover an icon and it opens into its word. Arrow keys move between the items."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    div { class: "glass-demo__columns",
                        div { class: "glass-shape--success" }
                        div { class: "glass-shape--bg" }
                        div { class: "glass-shape--accent" }
                        div { class: "glass-shape--fg" }
                        div { class: "glass-shape--danger" }
                        div { class: "glass-shape--muted" }
                    }
                }
                GlassButtonGroup { label: tr("Message"),
                    GlassButtonGroupBody { material: GlassMaterial::Inverse,
                        GlassButtonGroupItem { icon: IconName::ArrowLeft, label: tr("Back"), reveal: true }
                    }
                    GlassButtonGroupBody { material: GlassMaterial::Surface,
                        GlassButtonGroupItem { icon: IconName::Archive, label: tr("Archive"), reveal: true, keep: true }
                        GlassButtonGroupItem { icon: IconName::Flag, label: tr("Report"), reveal: true, keep: true }
                    }
                    GlassButtonGroupBody { material: GlassMaterial::Clear,
                        GlassButtonGroupItem { icon: IconName::Clock, label: tr("Snooze"), reveal: true }
                    }
                    GlassButtonGroupBody {
                        GlassButtonGroupItem { icon: IconName::Ellipsis, label: tr("More") }
                    }
                }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example glass-slide-to-confirm
#[component]
fn SlideDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("Drag the thumb to the end, flick it past half way, or focus it and hold Space. Let go early and it springs back. The action is simulated."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "accent", style: "top: 9%; right: 9%; width: 56px; height: 56px; border-radius: 50%" }
                }
                GlassSlideToConfirm { label: tr("Slide to send"), pending: tr("Sending"), success: tr("Sent"), onconfirm: simulate }
            }
        }
    }
}
// @bodyshell-example-end

/// The ranges of the tabs, each with its figure and the line under it.
const RANGES: [(&str, &str, &str, &str); 4] = [
    ("day", tr_key("Day"), tr_key("8.4"), tr_key("Distance today")),
    ("week", tr_key("Week"), tr_key("52.1"), tr_key("Distance this week")),
    ("month", tr_key("Month"), tr_key("214"), tr_key("Distance this month")),
    ("year", tr_key("Year"), tr_key("2,480"), tr_key("Distance this year")),
];

/// The figure over the tabs changes letter by letter with the range chosen.
// @bodyshell-example glass-tabs
#[component]
fn TabsDemo() -> Element {
    let mut range = use_signal(|| "week".to_string());
    let chosen = RANGES.iter().find(|(value, ..)| *value == range()).copied().unwrap_or(RANGES[1]);
    let options: Vec<GlassTabsOption> = RANGES.iter().map(|(value, label, ..)| GlassTabsOption { value: value.to_string(), label: tr(label).to_string() }).collect();
    rsx! {
        Demo {
            caption: tr("The selection travels as a lens: it clears on the way and frosts back over where it lands. Drag it across, or use the arrow keys."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "muted", style: "top: 24px; left: 10%; width: 112px; height: 64px; border-radius: 9999px" }
                    Shape { tone: "accent", style: "right: 12%; bottom: 32px; width: 80px; height: 80px; rotate: 12deg; border-radius: 16px" }
                }
                div { class: "glass-demo__column",
                    div { class: "glass-demo__figure", "data-glass-skip": "",
                        p { class: "glass-demo__figure-line",
                            GlassSwap { class: "glass-demo__number", text: tr(chosen.2) }
                            span { class: "glass-demo__unit", {tr("km")} }
                        }
                        p { class: "glass-demo__distance", {tr(chosen.3)} }
                    }
                    GlassTabs { label: tr("Range"), options, value: range(), onchange: move |value| range.set(value) }
                }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example glass-switch
#[component]
fn SwitchDemo() -> Element {
    let mut notifications = use_signal(|| true);
    let mut wifi = use_signal(|| false);
    let mut low_power = use_signal(|| true);
    rsx! {
        Demo { caption: tr("The knob swells into a clear lens while it crosses the track. Tap it, drag it, or flick it."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--column",
                Backdrop {
                    Shape { tone: "warning", style: "bottom: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%" }
                }
                GlassSwitch {
                    class: "glass-demo__toggle",
                    label: tr("Notifications"),
                    description: tr("Banners and sounds"),
                    checked: notifications(),
                    onchange: move |on| notifications.set(on),
                }
                GlassSwitch {
                    class: "glass-demo__toggle",
                    label: tr("Wi-Fi"),
                    color: "hsl(var(--warning))",
                    checked: wifi(),
                    onchange: move |on| wifi.set(on),
                }
                GlassSwitch {
                    class: "glass-demo__toggle",
                    label: tr("Low power"),
                    color: "hsl(var(--danger))",
                    checked: low_power(),
                    onchange: move |on| low_power.set(on),
                }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example glass-checkbox
#[component]
fn CheckboxDemo() -> Element {
    let mut remember = use_signal(|| true);
    let mut circle = use_signal(|| false);
    let mut copy = use_signal(|| true);
    rsx! {
        Demo { caption: tr("Each box sits under a cap of clear glass that swells while pressed; the check draws itself in."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--column",
                Backdrop {
                    Shape { tone: "muted", style: "top: 24px; right: 14%; width: 96px; height: 48px; border-radius: 9999px" }
                }
                GlassCheckbox { class: "glass-demo__toggle", label: tr("Remember this device"), checked: remember(), onchange: move |on| remember.set(on) }
                GlassCheckbox {
                    class: "glass-demo__toggle",
                    label: tr("Circle"),
                    circle: true,
                    checked: circle(),
                    onchange: move |on| circle.set(on),
                }
                GlassCheckbox {
                    class: "glass-demo__toggle",
                    label: tr("Send me a copy"),
                    color: "hsl(var(--success))",
                    checked: copy(),
                    onchange: move |on| copy.set(on),
                }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example glass-slider
#[component]
fn SliderDemo() -> Element {
    let mut brightness = use_signal(|| 40.0);
    let mut volume = use_signal(|| 60.0);
    rsx! {
        Demo { caption: tr("A small pill at rest that opens into a wide lens while you hold it. Click the track to jump, or use the arrow keys."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--column",
                Backdrop {
                    Shape { tone: "danger", style: "top: 32px; left: 10%; width: 56px; height: 56px; rotate: 12deg; border-radius: 12px" }
                }
                GlassSlider {
                    label: tr("Brightness"),
                    value: brightness(),
                    start: IconName::Moon,
                    end: IconName::Sun,
                    onchange: move |value| brightness.set(value),
                }
                GlassSlider { label: tr("Volume"), value: volume(), color: "hsl(var(--success))", onchange: move |value| volume.set(value) }
            }
        }
    }
}
// @bodyshell-example-end

/// The days of the week, Monday first.
const WEEKDAYS: [&str; 7] = [
    tr_key("Monday"),
    tr_key("Tuesday"),
    tr_key("Wednesday"),
    tr_key("Thursday"),
    tr_key("Friday"),
    tr_key("Saturday"),
    tr_key("Sunday"),
];

/// The weekday (0 for Monday) and the day of the month of a day counted from 1 January 1970 (Howard Hinnant's
/// days-to-civil algorithm, in UTC).
fn civil(days: i64) -> (usize, u32) {
    // (1 January 1970 was a Thursday)
    let weekday = (days + 3).rem_euclid(7) as usize;
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    (weekday, (doy - (153 * mp + 2) / 5 + 1) as u32)
}

/// Today's weekday and day of the month.
fn today() -> (usize, u32) {
    civil(SystemTime::now().duration_since(UNIX_EPOCH).map(|d| (d.as_secs() / 86_400) as i64).unwrap_or(0))
}

/// The two cards: the weather and today's agenda (the second shows on a wide stage only).
// @bodyshell-example glass-card
#[component]
fn CardDemo() -> Element {
    let (weekday, day) = today();
    let agenda = [(tr("Design review"), tr("10:00 · Studio"), "accent"), (tr("Launch prep"), tr("14:30 · Online"), "success")];
    let capsules = ["accent", "success", "warning", "muted", "danger", "warning"];
    rsx! {
        Demo {
            caption: tr("Frosted glass you put content on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. Hold it and it lights where you press."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--300 glass-demo__stage--cards",
                Backdrop {
                    for row in 0..2usize {
                        div { key: "{row}", class: if row == 0 { "glass-demo__capsules glass-demo__capsules--top" } else { "glass-demo__capsules glass-demo__capsules--bottom" },
                            for index in 0..16usize {
                                div { key: "{index}", class: "glass-demo__capsule glass-shape--{capsules[(index + row * 3) % capsules.len()]}" }
                            }
                        }
                    }
                    div { class: "glass-demo__fade glass-demo__fade--left" }
                    div { class: "glass-demo__fade glass-demo__fade--right" }
                }
                GlassCard { class: "glass-demo__weather", role: "group", label: tr("Weather in Istanbul"),
                    p { class: "glass-demo__city", {tr("Istanbul")} }
                    p { class: "glass-demo__temperature", {tr("16°")} }
                    p { class: "glass-demo__sky",
                        Icon { name: IconName::Cloud, size: 16 }
                        {tr("Cloudy")}
                    }
                    p { class: "glass-demo__range", {tr("H:19° L:15°")} }
                }
                GlassCard { class: "glass-demo__today", role: "group", label: tr("Today"),
                    p { class: "glass-demo__weekday", {tr(WEEKDAYS[weekday])} }
                    p { class: "glass-demo__day", "{day}" }
                    for (title , when , tone) in agenda {
                        div { key: "{title}", class: "glass-demo__event",
                            i { class: "glass-demo__event-bar glass-shape--{tone}" }
                            span {
                                b { "{title}" }
                                small { "{when}" }
                            }
                        }
                    }
                }
            }
        }
    }
}
// @bodyshell-example-end

// @bodyshell-example glass-badge
#[component]
fn BadgeDemo() -> Element {
    rsx! {
        Demo { caption: tr("A small glass badge with its word flowing through the lens. Point at its card and the word speeds up."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {}
                div { class: "glass-demo__news",
                    p { class: "glass-demo__month", {tr("December")} }
                    p { class: "glass-demo__headline", {tr("Sliders, switches and checkboxes, now in liquid glass.")} }
                    GlassBadge { text: tr("New"), color: "hsl(var(--danger))", ink: "hsl(var(--bg))", class: "glass-demo__badge--news" }
                }
                div { class: "glass-demo__tiles",
                    div { class: "glass-demo__tile glass-shape--danger",
                        GlassBadge {
                            text: tr("Beta"),
                            color: "hsl(var(--fg))",
                            ink: "hsl(var(--bg))",
                            dot: "hsl(var(--danger))",
                            class: "glass-demo__badge",
                        }
                    }
                    div { class: "glass-demo__tile glass-shape--muted",
                        GlassBadge {
                            text: tr("Live"),
                            color: "hsl(var(--bg))",
                            ink: "hsl(var(--fg))",
                            dot: "hsl(var(--muted))",
                            class: "glass-demo__badge",
                        }
                    }
                    div { class: "glass-demo__tile glass-shape--accent",
                        GlassBadge { text: tr("Pro"), class: "glass-demo__badge" }
                    }
                }
            }
        }
    }
}
// @bodyshell-example-end

/// A field and its button: subscribe with a wrong address and the field shakes.
// @bodyshell-example glass-input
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
// @bodyshell-example-end

/// A board's name, renamed in a dialog.
// @bodyshell-example glass-dialog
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
// @bodyshell-example-end

/// A delivery speed, one of them closed today.
// @bodyshell-example glass-select
#[component]
fn SelectDemo() -> Element {
    let mut speed = use_signal(|| None::<String>);
    rsx! {
        Demo {
            caption: tr("The list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330 glass-demo__stage--top",
                Backdrop {
                    Shape { tone: "muted", style: "bottom: 32px; left: 10%; width: 96px; height: 96px; border-radius: 50%" }
                    Shape { tone: "accent", style: "top: 40%; right: 8%; width: 144px; height: 64px; rotate: 12deg; border-radius: 16px" }
                }
                GlassSelect {
                    label: tr("Delivery"),
                    placeholder: tr("Choose a speed"),
                    options: vec![
                        GlassSelectOption::new("standard", tr("Standard")),
                        GlassSelectOption::new("express", tr("Express")),
                        GlassSelectOption::new("same-day", tr("Same day")),
                        GlassSelectOption::new("pickup", tr("Pickup (closed today)")).disabled(),
                    ],
                    value: speed(),
                    onchange: move |value| speed.set(Some(value)),
                }
            }
        }
    }
}
// @bodyshell-example-end

/// A menu of actions on a board.
// @bodyshell-example glass-dropdown-menu
#[component]
fn DropdownDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("The press throws the button down, and the menu grows over it from its own glass, coming down from above and settling."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330",
                Backdrop {
                    Shape { tone: "success", style: "top: 24px; right: 14%; width: 80px; height: 80px; border-radius: 50%" }
                    Shape { tone: "fg", style: "bottom: 24px; left: 12%; width: 128px; height: 56px; border-radius: 9999px" }
                }
                GlassDropdownMenu {
                    label: tr("Options"),
                    trigger: rsx! {
                        GlassSwap { text: tr("Options") }
                        span { class: "glass-demo__muted",
                            Icon { name: IconName::ChevronDown, size: 16 }
                        }
                    },
                    items: vec![
                        GlassMenuItem::action("rename", tr("Rename")).icon(IconName::Pencil),
                        GlassMenuItem::action("duplicate", tr("Duplicate")).icon(IconName::Copy),
                        GlassMenuItem::action("share", tr("Share")).icon(IconName::Share),
                        GlassMenuItem::Separator,
                        GlassMenuItem::action("delete", tr("Delete")).icon(IconName::Trash).danger(),
                    ],
                    // (the demo's actions do nothing)
                    onselect: move |_| {},
                }
            }
        }
    }
}
// @bodyshell-example-end

/// The times a reminder can be set for, each with its icon.
const WHEN: [(IconName, &str); 3] =
    [(IconName::Clock, tr_key("In an hour")), (IconName::Moon, tr_key("Tonight at 8")), (IconName::Sunrise, tr_key("Tomorrow morning"))];

/// A reminder: the time picked becomes the button's label.
// @bodyshell-example glass-popover
#[component]
fn PopoverDemo() -> Element {
    let mut when = use_signal(|| None::<usize>);
    let label = when().and_then(|i| WHEN.get(i)).map_or(tr("Remind me"), |(_, text)| tr(text));
    rsx! {
        Demo {
            caption: tr("The button lets go of its label and its glass grows up into the popover, then folds back; the time you pick becomes its label."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330",
                Backdrop {
                    Shape { tone: "danger", style: "top: 32px; left: 10%; width: 96px; height: 96px; rotate: 12deg; border-radius: 24px" }
                    Shape { tone: "accent", style: "right: 10%; bottom: 40px; width: 64px; height: 64px; border-radius: 50%" }
                }
                GlassPopover {
                    trigger: rsx! {
                        Icon { name: IconName::AlarmClock, size: 16 }
                        GlassSwap { text: label }
                    },
                    title: tr("Remind me"),
                    description: tr("We will send one notification, then leave you alone."),
                    div { class: "glass-demo__times",
                        for (i , (icon , text)) in WHEN.iter().enumerate() {
                            button {
                                key: "{i}",
                                r#type: "button",
                                class: "glass-demo__time",
                                "data-glass-close": "",
                                onclick: move |_| when.set(Some(i)),
                                Icon { name: *icon, size: 16 }
                                {tr(text)}
                            }
                        }
                    }
                }
            }
        }
    }
}
// @bodyshell-example-end

/// A menu of what to do with a track, with a submenu of where to move it.
// @bodyshell-example glass-menu
#[component]
fn MenuDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("The button's own glass pours down into the menu, the side facing it first, and runs back. Point at Move to for its submenu."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--370 glass-demo__stage--top",
                Backdrop {
                    Shape { tone: "warning", style: "top: 30%; left: 8%; width: 160px; height: 96px; rotate: -6deg; border-radius: 16px" }
                    Shape { tone: "muted", style: "right: 8%; bottom: 32px; width: 96px; height: 96px; border-radius: 50%" }
                }
                GlassMenu {
                    icon: IconName::Ellipsis,
                    label: tr("More"),
                    items: vec![
                        GlassMenuItem::action("save", tr("Save to library")).icon(IconName::Bookmark),
                        GlassMenuItem::action("share", tr("Share")).icon(IconName::Share),
                        GlassMenuItem::action("download", tr("Download")).icon(IconName::Download),
                        GlassMenuItem::action("move", tr("Move to"))
                            .icon(IconName::Folder)
                            .submenu(vec![
                                GlassMenuItem::action("favourites", tr("Favourites")),
                                GlassMenuItem::action("archives", tr("Archives")),
                                GlassMenuItem::action("new-folder", tr("New folder…")),
                            ]),
                        GlassMenuItem::Separator,
                        GlassMenuItem::action("delete", tr("Delete")).icon(IconName::Trash).danger(),
                    ],
                    // (the demo's actions do nothing)
                    onselect: move |_| {},
                }
            }
        }
    }
}
// @bodyshell-example-end

/// What the search finds: apps, files and people (with a line under each), actions.
const APPS: [&str; 6] = [tr_key("Calendar"), tr_key("Maps"), tr_key("Notes"), tr_key("Photos"), tr_key("Weather"), tr_key("Clock")];
const FILES: [(&str, &str); 4] = [
    (tr_key("Quarterly report.pdf"), tr_key("Documents")),
    (tr_key("Team roadmap.pdf"), tr_key("Documents")),
    (tr_key("Budget 2027.xlsx"), tr_key("Documents")),
    (tr_key("Trip photos.zip"), tr_key("Downloads")),
];
const PEOPLE: [(&str, &str); 4] = [
    (tr_key("Hollis Grant"), tr_key("Design lead")),
    (tr_key("Inès Moreau"), tr_key("Finance")),
    (tr_key("Maya Chen"), tr_key("Engineering")),
    (tr_key("Tomás Ruiz"), tr_key("Support")),
];
const ACTIONS: [&str; 4] = [tr_key("New note"), tr_key("Share screen"), tr_key("Do not disturb"), tr_key("Night mode")];

/// The search's four layers, in the language of the app.
fn search_layers() -> Vec<GlassSearchLayer> {
    let layer = |value: &str, label: &'static str, icon: IconName, items: Vec<GlassSearchItem>| GlassSearchLayer {
        value: value.to_string(),
        label: tr(label).to_string(),
        icon,
        items,
    };
    let plain = |list: &[&'static str]| list.iter().map(|label| GlassSearchItem::new(tr(label))).collect();
    let described = |list: &[(&'static str, &'static str)]| list.iter().map(|(label, line)| GlassSearchItem::new(tr(label)).with(tr(line))).collect();
    vec![
        layer("apps", tr_key("Apps"), IconName::Grid, plain(&APPS)),
        layer("files", tr_key("Files"), IconName::Folder, described(&FILES)),
        layer("people", tr_key("People"), IconName::Users, described(&PEOPLE)),
        layer("actions", tr_key("Actions"), IconName::Zap, plain(&ACTIONS)),
    ]
}

/// A search over four layers: apps, files, people and actions.
// @bodyshell-example glass-search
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
// @bodyshell-example-end

/// The accordion's steps: a title and what to do.
const STEPS: [(&str, &str); 5] = [
    (tr_key("Account"), tr_key("Create your account with an email address, or sign in with the one you have.")),
    (tr_key("Profile"), tr_key("Add your name and a picture, so your team knows who is speaking.")),
    (tr_key("Team"), tr_key("Invite the people you work with; each of them gets an email with a link.")),
    (tr_key("Projects"), tr_key("Start a project from a template, or import one from a file.")),
    (tr_key("Launch"), tr_key("Share the project's link when it is ready; you can still change it after.")),
];

/// Glass pills that grow into cards, one step at a time.
// @bodyshell-example glass-accordion
#[component]
fn AccordionDemo() -> Element {
    let mut open = use_signal(|| None::<String>);
    let items: Vec<GlassAccordionItem> = STEPS
        .iter()
        .enumerate()
        .map(|(i, (title, text))| {
            let (title, text) = (tr(title), tr(text));
            GlassAccordionItem {
                value: i.to_string(),
                label: title.to_string(),
                icon: Some(IconName::CirclePlus),
                content: rsx! {
                    p {
                        b { "{title}." }
                        " {text}"
                    }
                },
            }
        })
        .collect();
    rsx! {
        Demo {
            caption: tr("Glass pills that each grow into a card, width and height together, while the others make room; up and down step from card to card."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--370",
                Backdrop {
                    Shape { tone: "fg", style: "top: 32px; right: 20%; width: 96px; height: 96px; border-radius: 50%" }
                    Shape { tone: "success", style: "bottom: 24px; left: 30%; width: 176px; height: 64px; border-radius: 9999px" }
                }
                GlassAccordion {
                    items,
                    label: tr("Getting started"),
                    previous_label: tr("Previous step"),
                    next_label: tr("Next step"),
                    close_label: tr("Close"),
                    value: open(),
                    onchange: move |value| open.set(value),
                }
            }
        }
    }
}
// @bodyshell-example-end

/// The tiles: a question and its answer.
const QUESTIONS: [(&str, &str); 4] = [
    (tr_key("When does my plan renew?"), tr_key("On the same day each month, at the hour you first subscribed.")),
    (tr_key("Can I change plans?"), tr_key("Yes, at any time; the difference is worked out to the day.")),
    (tr_key("Where is my invoice?"), tr_key("In Settings, under Billing, a few minutes after each payment.")),
    (tr_key("How do I cancel?"), tr_key("From the same page; the plan stays active until the end of the month.")),
];

/// Questions in tiles of glass, the first one open.
// @bodyshell-example glass-accordion-tiles
#[component]
fn TilesDemo() -> Element {
    let mut open = use_signal(|| Some("0".to_string()));
    let items: Vec<GlassAccordionTile> = QUESTIONS
        .iter()
        .enumerate()
        .map(|(i, (question, answer))| {
            let answer = tr(answer);
            GlassAccordionTile {
                value: i.to_string(),
                title: tr(question).to_string(),
                content: rsx! {
                    p { "{answer}" }
                },
            }
        })
        .collect();
    rsx! {
        Demo {
            caption: tr("One spring per tile drives its height, the space around it and its corners: an open tile stands clear, rounded all round."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330",
                Backdrop {
                    Shape { tone: "danger", style: "top: 24px; left: 8%; width: 96px; height: 96px; border-radius: 50%" }
                    Shape { tone: "muted", style: "right: 6%; bottom: 40px; width: 144px; height: 80px; rotate: 12deg; border-radius: 16px" }
                }
                GlassAccordionTiles { items, value: open(), onchange: move |value| open.set(value) }
            }
        }
    }
}
// @bodyshell-example-end

/// The news the toast demo sends, in turn: a title, a line under it, an action.
const NEWS: [(&str, &str, &str); 4] = [
    (tr_key("Event created"), tr_key("Friday, June 12 at 10:00"), tr_key("Undo")),
    (tr_key("Message sent"), tr_key("To the whole design team"), tr_key("Undo")),
    (tr_key("Hollis joined the board"), tr_key("They can edit the launch plan"), tr_key("Open")),
    (tr_key("Invoice sent"), tr_key("Inès Moreau · $240.00"), tr_key("View")),
];

/// Toasts that arrive on the stage when the button is pressed.
// @bodyshell-example glass-toast
#[component]
fn ToastDemo() -> Element {
    let toasts = use_glass_toasts();
    let mut next = use_signal(|| 0usize);
    rsx! {
        Demo {
            caption: tr("The stage leans in towards where the toast will stand, the toast rises out of it, and a ripple runs out. Swipe one away, or press the pile to open it."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--430 glass-demo__stage--bottom",
                Backdrop {
                    Shape { tone: "warning", style: "top: 20%; left: 8%; width: 112px; height: 112px; border-radius: 50%" }
                    Shape { tone: "danger", style: "right: 6%; bottom: 30%; width: 160px; height: 80px; rotate: -12deg; border-radius: 16px" }
                }
                GlassButton {
                    cover: 0.6,
                    class: "glass-demo__notify",
                    onclick: move |_| {
                        let (title, text, action) = NEWS[next() % NEWS.len()];
                        next += 1;
                        toasts
                            .notify(GlassToast {
                                title: tr(title).to_string(),
                                description: Some(tr(text).to_string()),
                                action: Some(tr(action).to_string()),
                                said: None,
                            });
                    },
                    Icon { name: IconName::Bell, size: 16 }
                    {tr("Notify")}
                }
                GlassToaster {
                    toasts,
                    label: tr("Notifications"),
                    title: tr("Notifications"),
                    show_less: tr("Show less"),
                    clear: tr("Clear all"),
                }
            }
        }
    }
}
// @bodyshell-example-end

/// The wave's colours: the theme's success colour, deep to pale.
const SUCCESS: [&str; 4] = [
    "color-mix(in oklab, hsl(var(--success)) 70%, black)",
    "hsl(var(--success))",
    "color-mix(in oklab, hsl(var(--success)) 55%, white)",
    "color-mix(in oklab, hsl(var(--success)) 25%, white)",
];

/// Where the payment of the sweep demo is.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Payment {
    Due,
    Paying,
    Paid,
}

/// A payment: the stage turns to its receipt, and back to the order from the top.
// @bodyshell-example glass-sweep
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
// @bodyshell-example-end

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn days_fall_on_their_weekday_and_date() {
        // 1 January 1970, a Thursday; 1 February 1970, a Sunday; 9 December 2026, a Wednesday
        assert_eq!(civil(0), (3, 1));
        assert_eq!(civil(31), (6, 1));
        assert_eq!(civil(20_796), (2, 9));
    }

    #[test]
    fn the_lens_settings_stay_in_their_bounds() {
        for (key, _, min, max, by) in LENS_SLIDERS {
            for preset in LensPreset::ALL {
                let value = key.of(&preset.settings());
                assert!((min..=max).contains(&value), "{key:?} of {preset:?}");
                let steps = ((value - min) / by).round();
                assert!((min + steps * by - value).abs() < 1e-9, "{key:?} of {preset:?} is off its steps");
            }
        }
    }
}
