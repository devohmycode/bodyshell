// A small JSON Schema validator for the tests: the keywords that schema/ uses, and an error for any other, so that
// a schema cannot promise more than the tests check. The schemas themselves are standard (draft 2020-12): an agent
// can check the answers with any validator.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const KNOWN = new Set([
  '$schema',
  '$id',
  'title',
  'description',
  '$defs',
  '$ref',
  'type',
  'properties',
  'required',
  'additionalProperties',
  'items',
  'enum',
  'const',
  'minimum',
  'maximum',
  'minLength',
  'pattern',
  'minItems',
  'maxItems',
  'minProperties',
  'propertyNames',
  'dependentRequired',
  'oneOf',
  'if',
  'then',
  'else',
  'not',
]);

const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
const isType = (v, t) => t === kind(v) || (t === 'number' && typeof v === 'number');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Returns `validate(value, schemaFile)`, which gives the list of what does not match (empty when all does). */
export function validator(schemaDir) {
  const files = new Map();
  const load = (file) => {
    if (!files.has(file)) files.set(file, JSON.parse(readFileSync(join(schemaDir, file), 'utf8')));
    return files.get(file);
  };
  const follow = (ref, file) => {
    const [target, pointer = ''] = ref.split('#');
    const at = target || file;
    let node = load(at);
    for (const part of pointer.split('/').filter(Boolean)) node = node?.[part.replaceAll('~1', '/').replaceAll('~0', '~')];
    if (node === undefined) throw new Error(`${file}: "$ref": "${ref}" points nowhere`);
    return { node, file: at };
  };
  const passes = (value, schema, file) => {
    const errors = [];
    check(value, schema, file, '$', errors);
    return errors.length === 0;
  };

  function check(value, schema, file, path, errors) {
    for (const key of Object.keys(schema)) {
      if (!KNOWN.has(key)) throw new Error(`${file}: the tests' validator does not know the keyword "${key}"`);
    }
    if (schema.$ref) {
      const target = follow(schema.$ref, file);
      check(value, target.node, target.file, path, errors);
    }
    if (schema.type) {
      const types = [].concat(schema.type);
      if (!types.some((t) => isType(value, t))) {
        errors.push(`${path}: ${JSON.stringify(value)?.slice(0, 80)} is not ${types.join(' or ')}`);
        return;
      }
    }
    if ('const' in schema && !same(value, schema.const)) errors.push(`${path}: should be ${JSON.stringify(schema.const)}`);
    if (schema.enum && !schema.enum.some((e) => same(e, value))) errors.push(`${path}: ${JSON.stringify(value)} is not one of ${schema.enum.join(', ')}`);
    if (schema.minimum !== undefined && typeof value === 'number' && value < schema.minimum) errors.push(`${path}: ${value} is below ${schema.minimum}`);
    if (schema.maximum !== undefined && typeof value === 'number' && value > schema.maximum) errors.push(`${path}: ${value} is above ${schema.maximum}`);
    if (typeof value === 'string') {
      if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path}: shorter than ${schema.minLength}`);
      if (schema.pattern !== undefined && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${path}: "${value}" does not match ${schema.pattern}`);
    }
    if (Array.isArray(value)) {
      if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path}: fewer than ${schema.minItems} items`);
      if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path}: more than ${schema.maxItems} items`);
    }
    if (schema.oneOf) {
      const passing = schema.oneOf.filter((s) => passes(value, s, file)).length;
      if (passing !== 1) errors.push(`${path}: matches ${passing} of the oneOf choices, not one`);
    }
    if (kind(value) === 'object') {
      for (const key of schema.required ?? []) if (!(key in value)) errors.push(`${path}: "${key}" is missing`);
      if (schema.minProperties !== undefined && Object.keys(value).length < schema.minProperties) errors.push(`${path}: fewer than ${schema.minProperties} keys`);
      if (schema.propertyNames) for (const key of Object.keys(value)) check(key, schema.propertyNames, file, `${path}{${key}}`, errors);
      for (const [key, needs] of Object.entries(schema.dependentRequired ?? {})) {
        if (key in value) for (const n of needs) if (!(n in value)) errors.push(`${path}: "${key}" needs "${n}"`);
      }
      for (const [key, v] of Object.entries(value)) {
        const sub = schema.properties?.[key];
        if (sub) check(v, sub, file, `${path}.${key}`, errors);
        else if (schema.additionalProperties === false) errors.push(`${path}: "${key}" is not in the schema`);
        else if (typeof schema.additionalProperties === 'object') check(v, schema.additionalProperties, file, `${path}.${key}`, errors);
      }
    }
    if (Array.isArray(value) && schema.items) value.forEach((v, i) => check(v, schema.items, file, `${path}[${i}]`, errors));
    if (schema.if) {
      const branch = passes(value, schema.if, file) ? schema.then : schema.else;
      if (branch) check(value, branch, file, path, errors);
    }
    if (schema.not && passes(value, schema.not, file)) errors.push(`${path}: matches what the schema excludes`);
  }

  return (value, file) => {
    const errors = [];
    check(value, load(file), file, '$', errors);
    return errors;
  };
}
