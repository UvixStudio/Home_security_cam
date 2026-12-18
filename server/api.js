// Dev-server API: camera movement, saved positions and snapshots. Files are kept under media/<camera ip>/.
import path from 'node:path';
import net from 'node:net';
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { readEnv } from './env.js';
import { onvifCamera } from './onvif.js';
import { deleteOlderThan, saveMaxGb, storageState } from './storage.js';

const SPEED = 0.5;
const VELOCITY = { up: [0, SPEED], down: [0, -SPEED], left: [-SPEED, 0], right: [SPEED, 0] };
// Stops the motor when "hold" stops arriving (app killed, cable unplugged).
const HOLD_TIMEOUT_MS = 2500;
const MEDIA = path.join(import.meta.dirname, '..', 'media');
const IP = /^(\d{1,3}\.){3}\d{1,3}$/;
const JPEG = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/;

// Only these addresses ever receive credentials, whatever the client asks for.
const CAMERAS = { '192.168.10.28': { user: 'TAPO_USER', pass: 'TAPO_PASS', folder: 'Tapo' } };

// Cameras we can only reach on their video port: enough to tell whether they are on the network.
const VIDEO_PORTS = { '192.168.10.29': 8554 };

const sessions = new Map();

class Refused extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function session(ip) {
  if (!Object.hasOwn(CAMERAS, ip)) throw new Refused(404, 'no control for this camera');
  if (!sessions.has(ip)) {
    const env = readEnv(path.join(import.meta.dirname, '..', '.env'));
    const camera = onvifCamera({ host: ip, user: env[CAMERAS[ip].user] ?? '', pass: env[CAMERAS[ip].pass] ?? '' });
    sessions.set(ip, { camera, queue: Promise.resolve(), watchdog: null, moving: false, last: null });
  }
  return sessions.get(ip);
}

// One command at a time per camera, so a quick "stop" can't overtake its "move".
function run(entry, task) {
  const result = entry.queue.then(task);
  entry.queue = result.catch(() => {});
  return result;
}

async function halt(entry) {
  clearTimeout(entry.watchdog);
  entry.moving = false;
  await entry.camera.stop();
}

function arm(entry) {
  clearTimeout(entry.watchdog);
  entry.watchdog = setTimeout(() => run(entry, () => halt(entry)).catch(() => {}), HOLD_TIMEOUT_MS);
}

// The camera accepts a move past its limit without complaint, so the limit is "position stopped changing".
async function hold(entry) {
  if (!entry.moving) return {};
  arm(entry);
  const now = await entry.camera.status();
  const stuck = entry.last && Math.abs(now.x - entry.last.x) < 0.5 && Math.abs(now.y - entry.last.y) < 0.5;
  entry.last = now;
  if (!stuck) return {};
  await halt(entry);
  return { limit: true };
}

async function move({ ip, direction }) {
  if (direction !== 'stop' && direction !== 'hold' && !Object.hasOwn(VELOCITY, direction)) throw new Refused(400, 'bad direction');
  const entry = session(ip);
  if (direction === 'stop') return run(entry, () => halt(entry));
  if (direction === 'hold') return run(entry, () => hold(entry));
  return run(entry, async () => {
    entry.last = null;
    entry.moving = true;
    arm(entry);
    await entry.camera.move(...VELOCITY[direction]);
  });
}

const presetFile = (ip) => path.join(MEDIA, ip, 'presets.json');

async function readPresets(ip) {
  try {
    return JSON.parse(await readFile(presetFile(ip), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

// Changes to the list are chained, so two quick taps can't overwrite each other.
let writing = Promise.resolve();
function changePresets(ip, change) {
  const result = writing.then(async () => {
    const next = change(await readPresets(ip));
    await mkdir(path.join(MEDIA, ip), { recursive: true });
    await writeFile(presetFile(ip), JSON.stringify(next));
    return { presets: next };
  });
  writing = result.catch(() => {});
  return result;
}

async function presets({ ip, action, id, name, image }) {
  const entry = session(ip);
  if (action === 'list') return { presets: await readPresets(ip) };
  if (action === 'remove') return changePresets(ip, (list) => list.filter((p) => p.id !== id));
  if (action === 'goto') {
    const preset = (await readPresets(ip)).find((p) => p.id === id);
    if (!preset) throw new Refused(404, 'no such position');
    await run(entry, async () => {
      await halt(entry);
      await entry.camera.moveTo(preset.x, preset.y);
    });
    return {};
  }
  if (action === 'save') {
    if (typeof name !== 'string' || !name.trim()) throw new Refused(400, 'name required');
    const { x, y } = await run(entry, () => entry.camera.status());
    const preset = { id: randomUUID(), name: name.trim().slice(0, 30), x, y, image: JPEG.test(image) ? image : null };
    return changePresets(ip, (list) => [...list, preset]);
  }
  throw new Refused(400, 'bad action');
}

function ping(ip, port) {
  return new Promise((resolve, reject) => {
    const t0 = performance.now();
    const socket = net.connect({ host: ip, port, timeout: 3000 });
    const fail = () => {
      socket.destroy();
      reject(new Refused(502, 'not responding'));
    };
    socket.once('connect', () => {
      socket.destroy();
      resolve({ responseMs: Math.round(performance.now() - t0) });
    });
    socket.once('timeout', fail);
    socket.once('error', fail);
  });
}

async function info({ ip }) {
  if (Object.hasOwn(VIDEO_PORTS, ip)) return { info: await ping(ip, VIDEO_PORTS[ip]) };
  const entry = session(ip);
  return { info: await run(entry, () => entry.camera.info()) };
}

async function snapshot({ ip, image }) {
  const data = typeof image === 'string' && image.match(JPEG)?.[1];
  if (!IP.test(ip) || !data) throw new Refused(400, 'bad snapshot');
  const folder = path.join(MEDIA, ip, 'snapshots');
  await mkdir(folder, { recursive: true });
  const file = `${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`;
  await writeFile(path.join(folder, file), Buffer.from(data, 'base64'));
  return { file };
}

// Clips saved by recorder.js under Playback/<camera>/<day>/<start time>.mp4; the files are served as they are.
async function recordings({ ip, day }) {
  if (!Object.hasOwn(CAMERAS, ip) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Refused(400, 'bad request');
  const url = `Playback/${CAMERAS[ip].folder}/${day}`;
  const folder = path.join(import.meta.dirname, '..', url);
  const files = await readdir(folder).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const clips = [];
  for (const file of files.sort()) {
    const time = file.match(/^(\d\d)-(\d\d)-(\d\d)\.mp4$/);
    if (!time) continue;
    const from = time[1] * 3600 + time[2] * 60 + Number(time[3]);
    const { mtime, size } = await stat(path.join(folder, file));
    // The file was last written when the recording ended.
    const end = mtime.getHours() * 3600 + mtime.getMinutes() * 60 + mtime.getSeconds();
    if (size) clips.push({ from, length: Math.max(1, (end - from + 86400) % 86400), size, url: `/${url}/${file}` });
  }
  // The other days that have recordings, so the app can jump between events across days.
  const days = (await readdir(path.dirname(folder)).catch(() => [])).filter((name) => /^\d{4}-\d{2}-\d{2}$/.test(name)).sort();
  return { clips, days, storage: await storageState() };
}

async function storage({ maxGb, keepDays }) {
  if (keepDays !== undefined) {
    if (!Number.isInteger(keepDays) || keepDays < 1) throw new Refused(400, 'bad number of days');
    await deleteOlderThan(keepDays);
    return { storage: await storageState() };
  }
  const { limitGb } = await storageState();
  if (!Number.isInteger(maxGb) || maxGb < 1 || maxGb > limitGb) throw new Refused(400, 'bad size');
  await saveMaxGb(maxGb);
  return { storage: await storageState() };
}

const ROUTES = {
  '/api/storage': { handle: storage, limit: 200 },
  '/api/recordings': { handle: recordings, limit: 200 },
  '/api/ptz': { handle: move, limit: 200 },
  '/api/info': { handle: info, limit: 200 },
  '/api/presets': { handle: presets, limit: 500_000 },
  '/api/snapshot': { handle: snapshot, limit: 8_000_000 }
};

export function homecamApi() {
  return {
    name: 'homecam-api',
    configureServer(server) {
      for (const [route, { handle, limit }] of Object.entries(ROUTES)) {
        server.middlewares.use(route, async (req, res) => {
          const reply = (status, body) => {
            res.statusCode = status;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(body));
          };
          // The custom header forces a CORS preflight, so other web pages can't use this API.
          if (req.method !== 'POST' || req.headers['x-homecam'] !== '1') return reply(403, { error: 'forbidden' });
          try {
            const chunks = [];
            let size = 0;
            for await (const chunk of req) {
              size += chunk.length;
              if (size > limit) return reply(413, { error: 'too large' });
              chunks.push(chunk);
            }
            reply(200, { ok: true, ...(await handle(JSON.parse(Buffer.concat(chunks)))) });
          } catch (error) {
            if (error instanceof Refused) return reply(error.status, { error: error.message });
            console.warn(`${route} failed:`, error.message);
            sessions.clear(); // re-read .env and the camera clock on the next try
            reply(502, { error: error.message });
          }
        });
      }
    }
  };
}
