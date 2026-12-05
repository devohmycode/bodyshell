#!/usr/bin/env bash
# Installs every item of a registry (registry/react, registry/vue or registry/svelte) into a new Vite
# project set up the way the shadcn, shadcn-vue or shadcn-svelte docs describe, then type-checks and
# builds it.
#
#   scripts/test-registry.sh react [work-folder]
#   scripts/test-registry.sh vue [work-folder]
#   scripts/test-registry.sh svelte [work-folder]
set -euo pipefail

stack=${1:?usage: test-registry.sh react|vue|svelte [work-folder]}
root=$(cd "$(dirname "$0")/.." && pwd)
work=${2:-$(mktemp -d)}
mkdir -p "$work"
work=$(cd "$work" && pwd)

# The import alias the CLI's docs ask for, and the folder it points at.
alias='@' aliasDir='./src'
case "$stack" in
  react) template=react-ts pluginImport="import react from '@vitejs/plugin-react'" pluginCall="react()" cli=shadcn@4.24.0 css=src/index.css check="npx tsc -b" ;;
  vue) template=vue-ts pluginImport="import vue from '@vitejs/plugin-vue'" pluginCall="vue()" cli=shadcn-vue@2.9.0 css=src/style.css check="npx vue-tsc -b" ;;
  svelte)
    template=svelte-ts pluginImport="import { svelte } from '@sveltejs/vite-plugin-svelte'" pluginCall="svelte()"
    cli=shadcn-svelte@1.8.2 css=src/app.css check="npm run check" alias='$lib' aliasDir='./src/lib' ;;
  *) echo "unknown stack: $stack (react, vue or svelte)" >&2; exit 2 ;;
esac

app="$work/registry-$stack"
rm -rf "$app"
(cd "$work" && npm create --yes vite@9.4.0 "registry-$stack" -- --template "$template" --no-interactive)
cd "$app"
npm install --no-audit --no-fund
npm install --no-audit --no-fund tailwindcss @tailwindcss/vite @types/node

# Tailwind and the "@/" alias ("$lib" for Svelte), as the installation pages of the three CLIs ask.
echo '@import "tailwindcss";' > "$css"
ALIAS="$alias" ALIAS_DIR="$aliasDir" node --input-type=module - <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
// tsconfig files are JSON with comments and trailing commas.
function parseJsonc(text) {
  let out = '';
  for (let i = 0, inString = false; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === '\\') out += text[++i];
      else if (c === '"') inString = false;
    } else if (c === '"') {
      inString = true;
      out += c;
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1;
    } else out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}
for (const file of ['tsconfig.json', 'tsconfig.app.json']) {
  const config = parseJsonc(readFileSync(file, 'utf8'));
  config.compilerOptions = { ...config.compilerOptions, paths: { [`${process.env.ALIAS}/*`]: [`${process.env.ALIAS_DIR}/*`] } };
  writeFileSync(file, JSON.stringify(config, null, 2));
}
EOF
cat > vite.config.ts <<EOF
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
$pluginImport
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [$pluginCall, tailwindcss()],
  resolve: { alias: { '$alias': path.resolve(__dirname, '$aliasDir') } },
})
EOF

if [ "$stack" = svelte ]; then
  # No "-d" in shadcn-svelte: the Nova preset (Lucide icons, as the components use), every path given, and
  # --reinstall so that it rewrites app.css without asking.
  npx --yes "$cli" init --preset nova --css "$css" --lib-alias '$lib' --components-alias '$lib/components' \
    --utils-alias '$lib/utils' --hooks-alias '$lib/hooks' --ui-alias '$lib/components/ui' --reinstall
else
  npx --yes "$cli" init -d
fi
items=()
for f in "$root/registry/$stack"/*.json; do
  [ "$(basename "$f")" = registry.json ] || items+=("$f")
done
if [ "$stack" = svelte ]; then
  # shadcn-svelte takes an item only by its URL: the folder is served while the items install.
  port=$(node -e "const s = require('net').createServer(); s.listen(0, '127.0.0.1', () => { console.log(s.address().port); s.close() })")
  node -e "
    const http = require('http'), fs = require('fs'), path = require('path');
    const [dir, port] = process.argv.slice(1);
    http.createServer((req, res) => {
      fs.readFile(path.join(dir, path.basename(req.url.split('?')[0])), (err, body) => {
        res.writeHead(err ? 404 : 200, { 'content-type': 'application/json' });
        res.end(err ? '' : body);
      });
    }).listen(Number(port), '127.0.0.1');
  " "$root/registry/svelte" "$port" &
  server=$!
  trap 'kill "$server" 2>/dev/null || true' EXIT
  for _ in $(seq 1 50); do
    node -e "fetch('http://127.0.0.1:$port/registry.json').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))" && break
    sleep 0.2
  done
  urls=()
  for f in "${items[@]}"; do urls+=("http://127.0.0.1:$port/$(basename "$f")"); done
  npx --yes "$cli" add "${urls[@]}" --yes --overwrite
else
  npx --yes "$cli" add "${items[@]}" --yes
fi
echo "Installed ${#items[@]} items into $app"

$check
npx vite build
echo "registry/$stack: every item installs, type-checks and builds"
