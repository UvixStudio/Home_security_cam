import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { t } from '@/lib/strings';

// Three and a half slots fit the screen, so it is obvious the row scrolls.
const MIN_SLOTS = 4;
const SLOT = 'w-[27.5%] shrink-0';

// First CamN that isn't taken.
function nextName(presets) {
  let n = 1;
  while (presets.some((p) => p.name === `Cam${n}`)) n += 1;
  return `Cam${n}`;
}

export default function Presets({ presets, onGoto, onSave, onRemove }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const placeholder = nextName(presets);
  // There is always at least one free slot after the saved ones.
  const empty = Math.max(1, MIN_SLOTS - presets.length);

  function open() {
    setName('');
    setAdding(true);
  }

  function submit(event) {
    event.preventDefault();
    onSave(name.trim() || placeholder);
    setAdding(false);
  }

  return (
    <>
      <div className="flex items-center gap-3 px-6">
        <span className="h-px flex-1 bg-linear-to-r from-transparent to-primary/70" />
        <h3 className="text-xs font-semibold tracking-wide text-primary">{t.camera.presets}</h3>
        <span className="h-px flex-1 bg-linear-to-r from-primary/70 to-transparent" />
      </div>
      <div className="flex items-center gap-2.5 overflow-x-auto px-4 pb-3 pt-2.5">
        {presets.map((p) => (
          <div key={p.id} className={`relative ${SLOT}`}>
            <button type="button" onClick={() => onGoto(p)} className="block w-full overflow-hidden rounded-2xl border bg-muted transition active:scale-95">
              {p.image ? <img src={p.image} alt="" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3]" />}
              <div className="truncate px-2 py-1 text-xs font-medium">{p.name}</div>
            </button>
            <button
              type="button"
              aria-label={t.camera.removePreset(p.name)}
              onClick={() => onRemove(p)}
              className="absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full border bg-card text-muted-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={t.camera.savePreset}
            onClick={open}
            className={`surface grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-primary/25 text-primary/50 transition active:scale-95 ${SLOT}`}
          >
            <Plus className="size-6" />
          </button>
        ))}
      </div>

      <Sheet open={adding} onOpenChange={setAdding}>
        <SheetContent side="top" className="rounded-b-3xl p-5">
          <SheetHeader className="p-0">
            <SheetTitle className="text-xl">{t.camera.savePreset}</SheetTitle>
          </SheetHeader>
          <form onSubmit={submit} className="space-y-4">
            <Input aria-label={t.add.name} value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} maxLength={30} autoComplete="off" className="h-12 placeholder:text-muted-foreground/50" />
            <Button type="submit" size="lg" className="w-full rounded-2xl">{t.add.save}</Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
