// Plain prompts for the wizard: numbered choices, works in any terminal (PowerShell included).

import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

export interface Choice {
  value: string;
  label: string;
  hint?: string;
}

const rl = () => createInterface({ input: stdin, output: stdout });

export async function ask(question: string, fallback?: string): Promise<string> {
  const io = rl();
  try {
    const answer = (await io.question(`${question}${fallback ? ` (${fallback})` : ''}: `)).trim();
    return answer || fallback || '';
  } finally {
    io.close();
  }
}

export async function choose(question: string, choices: Choice[], fallback?: string): Promise<string> {
  stdout.write(`\n${question}\n`);
  choices.forEach((c, i) => stdout.write(`  ${i + 1}. ${c.label}${c.hint ? `  ${dim(c.hint)}` : ''}\n`));
  const defIndex = fallback ? choices.findIndex((c) => c.value === fallback) + 1 : 0;
  for (;;) {
    const answer = await ask('Pick a number', defIndex ? String(defIndex) : undefined);
    const n = Number(answer);
    if (Number.isInteger(n) && n >= 1 && n <= choices.length) return choices[n - 1]!.value;
    const byName = choices.find((c) => c.value === answer);
    if (byName) return byName.value;
    stdout.write(`Please type a number from 1 to ${choices.length}.\n`);
  }
}

export async function confirm(question: string, fallback: boolean): Promise<boolean> {
  const answer = (await ask(`${question} ${fallback ? '[Y/n]' : '[y/N]'}`)).toLowerCase();
  if (!answer) return fallback;
  return answer === 'y' || answer === 'yes';
}

const color = stdout.isTTY && !process.env.NO_COLOR;
export const dim = (s: string) => (color ? `\x1b[2m${s}\x1b[22m` : s);
export const bold = (s: string) => (color ? `\x1b[1m${s}\x1b[22m` : s);
export const green = (s: string) => (color ? `\x1b[32m${s}\x1b[39m` : s);
export const red = (s: string) => (color ? `\x1b[31m${s}\x1b[39m` : s);
