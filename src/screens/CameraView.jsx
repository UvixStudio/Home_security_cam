import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Settings, Mic, Volume2, VolumeX, Camera, Video, Move, History, Maximize, Minimize } from 'lucide-react';
import { Button } from '@/components/ui/button';
import LiveVideo, { grabFrame } from '@/components/LiveVideo';
import { QualityBadge, useLiveQuality } from '@/components/LiveQuality';
import PtzPad from '@/components/PtzPad';
import Presets from '@/components/Presets';
import Playback from '@/screens/Playback';
import CameraSettings from '@/screens/CameraSettings';
import ConfirmDialog from '@/components/ConfirmDialog';
import { TYPES, api } from '@/lib/devices';
import { t } from '@/lib/strings';

function Action({ icon: Icon, label, active, halo, dimmed, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-14 flex-col items-center gap-1.5 text-[11px] font-medium ${halo ? 'text-primary' : 'text-muted-foreground'} ${dimmed ? 'opacity-40' : ''}`}>
      <span
        className={`grid size-12 place-items-center rounded-full border transition active:scale-95 ${active ? 'bg-primary text-primary-foreground' : 'surface bg-card text-foreground'} ${
          halo ? 'border-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_22%,transparent),0_0_22px_color-mix(in_oklab,var(--primary)_55%,transparent)]' : ''
        }`}
      >
        <Icon className="size-5" />
      </span>
      {label}
    </button>
  );
}

export default function CameraView({ device, onBack, onRemove, onChange, onToast }) {
  const type = TYPES[device.type] ?? {};
  const canMove = type.ptz;
  const flipped = !!device.flipped;
  const [doomed, setDoomed] = useState(null);
  const [muted, setMuted] = useState(true);
  const [full, setFull] = useState(false);
  const [panel, setPanel] = useState(true);
  const [playback, setPlayback] = useState(false);
  const [settings, setSettings] = useState(false);
  const [presets, setPresets] = useState([]);
  const video = useRef(null);
  const quality = device.quality ?? 'auto';
  const { stream, received, session } = useLiveQuality(quality, type, video);
  const ip = device.ip;

  // An inverted picture means the arrows must be inverted too.
  const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const drive = (direction) => api('ptz', { ip, direction: (flipped && OPPOSITE[direction]) || direction }).catch(() => onToast(t.camera.moveFailed));
  const holdMove = async () => {
    const { limit } = (await drive('hold')) ?? {};
    if (limit) onToast(t.camera.limit);
    return limit;
  };

  async function preset(body) {
    try {
      const data = await api('presets', { ip, ...body });
      if (data.presets) setPresets(data.presets);
      return true;
    } catch {
      onToast(t.camera.presetFailed);
      return false;
    }
  }

  useEffect(() => {
    if (canMove) preset({ action: 'list' });
  }, [ip]);

  async function takeSnapshot() {
    const image = grabFrame(video.current, 4096, flipped);
    if (!image) return onToast(t.camera.noPicture);
    try {
      await api('snapshot', { ip, image });
      onToast(t.camera.snapshotSaved);
    } catch {
      onToast(t.camera.snapshotFailed);
    }
  }

  async function savePreset(name) {
    if (await preset({ action: 'save', name, image: grabFrame(video.current, 320, flipped) })) onToast(t.camera.presetSaved(name));
  }

  const soon = (what) => () => onToast(t.camera.soon(what));

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-background app-bg">
      <div className="mx-auto flex min-h-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Button variant="ghost" size="icon-lg" aria-label={t.camera.back} onClick={onBack}>
            <ArrowLeft />
          </Button>
          <div className="min-w-0 flex-1 text-center">
            <div className="truncate text-lg font-semibold">{device.name}</div>
          </div>
          <Button variant="ghost" size="icon-lg" aria-label={t.camera.settings} onClick={() => setSettings(true)}>
            <Settings />
          </Button>
        </header>

        {/* Full screen is done in CSS: the Android WebView refuses the browser's own full screen. The player
            stays in place, so the stream is not reconnected. On an upright phone the picture is turned sideways. The frame has the picture's
            own 16:9 shape, so the buttons sit on the picture and not under the phone's system bar. */}
        <div className="relative mt-2 aspect-video w-full shrink-0">
          <div className={full ? 'fixed inset-0 z-[48] bg-black' : 'absolute inset-0 overflow-hidden bg-black'}>
            <div className={full ? 'absolute left-1/2 top-1/2 aspect-video w-[min(100dvw,177.78dvh)] -translate-x-1/2 -translate-y-1/2 portrait:w-[min(100dvh,177.78dvw)] portrait:rotate-90' : 'relative size-full'}>
              {stream ? (
                <LiveVideo key={session} stream={stream} muted={muted || playback} flipped={flipped} videoRef={video} />
              ) : (
                <div className="grid size-full place-items-center px-6 text-center text-sm text-white/70">{t.camera.noStream}</div>
              )}
              {stream && type.subStream && <QualityBadge choice={quality} received={received} onChoose={(next) => onChange({ ...device, quality: next })} />}
              {stream && (
                <button
                  type="button"
                  aria-label={full ? t.camera.exitFullScreen : t.camera.fullScreen}
                  onClick={() => setFull(!full)}
                  className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-xl bg-black/50 text-white active:scale-95"
                >
                  {full ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-between px-2 py-4">
          <Action icon={muted ? VolumeX : Volume2} label={t.camera.sound} active={!muted} onClick={() => setMuted(!muted)} />
          <Action icon={Camera} label={t.camera.snapshot} onClick={takeSnapshot} />
          <Action icon={Move} label={t.camera.pan} halo={canMove && panel} dimmed={!canMove} onClick={() => (canMove ? setPanel(!panel) : onToast(t.camera.noPtz))} />
          <Action icon={Video} label={t.camera.record} onClick={() => onToast(t.camera.recordSoon)} />
          <Action icon={Mic} label={t.camera.talk} onClick={soon(t.camera.talk)} />
          <Action icon={History} label={t.camera.playbackShort} onClick={() => setPlayback(true)} />
        </div>

        {canMove && panel && (
          <section className="pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto w-52 py-2">
              <PtzPad onMove={drive} onHold={holdMove} onStop={() => drive('stop')} />
            </div>
            <Presets presets={presets} onGoto={(p) => preset({ action: 'goto', id: p.id })} onSave={savePreset} onRemove={setDoomed} />
          </section>
        )}
        {!canMove && <p className="px-8 py-10 text-center text-sm text-muted-foreground">{t.camera.noPtz}</p>}
      </div>

      {playback && <Playback device={device} onBack={() => setPlayback(false)} onToast={onToast} />}

      {settings && <CameraSettings device={device} onBack={() => setSettings(false)} onChange={onChange} onRemove={onRemove} onToast={onToast} />}

      <ConfirmDialog
        open={!!doomed}
        title={t.device.confirmRemove(doomed?.name ?? '')}
        onCancel={() => setDoomed(null)}
        onConfirm={() => {
          preset({ action: 'remove', id: doomed.id });
          setDoomed(null);
        }}
      />
    </div>
  );
}
