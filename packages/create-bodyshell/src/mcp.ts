// `create-bodyshell mcp`: the tool as a Model Context Protocol server over stdio, for the assistants that open no
// terminal. A thin layer: each tool runs the command line with --json and gives its answer back, so that both
// behave alike. The read-only tools say so; `create` and `add` only preview unless asked to write, and write only in
// the folders (roots) the client declares. The server installs no dependencies.

import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keptLines } from './markers.js';
import { localStacks, remoteStacks } from './source.js';

const PROTOCOL = '2025-06-18';
const CLI = fileURLToPath(new URL('./cli.js', import.meta.url));

interface Options {
  /** A local checkout of the repository (--source), or null for GitHub. */
  source: string | null;
  repo: string;
  ref: string | undefined;
  version: string;
}

type Json = Record<string, unknown>;

interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: Json;
  annotations: Json;
  /** The command line's arguments for these inputs, and the folder it runs in. */
  run: (args: Json, roots: string[]) => Promise<{ argv: string[]; cwd?: string }>;
}

const strings = { type: 'array', items: { type: 'string' } };
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

/** A folder inside one of the client's roots, a relative one taken from the first root; anything else refused. */
function inRoots(folder: string, roots: string[]): string {
  if (!roots.length) throw new Error('The client declares no roots: writing needs a folder the client allows (MCP roots).');
  const path = isAbsolute(folder) ? resolve(folder) : resolve(roots[0]!, folder);
  const inside = roots.some((r) => {
    const rel = relative(resolve(r), path);
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel) && !rel.startsWith(`..${sep}`));
  });
  if (!inside) throw new Error(`${path} is outside the roots the client declares (${roots.join(', ')})`);
  return path;
}

function tools(o: Options): Tool[] {
  const from = (): string[] => (o.source ? ['--source', o.source] : ['--repo', o.repo, ...(o.ref ? ['--ref', o.ref] : [])]);
  return [
    {
      name: 'list_stacks',
      title: 'List the templates',
      description: 'The Bodyshell templates: what each runs on and is written in (facets), its profiles with the modules they keep, its modules, requirements and releases.',
      inputSchema: { type: 'object', properties: { stack: { type: 'string', description: 'One template only, e.g. "react".' } } },
      annotations: { title: 'List the templates', ...READ },
      run: async (a) => ({ argv: ['list', ...(a['stack'] ? ['--stack', String(a['stack'])] : []), ...from()] }),
    },
    {
      name: 'recommend',
      title: 'Recommend a template',
      description: 'The templates ranked for what the app needs (e.g. ["desktop", "agent-ui", "rust"]), with the reason of each rank and the command that creates the project. Without needs, the vocabulary.',
      inputSchema: { type: 'object', properties: { needs: { ...strings, description: 'What the app needs; an empty list gives the needs understood.' } } },
      annotations: { title: 'Recommend a template', ...READ },
      run: async (a) => ({ argv: ['recommend', '--needs', ((a['needs'] as string[] | undefined) ?? []).join(','), ...from()] }),
    },
    {
      name: 'list_components',
      title: 'List the components of a template',
      description: 'The components of a template that come one by one: name, module, what each is, what it needs.',
      inputSchema: { type: 'object', properties: { stack: { type: 'string' } }, required: ['stack'] },
      annotations: { title: 'List the components of a template', ...READ },
      run: async (a) => ({ argv: ['list', '--stack', String(a['stack']), '--components', ...from()] }),
    },
    {
      name: 'show_component',
      title: 'Show a component',
      description: 'A component: what it is, its module, the components and packages it needs, and for React and Vue its API (props, events, slots, types, texts) and examples.',
      inputSchema: { type: 'object', properties: { component: { type: 'string' }, stack: { type: 'string' } }, required: ['component', 'stack'] },
      annotations: { title: 'Show a component', ...READ },
      run: async (a) => ({ argv: ['show', String(a['component']), '--stack', String(a['stack']), ...from()] }),
    },
    {
      name: 'create',
      title: 'Create a project',
      description:
        'Creates a project from a template, in a folder inside the roots the client declares. Without "write": true, it only previews: the files, the modules and why each is kept, the packages, the commands to run next. It installs no dependencies.',
      inputSchema: {
        type: 'object',
        properties: {
          folder: { type: 'string', description: 'The new folder, inside a root (relative: from the first root).' },
          stack: { type: 'string' },
          profile: { type: 'string' },
          with: strings,
          without: strings,
          name: { type: 'string', description: 'The display name (default: from the folder).' },
          id: { type: 'string', description: 'The reverse-domain identifier.' },
          version: { type: 'string', description: 'A release of the template.' },
          write: { type: 'boolean', description: 'true to create the project; otherwise a preview.' },
        },
        required: ['folder', 'stack'],
      },
      annotations: { title: 'Create a project', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
      run: async (a, roots) => {
        const write = a['write'] === true;
        const folder = write ? inRoots(String(a['folder']), roots) : roots.length ? inRoots(String(a['folder']), roots) : resolve(String(a['folder']));
        const list = (k: string) => ((a[k] as string[] | undefined) ?? []).join(',');
        return {
          argv: [
            folder,
            '--stack',
            String(a['stack']),
            ...(a['profile'] ? ['--profile', String(a['profile'])] : []),
            ...(list('with') ? ['--with', list('with')] : []),
            ...(list('without') ? ['--without', list('without')] : []),
            ...(a['name'] ? ['--name', String(a['name'])] : []),
            ...(a['id'] ? ['--id', String(a['id'])] : []),
            ...(a['version'] ? ['--version', String(a['version'])] : []),
            ...from(),
            ...(write ? [] : ['--dry-run']),
          ],
        };
      },
    },
    {
      name: 'add',
      title: 'Add modules or components to a project',
      description:
        'Adds modules or components to a project made by create-bodyshell, inside the roots the client declares, by merging the template\'s code (the project\'s work must be committed). Without "write": true, it only previews: the files it would change, the packages, the files that would need a merge.',
      inputSchema: {
        type: 'object',
        properties: { project: { type: 'string', description: 'The project folder, where bodyshell.json is.' }, names: strings, write: { type: 'boolean' } },
        required: ['project', 'names'],
      },
      annotations: { title: 'Add modules or components to a project', readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
      run: async (a, roots) => {
        const write = a['write'] === true;
        const project = write || roots.length ? inRoots(String(a['project']), roots) : resolve(String(a['project']));
        return { argv: ['add', ...((a['names'] as string[] | undefined) ?? []), ...from(), ...(write ? [] : ['--dry-run'])], cwd: project };
      },
    },
  ];
}

/** Runs the command line with --json and gives its answer. */
function cli(argv: string[], cwd?: string): Promise<{ answer: Json; ok: boolean }> {
  return new Promise((done) => {
    const child = spawn(process.execPath, [CLI, ...argv, '--json'], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('close', () => {
      try {
        const answer = JSON.parse(out) as Json;
        done({ answer, ok: answer['ok'] !== false });
      } catch {
        done({ answer: { ok: false, error: { code: 'E_INTERNAL', message: `No JSON answer: ${(out || err).slice(-500)}`, hint: '' } }, ok: false });
      }
    });
  });
}

/** The resources: each template's manifest and notes for coding agents, and the components' pages. */
async function resources(o: Options): Promise<{ list: Json[]; read: (uri: string) => Promise<{ text: string; mimeType: string } | null> }> {
  const manifests = o.source ? localStacks(o.source) : await remoteStacks(o.repo, o.ref ?? 'main').catch(() => []);
  const list: Json[] = [];
  for (const m of manifests) {
    list.push({ uri: `bodyshell://stacks/${m.stack}/manifest`, name: `${m.stack} manifest`, mimeType: 'application/json', description: `What the ${m.stack} template is made of.` });
    if (o.source && existsSync(join(o.source, 'templates', m.stack, 'AGENTS.project.md'))) {
      list.push({ uri: `bodyshell://stacks/${m.stack}/agents`, name: `${m.stack} AGENTS.md`, mimeType: 'text/markdown', description: `The notes a ${m.stack} project gives its coding agents.` });
    }
  }
  const read = async (uri: string) => {
    const manifest = /^bodyshell:\/\/stacks\/([\w-]+)\/manifest$/.exec(uri);
    if (manifest) {
      const m = manifests.find((x) => x.stack === manifest[1]);
      return m ? { text: JSON.stringify(m, null, 2), mimeType: 'application/json' } : null;
    }
    const agents = /^bodyshell:\/\/stacks\/([\w-]+)\/agents$/.exec(uri);
    if (agents && o.source) {
      const m = manifests.find((x) => x.stack === agents[1]);
      const path = join(o.source, 'templates', agents[1]!, 'AGENTS.project.md');
      if (!m || !existsSync(path)) return null;
      // As a project with every module has it.
      const lines = readFileSync(path, 'utf8').split(/\r?\n/);
      const kept = keptLines(lines.join('\n'), new Set(Object.keys(m.modules)), path);
      return { text: lines.filter((_, i) => kept[i]).join('\n'), mimeType: 'text/markdown' };
    }
    const page = /^bodyshell:\/\/components\/([\w-]+)\/([\w-]+)$/.exec(uri);
    if (page && o.source) {
      const path = join(o.source, 'registry', page[1]!, 'docs', `${page[2]}.md`);
      return existsSync(path) ? { text: readFileSync(path, 'utf8'), mimeType: 'text/markdown' } : null;
    }
    return null;
  };
  if (o.source) {
    for (const stack of ['react', 'vue']) {
      const docs = join(o.source, 'registry', stack, 'docs');
      if (!existsSync(docs)) continue;
      for (const f of readdirSync(docs).filter((x) => x.endsWith('.md'))) {
        list.push({ uri: `bodyshell://components/${stack}/${f.slice(0, -3)}`, name: `${stack} ${f.slice(0, -3)}`, mimeType: 'text/markdown' });
      }
    }
  }
  return { list, read };
}

export async function serveMcp(o: Options): Promise<void> {
  const all = tools(o);
  let res: Awaited<ReturnType<typeof resources>> | null = null;
  let clientRoots = false;
  let roots: string[] = [];
  let next = 1;
  const pending = new Map<number, (msg: Json) => void>();
  const send = (msg: Json) => process.stdout.write(`${JSON.stringify(msg)}\n`);
  const reply = (id: unknown, result: Json) => send({ jsonrpc: '2.0', id, result });
  const failRpc = (id: unknown, code: number, message: string) => send({ jsonrpc: '2.0', id, error: { code, message } });
  /** Asks the client for its roots, as file paths. */
  const askRoots = () =>
    new Promise<string[]>((done) => {
      if (!clientRoots) return done([]);
      const id = next++;
      const timer = setTimeout(() => done([]), 10000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        const list = ((msg['result'] as Json | undefined)?.['roots'] as { uri: string }[] | undefined) ?? [];
        done(list.filter((r) => r.uri.startsWith('file:')).map((r) => fileURLToPath(r.uri)));
      });
      send({ jsonrpc: '2.0', id, method: 'roots/list' });
    });

  const handle = async (msg: Json) => {
    const id = msg['id'];
    const method = msg['method'] as string | undefined;
    const params = (msg['params'] as Json | undefined) ?? {};
    if (method === undefined) {
      // An answer to one of our requests.
      if (typeof id === 'number' && pending.has(id)) {
        pending.get(id)!(msg);
        pending.delete(id);
      }
      return;
    }
    if (method === 'notifications/roots/list_changed') {
      roots = await askRoots();
      return;
    }
    if (method.startsWith('notifications/')) return;
    try {
      switch (method) {
        case 'initialize':
          clientRoots = Boolean((params['capabilities'] as Json | undefined)?.['roots']);
          return reply(id, {
            protocolVersion: PROTOCOL,
            capabilities: { tools: {}, resources: {} },
            serverInfo: { name: 'create-bodyshell', title: 'Bodyshell templates', version: o.version },
            instructions:
              'Start apps from the Bodyshell UI templates. recommend ranks the templates for what the app needs; create and add preview by default and write only with "write": true, inside the roots you declare; then run the project\'s install command and "npx create-bodyshell verify" in its folder.',
          });
        case 'ping':
          return reply(id, {});
        case 'tools/list':
          return reply(id, { tools: all.map(({ run: _run, ...t }) => t) });
        case 'tools/call': {
          const tool = all.find((t) => t.name === params['name']);
          if (!tool) return failRpc(id, -32602, `Unknown tool: ${String(params['name'])}`);
          if (!roots.length) roots = await askRoots();
          let call;
          try {
            call = await tool.run((params['arguments'] as Json | undefined) ?? {}, roots);
          } catch (e) {
            const answer = { ok: false, error: { code: 'E_USAGE', message: (e as Error).message, hint: 'Use a folder inside the roots the client declares.' } };
            return reply(id, { content: [{ type: 'text', text: JSON.stringify(answer, null, 2) }], structuredContent: answer, isError: true });
          }
          const { answer, ok } = await cli(call.argv, call.cwd);
          return reply(id, { content: [{ type: 'text', text: JSON.stringify(answer, null, 2) }], structuredContent: answer, isError: !ok });
        }
        case 'resources/list':
          res ??= await resources(o);
          return reply(id, { resources: res.list });
        case 'resources/templates/list':
          return reply(id, {
            resourceTemplates: [{ uriTemplate: 'bodyshell://components/{stack}/{component}', name: 'A component page (React, Vue)', mimeType: 'text/markdown' }],
          });
        case 'resources/read': {
          res ??= await resources(o);
          const uri = String(params['uri']);
          const found = await res.read(uri);
          if (!found) return failRpc(id, -32002, `Resource not found: ${uri}`);
          return reply(id, { contents: [{ uri, mimeType: found.mimeType, text: found.text }] });
        }
        default:
          return failRpc(id, -32601, `Method not found: ${method}`);
      }
    } catch (e) {
      return failRpc(id, -32603, (e as Error).message);
    }
  };

  let buffer = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => {
    buffer += chunk;
    let at: number;
    while ((at = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, at).trim();
      buffer = buffer.slice(at + 1);
      if (!line) continue;
      let msg: Json;
      try {
        msg = JSON.parse(line) as Json;
      } catch {
        send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        continue;
      }
      void handle(msg);
    }
  });
  await new Promise<void>((done) => process.stdin.on('end', done));
}
