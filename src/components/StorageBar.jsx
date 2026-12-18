import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import { api } from '@/lib/devices';
import { t } from '@/lib/strings';

const size = (bytes) => (bytes < 1e9 ? `${Math.round(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(1)} GB`);

// How full the recordings folder is: green while there is plenty of room, yellow from 60%, red from 85%.
// The + changes how much it may take.
export default function StorageBar({ storage, onChange, onToast }) {
  const { used, max, free, limitGb } = storage;
  const [editing, setEditing] = useState(false);
  const [gb, setGb] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [days, setDays] = useState('7');
  const [deleting, setDeleting] = useState(false);
  const keep = Math.round(Number(days));
  const share = Math.min(1, used / max);
  const colour = share >= 0.85 ? 'bg-red-500' : share >= 0.6 ? 'bg-amber-400' : 'bg-primary';
  const chosen = Math.round(Number(gb));
  const valid = chosen >= 1 && chosen <= limitGb;

  const openLimit = () => {
    setGb(String(Math.round(max / 1e9)));
    setEditing(true);
  };
  const clean = () => {
    setDeleting(false);
    api('storage', { keepDays: keep })
      .then(({ storage }) => {
        onChange(storage);
        setCleaning(false);
      })
      .catch(() => onToast(t.storage.failed));
  };

  const save = () => {
    setConfirming(false);
    api('storage', { maxGb: chosen })
      .then(({ storage }) => {
        onChange(storage);
        setEditing(false);
      })
      .catch(() => onToast(t.storage.failed));
  };

  return (
    <div className="shrink-0 pb-3 pl-4 pr-2">
      <div className="flex items-center gap-2">
      <div className="flex-1">
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>{t.storage.title}</span>
          <span className="tabular-nums">
            {size(used)} / {Math.round(max / 1e9)} GB
          </span>
        </div>
        <div role="progressbar" aria-label={t.storage.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className={`h-full rounded-full ${colour}`} style={{ width: `${share * 100}%`, minWidth: used ? 6 : 0 }} />
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="text-white"
        aria-label={t.storage.change}
        onClick={openLimit}
      >
        <Plus className="size-5" />
      </Button>
      </div>
      {share >= 0.85 && (
        <div role="alert" className="mr-2 mt-2 rounded-2xl border border-red-500/40 bg-red-500/10 p-3 text-xs">
          <p>{t.storage.almostFull}</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" className="rounded-xl" onClick={openLimit}>
              {t.storage.increase}
            </Button>
            <Button size="sm" variant="secondary" className="rounded-xl" onClick={() => setCleaning(true)}>
              {t.storage.clean}
            </Button>
          </div>
        </div>
      )}

      <Modal open={cleaning} onClose={() => setCleaning(false)} title={t.storage.clean}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (keep >= 1) setDeleting(true);
          }}
        >
          <label className="flex items-center justify-center gap-2 text-sm">
            {t.storage.keep}
            <input type="number" inputMode="numeric" min={1} value={days} onChange={(e) => setDays(e.target.value)} className="w-20 rounded-2xl border bg-background px-3 py-2 text-center text-xl font-semibold tabular-nums" />
            {t.storage.days}
          </label>
          <Button type="submit" variant="destructive" className="mt-4 w-full rounded-2xl" disabled={!(keep >= 1)}>
            {t.storage.delete}
          </Button>
        </form>
      </Modal>
      <ConfirmDialog open={deleting} title={t.storage.confirmClean(keep)} confirmLabel={t.storage.delete} onConfirm={clean} onCancel={() => setDeleting(false)} />

      <Modal open={editing} onClose={() => setEditing(false)} title={t.storage.change}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            // A smaller limit than what is already saved deletes the oldest recordings.
            if (chosen * 1e9 < used) setConfirming(true);
            else save();
          }}
        >
          <div className="flex items-baseline justify-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={limitGb}
              aria-label={t.storage.amount}
              value={gb}
              onChange={(e) => setGb(e.target.value)}
              className="w-28 rounded-2xl border bg-background px-3 py-2 text-center text-2xl font-semibold tabular-nums"
            />
            <span className="text-muted-foreground">GB</span>
          </div>
          <input type="range" min={1} max={limitGb} value={valid ? chosen : 1} aria-label={t.storage.amount} onChange={(e) => setGb(e.target.value)} className="mt-4 w-full accent-primary" />
          <p className="mt-2 text-center text-xs text-muted-foreground">{t.storage.room(limitGb, Math.round(free / 1e9))}</p>
          <Button type="submit" className="mt-4 w-full rounded-2xl" disabled={!valid}>
            {t.storage.save}
          </Button>
        </form>
      </Modal>
      <ConfirmDialog open={confirming} title={t.storage.confirmShrink(chosen)} confirmLabel={t.storage.confirm} onConfirm={save} onCancel={() => setConfirming(false)} />
    </div>
  );
}
