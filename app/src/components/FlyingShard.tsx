import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { animate } from 'framer-motion';
import { DESKTOP_FRAME_H, DESKTOP_FRAME_W, GALAXY_DURATION, GALAXY_EASE } from './GalaxyBackground';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface ShardStartPoint {
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

interface FlyingShardProps {
  from: ShardStartPoint;
  enabled?: boolean;
  delay?: number;
  duration?: number;
  className?: string;
  children: ReactNode;
}

/** Flies a shard from its resting galaxy coordinate into its measured DOM slot on mount. */
export function FlyingShard({
  from,
  enabled = true,
  delay = 0,
  duration = GALAXY_DURATION,
  className = '',
  children,
}: FlyingShardProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useIsomorphicLayoutEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const frame = document.getElementById('desktop-frame');
    const el = ref.current;
    if (!frame || !el) return;

    // Reset before measuring so React StrictMode double-invocations read the true resting rect.
    el.style.transform = 'none';
    const f = frame.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const dx = f.left + (from.x / DESKTOP_FRAME_W) * f.width - (r.left + r.width / 2);
    const dy = f.top + (from.y / DESKTOP_FRAME_H) * f.height - (r.top + r.height / 2);

    el.style.willChange = 'transform, opacity';
    el.style.transform = `translate(${dx}px, ${dy}px) rotate(${from.rotate}deg) scale(${from.scale})`;

    const controls = animate(
      el,
      {
        x: [dx, 0],
        y: [dy, 0],
        rotate: [from.rotate, 0],
        scale: [from.scale, 1],
        opacity: [0.9, 1],
      },
      { duration, delay, ease: GALAXY_EASE }
    );

    void controls.then(() => {
      el.style.willChange = 'auto';
    });

    return () => {
      controls.stop();
      el.style.willChange = 'auto';
    };
  }, []);

  return (
    <span ref={ref} className={`relative z-10 block shrink-0 ${className}`}>
      {children}
    </span>
  );
}
