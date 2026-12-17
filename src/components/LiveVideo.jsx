import { useEffect, useRef } from 'react';

let player;
// go2rtc's own player, loaded through the dev-server proxy so the app can reach its <video>.
const loadPlayer = () => {
  const url = '/go2rtc/video-stream.js';
  return (player ??= import(/* @vite-ignore */ url));
};

export default function LiveVideo({ stream, muted, flipped, videoRef }) {
  const holder = useRef(null);
  // The player is rebuilt when the stream changes; it must pick up the current settings.
  const current = useRef({});
  current.current = { muted, flipped };

  useEffect(() => {
    let element;
    let closed = false;
    loadPlayer().then(() => {
      if (closed) return;
      element = document.createElement('video-stream');
      element.style.cssText = 'display:block;width:100%;height:100%';
      holder.current.append(element);
      element.video.controls = false;
      element.video.muted = current.current.muted;
      element.video.style.transform = current.current.flipped ? 'rotate(180deg)' : '';
      videoRef.current = element.video;
      element.mode = 'webrtc,mse';
      element.src = new URL(`/go2rtc/api/ws?src=${stream}`, location.href).href;
    });
    return () => {
      closed = true;
      videoRef.current = null;
      element?.ondisconnect();
      element?.remove();
    };
  }, [stream]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    video.play().catch(() => {});
  }, [muted]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.style.transform = flipped ? 'rotate(180deg)' : '';
  }, [flipped]);

  return <div ref={holder} className="size-full" />;
}

// Current frame as a JPEG data URL, or null while there is no picture yet.
export function grabFrame(video, maxWidth, flipped) {
  if (!video?.videoWidth) return null;
  const scale = Math.min(1, maxWidth / video.videoWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const context = canvas.getContext('2d');
  if (flipped) {
    context.translate(canvas.width, canvas.height);
    context.rotate(Math.PI);
  }
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}
