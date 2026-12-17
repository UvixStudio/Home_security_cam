// Prints the Tapo camera position without moving it. Never prints credentials.
import path from 'node:path';
import { readEnv } from '../server/env.js';
import { onvifCamera } from '../server/onvif.js';

const env = readEnv(path.join(import.meta.dirname, '..', '.env'));
const camera = onvifCamera({ host: '192.168.10.28', user: env.TAPO_USER, pass: env.TAPO_PASS });
console.log(await camera.status());
