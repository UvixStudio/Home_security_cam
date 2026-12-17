import { useEffect, useRef, useState } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { t } from '@/lib/strings';

// Each zone is a triangle of the surface; the glow fades in from its outer edge.
const ZONES = [
  { id: 'up', icon: ChevronUp, clip: 'polygon(0 0, 100% 0, 50% 50%)', glow: 'ellipse 75% 55% at 50% 0%', at: 'top-4 left-1/2 -translate-x-1/2', nudge: 'translate(0, -18px)' },
  { id: 'right', icon: ChevronRight, clip: 'polygon(100% 0, 100% 100%, 50% 50%)', glow: 'ellipse 55% 75% at 100% 50%', at: 'right-4 top-1/2 -translate-y-1/2', nudge: 'translate(18px, 0)' },
  { id: 'down', icon: ChevronDown, clip: 'polygon(0 100%, 100% 100%, 50% 50%)', glow: 'ellipse 75% 55% at 50% 100%', at: 'bottom-4 left-1/2 -translate-x-1/2', nudge: 'translate(0, 18px)' },
  { id: 'left', icon: ChevronLeft, clip: 'polygon(0 0, 0 100%, 50% 50%)', glow: 'ellipse 55% 75% at 0% 50%', at: 'left-4 top-1/2 -translate-y-1/2', nudge: 'translate(-18px, 0)' }
];

const HOLD_EVERY_MS = 600;

export default function PtzPad({ disabled, onMove, onHold, onStop }) {
  const [active, setActive] = useState(null);
  const held = useRef(null);
  const timer = useRef(null);
  const stopRef = useRef(onStop);
  stopRef.current = onStop;

  // Tells the server the finger is still down, until release or until the camera reports its limit.
  function keepAlive(press) {
    timer.current = setTimeout(async () => {
      const limit = await onHold();
      if (held.current !== press) return;
      if (limit) release(press.id);
      else keepAlive(press);
    }, HOLD_EVERY_MS);
  }

  function press(id) {
    if (disabled || held.current) return;
    const press = { id };
    held.current = press;
    setActive(id);
    onMove(id);
    keepAlive(press);
  }

  // With an id, only that direction is released: focus leaving the previously pressed button
  // must not cancel the new press.
  function release(id) {
    if (!held.current || (typeof id === 'string' && held.current.id !== id)) return;
    clearTimeout(timer.current);
    held.current = null;
    setActive(null);
    stopRef.current();
  }

  // Never leave the motor running when the screen closes or the app goes to the background.
  useEffect(() => {
    document.addEventListener('visibilitychange', release);
    return () => {
      document.removeEventListener('visibilitychange', release);
      release();
    };
  }, []);

  return (
    <div
      dir="ltr"
      className={cn(
        'relative mx-auto aspect-square w-full touch-none select-none overflow-hidden rounded-[2.75rem] surface border bg-card shadow-sm',
        disabled && 'opacity-40'
      )}
      onContextMenu={(e) => e.preventDefault()}
    >
      {ZONES.map(({ id, icon: Icon, clip, glow, at }) => (
        <div key={id}>
          <div
            aria-hidden="true"
            className={cn('pointer-events-none absolute inset-0 transition-opacity', active === id ? 'opacity-100 duration-100' : 'opacity-0 duration-500')}
            style={{ background: `radial-gradient(${glow}, color-mix(in oklab, var(--primary) 75%, transparent), transparent 100%)` }}
          />
          <Icon
            aria-hidden="true"
            className={cn('pointer-events-none absolute size-9 transition', at, active === id ? 'text-primary scale-125' : 'text-muted-foreground')}
          />
          <button
            type="button"
            disabled={disabled}
            aria-label={t.camera[id]}
            className="absolute inset-0 cursor-pointer outline-none focus-visible:bg-primary/10 disabled:cursor-default"
            style={{ clipPath: clip }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              press(id);
            }}
            onPointerUp={() => release(id)}
            onPointerCancel={() => release(id)}
            onLostPointerCapture={() => release(id)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && press(id)}
            onKeyUp={() => release(id)}
            onBlur={() => release(id)}
          />
        </div>
      ))}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -ml-8 -mt-8 size-16 rounded-full border bg-linear-to-b from-card to-secondary shadow-md transition-transform duration-200"
        style={{ transform: ZONES.find((z) => z.id === active)?.nudge }}
      />
    </div>
  );
}
