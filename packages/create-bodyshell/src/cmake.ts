// CMake: the version of a toolkit that a project's CMakeLists.txt fetches, for the native registries of the cmake
// ecosystem (ftxui). A C++ project has no lock file and no package manager of its own: the toolkit comes with
// FetchContent, pinned by a tag (`GIT_TAG v7.0.3`) or by the address of a release's archive
// (`URL …/v${FTXUI_VERSION}.tar.gz`, the variable set earlier in the file), or is found installed
// (`find_package(ftxui 7.0 REQUIRED)`, the version the project asks for at least).

/** The file of a CMake project that fetches its toolkit, at its root. */
export const CMAKE_LISTS = 'CMakeLists.txt';

/** The text without its comments: `# …` to the end of the line and `#[[ … ]]` blocks; quoted arguments kept whole. */
export function uncommented(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const c = text[i]!;
    if (c === '"') {
      // A quoted argument, with its escapes, to its closing quote.
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1;
      out += text.slice(i, j + 1);
      i = j + 1;
    } else if (c === '#') {
      const bracket = /^#\[(=*)\[/.exec(text.slice(i, i + 64));
      const end = bracket ? text.indexOf(`]${bracket[1]}]`, i) : -1;
      if (bracket) i = end < 0 ? text.length : end + bracket[1]!.length + 2;
      else {
        const eol = text.indexOf('\n', i);
        i = eol < 0 ? text.length : eol;
      }
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** The arguments of a command, as CMake splits them: by spaces, a quoted argument whole and without its quotes. */
function argumentsOf(body: string): string[] {
  const out: string[] = [];
  for (const m of body.matchAll(/"((?:[^"\\]|\\.)*)"|[^\s()"]+/g)) out.push(m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1') : m[0]);
  return out;
}

/** The commands of a CMake file, in order, by their name in lower case, with their arguments. */
export function commands(text: string): { name: string; args: string[] }[] {
  const source = uncommented(text);
  const out: { name: string; args: string[] }[] = [];
  const start = /\b([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  for (let m = start.exec(source); m; m = start.exec(source)) {
    // The arguments run to the parenthesis that closes the command; those inside are balanced.
    let depth = 1;
    let j = m.index + m[0].length;
    for (; j < source.length && depth > 0; j++) {
      if (source[j] === '"') {
        j++;
        while (j < source.length && source[j] !== '"') j += source[j] === '\\' ? 2 : 1;
      } else if (source[j] === '(') depth++;
      else if (source[j] === ')') depth--;
    }
    out.push({ name: m[1]!.toLowerCase(), args: argumentsOf(source.slice(m.index + m[0].length, j - 1)) });
    start.lastIndex = j;
  }
  return out;
}

/** The version a tag or an archive's address names: `v7.0.3`, `…/v7.0.3.tar.gz`, `…/ftxui-6.1.9.zip`. */
export function versionIn(ref: string): string | null {
  const name = ref.split('/').at(-1)!.replace(/\.(?:tar\.gz|tgz|tar\.xz|tar\.bz2|zip)$/i, '');
  return /(?:^|[^0-9.])v?(\d+\.\d+(?:\.\d+)?)(?![0-9.])/.exec(name)?.[1] ?? /(?:^|[^0-9.])v?(\d+\.\d+(?:\.\d+)?)(?![0-9.])/.exec(ref)?.[1] ?? null;
}

/**
 * The versions of a toolkit a CMakeLists.txt takes, by the name FetchContent declares it under (or find_package finds
 * it by), in any case: the version its `GIT_TAG` or its `URL` names, its variables (`${FTXUI_VERSION}`) filled from the
 * `set()` before it; the tag itself when it names none (a commit); the least version a find_package asks for. Empty
 * when the file takes no such toolkit.
 */
export function cmakeVersions(text: string, name: string): string[] {
  const vars = new Map<string, string>();
  const fill = (s: string) => {
    let out = s;
    // Inner variables first: ${A_${B}} is rare, but a variable may hold another.
    for (let n = 0; n < 8 && /\$\{[^${}]+\}/.test(out); n++) out = out.replace(/\$\{([^${}]+)\}/g, (_, v: string) => vars.get(v) ?? '');
    return out;
  };
  const found: string[] = [];
  const add = (v: string | null) => {
    if (v && !found.includes(v)) found.push(v);
  };
  const wanted = name.toLowerCase();
  for (const { name: command, args } of commands(text)) {
    if (command === 'set' && args.length >= 2) vars.set(args[0]!, fill(args[1]!));
    else if (command === 'fetchcontent_declare' && args[0]?.toLowerCase() === wanted) {
      const at = (key: string) => {
        const i = args.indexOf(key);
        return i > 0 && i + 1 < args.length ? fill(args[i + 1]!) : null;
      };
      const tag = at('GIT_TAG');
      const url = at('URL');
      if (tag) add(versionIn(tag) ?? tag);
      else if (url) add(versionIn(url));
    } else if (command === 'find_package' && args[0]?.toLowerCase() === wanted && args[1]) {
      add(/^\d+(?:\.\d+){0,3}$/.test(fill(args[1])) ? fill(args[1]) : null);
    }
  }
  return found;
}
