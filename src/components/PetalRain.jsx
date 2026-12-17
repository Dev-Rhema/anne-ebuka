import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// The three colours of the day.
const COLORS = ["#800020", "#556b2f", "#d4af37"];
// Roughly one petal per this many square pixels of screen (capped below).
const AREA_PER_PETAL = 60000;
const MAX_PETALS = 22;
const MIN_PETALS = 8;

const rand = (a, b) => a + Math.random() * (b - a);

const makePetal = (w, h, anywhere) => ({
  x: rand(0, w),
  y: anywhere ? rand(-h * 0.1, h) : rand(-60, -20),
  size: rand(10, 18),
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
  alpha: rand(0.7, 0.95),
  fall: rand(28, 62), // px per second
  sway: rand(18, 46), // px
  swaySpeed: rand(0.5, 1.1),
  phase: rand(0, Math.PI * 2),
  rot: rand(0, Math.PI * 2),
  rotSpeed: rand(-1.2, 1.2),
  flip: rand(0, Math.PI * 2),
  flipSpeed: rand(1.2, 2.8),
});

// A soft, rounded petal: wide near the top, tapering to a point at the base.
const drawPetal = (ctx, p, t) => {
  const s = p.size;
  const x = p.x + Math.sin(t * p.swaySpeed + p.phase) * p.sway;
  // Flipping in 3D: squash horizontally, never quite flat.
  const flip = Math.cos(t * p.flipSpeed + p.flip);
  ctx.save();
  ctx.translate(x, p.y);
  ctx.rotate(p.rot + t * p.rotSpeed);
  ctx.scale(Math.max(0.18, Math.abs(flip)), 1);
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(s * 1.1, s * 0.2, s * 0.8, -s * 0.9, 0, -s * 0.7);
  ctx.bezierCurveTo(-s * 0.8, -s * 0.9, -s * 1.1, s * 0.2, 0, s);
  ctx.fill();
  // A faint centre vein; lighter on the side facing us, darker on the back.
  ctx.globalAlpha = p.alpha * 0.35;
  ctx.strokeStyle = flip > 0 ? "#ffffff" : "#000000";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.8);
  ctx.quadraticCurveTo(s * 0.12, 0, 0, -s * 0.55);
  ctx.stroke();
  ctx.restore();
};

/**
 * Petals in the three colours of the day drifting down the screen. A fixed,
 * click-through canvas that fades in once the hero has mostly scrolled away and
 * only animates while visible. Scrolling nudges the petals as if they share the
 * space with the page. Off for visitors who prefer reduced motion.
 */
export const PetalRain = () => {
  const canvasRef = useRef(null);

  useGSAP(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let petals = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = gsap.utils.clamp(MIN_PETALS, MAX_PETALS, Math.round((w * h) / AREA_PER_PETAL));
      while (petals.length < count) petals.push(makePetal(w, h, true));
      petals.length = count;
    };
    resize();
    window.addEventListener("resize", resize);

    let lastScroll = window.scrollY;
    const tick = (time, deltaMs) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      // Scrolling down lifts the petals a little (and vice versa).
      const scroll = window.scrollY;
      const nudge = (scroll - lastScroll) * 0.3;
      lastScroll = scroll;

      ctx.clearRect(0, 0, w, h);
      for (const p of petals) {
        p.y += p.fall * dt - nudge;
        if (p.y > h + 30) Object.assign(p, makePetal(w, h, false));
        else if (p.y < -60) p.y = h + 20;
        drawPetal(ctx, p, time);
      }
    };

    let running = false;
    const start = () => {
      if (running) return;
      running = true;
      lastScroll = window.scrollY;
      gsap.ticker.add(tick);
    };
    const stop = () => {
      running = false;
      gsap.ticker.remove(tick);
    };

    // Rain once the hero (the first screen) is mostly scrolled away.
    ScrollTrigger.create({
      start: () => window.innerHeight * 0.6,
      end: "max",
      onToggle: (self) => {
        if (self.isActive) {
          start();
          gsap.to(canvas, { opacity: 1, duration: 0.8, ease: "power1.out", overwrite: true });
        } else {
          gsap.to(canvas, { opacity: 0, duration: 0.5, ease: "power1.in", overwrite: true, onComplete: stop });
        }
      },
    });

    return () => {
      stop();
      window.removeEventListener("resize", resize);
    };
  });

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-20 h-full w-full opacity-0"
    />
  );
};

export default PetalRain;
