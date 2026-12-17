import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { t } from '@/lib/strings';

const STUCK_AFTER_MS = 8000;
// Where the phone says it is on mobile data, Auto starts with the small stream.
const onMobileData = () => navigator.connection?.type === 'cellular';

// Turns the chosen quality (auto / high / low) into the stream to play, and watches what really arrives.
export function useLiveQuality(choice, type, video) {
  const [mobile, setMobile] = useState(onMobileData);
  // Set when Auto gave up on the big stream because the picture stopped.
  const [struggled, setStruggled] = useState(false);
  const [received, setReceived] = useState('waiting');
  // Bumped to make the player connect again.
  const [session, setSession] = useState(0);

  const low = choice === 'low' || (choice === 'auto' && (mobile || struggled));
  const stream = low && type.subStream ? type.subStream : type.stream;

  useEffect(() => {
    const changed = () => {
      setMobile(onMobileData());
      setStruggled(false);
      // The old connection does not survive moving between Wi-Fi and mobile data.
      setSession((n) => n + 1);
    };
    navigator.connection?.addEventListener('change', changed);
    window.addEventListener('online', changed);
    return () => {
      navigator.connection?.removeEventListener('change', changed);
      window.removeEventListener('online', changed);
    };
  }, []);

  useEffect(() => setStruggled(false), [choice]);

  useEffect(() => {
    setReceived('waiting');
    let last = 0;
    let movedAt = Date.now();
    const timer = setInterval(() => {
      const element = video.current;
      // A hidden app pauses the video; that is not a bad connection.
      if (document.hidden) {
        movedAt = Date.now();
      } else if (element?.videoWidth && element.currentTime !== last) {
        last = element.currentTime;
        movedAt = Date.now();
        setReceived(element.videoWidth >= 1000 ? 'high' : 'low');
      } else if (Date.now() - movedAt > STUCK_AFTER_MS) {
        setReceived('stuck');
        if (choice === 'auto') setStruggled(true);
        setSession((n) => n + 1);
        movedAt = Date.now();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [stream, choice]);

  return { stream, received, session };
}

// Traffic-light colours.
const DOT = { high: 'bg-emerald-400', low: 'bg-amber-400', stuck: 'bg-red-500', waiting: 'bg-white/50' };

export function QualityBadge({ choice, received, onChoose }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="absolute right-3 top-3 flex flex-col items-end gap-1 text-xs text-white">
      <button type="button" aria-label={t.quality.label} aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 active:scale-95">
        <span className={`size-2.5 rounded-full ${DOT[received]}`} />
        {t.quality[received]}
        {choice === 'auto' && <span className="text-white/60">{t.quality.auto}</span>}
      </button>
      {open && (
        <div className="w-32 overflow-hidden rounded-xl border border-white/15 bg-black/80 py-1">
          {['auto', 'high', 'low'].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={choice === option}
              onClick={() => {
                onChoose(option);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between px-3 py-2 text-sm"
            >
              {t.quality[option]}
              {choice === option && <Check className="size-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
