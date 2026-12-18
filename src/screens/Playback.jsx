import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import DatePicker from '@/components/DatePicker';
import StorageBar from '@/components/StorageBar';
import ClipPlayer from '@/components/ClipPlayer';
import { t } from '@/lib/strings';
import { api } from '@/lib/devices';

const HOUR = 720; // pixels per hour: 12 per minute, so single minutes can be picked with a finger
const DAY = 24 * 60 * 60;
const SPEEDS = [1, 2, 4, 8, 16];
const MARKS = Array.from({ length: 24 * 6 + 1 }, (_, i) => i); // every ten minutes
const pad = (n) => String(n).padStart(2, '0');
const dateLabel = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Shown the Israeli way: day/month/year and the short weekday.
const dateText = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} (${t.calendar.weekdays[d.getDay()]})`;
const clock = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}`;
const timeLabel = (s) => `${clock(s)}:${pad(s % 60)}`;
const secondsNow = () => {
  const d = new Date();
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
};
const toPixels = (s) => (s / 3600) * HOUR;

// Opens on today at the current time. Recordings and motion marks come once a recording source exists.
export default function Playback({ device, onBack, onToast }) {
  const [day, setDay] = useState(() => new Date());
  const [seconds, setSeconds] = useState(secondsNow);
  const [now, setNow] = useState(secondsNow);
  const [speed, setSpeed] = useState(1);
  const [picking, setPicking] = useState(false);
  const track = useRef(null);
  const isToday = dateLabel(day) === dateLabel(new Date());
  const [motion, setMotion] = useState([]);
  const [days, setDays] = useState([]);
  const [storage, setStorage] = useState(null);
  // Which clip to jump to once the shown day's list arrives: the newest one when the screen opens.
  const target = useRef('last');
  const moving = motion.find((m) => seconds >= m.from - 3 && seconds < m.from + m.length);

  useEffect(() => {
    let current = true;
    setMotion([]);
    const load = () =>
      api('recordings', { ip: device.ip, day: dateLabel(day) })
        .then(({ clips, days, storage }) => {
          if (!current) return;
          setMotion(clips);
          setDays(days);
          setStorage(storage);
          if (target.current && clips.length) {
            goTo(clips.at(target.current === 'first' ? 0 : -1));
            target.current = null;
          }
        })
        .catch(() => {}); // cameras without recordings simply show none
    load();
    const timer = setInterval(load, 5000);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [device.ip, dateLabel(day)]);

  useLayoutEffect(() => {
    track.current.scrollLeft = toPixels(seconds);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(secondsNow()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Jumps stop at today: there is nothing to watch in the future.
  const shiftDay = (delta) => {
    const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + delta);
    setDay(next > new Date() ? new Date() : next);
  };
  // A little inside the mark, so the cursor lands on the clip.
  const goTo = (clip) => {
    track.current.scrollLeft = toPixels(clip.from) + 2;
    setSeconds(clip.from);
  };
  // The yellow arrows: the neighbouring motion event, continuing into other days that have any.
  const eventArrow = (step, label, Icon) => {
    const at = motion.indexOf(moving);
    const clip = moving ? motion[at + step] : step > 0 ? motion.find((m) => m.from > seconds) : motion.findLast((m) => m.from < seconds);
    const today = dateLabel(day);
    const other = step > 0 ? days.find((d) => d > today) : days.findLast((d) => d < today);
    const jump = () => {
      if (clip) return goTo(clip);
      target.current = step > 0 ? 'first' : 'last';
      setDay(new Date(`${other}T12:00`));
    };
    return (
      <Button variant="ghost" size="icon" className="w-7 text-amber-400" aria-label={label} disabled={!clip && !other} onClick={jump}>
        <Icon className="size-6" strokeWidth={3.5} />
      </Button>
    );
  };
  const arrow = (label, Icon, delta) => (
    <Button variant="ghost" size="icon" className="w-7 text-white" aria-label={label} disabled={delta > 0 && isToday} onClick={() => shiftDay(delta)}>
      <Icon className="size-6" />
    </Button>
  );

  return (
    <div className="app-bg fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto flex h-full max-w-md flex-col">
        <header className="flex items-center gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Button variant="ghost" size="icon-lg" aria-label={t.camera.back} onClick={onBack}>
            <ArrowLeft />
          </Button>
          <div className="flex flex-1 justify-center gap-6 text-lg font-semibold">
            <span className="border-b-2 border-primary pb-1 text-primary">{t.camera.playback}</span>
            <button type="button" className="pb-1 text-muted-foreground" onClick={() => onToast(t.camera.soon(t.camera.download))}>
              {t.camera.download}
            </button>
          </div>
          <Button variant="ghost" size="icon-lg" aria-label={t.calendar.title} onClick={() => setPicking(true)}>
            <CalendarDays />
          </Button>
        </header>

        <div className="relative mt-2 grid aspect-video shrink-0 place-items-center bg-black text-sm text-white/60">
          {moving ? (
            <ClipPlayer key={moving.url} clip={moving} speed={speed} flipped={device.flipped} />
          ) : (
            t.camera.noRecordings
          )}
          <button
            type="button"
            onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
            className="absolute right-3 top-3 z-10 rounded-lg border border-white/30 px-3 py-1.5 text-white"
          >
            {t.camera.speed} {speed}x
          </button>
        </div>

        <div className="flex items-center justify-between px-1 py-4">
          <div className="flex">
            {arrow(t.calendar.previousWeek, ChevronsLeft, -7)}
            {eventArrow(-1, t.camera.previousEvent, ChevronLeft)}
            {arrow(t.camera.previousDay, ChevronLeft, -1)}
          </div>
          <div className="text-center tabular-nums">
            <div className="text-sm text-muted-foreground">{dateText(day)}</div>
            <div className="text-3xl font-semibold text-primary">{timeLabel(seconds)}</div>
          </div>
          <div className="flex">
            {arrow(t.camera.nextDay, ChevronRight, 1)}
            {eventArrow(1, t.camera.nextEvent, ChevronRight)}
            {arrow(t.calendar.nextWeek, ChevronsRight, 7)}
          </div>
        </div>

        {storage && <StorageBar storage={storage} onChange={setStorage} onToast={onToast} />}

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
              {/* Marks stay low, so the time labels and the white cursor above them stay readable. */}
              {motion.map((m) => (
                <div key={m.from} className={`absolute bottom-0 h-1/2 rounded-t-md ${m === moving ? 'bg-amber-300' : 'bg-amber-400/55'}`} style={{ left: toPixels(m.from), width: Math.max(6, toPixels(m.length)) }} onClick={() => track.current.scrollTo({ left: toPixels(m.from) + 2 })} />
              ))}
              {MARKS.map((i) => (
                <div key={i} className="absolute inset-y-0 w-0" style={{ left: toPixels(i * 600) }}>
                  <div className={`w-fit -translate-x-1/2 tabular-nums ${i % 6 ? 'text-xs text-muted-foreground' : 'text-sm font-semibold'}`}>{clock(i * 600)}</div>
                  <div className={`absolute bottom-0 top-8 w-px ${i % 6 ? 'bg-border' : 'bg-primary/40'}`} />
                </div>
              ))}
            </div>
            <div className="w-1/2 shrink-0" />
          </div>
          <div className="pointer-events-none absolute bottom-4 left-1/2 top-7 w-[3px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgb(0_0_0/0.75)]">
            <span className="absolute -top-1 left-1/2 size-3 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgb(0_0_0/0.75)]" />
          </div>
          <DatePicker
            open={picking}
            selected={day}
            onClose={() => setPicking(false)}
            onPick={(date) => {
              setDay(date);
              setPicking(false);
            }}
          />
        </div>
      </div>
    </div>
  );
}
