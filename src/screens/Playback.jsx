import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/strings';

const HOUR = 720; // pixels per hour: 12 per minute, so single minutes can be picked with a finger
const DAY = 24 * 60 * 60;
const SPEEDS = [1, 2, 4, 8, 16];
const MARKS = Array.from({ length: 24 * 6 + 1 }, (_, i) => i); // every ten minutes
const pad = (n) => String(n).padStart(2, '0');
const dateLabel = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}`;
const timeLabel = (s) => `${clock(s)}:${pad(s % 60)}`;
const secondsNow = () => {
  const d = new Date();
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
};
const toPixels = (s) => (s / 3600) * HOUR;

// Opens on today at the current time. Recordings and motion marks come once a recording source exists.
export default function Playback({ onBack, onToast }) {
  const [day, setDay] = useState(() => new Date());
  const [seconds, setSeconds] = useState(secondsNow);
  const [now, setNow] = useState(secondsNow);
  const [speed, setSpeed] = useState(1);
  const track = useRef(null);
  const isToday = dateLabel(day) === dateLabel(new Date());

  useLayoutEffect(() => {
    track.current.scrollLeft = toPixels(seconds);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(secondsNow()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const shiftDay = (delta) => setDay(new Date(day.getFullYear(), day.getMonth(), day.getDate() + delta));

  return (
    <div className="app-bg fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto flex h-full max-w-md flex-col">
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

        <div className="relative mt-2 grid aspect-video shrink-0 place-items-center bg-black text-sm text-white/60">
          {t.camera.noRecordings}
          <button
            type="button"
            onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
            className="absolute right-3 top-3 rounded-lg border border-white/30 px-3 py-1.5 text-white"
          >
            {t.camera.speed} {speed}x
          </button>
        </div>

        <div className="flex items-center justify-between px-4 py-4">
          <Button variant="secondary" size="icon-lg" aria-label={t.camera.previousDay} onClick={() => shiftDay(-1)}>
            <ChevronLeft />
          </Button>
          <div className="text-center tabular-nums">
            <div className="text-sm text-muted-foreground">{dateLabel(day)}</div>
            <div className="text-4xl font-semibold text-primary">{timeLabel(seconds)}</div>
          </div>
          <Button variant="secondary" size="icon-lg" aria-label={t.camera.nextDay} disabled={isToday} onClick={() => shiftDay(1)}>
            <ChevronRight />
          </Button>
        </div>

        {/* The timeline takes all the height that is left. */}
        <div className="relative min-h-56 flex-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div
            ref={track}
            aria-label={t.camera.timeline}
            className="flex h-full overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
            onScroll={(e) => setSeconds(Math.min(DAY - 1, Math.max(0, Math.round((e.currentTarget.scrollLeft / HOUR) * 3600))))}
          >
            <div className="w-1/2 shrink-0" />
            <div className="relative h-full shrink-0" style={{ width: toPixels(DAY) }}>
              <div className="surface absolute inset-x-0 bottom-0 top-8 border-y bg-card" />
              {isToday && <div className="absolute bottom-0 right-0 top-8 bg-background/70" style={{ left: toPixels(now) }} />}
              {MARKS.map((i) => (
                <div key={i} className="absolute inset-y-0 w-0" style={{ left: toPixels(i * 600) }}>
                  <div className={`w-fit -translate-x-1/2 tabular-nums ${i % 6 ? 'text-xs text-muted-foreground' : 'text-sm font-semibold'}`}>{clock(i * 600)}</div>
                  <div className={`absolute bottom-0 top-8 w-px ${i % 6 ? 'bg-border' : 'bg-primary/40'}`} />
                </div>
              ))}
            </div>
            <div className="w-1/2 shrink-0" />
          </div>
          <div className="pointer-events-none absolute bottom-4 left-1/2 top-7 w-0.5 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
        </div>
      </div>
    </div>
  );
}
