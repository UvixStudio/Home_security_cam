import { t } from '@/lib/strings';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import DeviceCard from '@/components/DeviceCard';
import { CATEGORIES, DEMO, categoryOf } from '@/lib/devices';

export default function Home({ devices, onOpen, onToast }) {
  const [filter, setFilter] = useState('all');
  const all = [...devices, ...DEMO];
  const shown = filter === 'all' ? all : all.filter((d) => categoryOf(d) === filter);

  const open = (device) => (device.demo ? onToast(t.home.demoToast) : onOpen(device));

  return (
    <div className="px-4 pt-6">
      <h1 className="text-3xl font-bold">{t.home.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.home.connected(devices.length)}</p>

      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((c) => (
          <Button
            key={c.id}
            variant={filter === c.id ? 'default' : 'secondary'}
            className="h-11 shrink-0 rounded-full px-5"
            onClick={() => setFilter(c.id)}
          >
            {c.label}
          </Button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {shown.map((d) => (
          <DeviceCard key={d.id} device={d} onOpen={open} />
        ))}
      </div>
    </div>
  );
}
