import { useEffect, useRef } from 'react';

interface GalaxyBackgroundProps {
  zoomed: boolean;
  enabled: boolean;
}

interface StarParticle {
  // Normalized coordinates centered at (0, 0) in [-0.85, 0.85]
  x: number;
  y: number;
  size: number;
  alpha: number;
  isShard: boolean;
  angle: number;
  warm: boolean;
}

interface DepthLayerConfig {
  targetDeg: number;
  targetScale: number;
  restOpacity: number;
  zoomOpacity: number;
  stars: StarParticle[];
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateLayerStars(
  count: number,
  shardRatio: number,
  sizeMin: number,
  sizeMax: number,
  seed: number
): StarParticle[] {
  const rng = createRng(seed);
  const stars: StarParticle[] = [];

  for (let i = 0; i < count; i += 1) {
    // Concentrate particles along the bottom-left -> top-right diagonal (u + v ≈ 1),
    // leaving top-left and bottom-right corners deep charcoal.
    const along = (rng() - 0.5) * 1.65; // position along diagonal axis
    // Box-Muller-like tight spread perpendicular to the diagonal
    const u1 = Math.max(1e-4, rng());
    const u2 = rng();
    const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const perp = gauss * 0.21;

    // Rotate 45 deg so bottom-left (-x, +y) -> top-right (+x, -y) is the bright axis.
    const x = along * 0.7071 + perp * 0.7071;
    const y = -along * 0.7071 + perp * 0.7071;

    const bandWeight = Math.exp(-(perp * perp) / 0.08);
    const isShard = rng() < shardRatio;
    const size = isShard
      ? 2.0 + rng() * 1.4
      : sizeMin + rng() * (sizeMax - sizeMin);
    const alpha = (0.18 + rng() * 0.78) * (0.35 + 0.65 * bandWeight);

    stars.push({
      x,
      y,
      size,
      alpha,
      isShard,
      angle: (rng() - 0.5) * Math.PI,
      warm: rng() < 0.14,
    });
  }

  return stars;
}

// Build deterministic cosmic layers once per module load so re-renders stay 0-cost.
const DEPTH_LAYERS: DepthLayerConfig[] = [
  {
    targetDeg: -4,
    targetScale: 1.22,
    restOpacity: 0.5,
    zoomOpacity: 0.66,
    stars: generateLayerStars(1600, 0.008, 0.65, 1.25, 101),
  },
  {
    targetDeg: -9,
    targetScale: 1.45,
    restOpacity: 0.7,
    zoomOpacity: 0.68,
    stars: generateLayerStars(1100, 0.015, 0.85, 1.55, 202),
  },
  {
    targetDeg: -20,
    targetScale: 2.2,
    restOpacity: 0.9,
    zoomOpacity: 0.64,
    stars: generateLayerStars(550, 0.032, 1.1, 1.95, 303),
  },
  {
    targetDeg: -40,
    targetScale: 4.0,
    restOpacity: 0.95,
    zoomOpacity: 0.0,
    stars: generateLayerStars(180, 0.085, 1.4, 2.4, 404),
  },
];

// Matches CSS cubic-bezier(0.22, 1, 0.36, 1) from app/README.md.
function easeOutExpoish(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 3.2);
}

export function GalaxyBackground({ zoomed, enabled }: GalaxyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef<number>(zoomed && enabled ? 1 : 0);
  const targetRef = useRef<number>(zoomed && enabled ? 1 : 0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = zoomed && enabled ? 1 : 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = (p: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const span = Math.max(width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;

      for (const layer of DEPTH_LAYERS) {
        const layerOpacity = layer.restOpacity + (layer.zoomOpacity - layer.restOpacity) * p;
        if (layerOpacity <= 0.01) continue;

        const rad = ((layer.targetDeg * p) * Math.PI) / 180;
        const scale = 1 + (layer.targetScale - 1) * p;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rad);
        ctx.scale(scale, scale);

        for (const star of layer.stars) {
          const sx = star.x * span;
          const sy = star.y * span;
          const a = star.alpha * layerOpacity;
          if (a <= 0.01) continue;

          if (star.isShard) {
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(star.angle);
            ctx.fillStyle = star.warm
              ? `rgba(214, 190, 150, ${a.toFixed(3)})`
              : `rgba(242, 240, 236, ${a.toFixed(3)})`;
            const r = star.size;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.85, -r * 0.15);
            ctx.lineTo(r * 0.45, r);
            ctx.lineTo(-r * 0.75, r * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else {
            ctx.fillStyle = star.warm
              ? `rgba(214, 190, 150, ${a.toFixed(3)})`
              : `rgba(242, 240, 236, ${a.toFixed(3)})`;
            ctx.fillRect(sx, sy, star.size, star.size);
          }
        }

        ctx.restore();
      }
    };

    const startP = progressRef.current;
    const targetP = targetRef.current;
    if (Math.abs(startP - targetP) < 0.001) {
      progressRef.current = targetP;
      draw(targetP);
      return;
    }

    const durationMs = 750;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      const eased = easeOutExpoish(rawT);
      const current = startP + (targetP - startP) * eased;
      progressRef.current = current;
      draw(current);

      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        progressRef.current = targetP;
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [zoomed, enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onResize = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      targetRef.current = zoomed && enabled ? 1 : 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const p = progressRef.current;
      const span = Math.max(width, height);
      ctx.clearRect(0, 0, width, height);
      for (const layer of DEPTH_LAYERS) {
        const layerOpacity = layer.restOpacity + (layer.zoomOpacity - layer.restOpacity) * p;
        if (layerOpacity <= 0.01) continue;
        ctx.save();
        ctx.translate(width * 0.5, height * 0.5);
        ctx.rotate(((layer.targetDeg * p) * Math.PI) / 180);
        const s = 1 + (layer.targetScale - 1) * p;
        ctx.scale(s, s);
        for (const star of layer.stars) {
          const a = star.alpha * layerOpacity;
          if (a <= 0.01) continue;
          ctx.fillStyle = star.warm
            ? `rgba(214, 190, 150, ${a.toFixed(3)})`
            : `rgba(242, 240, 236, ${a.toFixed(3)})`;
          ctx.fillRect(star.x * span, star.y * span, star.size, star.size);
        }
        ctx.restore();
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [zoomed, enabled]);

  const isZoomed = zoomed && enabled;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        backgroundImage:
          'linear-gradient(140.19deg, rgb(18, 18, 19) 7.14%, rgb(38, 38, 40) 42.86%, rgb(14, 14, 15) 78.57%)',
      }}
    >
      {/* Diagonal light beam from bottom-left to top-right */}
      <div
        className="absolute inset-[-20%] transition-transform duration-[750ms]"
        style={{
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          transform: isZoomed ? 'rotate(-6deg) scale(1.35)' : 'rotate(0deg) scale(1)',
          backgroundImage:
            'linear-gradient(135deg, rgba(255,255,255,0) 24%, rgba(255,255,255,0.09) 44%, rgba(255,255,255,0.05) 51%, rgba(255,255,255,0) 68%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
