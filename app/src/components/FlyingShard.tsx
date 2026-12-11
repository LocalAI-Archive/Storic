import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { DESKTOP_FRAME_H, DESKTOP_FRAME_W, GALAXY_DURATION } from './GalaxyBackground';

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

interface PendingFlight {
  el: HTMLSpanElement;
  from: ShardStartPoint;
  duration: number;
  delay: number;
  isCancelled: () => boolean;
  onStart: (anim: Animation) => void;
}

const pendingFlights: PendingFlight[] = [];
let flushScheduled = false;

function scheduleFlush(): void {
  if (flushScheduled) return;
  flushScheduled = true;
  queueMicrotask(() => {
    flushScheduled = false;
    const batch = pendingFlights.splice(0, pendingFlights.length).filter((item) => !item.isCancelled());
    if (batch.length === 0) return;

    const frame = document.getElementById('desktop-frame');
    if (!frame) return;

    // Phase 1 (Read-Only): coalesce all layout reads into a single pass to prevent reflow thrashing.
    const f = frame.getBoundingClientRect();
    const measured = batch.map((item) => {
      const r = item.el.getBoundingClientRect();
      const dx = f.left + (item.from.x / DESKTOP_FRAME_W) * f.width - (r.left + r.width / 2);
      const dy = f.top + (item.from.y / DESKTOP_FRAME_H) * f.height - (r.top + r.height / 2);
      return { item, dx, dy };
    });

    // Phase 2 (Write-Only): run all shard flights on Chromium's GPU compositor via WAAPI.
    for (const { item, dx, dy } of measured) {
      if (item.isCancelled() || typeof item.el.animate !== 'function') continue;
      const anim = item.el.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) rotate(${item.from.rotate}deg) scale(${item.from.scale})`,
            opacity: 0.9,
          },
          {
            transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)',
            opacity: 1,
          },
        ],
        {
          duration: item.duration * 1000,
          delay: item.delay * 1000,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        }
      );
      item.onStart(anim);
    }
  });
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
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    let anim: Animation | null = null;

    pendingFlights.push({
      el,
      from,
      duration,
      delay,
      isCancelled: () => cancelled,
      onStart: (started) => {
        anim = started;
      },
    });
    scheduleFlush();

    return () => {
      cancelled = true;
      anim?.cancel();
    };
  }, []);

  return (
    <span ref={ref} className={`relative z-10 block shrink-0 ${className}`}>
      {children}
    </span>
  );
}
