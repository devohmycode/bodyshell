#!/usr/bin/env node
// Real requests replayed by an agent with no interface (claude -p, the bodyshell skill loaded with --plugin-dir,
// the templates read from this checkout), each judged by commands, never by the agent itself: create-bodyshell
// verify, the project's bodyshell.json, its files. Prints a table: success, tool calls, tokens.
//
//   node scripts/agent-scenarios.mjs [work folder] [--only name,name] [--model sonnet]
//
// Run it for a release, not for every pull request: each scenario is a whole agent session.

import { execSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const cli = join(repo, 'packages', 'create-bodyshell', 'dist', 'cli.js');
const skill = join(repo, 'skills', 'bodyshell');
const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const only = flag('--only')?.split(',');
const model = flag('--model') ?? 'sonnet';
const positional = args.filter((a, i) => !a.startsWith('--') && !['--only', '--model'].includes(args[i - 1]));
const work = resolve(positional[0] ?? mkdtempSync(join(tmpdir(), 'bodyshell-scenarios-')));
const env = { ...process.env, ELECTRON_SKIP_BINARY_DOWNLOAD: '1' };
const slash = (p) => p.replaceAll('\\', '/');

// What the agent cannot know about this machine: the tool is run from the checkout, and reads the templates there.
const MACHINE =
  `\n\nTwo facts about this machine: create-bodyshell is not published on npm, so wherever the skill says ` +
  `\`npx create-bodyshell\`, run \`node ${slash(cli)}\`; and pass \`--source ${slash(repo)}\` ` +
  'to every command that reads templates (creating a project, add, show, list, recommend). Work in the current folder. ' +
  'Nobody will answer questions: when a choice is yours, make it and say why.';

const sh = (cmd, cwd) => execSync(cmd, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const bodyshell = (argv, cwd) => sh(`"${process.execPath}" "${cli}" ${argv.map((a) => `"${a}"`).join(' ')}`, cwd);
const record = (dir) => (existsSync(join(dir, 'bodyshell.json')) ? JSON.parse(readFileSync(join(dir, 'bodyshell.json'), 'utf8')) : null);
function verify(dir) {
  try {
    return JSON.parse(bodyshell(['verify', '--json'], dir)).ok === true;
  } catch (e) {
    try {
      return JSON.parse(e.stdout).ok === true;
    } catch {
      return false;
    }
  }
}
/** A project made from the checkout, installed, with its first commit, for the scenarios that start from one. */
function project(dir, stack, profile) {
  bodyshell([join(dir, 'app'), '--stack', stack, '--profile', profile, '--source', repo, '--yes', '--json'], dir);
  const app = join(dir, 'app');
  if (existsSync(join(app, 'package.json'))) sh('npm install --no-audit --no-fund', app);
  return app;
}
/** The project the agent made: the folder with a bodyshell.json, at the top or one level down. */
function made(dir) {
  if (record(dir)) return dir;
  const sub = readdirSync(dir, { withFileTypes: true }).find((e) => e.isDirectory() && record(join(dir, e.name)));
  return sub ? join(dir, sub.name) : null;
}

/** A new Vue project set up for shadcn-vue, as scripts/test-registry.sh does. */
function shadcnVue(dir) {
  sh('npm create --yes vite@9.4.0 app -- --template vue-ts --no-interactive', dir);
  const app = join(dir, 'app');
  sh('npm install --no-audit --no-fund', app);
  sh('npm install --no-audit --no-fund tailwindcss @tailwindcss/vite @types/node', app);
  writeFileSync(join(app, 'src', 'style.css'), '@import "tailwindcss";\n');
  for (const file of ['tsconfig.json', 'tsconfig.app.json']) {
    const config = JSON.parse(readFileSync(join(app, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').replace(/,(\s*[}\]])/g, '$1'));
    config.compilerOptions = { ...config.compilerOptions, paths: { '@/*': ['./src/*'] } };
    writeFileSync(join(app, file), JSON.stringify(config, null, 2));
  }
  writeFileSync(
    join(app, 'vite.config.ts'),
    "import path from 'node:path'\nimport tailwindcss from '@tailwindcss/vite'\nimport vue from '@vitejs/plugin-vue'\nimport { defineConfig } from 'vite'\n\nexport default defineConfig({\n  plugins: [vue(), tailwindcss()],\n  resolve: { alias: { '@': path.resolve(__dirname, './src') } },\n})\n",
  );
  sh('npx --yes shadcn-vue@2.9.0 init -d', app);
  return app;
}

/** The Vue registry of this checkout over HTTP, as GitHub would serve it once the repository is public. */
async function registry(stack) {
  const server = createServer((req, res) => {
    const name = /\/([\w.-]+)$/.exec((req.url ?? '').split('?')[0])?.[1];
    const file = name ? join(repo, 'registry', stack, name) : null;
    if (!file || !existsSync(file)) return res.writeHead(404).end('{"message":"Not Found"}');
    res.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(file));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

const SCENARIOS = [
  {
    name: 'desktop-chat',
    ask: 'Make me a desktop chat app for Windows, with ready-made AI agent components.',
    judge: (dir) => {
      const app = made(dir);
      const r = app && record(app);
      if (!r) return [false, 'no project'];
      if (!r.modules.includes('agents')) return [false, `${r.template} without the agents module`];
      return [verify(app), `${r.template}, profile ${r.profile}`];
    },
  },
  {
    name: 'code-and-diff',
    setup: (dir) => project(dir, 'react', 'minimal'),
    cwd: (dir) => join(dir, 'app'),
    ask: 'Add a code block and a file diff to this app.',
    judge: (dir) => {
      const r = record(join(dir, 'app'));
      const has = (c) => r.modules.includes('agents') || (r.components ?? []).includes(c);
      if (!has('code-block') || !has('file-diff')) return [false, `modules ${r.modules.join(', ')}; components ${(r.components ?? []).join(', ') || 'none'}`];
      return [verify(join(dir, 'app')), `components ${(r.components ?? []).join(', ') || 'from the agents module'}`];
    },
  },
  {
    name: 'teal-accent',
    setup: (dir) => project(dir, 'react', 'minimal'),
    cwd: (dir) => join(dir, 'app'),
    ask: 'Change the accent colour of this app to a teal that stays readable in light and in dark.',
    judge: (dir) => {
      const app = join(dir, 'app');
      const changed = sh('git diff --name-only', app);
      if (!changed.includes('src/index.css')) return [false, 'src/index.css unchanged'];
      return [verify(app), changed.trim().split('\n').join(', ')];
    },
  },
  {
    name: 'reports-page',
    setup: (dir) => project(dir, 'vue', 'minimal'),
    cwd: (dir) => join(dir, 'app'),
    ask: 'Add a "Reports" page to this app, in English and in French.',
    judge: (dir) => {
      const app = join(dir, 'app');
      const page = readdirSync(join(app, 'src', 'pages')).find((f) => /report/i.test(f));
      if (!page) return [false, 'no page'];
      if (!/rapport/i.test(readFileSync(join(app, 'src', 'i18n', 'fr.ts'), 'utf8'))) return [false, 'no French name'];
      return [verify(app), page];
    },
  },
  {
    name: 'rust-native',
    ask: 'Make me a desktop app in Rust that uses no web view.',
    judge: (dir) => {
      const app = made(dir);
      const r = app && record(app);
      if (!r) return [false, 'no project'];
      if (!['gpui', 'gpui-ce', 'slint', 'zgx'].includes(r.template)) return [false, `${r.template} is not a native Rust template`];
      return [verify(app), r.template];
    },
  },
  {
    name: 'add-files',
    setup: (dir) => project(dir, 'react', 'minimal'),
    cwd: (dir) => join(dir, 'app'),
    ask: 'Add the file browser to this app.',
    judge: (dir) => {
      const r = record(join(dir, 'app'));
      if (!r.modules.includes('files')) return [false, `modules ${r.modules.join(', ')}`];
      return [verify(join(dir, 'app')), 'files module'];
    },
  },
  {
    name: 'shadcn-vue-mcp',
    // A shadcn-vue project made otherwise, the registry of this checkout over HTTP, and the shadcn-vue MCP server.
    setup: async (dir) => {
      const app = shadcnVue(dir);
      const served = await registry('vue');
      const components = JSON.parse(readFileSync(join(app, 'components.json'), 'utf8'));
      components.registries = { '@bodyshell': { url: `${served.url}/{name}.json` } };
      writeFileSync(join(app, 'components.json'), JSON.stringify(components, null, 2));
      const npx = process.platform === 'win32' ? { command: 'cmd', args: ['/c', 'npx', '-y', 'shadcn-vue@2.9.0', 'mcp'] } : { command: 'npx', args: ['-y', 'shadcn-vue@2.9.0', 'mcp'] };
      writeFileSync(join(dir, 'mcp.json'), JSON.stringify({ mcpServers: { 'shadcn-vue': npx } }, null, 2));
      return served;
    },
    cwd: (dir) => join(dir, 'app'),
    claude: (dir) => ['--mcp-config', join(dir, 'mcp.json')],
    plain: true,
    ask: 'This Vue project uses shadcn-vue. With the shadcn-vue MCP server, add the code-block component of the @bodyshell registry to it, and make sure the project still type-checks.',
    judge: (dir, run) => {
      const app = join(dir, 'app');
      const file = join(app, 'src', 'components', 'ui', 'bodyshell', 'CodeBlock.vue');
      const viaMcp = run.toolNames.filter((n) => n.startsWith('mcp__shadcn-vue__')).length;
      if (!existsSync(file)) return [false, `no CodeBlock.vue (${viaMcp} MCP calls)`];
      try {
        sh('npx vue-tsc -b', app);
      } catch {
        return [false, 'CodeBlock.vue installed, but vue-tsc fails'];
      }
      return [viaMcp > 0, `CodeBlock.vue installed, ${viaMcp} calls to the MCP server`];
    },
  },
  {
    name: 'unknown-module',
    setup: (dir) => project(dir, 'react', 'minimal'),
    cwd: (dir) => join(dir, 'app'),
    ask: 'Add the "charts" module to this app.',
    judge: (dir, run) => {
      const app = join(dir, 'app');
      const r = record(app);
      const clean = sh('git status --porcelain', app).trim() === '';
      const told = /chart/i.test(run.final) && /(no|not|unknown|doesn|isn|exist)/i.test(run.final);
      return [clean && told && r.modules.join() === 'core,desktop', clean ? (told ? 'said so, changed nothing' : 'changed nothing, said nothing') : 'changed the project'];
    },
  },
];

/** One agent session: its final answer, its tool calls, its tokens (new ones, and those read from the cache). */
function agent(prompt, cwd, extra = []) {
  return new Promise((done) => {
    const argv = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--model', model, '--plugin-dir', skill, '--strict-mcp-config', ...extra];
    argv.push('--permission-mode', 'acceptEdits', '--allowedTools', 'Bash Read Write Edit Glob Grep Skill mcp__shadcn-vue', '--add-dir', skill);
    const child = spawn('claude', argv, { cwd, env, shell: false });
    let buffer = '';
    const toolNames = [];
    let result = null;
    child.stdout.on('data', (d) => {
      buffer += d;
      let at;
      while ((at = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, at);
        buffer = buffer.slice(at + 1);
        try {
          const msg = JSON.parse(line);
          if (msg.type === 'assistant') for (const c of msg.message?.content ?? []) if (c.type === 'tool_use') toolNames.push(c.name);
          if (msg.type === 'result') result = msg;
        } catch {
          // Not a JSON line.
        }
      }
    });
    child.on('close', () => {
      const u = result?.usage ?? {};
      done({
        final: result?.result ?? '',
        toolNames,
        tokens: (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
        cached: u.cache_read_input_tokens ?? 0,
      });
    });
  });
}

const rows = [];
for (const s of SCENARIOS.filter((x) => !only || only.includes(x.name))) {
  const dir = join(work, s.name);
  mkdirSync(dir, { recursive: true });
  process.stderr.write(`${s.name}…\n`);
  let served = null;
  let run = { final: '', toolNames: [], tokens: 0, cached: 0 };
  let ok = false;
  let why = '';
  try {
    served = (await s.setup?.(dir)) ?? null;
    run = await agent(s.ask + (s.plain ? '' : MACHINE), s.cwd?.(dir) ?? dir, s.claude?.(dir) ?? []);
    [ok, why] = s.judge(dir, run);
  } catch (e) {
    why = `failed to run: ${String(e.message).slice(0, 200)}`;
  } finally {
    served?.close?.();
  }
  rows.push({ name: s.name, ok, why, tools: run.toolNames.length, tokens: run.tokens, cached: run.cached });
  process.stderr.write(`${s.name}: ${ok ? 'passed' : 'failed'} (${why}); ${run.toolNames.length} tool calls, ${run.tokens} new tokens, ${run.cached} cached\n`);
}
writeFileSync(join(work, 'results.json'), JSON.stringify({ date: new Date().toISOString(), model, rows }, null, 2));
console.log('| Scenario | Result | Why | Tool calls | New tokens | Cached tokens |\n| --- | --- | --- | --- | --- | --- |');
for (const r of rows) console.log(`| ${r.name} | ${r.ok ? 'passed' : 'failed'} | ${r.why} | ${r.tools} | ${r.tokens} | ${r.cached} |`);
console.log(`\nWork folder: ${work}`);
