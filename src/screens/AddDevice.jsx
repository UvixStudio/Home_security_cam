import { t } from '@/lib/strings';
import { useEffect, useState } from 'react';
import { Radar, Video, Plug, CircleHelp, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { FOUND, TYPES } from '@/lib/devices';

const ICONS = { camera: Video, plug: Plug, unknown: CircleHelp };
const IP_PATTERN = '((25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(25[0-5]|2[0-4]\\d|1?\\d?\\d)';

export default function AddDevice({ onAdd, onToast }) {
  const [phase, setPhase] = useState('idle'); // idle | scanning | done
  const [picked, setPicked] = useState(null);
  const [manual, setManual] = useState(false);

  // Mockup: the real scan will run on the home server.
  useEffect(() => {
    if (phase !== 'scanning') return;
    const timer = setTimeout(() => setPhase('done'), 3000);
    return () => clearTimeout(timer);
  }, [phase]);

  function submitManual(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    onAdd({ id: Date.now(), ...data });
    setManual(false);
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="text-3xl font-bold">{t.add.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.add.subtitle}</p>

      {phase !== 'done' && (
        <div className="mt-10 flex flex-col items-center gap-6 text-center">
          <div className="relative grid size-40 place-items-center rounded-full bg-accent text-accent-foreground">
            {phase === 'scanning' && <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />}
            <Radar className="size-16" />
          </div>
          <Button size="lg" className="w-full rounded-2xl" disabled={phase === 'scanning'} onClick={() => setPhase('scanning')}>
            {phase === 'scanning' ? t.add.scanning : t.add.scan}
          </Button>
        </div>
      )}

      {phase === 'done' && (
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{t.add.found(FOUND.length)}</h2>
            <Button variant="ghost" onClick={() => setPhase('idle')}>
              {t.add.again}
            </Button>
          </div>
          {FOUND.map((f) => {
            const Icon = ICONS[f.category];
            return (
              <div key={f.id} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-sm">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-accent-foreground">
                  <Icon className="size-7" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{f.title}</div>
                  <div className="text-sm text-muted-foreground" dir="ltr">{f.ip}</div>
                  <div className="text-xs text-muted-foreground">{f.note}</div>
                </div>
                <Button onClick={() => setPicked(f)}>{t.add.add}</Button>
              </div>
            );
          })}
          <p className="text-center text-xs text-muted-foreground">{t.add.sampleNote}</p>
        </div>
      )}

      <Button variant="outline" size="lg" className="mt-8 w-full rounded-2xl" onClick={() => setManual(true)}>
        <Keyboard /> {t.add.byIp}
      </Button>

      <Sheet open={!!picked} onOpenChange={(open) => !open && setPicked(null)}>
        <SheetContent side="bottom" className="rounded-t-3xl p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="text-xl">{picked?.title}</SheetTitle>
          </SheetHeader>
          <p className="text-sm text-muted-foreground">{t.add.credentials}</p>
          <div className="space-y-2">
            <Label htmlFor="u">{t.add.username}</Label>
            <Input id="u" className="h-12" dir="ltr" autoComplete="off" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p">{t.add.password}</Label>
            <Input id="p" type="password" className="h-12" dir="ltr" autoComplete="off" />
          </div>
          <Button
            size="lg"
            className="w-full rounded-2xl"
            onClick={() => {
              setPicked(null);
              onToast(t.add.mockToast);
            }}
          >
            {t.add.connect}
          </Button>
        </SheetContent>
      </Sheet>

      <Sheet open={manual} onOpenChange={setManual}>
        <SheetContent side="bottom" className="rounded-t-3xl p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="text-xl">{t.add.byIp}</SheetTitle>
          </SheetHeader>
          <form onSubmit={submitManual} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="n">{t.add.name}</Label>
              <Input id="n" name="name" required maxLength={40} className="h-12" autoComplete="off" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t">{t.add.type}</Label>
              <select id="t" name="type" className="h-12 w-full rounded-lg border bg-background px-3 text-base">
                {Object.entries(TYPES).map(([id, type]) => (
                  <option key={id} value={id}>{type.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="i">{t.add.ip}</Label>
              <Input id="i" name="ip" required dir="ltr" inputMode="decimal" placeholder="192.168.1.20" pattern={IP_PATTERN} className="h-12" />
            </div>
            <Button type="submit" size="lg" className="w-full rounded-2xl">{t.add.save}</Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
