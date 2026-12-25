import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function HeroVideo({ src, poster }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    // The video is a large download, so it waits until it is nearly on screen, and on data saver
    // until someone presses play. Until then the poster shows.
    if (prefersReducedMotion() || navigator.connection?.saveData) return undefined;
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        // Browsers may refuse autoplay (e.g. low-power mode); the poster stays up then
        entry.target.play().catch(() => {});
      },
      { rootMargin: '200px' }
    );
    nearby.observe(videoRef.current);
    return () => nearby.disconnect();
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
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <button
        type="button"
        onClick={togglePlayback}
        aria-label={playing ? 'Pause background video' : 'Play background video'}
        className="icon-btn absolute right-0 bottom-0 z-10 bg-ink text-white"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </button>
    </>
  );
}
