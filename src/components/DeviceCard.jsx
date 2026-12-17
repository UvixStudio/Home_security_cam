import { t } from '@/lib/strings';
import { Video, Plug, ToggleRight, CircleHelp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { categoryOf, typeLabel } from '@/lib/devices';

const ICONS = { camera: Video, plug: Plug, switch: ToggleRight };

export default function DeviceCard({ device, onOpen }) {
  const Icon = ICONS[categoryOf(device)] ?? CircleHelp;
  return (
    <button
      type="button"
      onClick={() => onOpen(device)}
      className="flex flex-col items-start gap-3 rounded-3xl surface border bg-card p-4 text-start shadow-sm transition active:scale-[0.97]"
    >
      <div className="flex w-full items-start justify-between">
        <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <Icon className="size-7" />
        </span>
        {device.demo ? (
          <Badge variant="secondary">{t.device.sample}</Badge>
        ) : (
          <span className="mt-1 size-2.5 rounded-full bg-emerald-500" aria-label={t.device.connected} />
        )}
      </div>
      <div>
        <div className="text-base font-semibold">{device.name}</div>
        <div className="text-sm text-muted-foreground" dir="ltr">
          {typeLabel(device)} · {device.ip}
        </div>
      </div>
    </button>
  );
}
