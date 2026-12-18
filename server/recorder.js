// Motion recorder: when the Tapo reports motion, saves the live stream (from go2rtc) to
// Playback/Tapo/<day>/<time>.mp4 until the motion has been quiet for a while.
// server.ps1 keeps it running. The oldest clips are deleted once all of them pass the size chosen in the app.
// Usage: node server/recorder.js [minutes]   (no argument: run until stopped)
import { createWriteStream, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { readEnv } from './env.js';
import { onvifCamera } from './onvif.js';
import { maxBytes } from './storage.js';

const QUIET_MS = 5_000;
const LONGEST_MS = 120_000;
const root = path.join(import.meta.dirname, '..');
const minutes = Number(process.argv[2]) || Infinity;
// A subscription expires on the camera, so it is replaced before that.
const SUBSCRIPTION_MINUTES = 5;
const env = readEnv(path.join(root, '.env'));
const camera = onvifCamera({ host: '192.168.10.28', user: env.TAPO_USER, pass: env.TAPO_PASS });
const pad = (n) => String(n).padStart(2, '0');
const clock = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const say = (text) => console.log(`${clock()} ${text}`);

let lastMotion = 0;
let recording = null;

// Deletes only clips this recorder names, oldest first (the paths sort by day and time).
function prune() {
  const playback = path.join(root, 'Playback');
  const clips = readdirSync(playback, { recursive: true })
    .filter((name) => /\d{4}-\d{2}-\d{2}[\\/]\d{2}-\d{2}-\d{2}\.mp4$/.test(name))
    .map((name) => ({ name, file: path.join(playback, name), day: name.split(/[\\/]/).slice(-2).join('/') }))
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((clip) => ({ ...clip, size: statSync(clip.file).size }));
  let total = clips.reduce((sum, clip) => sum + clip.size, 0);
  const limit = maxBytes();
  for (const clip of clips) {
    if (total <= limit) break;
    rmSync(clip.file);
    total -= clip.size;
    say(`deleted old clip ${clip.name}`);
  }
}

async function record() {
  const start = new Date();
  const folder = path.join(root, 'Playback', 'Tapo', `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
  mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `${clock(start).replaceAll(':', '-')}.mp4`);
  const stop = new AbortController();
  const timer = setInterval(() => {
    if (Date.now() - lastMotion > QUIET_MS || Date.now() - start > LONGEST_MS) stop.abort();
  }, 500);
  say(`recording ${path.relative(root, file)}`);
  try {
    const response = await fetch('http://127.0.0.1:1984/api/stream.mp4?src=tapo&mp4=flac', { signal: stop.signal });
    if (!response.ok) throw new Error(`go2rtc HTTP ${response.status}`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(file));
  } catch (error) {
    if (!stop.signal.aborted) say(`recording failed: ${error.message}`);
  } finally {
    clearInterval(timer);
    try {
      say(`saved ${path.relative(root, file)}: ${Math.round((Date.now() - start) / 1000)}s, ${(statSync(file).size / 1e6).toFixed(1)} MB`);
    } catch {
      say('nothing was saved');
    }
    try {
      prune();
    } catch (error) {
      say(`cleanup failed: ${error.message}`);
    }
  }
}

const until = Date.now() + minutes * 60_000;
let pull = null;
let shownRaw = false;
let quietLog = 0;
let renewAt = 0;
say(minutes === Infinity ? 'listening' : `listening for ${minutes} minutes`);
while (Date.now() < until) {
  try {
    if (!pull || Date.now() > renewAt) {
      await pull?.close().catch(() => {});
      pull = null;
      pull = await camera.subscribe(SUBSCRIPTION_MINUTES);
      renewAt = Date.now() + SUBSCRIPTION_MINUTES * 60_000;
    }
    for (const { topic, data, raw } of await pull()) {
      if (!shownRaw) {
        shownRaw = true;
        say(`first message: ${raw.replace(/\s+/g, ' ')}`);
      }
      // A motion or people message counts unless it says the movement ended.
      if (!/Motion|People|Person/i.test(topic) || Object.values(data).includes('false')) continue;
      // The camera sends several messages a second while something moves.
      if (Date.now() - quietLog > 5000) say(`motion: ${topic} ${JSON.stringify(data)}`);
      quietLog = Date.now();
      lastMotion = Date.now();
      recording ??= record().finally(() => (recording = null));
    }
  } catch (error) {
    // The camera drops subscriptions now and then: make a new one instead of giving up.
    say(`events failed, subscribing again: ${error.message} ${error.cause?.code ?? ''}`);
    await pull?.close().catch(() => {});
    pull = null;
    await new Promise((resolve) => setTimeout(resolve, 15_000));
  }
}
await recording;
say('done');
