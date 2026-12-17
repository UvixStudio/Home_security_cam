import { t } from '@/lib/strings';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VERSION } from '@/lib/devices';

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between py-3">
      <span>{label}</span>
      <span className="text-muted-foreground" dir="ltr">{value}</span>
    </div>
  );
}

export default function SettingsScreen() {
  return (
    <div className="px-4 pt-6">
      <h1 className="text-3xl font-bold">{t.settings.title}</h1>
      <div className="mt-5 divide-y rounded-3xl bg-card px-5 shadow-sm">
        <Row label={t.settings.version} value={VERSION} />
        <Row label={t.settings.server} value="localhost:1984" />
      </div>
      <Button variant="outline" size="lg" className="mt-5 w-full rounded-2xl" onClick={() => location.reload()}>
        <RefreshCw /> {t.settings.reload}
      </Button>
    </div>
  );
}
