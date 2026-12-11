// What a Dart package's pubspec.yaml says that native registries need: the package's name, which a file of the
// package imports itself by (`package:<name>/…`), and the SDKs its `environment` asks for. Read line by line, as
// `dart create` and `flutter create` write the file: these keys sit at the top level, unquoted or quoted.

/** The toolkit `dart` is the Dart SDK, `sdk` under `environment`; any other (`flutter`) is the key of its own name. */
export function environmentKey(toolkit: string): string {
  return toolkit === 'dart' ? 'sdk' : toolkit;
}

const unquote = (s: string) => s.replace(/\s+#.*$/, '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();

/** The package's name: the top-level `name:`. */
export function pubspecName(text: string): string | null {
  const m = /^name:[ \t]*(.+)$/m.exec(text);
  const name = m ? unquote(m[1]!) : '';
  return name || null;
}

/** The constraint `environment` gives an SDK (`sdk: ^3.11.4`), as written; null when it gives none. */
export function environmentConstraint(text: string, key: string): string | null {
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex((l) => /^environment:\s*(?:#.*)?$/.test(l));
  if (at < 0) return null;
  for (const line of lines.slice(at + 1)) {
    if (/^\S/.test(line)) break;
    const m = /^\s+([A-Za-z0-9_]+):[ \t]*(.*)$/.exec(line);
    if (m && m[1] === key) return unquote(m[2]!) || null;
  }
  return null;
}

/**
 * The lowest version a constraint takes, the one the project is written for: `^3.11.4`, `>=3.11.4 <4.0.0` and
 * `3.11.4` give 3.11.4; `any` or an upper bound alone give null.
 */
export function lowestVersion(constraint: string): string | null {
  return /(?:^|\s)(?:\^|>=)?(\d+\.\d+\.\d+\S*)/.exec(constraint.trim())?.[1] ?? null;
}
