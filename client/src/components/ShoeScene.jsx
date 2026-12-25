import { useEffect, useEffectEvent, useRef, useState } from 'react';

/**
 * A 3D shoe scene. The picture in `still` shows until the scene is ready, and stays on devices
 * that cannot draw 3D.
 * `size` is the number behind the hero shoe.
 * `sceneRef` receives the running scene, or null, so a page can steer it.
 */
export default function ShoeScene({ kind, still, only, size, onChange, sceneRef, className = '' }) {
  const canvasRef = useRef(null);
  const [status, setStatus] = useState('waiting');
  const handleChange = useEffectEvent((value) => onChange?.(value));

  useEffect(() => {
    const canvas = canvasRef.current;
    let active = true;
    let scene = null;

    const start = async () => {
      try {
        // Loaded only when needed, so 3D never slows down the rest of the shop
        const { SCENES } = await import('../lib/shoe3d/index.js');
        if (!active) return;
        const created = await SCENES[kind](canvas, {
          only,
          size,
          onChange: (value) => active && handleChange(value),
        });
        if (!active) {
          created.stop();
          return;
        }
        scene = created;
        if (sceneRef) sceneRef.current = created;
        setStatus('running');
      } catch {
        if (active) setStatus('failed');
      }
    };

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        start();
      },
      { rootMargin: '600px' }
    );
    nearby.observe(canvas);

    return () => {
      active = false;
      nearby.disconnect();
      scene?.stop();
      if (sceneRef) sceneRef.current = null;
    };
  }, [kind, only, size, sceneRef]);

  return (
    <div className={className}>
      {/* The hero picture has room for the headline on its left, which narrow screens crop off */}
      <img
        src={still}
        alt=""
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${
          kind === 'hero' ? 'object-cover object-right' : 'object-contain'
        } ${status === 'running' ? 'opacity-0' : ''}`}
      />
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
    </div>
  );
}
