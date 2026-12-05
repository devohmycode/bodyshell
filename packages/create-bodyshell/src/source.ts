// Where a template comes from: a local checkout (--source, for template authors and offline use)
// or a tag of the GitHub repository, downloaded as an archive without git.

import { execFileSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import * as tar from 'tar';
import { BodyshellError } from './errors.js';
import { loadManifest, MANIFEST_FILE, type Manifest } from './manifest.js';

export const DEFAULT_REPO = 'devohmycode/bodyshell';

/** The GitHub API: `GITHUB_API_URL` for GitHub Enterprise Server (GitHub Actions sets it too). */
function apiBase(): string {
  return (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '');
}

export interface TemplateSource {
  /** Folder holding the template's files and its manifest. */
  dir: string;
  manifest: Manifest;
  /** Released version ("1.2.0"), or null for a branch or a local checkout. */
  version: string | null;
  /** Tag, branch or "local". */
  ref: string;
  commit: string | null;
  /** The template's registry (items and docs/ pages) at the same version, when there is one and it was asked for. */
  registryDir: string | null;
  /** Deletes temporary files, if any. */
  dispose(): void;
}

export class SourceError extends BodyshellError {}

// ---------------------------------------------------------------- local

function localTemplateDir(source: string, stack: string): string | null {
  const inRepo = join(source, 'templates', stack);
  if (existsSync(join(inRepo, MANIFEST_FILE))) return inRepo;
  if (existsSync(join(source, MANIFEST_FILE))) {
    const m = loadManifest(source);
    if (m.stack === stack) return source;
  }
  return null;
}

export function localStacks(source: string): Manifest[] {
  const root = join(source, 'templates');
  if (!existsSync(root)) {
    return existsSync(join(source, MANIFEST_FILE)) ? [loadManifest(source)] : [];
  }
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(root, d.name, MANIFEST_FILE)))
    .map((d) => loadManifest(join(root, d.name)));
}

export function localSource(source: string, stack: string): TemplateSource {
  const dir = localTemplateDir(source, stack);
  if (!dir) {
    const stacks = localStacks(source).map((m) => m.stack);
    throw new SourceError('E_UNKNOWN_STACK', `No "${stack}" template under ${source}`, {
      hint: stacks.length ? `Choose one of: ${stacks.join(', ')}.` : `${source} holds no template: give the root of a checkout of the repository.`,
      details: { stack, stacks },
    });
  }
  let commit: string | null = null;
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    // Not a git checkout: fine.
  }
  const registry = join(source, 'registry', stack);
  const registryDir = dir === join(source, 'templates', stack) && existsSync(registry) ? registry : null;
  return { dir, manifest: loadManifest(dir), version: null, ref: 'local', commit, registryDir, dispose() {} };
}

// ---------------------------------------------------------------- GitHub

function githubToken(): string | null {
  const env = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (env) return env;
  // A signed-in GitHub CLI also opens a private repository; its token goes to github.com only.
  if (new URL(apiBase()).hostname !== 'api.github.com') return null;
  try {
    return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
  } catch {
    return null;
  }
}

async function request(path: string, headers: Record<string, string>): Promise<Response> {
  try {
    return await fetch(`${apiBase()}/${path}`, { headers, redirect: 'follow' });
  } catch (e) {
    const cause = (e as { cause?: { code?: string; message?: string } }).cause;
    throw new SourceError('E_NETWORK', `GitHub could not be reached (${cause?.code ?? cause?.message ?? (e as Error).message})`, { details: { url: `${apiBase()}/${path}` } });
  }
}

async function github(path: string, accept = 'application/vnd.github+json'): Promise<Response> {
  const headers: Record<string, string> = { Accept: accept, 'User-Agent': 'create-bodyshell', 'X-GitHub-Api-Version': '2022-11-28' };
  const token = githubToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await request(path, headers);
  if (res.ok) return res;
  const status = res.status;
  const body = (await res.text().catch(() => '')).slice(0, 300);
  if ((status === 403 || status === 429) && res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    throw new SourceError('E_RATE_LIMIT', `GitHub's rate limit is reached (${status} for ${path})`, {
      details: { status, ...(reset ? { resetsAt: new Date(reset * 1000).toISOString() } : {}) },
    });
  }
  if (status === 401 || status === 403) {
    throw new SourceError('E_AUTH', `GitHub refused ${path} (${status})`, {
      hint: token ? 'The token is wrong, expired or lacks access to the repository: check GITHUB_TOKEN, or run "gh auth login" again.' : undefined,
      details: { status },
    });
  }
  if (status === 404) {
    // Without a token, GitHub hides a private repository behind a 404: ask whether the repository itself is visible.
    const repo = /^repos\/([^/]+\/[^/]+)/.exec(path)?.[1];
    const visible = !token && repo ? (await request(`repos/${repo}`, headers)).ok : true;
    if (!visible) {
      throw new SourceError('E_AUTH', `GitHub answered 404 for ${path}: the repository is private, or does not exist`, {
        hint: 'If the repository is private, set GITHUB_TOKEN or sign in with "gh auth login"; otherwise check --repo.',
        details: { status, repository: repo },
      });
    }
    throw new SourceError('E_NOT_FOUND', `GitHub has nothing at ${path} (404)`, { details: { status } });
  }
  throw new SourceError('E_NETWORK', `GitHub answered ${status} for ${path}${body ? `: ${body}` : ''}`, { hint: 'Try again in a moment.', details: { status } });
}

type Semver = [number, number, number, string];

function parseSemver(v: string): Semver | null {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ?? ''] : null;
}

function compareSemver(a: Semver, b: Semver): number {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return (a[i] as number) - (b[i] as number);
  if (a[3] === b[3]) return 0;
  if (!a[3]) return 1; // a release sorts after its pre-releases
  if (!b[3]) return -1;
  return a[3] < b[3] ? -1 : 1;
}

/** Versions released for a stack, newest first: tags named `<stack>-v<semver>`. */
export async function remoteVersions(repo: string, stack: string): Promise<string[]> {
  const res = await github(`repos/${repo}/git/matching-refs/tags/${stack}-v`);
  const refs = (await res.json()) as { ref: string }[];
  return refs
    .map((r) => r.ref.replace(`refs/tags/${stack}-v`, ''))
    .filter((v) => parseSemver(v))
    .sort((a, b) => compareSemver(parseSemver(b)!, parseSemver(a)!));
}

export async function remoteStacks(repo: string, ref = 'main'): Promise<Manifest[]> {
  const res = await github(`repos/${repo}/contents/templates?ref=${encodeURIComponent(ref)}`);
  const entries = (await res.json()) as { name: string; type: string }[];
  const manifests: Manifest[] = [];
  for (const e of entries.filter((x) => x.type === 'dir')) {
    try {
      const raw = await github(`repos/${repo}/contents/templates/${e.name}/${MANIFEST_FILE}?ref=${encodeURIComponent(ref)}`, 'application/vnd.github.raw+json');
      manifests.push(JSON.parse(await raw.text()) as Manifest);
    } catch {
      // A folder without a manifest is not a template.
    }
  }
  return manifests;
}

export async function remoteSource(
  repo: string,
  stack: string,
  options: { version?: string; ref?: string; log?: (msg: string) => void; withRegistry?: boolean },
): Promise<TemplateSource> {
  const log = options.log ?? (() => {});
  let ref = options.ref;
  let version: string | null = null;
  if (!ref) {
    const versions = await remoteVersions(repo, stack);
    if (options.version) {
      if (!versions.includes(options.version)) {
        throw new SourceError('E_UNKNOWN_VERSION', `No release ${options.version} of "${stack}". Released: ${versions.join(', ') || 'none yet'}`, {
          hint: versions.length ? `Choose one of: ${versions.join(', ')}; or give a branch, tag or commit with --ref.` : 'Nothing is released yet: leave out --version to take the main branch.',
          details: { version: options.version, released: versions },
        });
      }
      version = options.version;
    } else {
      version = versions.find((v) => !parseSemver(v)![3]) ?? null;
    }
    if (version) {
      ref = `${stack}-v${version}`;
    } else {
      ref = 'main';
      log(`No release of "${stack}" yet: using the main branch.`);
    }
  }

  const work = mkdtempSync(join(tmpdir(), 'create-bodyshell-'));
  const dispose = () => rmSync(work, { recursive: true, force: true });
  try {
    const archive = join(work, 'template.tgz');
    const res = await github(`repos/${repo}/tarball/${encodeURIComponent(ref)}`, 'application/vnd.github+json');
    if (!res.body) throw new SourceError('E_NETWORK', 'GitHub sent an empty archive', { hint: 'Try again in a moment.' });
    await pipeline(Readable.fromWeb(res.body as import('node:stream/web').ReadableStream), createWriteStream(archive));

    // The archive's top folder is "<owner>-<repo>-<short sha>"; keep templates/<stack>/ only, and
    // registry/<stack>/ when asked.
    let top = '';
    await tar.x({
      file: archive,
      cwd: work,
      filter: (path) => {
        const parts = path.split('/');
        if (!top && parts[0]) top = parts[0];
        return (parts[1] === 'templates' || (options.withRegistry === true && parts[1] === 'registry')) && parts[2] === stack;
      },
      strip: 0,
    });
    const extracted = join(work, top, 'templates', stack);
    if (!existsSync(join(extracted, MANIFEST_FILE))) {
      throw new SourceError('E_UNKNOWN_STACK', `No "${stack}" template at ${repo}@${ref}`, { details: { stack, repository: repo, ref } });
    }
    const commit = /-([0-9a-f]{7,40})$/.exec(top)?.[1] ?? null;
    const registry = join(work, top, 'registry', stack);
    return { dir: extracted, manifest: loadManifest(extracted), version, ref, commit, registryDir: existsSync(registry) ? registry : null, dispose };
  } catch (e) {
    dispose();
    throw e;
  }
}
