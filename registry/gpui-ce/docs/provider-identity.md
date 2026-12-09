# Provider identity

The providers and agents an AI interface names, each with its mark and colours of its own: a tile, a chip, a dot, a chart series, worn in the text's ink when colours are off; the models with their prices (`provider::tile`, `provider::chip`, `provider::set_colored`).

## Installing

```bash
npx create-bodyshell add provider-identity                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/provider-identity.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `assets/providers/anthropic.svg`
- `assets/providers/antigravity.svg`
- `assets/providers/claude.svg`
- `assets/providers/claudecode.svg`
- `assets/providers/codex.svg`
- `assets/providers/cursor.svg`
- `assets/providers/deepseek.svg`
- `assets/providers/gemini.svg`
- `assets/providers/githubcopilot.svg`
- `assets/providers/grok.svg`
- `assets/providers/meta.svg`
- `assets/providers/mistral.svg`
- `assets/providers/ollama.svg`
- `assets/providers/openai.svg`
- `assets/providers/openrouter.svg`
- `assets/providers/xai.svg`
- `src/ai/provider.rs`
- the components it uses: [agent-look](agent-look.md)
- `pub mod provider;` in `src/ai/mod.rs`

## Example

From `src/pages/providers.rs`, line 128:

```rust
.child(provider::tile(p, pr, 36., colored))
```
