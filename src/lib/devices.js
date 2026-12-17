import { Video, Plug, ToggleRight } from 'lucide-react';
import { t } from '@/lib/strings';

export const VERSION = '0.6.0';
const KEY = 'homecam.devices';

export const CATEGORIES = [
  { id: 'all', label: t.categories.all },
  { id: 'camera', label: t.categories.camera, icon: Video },
  { id: 'plug', label: t.categories.plug, icon: Plug },
  { id: 'switch', label: t.categories.switch, icon: ToggleRight }
];

// stream = go2rtc stream name (see go2rtc.yaml). Without it the device has no live video yet.
export const TYPES = {
  tapo: { label: 'Tapo', category: 'camera', stream: 'tapo', subStream: 'tapo_sub', ptz: true, onvif: true },
  v380: { label: 'V360', category: 'camera', stream: 'cam2', subStream: 'cam2_sub' },
  other: { label: t.device.otherCamera, category: 'camera' }
};

const DEFAULTS = [
  { id: 1, name: 'Tapo', type: 'tapo', ip: '192.168.10.28' },
  { id: 2, name: 'V360', type: 'v380', ip: '192.168.10.29' }
];

// Sample devices that only exist in the mockup; they are never saved.
export const DEMO = [
  { id: 'demo-1', demo: true, name: 'Living room plug', category: 'plug', ip: '192.168.10.52', label: 'Smart plug' },
  { id: 'demo-2', demo: true, name: 'Hallway switch', category: 'switch', ip: '192.168.10.53', label: 'Light switch' }
];

// Sample scan results for the add-device mockup.
export const FOUND = [
  { id: 'f1', title: 'Tapo camera', ip: '192.168.10.41', note: 'TP-Link · identified by vendor', category: 'camera' },
  { id: 'f2', title: 'Smart plug', ip: '192.168.10.52', note: 'TP-Link · identified by vendor', category: 'plug' },
  { id: 'f3', title: 'Unknown device', ip: '192.168.10.77', note: 'Vendor: Xiaomi', category: 'unknown' }
];

export const categoryOf = (device) => device.category ?? TYPES[device.type]?.category ?? 'camera';
export const typeLabel = (device) => device.label ?? TYPES[device.type]?.label ?? t.device.fallback;

export function loadDevices() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

export const saveDevices = (devices) => localStorage.setItem(KEY, JSON.stringify(devices));

export async function api(route, body) {
  const response = await fetch(`/api/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-homecam': '1' },
    body: JSON.stringify(body),
    // keepalive lets "stop" leave even while the page closes; it only allows small bodies.
    keepalive: route === 'ptz'
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? response.status);
  return data;
}
