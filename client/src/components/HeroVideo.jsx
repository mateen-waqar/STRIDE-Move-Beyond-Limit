import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function HeroVideo({ src, poster }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    // Browsers may refuse autoplay (e.g. low-power mode); the poster stays up then.
    if (!prefersReducedMotion()) videoRef.current?.play().catch(() => {});
  }, []);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/45 to-neutral-950/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/60 to-transparent to-70%" />
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={playing ? 'Pause background video' : 'Play background video'}
        className="absolute right-4 bottom-4 z-10 inline-flex h-10 w-10 items-center justify-center border border-white/40 text-white transition-colors hover:bg-white/10 sm:right-6 sm:bottom-6"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
    </>
  );
}
