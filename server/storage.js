// How much room the recordings may take. Shared by the recorder (cleanup) and the app (storage bar).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { mkdir, rm, statfs, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const RECORDINGS = path.join(ROOT, 'Playback');
const SETTINGS = path.join(ROOT, 'media', 'storage.json');
const DEFAULT_GB = 10;
// Room that is always left free on the drive for everything else.
const RESERVE_BYTES = 20e9;

export function maxBytes() {
  try {
    const { maxGb } = JSON.parse(readFileSync(SETTINGS, 'utf8'));
    if (Number.isInteger(maxGb) && maxGb > 0) return maxGb * 1e9;
  } catch {
    // no choice saved yet
  }
  return DEFAULT_GB * 1e9;
}

// Size of all recordings, of every camera.
export function usedBytes() {
  let names = [];
  try {
    names = readdirSync(RECORDINGS, { recursive: true });
  } catch {
    return 0;
  }
  return names.filter((name) => name.endsWith('.mp4')).reduce((sum, name) => sum + (statSync(path.join(RECORDINGS, name), { throwIfNoEntry: false })?.size ?? 0), 0);
}

export async function storageState() {
  const used = usedBytes();
  const disk = await statfs(ROOT);
  const free = disk.bavail * disk.bsize;
  return { used, max: maxBytes(), free, limitGb: Math.max(1, Math.floor((free + used - RESERVE_BYTES) / 1e9)) };
}

// Deletes the recorder's clips from days before the last `keepDays` days (today counts as one).
export async function deleteOlderThan(keepDays) {
  const first = new Date();
  first.setDate(first.getDate() - (keepDays - 1));
  const oldest = `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-${String(first.getDate()).padStart(2, '0')}`;
  let names = [];
  try {
    names = readdirSync(RECORDINGS, { recursive: true });
  } catch {
    return;
  }
  for (const name of names) {
    const clip = name.match(/(\d{4}-\d{2}-\d{2})[\\/]\d{2}-\d{2}-\d{2}\.mp4$/);
    if (clip && clip[1] < oldest) await rm(path.join(RECORDINGS, name), { force: true });
  }
}

export async function saveMaxGb(maxGb) {
  await mkdir(path.dirname(SETTINGS), { recursive: true });
  await writeFile(SETTINGS, JSON.stringify({ maxGb }));
}
