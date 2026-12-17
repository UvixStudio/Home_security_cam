import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Settings, Mic, Volume2, VolumeX, Camera, Video, Move, History, HardDrive, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import LiveVideo, { grabFrame } from '@/components/LiveVideo';
import PtzPad from '@/components/PtzPad';
import Presets from '@/components/Presets';
import Playback from '@/screens/Playback';
import { TYPES, api } from '@/lib/devices';
import { t } from '@/lib/strings';

function Action({ icon: Icon, label, active, halo, dimmed, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-14 flex-col items-center gap-1.5 text-[11px] font-medium ${halo ? 'text-primary' : 'text-muted-foreground'} ${dimmed ? 'opacity-40' : ''}`}>
      <span
        className={`grid size-12 place-items-center rounded-full border transition active:scale-95 ${active ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground'} ${
          halo ? 'border-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_22%,transparent),0_0_22px_color-mix(in_oklab,var(--primary)_55%,transparent)]' : ''
        }`}
      >
        <Icon className="size-5" />
      </span>
      {label}
    </button>
  );
}

export default function CameraView({ device, onBack, onRemove, onToast }) {
  const { stream, ptz: canMove } = TYPES[device.type] ?? {};
  const [muted, setMuted] = useState(true);
  const [panel, setPanel] = useState(true);
  const [playback, setPlayback] = useState(false);
  const [settings, setSettings] = useState(false);
  const [presets, setPresets] = useState([]);
  const video = useRef(null);
  const ip = device.ip;

  const drive = (direction) => api('ptz', { ip, direction }).catch(() => onToast(t.camera.moveFailed));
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
    const image = grabFrame(video.current, 4096);
    if (!image) return onToast(t.camera.noPicture);
    try {
      await api('snapshot', { ip, image });
      onToast(t.camera.snapshotSaved);
    } catch {
      onToast(t.camera.snapshotFailed);
    }
  }

  async function savePreset(name) {
    if (await preset({ action: 'save', name, image: grabFrame(video.current, 320) })) onToast(t.camera.presetSaved(name));
  }

  function removePreset(p) {
    if (confirm(t.device.confirmRemove(p.name))) preset({ action: 'remove', id: p.id });
  }

  const soon = (what) => () => onToast(t.camera.soon(what));

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-background">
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

        <div className="mt-2 aspect-video w-full shrink-0 overflow-hidden bg-black">
          {stream ? (
            <LiveVideo stream={stream} muted={muted || playback} videoRef={video} />
          ) : (
            <div className="grid size-full place-items-center px-6 text-center text-sm text-white/70">{t.camera.noStream}</div>
          )}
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
            <Presets presets={presets} onGoto={(p) => preset({ action: 'goto', id: p.id })} onSave={savePreset} onRemove={removePreset} />
          </section>
        )}
        {!canMove && <p className="px-8 py-10 text-center text-sm text-muted-foreground">{t.camera.noPtz}</p>}
      </div>

      {playback && <Playback onBack={() => setPlayback(false)} onToast={onToast} />}

      <Sheet open={settings} onOpenChange={setSettings}>
        <SheetContent side="bottom" className="rounded-t-3xl p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="text-xl">{t.camera.settings}</SheetTitle>
          </SheetHeader>
          <div className="flex items-center gap-3 rounded-2xl border p-4">
            <HardDrive className="size-6 text-muted-foreground" />
            <div>
              <div className="font-medium">{t.camera.storage}</div>
              <div className="text-sm text-muted-foreground">{t.camera.storageUnknown}</div>
            </div>
          </div>
          <Button variant="destructive" size="lg" className="w-full rounded-2xl" onClick={onRemove}>
            <Trash2 /> {t.camera.remove}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  );
}
