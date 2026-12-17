import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/strings';

const HOUR = 96; // pixels per hour on the timeline
const SPEEDS = [1, 2, 4, 8, 16];
const HOURS = Array.from({ length: 25 }, (_, h) => h);
const pad = (n) => String(n).padStart(2, '0');
const dateLabel = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeLabel = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
const secondsNow = () => {
  const d = new Date();
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
};

// Opens on today at the current time. Recordings and motion marks come once a recording source exists.
export default function Playback({ onBack, onToast }) {
  const [day, setDay] = useState(() => new Date());
  const [seconds, setSeconds] = useState(secondsNow);
  const [speed, setSpeed] = useState(1);
  const track = useRef(null);
  const isToday = dateLabel(day) === dateLabel(new Date());

  useLayoutEffect(() => {
    track.current.scrollLeft = (seconds / 3600) * HOUR;
  }, []);

  const shiftDay = (delta) => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + delta));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background app-bg">
      <div className="mx-auto max-w-md">
        <header className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Button variant="ghost" size="icon-lg" aria-label={t.camera.back} onClick={onBack}>
            <ArrowLeft />
          </Button>
          <div className="flex flex-1 justify-center gap-6 pr-14 text-lg font-semibold">
            <span className="border-b-2 border-primary pb-1 text-primary">{t.camera.playback}</span>
            <button type="button" className="pb-1 text-muted-foreground" onClick={() => onToast(t.camera.soon(t.camera.download))}>
              {t.camera.download}
            </button>
          </div>
        </header>

        <div className="relative mt-2 grid aspect-video place-items-center bg-black text-sm text-white/60">
          {t.camera.noRecordings}
          <button
            type="button"
            onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
            className="absolute right-3 top-3 rounded-lg border border-white/30 px-3 py-1.5 text-white"
          >
            {t.camera.speed} {speed}x
          </button>
        </div>

        <div className="flex items-center justify-center gap-4 py-5">
          <Button variant="ghost" size="icon" aria-label={t.camera.previousDay} onClick={() => shiftDay(-1)}>
            <ChevronLeft />
          </Button>
          <div className="text-xl font-semibold tabular-nums">{dateLabel(day)}</div>
          <Button variant="ghost" size="icon" aria-label={t.camera.nextDay} disabled={isToday} onClick={() => shiftDay(1)}>
            <ChevronRight />
          </Button>
        </div>

        <div className="relative">
          <div className="mx-auto mb-2 w-fit rounded-lg border bg-card px-3 py-1 font-semibold tabular-nums">{timeLabel(seconds)}</div>
          <div
            ref={track}
            aria-label={t.camera.timeline}
            className="flex overflow-x-auto [scrollbar-width:none]"
            onScroll={(e) => setSeconds(Math.min(86399, Math.max(0, Math.round((e.currentTarget.scrollLeft / HOUR) * 3600))))}
          >
            <div className="w-1/2 shrink-0" />
            <div className="relative h-24 shrink-0" style={{ width: 24 * HOUR }}>
              <div className="absolute inset-x-0 bottom-0 h-16 bg-card" />
              {HOURS.map((h) => (
                <div key={h} className="absolute top-0 h-full w-0" style={{ left: h * HOUR }}>
                  <div className="-translate-x-1/2 text-xs text-muted-foreground tabular-nums">{pad(h)}:00</div>
                  <div className="absolute bottom-0 h-16 w-px bg-border" />
                </div>
              ))}
            </div>
            <div className="w-1/2 shrink-0" />
          </div>
          <div className="pointer-events-none absolute bottom-0 left-1/2 h-[4.5rem] w-0.5 -translate-x-1/2 bg-primary" />
        </div>
      </div>
    </div>
  );
}
