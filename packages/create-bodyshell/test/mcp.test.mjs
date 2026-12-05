// `create-bodyshell mcp`, driven by the official MCP SDK's client as an assistant would drive it: every tool, the
// preview that create and add give by default, writing only inside the roots the client declares, and the resources.

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ListRootsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..', '..', '..');
const cli = join(here, '..', 'dist', 'cli.js');

test('the MCP server: every tool through the SDK client, writing only in the roots, the resources', async () => {
  const work = mkdtempSync(join(tmpdir(), 'ca-mcp-'));
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t', GITHUB_TOKEN: '', GH_TOKEN: '' };
  const transport = new StdioClientTransport({ command: process.execPath, args: [cli, 'mcp', '--source', repo], env, stderr: 'ignore' });
  const client = new Client({ name: 'test', version: '1.0.0' }, { capabilities: { roots: { listChanged: true } } });
  client.setRequestHandler(ListRootsRequestSchema, async () => ({ roots: [{ uri: pathToFileURL(work).href, name: 'work' }] }));
  try {
    await client.connect(transport);
    assert.equal(client.getServerVersion()?.name, 'create-bodyshell');

    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name), ['list_stacks', 'recommend', 'list_components', 'show_component', 'create', 'add']);
    for (const t of tools) assert.equal(t.annotations?.readOnlyHint, !['create', 'add'].includes(t.name), `${t.name} says whether it writes`);

    const call = async (name, args) => {
      const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 120000 });
      return { error: r.isError === true, answer: r.structuredContent ?? JSON.parse(r.content[0].text) };
    };
    assert.ok((await call('list_stacks', {})).answer.templates.some((t) => t.stack === 'react' && t.facets));
    assert.equal((await call('recommend', { needs: ['desktop', 'agent-ui', 'rust'] })).answer.ranking[0].stack, 'gpui-ce');
    assert.ok((await call('list_components', { stack: 'react' })).answer.components.some((c) => c.name === 'code-block'));
    const block = (await call('show_component', { component: 'code-block', stack: 'react' })).answer;
    assert.ok(block.name === 'code-block' && block.api);
    const unknown = await call('show_component', { component: 'nope', stack: 'react' });
    assert.deepEqual([unknown.error, unknown.answer.error.code], [true, 'E_UNKNOWN_COMPONENT']);

    // create: a preview unless asked to write, and only inside the roots.
    const preview = (await call('create', { folder: 'web', stack: 'react', profile: 'minimal' })).answer;
    assert.deepEqual([preview.dryRun, preview.folder, existsSync(join(work, 'web'))], [true, join(work, 'web'), false]);
    const outside = await call('create', { folder: join(tmpdir(), 'ca-mcp-elsewhere'), stack: 'react', write: true });
    assert.ok(outside.error && /outside the roots/.test(outside.answer.error.message));
    const made = await call('create', { folder: 'web', stack: 'react', profile: 'minimal', write: true });
    assert.deepEqual([made.error, made.answer.dryRun, made.answer.git], [false, undefined, 'committed']);
    assert.ok(existsSync(join(work, 'web', 'bodyshell.json')));

    // add: the same.
    const would = (await call('add', { project: 'web', names: ['controls'] })).answer;
    assert.deepEqual([would.dryRun, would.added.modules, would.conflicts], [true, ['controls'], []]);
    const did = (await call('add', { project: 'web', names: ['controls'], write: true })).answer;
    assert.deepEqual([did.dryRun, did.added.modules], [undefined, ['controls']]);
    assert.ok(JSON.parse(readFileSync(join(work, 'web', 'bodyshell.json'), 'utf8')).modules.includes('controls'));

    // Resources: each template's manifest and notes for coding agents, the components' pages.
    const { resources } = await client.listResources();
    const uris = resources.map((r) => r.uri);
    for (const uri of ['bodyshell://stacks/react/manifest', 'bodyshell://stacks/react/agents', 'bodyshell://components/react/code-block']) assert.ok(uris.includes(uri), uri);
    const manifest = await client.readResource({ uri: 'bodyshell://stacks/react/manifest' });
    assert.equal(JSON.parse(manifest.contents[0].text).stack, 'react');
    const agents = (await client.readResource({ uri: 'bodyshell://stacks/vue/agents' })).contents[0].text;
    assert.ok(agents.includes('create-bodyshell verify') && !agents.includes('@bodyshell:'), 'the notes as a project with every module has them');
    assert.match((await client.readResource({ uri: 'bodyshell://components/vue/code-block' })).contents[0].text, /^# /);
    await assert.rejects(client.readResource({ uri: 'bodyshell://stacks/nope/manifest' }));
  } finally {
    await client.close();
    rmSync(work, { recursive: true, force: true });
  }
});
