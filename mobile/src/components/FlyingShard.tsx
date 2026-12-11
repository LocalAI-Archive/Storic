// A shard that starts as a tiny rotated star in the galaxy band (Figma frame coordinates)
// and flies into its slot in the list, like Figma's Smart Animate between frames.
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { EASE, FRAME_H, FRAME_W } from "./GalaxyBackground";

interface Props {
  /** Start point in the 390x844 Figma frame. */
  from: { x: number; y: number; rotate: number; scale: number };
  delay?: number;
  duration?: number;
  className?: string;
  children: ReactNode;
}

export function FlyingShard({ from, delay = 0, duration = 0.75, className = "", children }: Props) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const frame = document.getElementById("frame");
    if (!el || !frame) return;
    // Measure the resting slot (StrictMode re-runs effects, so clear any earlier offset first).
    el.style.transform = "none";
    const f = frame.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const dx = f.left + (from.x / FRAME_W) * f.width - (r.left + r.width / 2);
    const dy = f.top + (from.y / FRAME_H) * f.height - (r.top + r.height / 2);
    // Web Animations API with transform keyframes runs on the compositor, not per frame in JS.
    const controls = el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) rotate(${from.rotate}deg) scale(${from.scale})`, opacity: 0.9 },
        { transform: "none", opacity: 1 },
      ],
      { duration: duration * 1000, delay: delay * 1000, easing: `cubic-bezier(${EASE.join(",")})`, fill: "backwards" },
    );
    return () => controls.cancel();
    // Run once per mount: the flight is the entry transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span ref={ref} className={`block will-change-transform ${className}`}>
      {children}
    </span>
  );
}
