import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { t } from '@/lib/strings';

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const megabytes = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

// Plays one recorded clip in a loop, with a YouTube-like line: yellow fill over see-through white.
// Give it key={clip.url}.
export default function ClipPlayer({ clip, speed, flipped }) {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  // The files are written as a stream, so the player may not know their length; the list does.
  const [length, setLength] = useState(clip.length);
  const share = Math.min(1, at / length) * 100;
  // The controls fade out while playing; a tap on the video brings them back.
  const [shown, setShown] = useState(true);
  // Bumped on every use of the controls, to restart the countdown.
  const [touched, setTouched] = useState(0);

  useEffect(() => {
    if (!shown || !playing) return;
    const timer = setTimeout(() => setShown(false), 2500);
    return () => clearTimeout(timer);
  }, [shown, playing, touched]);

  useEffect(() => {
    video.current.playbackRate = speed;
  }, [speed]);

  // Follows the video every frame, so the line moves smoothly.
  useEffect(() => {
    let frame = requestAnimationFrame(function follow() {
      setAt(video.current.currentTime);
      frame = requestAnimationFrame(follow);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggle = () => (video.current.paused ? video.current.play() : video.current.pause());
  const readLength = () => {
    const { duration } = video.current;
    if (Number.isFinite(duration) && duration > 0) setLength(duration);
  };

  return (
    <>
      <video
        ref={video}
        src={clip.url}
        autoPlay
        loop
        muted
        playsInline
        onClick={() => setShown((s) => !s)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={readLength}
        onDurationChange={readLength}
        className={`size-full ${flipped ? 'rotate-180' : ''}`}
      />
      <div
        onPointerDown={() => setTouched((n) => n + 1)}
        onPointerMove={(e) => e.buttons && setTouched((n) => n + 1)}
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-4 text-xs text-white transition-opacity duration-500 ${shown ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <div className="relative h-4">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/35">
            <div className="h-full rounded-full bg-amber-400" style={{ width: `${share}%` }} />
          </div>
          <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400" style={{ left: `${share}%` }} />
          {/* Invisible, on top: it takes the finger. */}
          <input
            type="range"
            aria-label={t.player.position}
            min={0}
            max={length}
            step={0.1}
            value={Math.min(at, length)}
            onChange={(e) => {
              video.current.currentTime = Number(e.target.value);
              setAt(Number(e.target.value));
            }}
            className="absolute inset-0 w-full opacity-0"
          />
        </div>
        <div className="flex items-center gap-2 pb-1">
          <button type="button" aria-label={playing ? t.player.pause : t.player.play} onClick={toggle} className="-ml-1 grid size-8 shrink-0 place-items-center">
            {playing ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}
          </button>
          <span className="tabular-nums">
            {clock(at)} / {clock(length)}
          </span>
          <span className="ml-auto tabular-nums text-white/60">{megabytes(clip.size)}</span>
        </div>
      </div>
    </>
  );
}
