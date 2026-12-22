import { createHash } from 'node:crypto';
import type { RulesSnapshot } from './rules.js';

// Server-only: kept out of the package index so browser bundles never see `node:crypto`.
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(v);
}

export function canonicalJson(v: unknown): string {
  return canonical(v);
}

/**
 * sha256 of the key-sorted JSON. The order of a part's styles counts from version 4 on, where it
 * settles which starter song plays next (ADR 0034); before that it had no meaning and is sorted away.
 */
export function hashRules(rules: RulesSnapshot): string {
  const normalised = {
    ...rules,
    segments: rules.segments.map((g) =>
      rules.rulesVersion === 4 ? g : { ...g, enabledStyles: [...g.enabledStyles].sort() },
    ),
  };
  return createHash('sha256').update(canonical(normalised)).digest('hex');
}
