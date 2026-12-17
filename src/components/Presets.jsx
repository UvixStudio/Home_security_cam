import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { t } from '@/lib/strings';

// Three and a half slots fit the screen, so it is obvious the row scrolls.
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
      <h3 className="px-4 text-xs font-semibold text-primary">{t.camera.presets}</h3>
      {/* Saved positions stay packed from the left, followed by the next free slot and the add button. */}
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
        <button type="button" aria-label={t.camera.savePreset} onClick={open} className={`aspect-square rounded-2xl border-2 border-dashed ${SLOT}`} />
        <button type="button" aria-label={t.camera.savePreset} onClick={open} className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-black transition active:scale-95">
          <Plus className="size-6" strokeWidth={2.5} />
        </button>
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
