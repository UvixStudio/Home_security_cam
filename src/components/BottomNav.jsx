import { t } from '@/lib/strings';
import { House, Plus, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

function Tab({ icon: Icon, label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium', active ? 'text-primary' : 'text-muted-foreground')}
    >
      <Icon className="size-7" />
      {label}
    </button>
  );
}

export default function BottomNav({ screen, go }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-md items-end">
        <Tab icon={House} label={t.nav.home} active={screen === 'home'} onClick={() => go('home')} />
        <div className="flex flex-1 justify-center">
          <button
            type="button"
            onClick={() => go('add')}
            aria-label={t.nav.add}
            className="-mt-6 grid size-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition active:scale-95"
          >
            <Plus className="size-8" />
          </button>
        </div>
        <Tab icon={Settings} label={t.nav.settings} active={screen === 'settings'} onClick={() => go('settings')} />
      </div>
    </nav>
  );
}
