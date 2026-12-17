import { useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Video, Wifi, ChevronDown, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import ConfirmDialog from '@/components/ConfirmDialog';
import { TYPES, api, typeLabel } from '@/lib/devices';
import { t } from '@/lib/strings';

const s = t.cameraSettings;

function Section({ title, children }) {
  return (
    <section className="mt-6">
      {title && <h2 className="mb-2 px-2 text-xs font-semibold tracking-wide text-primary">{title}</h2>}
      <div className="surface divide-y rounded-3xl border bg-card px-5">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-3">
      <div>
        <div>{label}</div>
        {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
      </div>
      <div className="shrink-0 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

function Switch({ checked, label, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`h-8 w-14 rounded-full p-1 transition ${checked ? 'bg-primary' : 'bg-muted'}`}
    >
      <span className={`block size-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : ''}`} />
    </button>
  );
}

export default function CameraSettings({ device, onBack, onChange, onRemove, onToast }) {
  const type = TYPES[device.type] ?? {};
  // null = still asking, false = no answer.
  const [info, setInfo] = useState(type.onvif ? null : false);
  const [details, setDetails] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [removing, setRemoving] = useState(false);
  const quality = device.quality ?? 'high';

  useEffect(() => {
    if (!type.onvif) return;
    api('info', { ip: device.ip })
      .then((data) => setInfo(data.info))
      .catch(() => setInfo(false));
  }, [device.ip]);

  function rename(event) {
    event.preventDefault();
    if (name.trim()) onChange({ ...device, name: name.trim() });
    setRenaming(false);
  }

  const status = info === null ? s.checking : info ? s.online : type.onvif ? s.offline : '—';

  return (
    <div className="app-bg fixed inset-0 z-[45] overflow-y-auto bg-background pb-10">
      <div className="mx-auto max-w-md px-4">
        <header className="-mx-1 flex items-center gap-2 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Button variant="ghost" size="icon-lg" aria-label={t.camera.back} onClick={onBack}>
            <ArrowLeft />
          </Button>
          <h1 className="flex-1 pr-14 text-center text-lg font-semibold">{s.title}</h1>
        </header>

        <div className="mt-4 flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-3xl border border-primary/30 bg-primary/15 text-primary">
            <Video className="size-8" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xl font-semibold">{device.name}</div>
            <div className="text-sm text-muted-foreground">{info?.model ?? typeLabel(device)}</div>
          </div>
          <Button
            variant="secondary"
            size="icon"
            aria-label={s.rename}
            onClick={() => {
              setName(device.name);
              setRenaming(true);
            }}
          >
            <Pencil />
          </Button>
        </div>

        <Section>
          <button type="button" className="flex min-h-14 w-full items-center justify-between" aria-expanded={details} onClick={() => setDetails(!details)}>
            {s.info}
            <ChevronDown className={`size-5 text-muted-foreground transition ${details ? 'rotate-180' : ''}`} />
          </button>
          {details &&
            (info ? (
              <>
                <Row label={s.model}>{`${info.manufacturer} ${info.model}`}</Row>
                <Row label={s.firmware}>
                  <span className="block max-w-44 text-right">{info.firmware}</span>
                </Row>
                <Row label={s.serial}>{info.serial}</Row>
              </>
            ) : (
              <p className="py-4 text-sm text-muted-foreground">{info === null ? s.checking : s.noInfo}</p>
            ))}
        </Section>

        <Section title={s.network}>
          <Row label={s.connection}>
            <span className={`flex items-center gap-2 ${info ? 'text-primary' : ''}`}>
              <Wifi className="size-4" /> {status}
            </span>
          </Row>
          <Row label={s.ip}>{device.ip}</Row>
          {info?.mac && <Row label={s.mac}>{info.mac}</Row>}
          {info && <Row label={s.response}>{info.responseMs} ms</Row>}
        </Section>

        <Section title={s.video}>
          <Row label={s.flip} hint={s.flipHint}>
            <Switch checked={!!device.flipped} label={s.flip} onChange={(flipped) => onChange({ ...device, flipped })} />
          </Row>
          {type.subStream && (
            <Row label={s.quality}>
              <div className="flex rounded-full bg-muted p-1">
                {['high', 'low'].map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={quality === q}
                    onClick={() => onChange({ ...device, quality: q })}
                    className={`rounded-full px-4 py-1.5 ${quality === q ? 'bg-primary font-semibold text-primary-foreground' : ''}`}
                  >
                    {s[q]}
                  </button>
                ))}
              </div>
            </Row>
          )}
        </Section>

        <Section title={s.more}>
          {[s.storage, s.detection, s.privacy, s.led].map((label) => (
            <button key={label} type="button" className="flex min-h-14 w-full items-center justify-between opacity-60" onClick={() => onToast(t.camera.soon(label))}>
              {label}
              <span className="text-xs text-muted-foreground">{s.soon}</span>
            </button>
          ))}
        </Section>

        <Button variant="destructive" size="lg" className="mt-8 w-full rounded-2xl" onClick={() => setRemoving(true)}>
          <Trash2 /> {t.camera.remove}
        </Button>
      </div>

      <Sheet open={renaming} onOpenChange={setRenaming}>
        <SheetContent side="top" className="rounded-b-3xl p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="text-xl">{s.rename}</SheetTitle>
          </SheetHeader>
          <form onSubmit={rename} className="space-y-4">
            <Input aria-label={t.add.name} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" className="h-12" />
            <Button type="submit" size="lg" className="w-full rounded-2xl">{t.add.save}</Button>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={removing} title={t.device.confirmRemove(device.name)} onCancel={() => setRemoving(false)} onConfirm={onRemove} />
    </div>
  );
}
