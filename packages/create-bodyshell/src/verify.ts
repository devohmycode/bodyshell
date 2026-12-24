// The checks of a project made by create-bodyshell: the commands its template's manifest lists in `verify`
// for the project's modules (bodyshell.json records them), run one after the other in the project's folder,
// once its dependencies are installed. People, agents and CI run the same ones.

import { spawnSync } from 'node:child_process';
import { projectContrast } from './tokens.js';

export interface VerifyStep {
  command: string;
  ok: boolean;
  /** null when the command could not start or was killed. */
  exitCode: number | null;
  seconds: number;
  /** The last lines it printed, when it failed and its output was captured. */
  output?: string;
}

export interface VerifyResult {
  ok: boolean;
  steps: VerifyStep[];
}

function tail(text: string, lines: number): string {
  const all = text.replace(/\r\n/g, '\n').trimEnd().split('\n');
  return (all.length > lines ? ['…', ...all.slice(-lines)] : all).join('\n');
}

/**
 * Runs every command, even after one fails, so that a single run reports everything to fix. With
 * `capture`, the output is kept (the end of it for a failed command) instead of being shown as it comes.
 */
export function runVerify(projectDir: string, commands: readonly string[], o: { capture: boolean; log: (msg: string) => void }): VerifyResult {
  const steps: VerifyStep[] = [];
  for (const command of commands) {
    if (!o.capture) o.log(`$ ${command}`);
    const started = Date.now();
    const r = spawnSync(command, {
      cwd: projectDir,
      shell: true,
      stdio: o.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    });
    const step: VerifyStep = { command, ok: r.status === 0, exitCode: r.status, seconds: Math.round((Date.now() - started) / 100) / 10 };
    if (o.capture && !step.ok) step.output = tail(`${r.stdout ?? ''}${r.stderr ?? ''}${r.error ? String(r.error) : ''}`, 80);
    steps.push(step);
  }
  const contrast = contrastStep(projectDir, o);
  if (contrast) steps.push(contrast);
  return { ok: steps.every((s) => s.ok), steps };
}

/**
 * For a project that carries tokens.json: the contrast of its text and background pairs, and of the edges and badges it
 * describes, read again from its theme files. One below 3:1 fails; a text or a badge below 4.5:1, or a colour this
 * cannot read, is reported only.
 */
function contrastStep(projectDir: string, o: { capture: boolean; log: (msg: string) => void }): VerifyStep | null {
  const command = 'contrast of the pairs in tokens.json';
  const started = Date.now();
  let lines: string[];
  let ok: boolean;
  try {
    const found = projectContrast(projectDir);
    if (!found) return null;
    lines = [...found.failures.map((f) => `✗ ${f}`), ...found.warnings.map((w) => `! ${w}`)];
    ok = found.failures.length === 0;
  } catch (e) {
    lines = [`✗ ${(e as Error).message}`];
    ok = false;
  }
  if (!o.capture) {
    o.log(`$ ${command}`);
    for (const line of lines) o.log(line);
  }
  const step: VerifyStep = { command, ok, exitCode: ok ? 0 : 1, seconds: Math.round((Date.now() - started) / 100) / 10 };
  if (o.capture && lines.length) step.output = lines.join('\n');
  return step;
}
