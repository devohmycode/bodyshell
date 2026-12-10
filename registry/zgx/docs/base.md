# zgx base

What every zgx component stands on, in Luau under ui/: Zeron's two themes and the tokens, the palette, the words' catalog with its English and French, the motion and Reduce motion, the glass and its material, the look (accent, text size, fonts), and the pieces the components share (text, icons, hints, keys, status). It reads no setting of the template, and ui/ds/components.luau gathers it and the components installed.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (zgx)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/zgx/base.json   # in any zgx 0.1.10 project
```

## What it brings

- `ui/ds/components.luau`
- `ui/ds/locale.luau`
- `ui/ds/tokens.luau`
- `ui/ds/palette.luau`
- `ui/ds/palettes.luau`
- `ui/ds/control.luau`
- `ui/ds/prefers.luau`
- `ui/ds/glass_tint.luau`
- `ui/ds/material.luau`
- `ui/ds/motion.luau`
- `ui/ds/look.luau`
- `ui/ds/text.luau`
- `ui/ds/icon.luau`
- `ui/ds/icon_svgs.luau`
- `ui/ds/hint.luau`
- `ui/ds/kbd.luau`
- `ui/ds/roll_text.luau`
- `ui/ds/fade_text.luau`
- `ui/ds/glass.luau`
- `ui/ds/status.luau`
- `ui/ds/themes/zeron-dark.json`
- `ui/ds/themes/zeron-light.json`
- 84 texts in `ui/locales/en.json`
- 84 texts in `ui/locales/fr.json`
