// Reads KEY=value lines from .env. Values stay in this process and are never logged.
import { readFileSync } from 'node:fs';

export function readEnv(file) {
  try {
    return Object.fromEntries(
      readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/))
        .filter(Boolean)
        .map(([, key, value]) => [key, value.trim().replace(/^(["'])(.*)\1$/, '$2')])
    );
  } catch {
    return {};
  }
}
