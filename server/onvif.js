// Minimal ONVIF PTZ client (Profile S), no dependencies.
import { createHash, randomBytes } from 'node:crypto';

const escapeXml = (s) => s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&apos;': "'" };
const unescapeXml = (s) => s.replace(/&(lt|gt|amp|quot|apos);/g, (entity) => ENTITIES[entity]);

export function onvifCamera({ host, port = 2020, user, pass }) {
  const url = `http://${host}:${port}/onvif/service`;
  let clockOffset = 0;
  let profile;

  function security() {
    const nonce = randomBytes(16);
    const created = new Date(Date.now() + clockOffset).toISOString();
    const digest = createHash('sha1').update(Buffer.concat([nonce, Buffer.from(created + pass)])).digest('base64');
    return `<s:Header><Security xmlns="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd"><UsernameToken><Username>${escapeXml(user)}</Username><Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${digest}</Password><Nonce>${nonce.toString('base64')}</Nonce><Created xmlns="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">${created}</Created></UsernameToken></Security></s:Header>`;
  }

  async function call(body, auth = true, target = url, timeout = 5000) {
    const envelope = `<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://www.w3.org/2003/05/soap-envelope">${auth ? security() : ''}<s:Body>${body}</s:Body></s:Envelope>`;
    const response = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/soap+xml; charset=utf-8' },
      body: envelope,
      signal: AbortSignal.timeout(timeout)
    });
    const text = await response.text();
    if (!response.ok || text.includes(':Fault>')) {
      const reason = text.match(/<[^>]*Text[^>]*>([^<]*)</)?.[1] ?? `HTTP ${response.status}`;
      throw new Error(reason);
    }
    return text;
  }

  async function ready() {
    if (profile) return profile;
    // The camera rejects tokens whose timestamp drifts from its own clock.
    const time = await call('<GetSystemDateAndTime xmlns="http://www.onvif.org/ver10/device/wsdl"/>', false);
    const utc = time.match(/UTCDateTime[\s\S]*?<\/[^>]*UTCDateTime>/)?.[0];
    if (utc) {
      const n = (tag) => Number(utc.match(new RegExp(`<[^>]*${tag}>(\\d+)<`))?.[1]);
      clockOffset = Date.UTC(n('Year'), n('Month') - 1, n('Day'), n('Hour'), n('Minute'), n('Second')) - Date.now();
    }
    const profiles = await call('<GetProfiles xmlns="http://www.onvif.org/ver10/media/wsdl"/>');
    profile = profiles.match(/<[^>]*Profiles[^>]*token="([^"]+)"/)?.[1];
    if (!profile) throw new Error('No media profile');
    return profile;
  }

  const ptz = 'xmlns="http://www.onvif.org/ver20/ptz/wsdl"';

  return {
    // Motion events (ONVIF PullPoint). Returns a function that waits for the next batch of messages.
    async subscribe(minutes) {
      await ready();
      const events = 'xmlns="http://www.onvif.org/ver10/events/wsdl"';
      const created = await call(`<CreatePullPointSubscription ${events}><InitialTerminationTime>PT${Math.ceil(minutes) + 1}M</InitialTerminationTime></CreatePullPointSubscription>`);
      const address = unescapeXml(created.match(/<(?:[\w-]+:)?Address>([^<]+)</)?.[1] ?? url);
      const pull = async () => {
        const text = await call(`<PullMessages ${events}><Timeout>PT5S</Timeout><MessageLimit>20</MessageLimit></PullMessages>`, true, address, 15000);
        return [...text.matchAll(/<(?:[\w-]+:)?NotificationMessage>([\s\S]*?)<\/(?:[\w-]+:)?NotificationMessage>/g)].map(([, message]) => ({
          topic: message.match(/<(?:[\w-]+:)?Topic[^>]*>([^<]+)</)?.[1] ?? '',
          data: Object.fromEntries([...message.matchAll(/SimpleItem\b[^>]*>/g)].map(([item]) => [item.match(/\bName="([^"]*)"/)?.[1], item.match(/\bValue="([^"]*)"/)?.[1]])),
          raw: message
        }));
      };
      pull.close = () => call('<Unsubscribe xmlns="http://docs.oasis-open.org/wsn/b-2"/>', true, address);
      return pull;
    },
    // Model, firmware and network details. These requests need the clock offset that ready() sets.
    async info() {
      await ready();
      const device = 'xmlns="http://www.onvif.org/ver10/device/wsdl"';
      const t0 = performance.now();
      const about = await call(`<GetDeviceInformation ${device}/>`);
      const responseMs = Math.round(performance.now() - t0);
      const network = await call(`<GetNetworkInterfaces ${device}/>`).catch(() => '');
      const read = (text, tag) => unescapeXml(text.match(new RegExp(`<(?:\\w+:)?${tag}>([^<]*)<`))?.[1] ?? '');
      return {
        manufacturer: read(about, 'Manufacturer'),
        model: read(about, 'Model'),
        firmware: read(about, 'FirmwareVersion'),
        serial: read(about, 'SerialNumber'),
        mac: read(network, 'HwAddress'),
        responseMs
      };
    },
    async moveTo(x, y) {
      const token = await ready();
      await call(`<AbsoluteMove ${ptz}><ProfileToken>${token}</ProfileToken><Position><PanTilt xmlns="http://www.onvif.org/ver10/schema" x="${Number(x)}" y="${Number(y)}"/></Position></AbsoluteMove>`);
    },
    async move(x, y) {
      const token = await ready();
      await call(`<ContinuousMove ${ptz}><ProfileToken>${token}</ProfileToken><Velocity><PanTilt xmlns="http://www.onvif.org/ver10/schema" x="${x}" y="${y}"/></Velocity></ContinuousMove>`);
    },
    async stop() {
      const token = await ready();
      await call(`<Stop ${ptz}><ProfileToken>${token}</ProfileToken><PanTilt>true</PanTilt><Zoom>true</Zoom></Stop>`);
    },
    async status() {
      const token = await ready();
      const text = await call(`<GetStatus ${ptz}><ProfileToken>${token}</ProfileToken></GetStatus>`);
      const tag = text.match(/<[^>]*PanTilt[^>]*>/)?.[0] ?? '';
      const value = (name) => Number(tag.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1]);
      return { x: value('x'), y: value('y') };
    }
  };
}
