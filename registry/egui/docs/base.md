# egui base

What every egui component stands on: the palette in light and dark, the accent and its shades, the egui style built from them, the icons, the translation code, and the widgets' shared pieces (a page's titles, the tones, a group of choices the arrows move through, type-to-find, whether the system asks for less motion). It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/base.json   # in any eframe =0.38.0 project
```

## What it brings

- `src/theme.rs`
- `src/i18n.rs`
- `src/icons.rs`
- `src/widgets.rs`
- `src/widgets/heading.rs`
- `src/widgets/tone.rs`
- `src/widgets/choices.rs`
- `src/widgets/motion.rs`
- the crate `toml` 1.2
- the crate `log` 0.4
- 0 texts in `locales/fr.toml`
