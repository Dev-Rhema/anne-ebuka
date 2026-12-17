import { useRef } from "react";
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";
import { LOGO_PATHS, LOGO_VIEWBOX, LOGO_FILL } from "./logoPaths";
import { Monogram } from "./Monogram";
import { LOADER_STACK, HERO_IMAGE, HERO_FOCUS, HERO_OPACITY, HERO_BACKDROP } from "../data/media";
import { COUPLE_NAME, NAME_PREFIX, NAME_SUFFIX, NAME_SETTLED_SCALE } from "../data/site";

gsap.registerPlugin(useGSAP, DrawSVGPlugin);

// Stroke width in viewBox units (the logo viewBox is ~1243 wide, so 5 ≈ 1.8px at 440px).
const STROKE = 5;
// The percentage counter jumps between these values, rolling each digit like an odometer.
const COUNTER_STOPS = [1, 23, 58, 81, 99];
// Every photo in the stack; the last one becomes the full-screen hero.
const STACK = [...LOADER_STACK, HERO_IMAGE];
// Time between one photo opening and the next: the whole stack opens within
// about 1.2s, however many photos there are.
const STACK_STAGGER = Math.min(0.17, 1.2 / Math.max(1, STACK.length - 2));

// The name's letters (spaces dropped), in the same order as the hero's [data-char] spans.
const NAME_CHARS = [...COUPLE_NAME].filter((c) => c !== " ");

// Scatter points for the name's letters: one per cell of a loose grid across the
// screen (shuffled, with jitter) so they spread out instead of clumping.
const scatterPoints = (count) => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cols = vw > vh ? 4 : 3;
  const rows = Math.ceil(count / cols) + (vw > vh ? 0 : 1);
  const cells = gsap.utils.shuffle(
    Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols)])
  );
  const cw = (vw * 0.88) / cols;
  const ch = (vh * 0.84) / rows;
  return cells.slice(0, count).map(([c, r]) => ({
    x: vw * 0.06 + cw * (c + 0.5 + gsap.utils.random(-0.3, 0.3)),
    y: vh * 0.08 + ch * (r + 0.5 + gsap.utils.random(-0.3, 0.3)),
  }));
};

// Portrait card size for the image stack: 78% of the viewport height, but never
// wider than 80% of the viewport (keeps it a proper card on phones).
const CARD_RATIO = 1.35; // height / width
const cardSize = () => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let h = vh * 0.78;
  let w = h / CARD_RATIO;
  if (w > vw * 0.8) {
    w = vw * 0.8;
    h = w * CARD_RATIO;
  }
  return { w, h };
};

/**
 * Intro loader, in two acts:
 * 1. The AE monogram appears as a faint outline, every outline traces itself in
 *    burgundy, and the fill floods in while a percentage counter rolls to 99.
 * 2. A portrait card opens in the centre with photos stacking inside it, each
 *    one opening from the middle on top of the last. Meanwhile the couple's name
 *    appears as scattered letters that fly together into a full-width
 *    "ANNE & EBUKA" along the bottom. The final photo then stretches to fill the
 *    screen while the name shrinks to its hero size, "THE" / "STORY" fade up and
 *    a small burgundy monogram fades in at the top centre.
 * The letters land exactly on the hero's own name (`nameRef`), and the final photo
 * matches the hero image, so removing the loader is seamless.
 * Calls `onComplete` when the final photo fills the screen.
 */
export const Loader = ({ onComplete, nameRef, logoRef }) => {
  const root = useRef(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const ghost = q("[data-ghost] path");
      const lines = q("[data-line] path");
      const fill = q("[data-fill]");
      const logo = q("[data-logo]");
      const meta = q("[data-meta]");
      const card = q("[data-card]")[0];
      const layers = q("[data-layer]");
      const layerImgs = q("[data-layer] img");
      const letters = q("[data-letter]");
      const extras = q("[data-extra]");
      const miniLogo = q("[data-mini-logo]");
      const ones = q("[data-ones]")[0];
      const tens = q("[data-tens]")[0];

      // Odometer: the ones column holds 0-9 plus a trailing 0 so it can roll 9 -> 0;
      // the tens column only moves while the ones digit rolls from 9 to the next 0.
      const setCounter = (v) => {
        const onesPos = v % 10;
        const tensPos = Math.floor(v / 10) + Math.max(0, onesPos - 9);
        ones.style.transform = `translateY(${-onesPos}em)`;
        tens.style.transform = `translateY(${-tensPos}em)`;
      };
      const counter = { v: COUNTER_STOPS[0] };
      setCounter(counter.v);

      const html = document.documentElement;
      const prevOverflow = html.style.overflow;
      html.style.overflow = "hidden";
      const finish = () => {
        html.style.overflow = prevOverflow;
        onComplete?.();
      };

      const { w, h } = cardSize();
      gsap.set(card, { width: w, height: h, xPercent: -50, yPercent: -50, autoAlpha: 0 });

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        gsap.set(lines, { opacity: 0 });
        gsap.set(fill, { opacity: 1 });
        setCounter(99);
        gsap.to(root.current, { autoAlpha: 0, duration: 0.4, delay: 0.8, onComplete: finish });
        return () => (html.style.overflow = prevOverflow);
      }

      gsap.set(lines, { drawSVG: "50% 50%" });
      // Every photo but the first starts closed to a point in the middle of the card.
      gsap.set(layers.slice(1), { clipPath: "inset(50% 50% 50% 50%)" });

      const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, onComplete: finish });

      // ---- Act 1: the monogram draws itself -------------------------------------
      tl.from(ghost, { opacity: 0, duration: 0.6, ease: "power1.out" }, 0)
        .from(meta, { opacity: 0, y: 8, duration: 0.6, ease: "power2.out" }, 0.1)
        // Every outline grows outward from a point in both directions, starting at random.
        .to(lines, {
          drawSVG: "0% 100%",
          duration: 1.9,
          stagger: { each: 0.09, from: "random" },
        }, 0.3);

      // Counter rolls through its stops while the outlines draw.
      const stepDur = 2.3 / (COUNTER_STOPS.length - 1);
      COUNTER_STOPS.slice(1).forEach((stop, i) => {
        tl.to(counter, {
          v: stop,
          duration: stepDur * 0.8,
          ease: "expo.inOut",
          onUpdate: () => setCounter(counter.v),
        }, 0.2 + i * stepDur);
      });

      tl.addLabel("filled", 2.75)
        .to(fill, { opacity: 1, duration: 0.8, ease: "power1.out" }, "filled")
        .to([...lines, ...ghost], { opacity: 0, duration: 0.6 }, "filled+=0.3")
        .to(logo, { scale: 1.04, duration: 1.3, ease: "power1.out" }, "filled")
        // Hold on the finished logo, then fade it and the counter out.
        .to([...logo, ...meta], { opacity: 0, duration: 0.45, ease: "power2.in" }, "filled+=1.0");

      // ---- Act 2: the image stack + the name -------------------------------------
      // Each loader letter sits exactly over its twin in the hero's name (offset 0,
      // scale 1). Before that it visits two other spots, stored as offsets:
      //  - a scattered point on screen, and
      //  - its place in the full-width name ("Anne & Ebuka" scaled up by
      //    1 / NAME_SETTLED_SCALE about the bottom-centre, centred on screen).
      const grow = 1 / NAME_SETTLED_SCALE;
      const assembled = [];
      const placeEl = (el, target) => {
        const r = target.getBoundingClientRect();
        const cs = getComputedStyle(target);
        gsap.set(el, {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          // Match the hero's typeface too ("&", "The", "Story" use the ornate italic).
          fontFamily: cs.fontFamily,
          fontStyle: cs.fontStyle,
          fontWeight: cs.fontWeight,
        });
        return r;
      };
      const placeLetters = () => {
        const name = nameRef?.current;
        if (!name) return;
        const chars = [...name.querySelectorAll("[data-char]")];
        const rects = letters.map((el, i) => (chars[i] ? placeEl(el, chars[i]) : null));
        const valid = rects.filter(Boolean);
        if (!valid.length) return;
        const originX = (Math.min(...valid.map((r) => r.left)) + Math.max(...valid.map((r) => r.right))) / 2;
        const originY = Math.max(...valid.map((r) => r.bottom));
        const shiftX = window.innerWidth / 2 - originX;
        const points = scatterPoints(letters.length);
        rects.forEach((r, i) => {
          if (!r) return;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          assembled[i] = {
            x: originX + (cx - originX) * grow + shiftX - cx,
            y: originY + (cy - originY) * grow - cy,
          };
          gsap.set(letters[i], { x: points[i].x - cx, y: points[i].y - cy, scale: 0.35 });
        });
        // The small monogram waits, invisible, exactly over the hero's one.
        if (logoRef?.current && miniLogo[0]) {
          const r = logoRef.current.getBoundingClientRect();
          gsap.set(miniLogo, { left: r.left, top: r.top, width: r.width, height: r.height, y: -12 });
        }
        // "The" / "Story" wait in place, just below where they land.
        [...name.querySelectorAll("[data-extra]")].forEach((t, i) => {
          if (!extras[i]) return;
          const r = placeEl(extras[i], t);
          gsap.set(extras[i], { y: r.height * 0.6, opacity: 0 });
        });
      };

      tl.addLabel("stack", "filled+=1.5")
        .call(placeLetters, null, "stack-=0.05")
        .set(card, { autoAlpha: 1 }, "stack")
        // The card grows from a speck to full portrait size...
        .fromTo(card, { scale: 0.14 }, { scale: 1, duration: 1.3, ease: "power3.out" }, "stack")
        // ...while each photo opens from the centre on top of the one before it.
        .to(layers.slice(1), {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.6,
          ease: "power3.out",
          stagger: STACK_STAGGER,
        }, "stack+=0.15")
        .fromTo(layerImgs.slice(1), { scale: 1.35 }, {
          scale: 1,
          duration: 0.9,
          ease: "power3.out",
          stagger: STACK_STAGGER,
        }, "stack+=0.15")
        // A short hold where the card keeps creeping larger.
        .to(card, { scale: 1.05, duration: 1.05, ease: "none" }, "stack+=1.3")
        // The name's letters fade in, scattered and small...
        .to(letters, {
          opacity: 1,
          scale: 0.6,
          duration: 0.7,
          ease: "power2.out",
          stagger: { each: 0.05, from: "random" },
        }, "stack+=0.05")
        // ...drift gently...
        .to(letters, {
          x: () => `+=${gsap.utils.random(-26, 26)}`,
          y: () => `+=${gsap.utils.random(-20, 20)}`,
          duration: 1.3,
          ease: "sine.inOut",
        }, "stack+=0.05")
        // ...then fly together into the full-width name along the bottom.
        .to(letters, {
          x: (i) => assembled[i]?.x ?? 0,
          y: (i) => assembled[i]?.y ?? 0,
          scale: grow,
          duration: 0.85,
          ease: "expo.inOut",
          stagger: { each: 0.03, from: "random" },
        }, "stack+=1.35")
        // The last photo stretches from portrait card to the full screen, while
        // the name shrinks 20% onto the hero's name and turns ivory...
        .addLabel("expand", "stack+=2.35")
        // The final photo now covers every photo under it: drop those, and its
        // own clip, so only one image is redrawn as the card stretches. Left in,
        // the browser repaints all of them every frame and, falling behind,
        // flashes strips of them through the final photo.
        .set(layers.slice(0, -1), { display: "none" }, "expand")
        .set(layers[layers.length - 1], { clipPath: "none", backgroundColor: HERO_BACKDROP }, "expand")
        // ...and fades back to the hero's strength as it stretches, so the
        // handover to the hero is seamless.
        .to(layerImgs[layerImgs.length - 1], { opacity: HERO_OPACITY, duration: 0.95, ease: "power1.inOut" }, "expand")
        .to(card, {
          width: () => window.innerWidth,
          height: () => window.innerHeight,
          scale: 1,
          duration: 0.95,
          ease: "expo.inOut",
        }, "expand")
        .to(letters, {
          x: 0,
          y: 0,
          scale: 1,
          color: "#ede6da",
          duration: 0.95,
          ease: "expo.inOut",
        }, "expand")
        // ...and "The" / "Story" rise into place either side of it.
        .to(extras, {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.1,
        }, "expand+=0.5")
        // ...and the monogram fades down into the top centre.
        .to(miniLogo, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" }, "expand+=0.45");

      return () => (html.style.overflow = prevOverflow);
    },
    { scope: root }
  );

  const svgProps = {
    viewBox: LOGO_VIEWBOX,
    className: "absolute inset-0 h-full w-full overflow-visible",
    "aria-hidden": true,
  };

  return (
    <div
      ref={root}
      role="status"
      aria-label="Loading"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-ivory text-cocoa"
    >
      {/* ---- Monogram ---- */}
      <div
        data-logo
        className="relative aspect-[1243/970] w-[min(80vw,clamp(300px,38vw,560px))]"
      >
        <svg {...svgProps} data-ghost>
          {LOGO_PATHS.map((d, i) => (
            <path key={i} d={d} fill="none" stroke={LOGO_FILL} strokeOpacity="0.16" strokeWidth={STROKE} />
          ))}
        </svg>
        <svg {...svgProps}>
          <path data-fill d={LOGO_PATHS.join(" ")} fill={LOGO_FILL} fillRule="evenodd" opacity="0" />
        </svg>
        <svg {...svgProps} data-line>
          {LOGO_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={LOGO_FILL}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>

      {/* ---- Percentage counter, left edge ---- */}
      <div
        data-meta
        className="absolute left-[4vw] top-1/2 flex -translate-y-1/2 font-serif text-[clamp(1rem,1.5vw,1.4rem)] leading-none tabular-nums"
        aria-hidden
      >
        <span className="block h-[1em] overflow-hidden">
          <span data-tens className="block will-change-transform">
            {Array.from({ length: 10 }, (_, d) => (
              <span key={d} className="block h-[1em]">{d}</span>
            ))}
          </span>
        </span>
        <span className="block h-[1em] overflow-hidden">
          <span data-ones className="block will-change-transform">
            {Array.from({ length: 11 }, (_, d) => (
              <span key={d} className="block h-[1em]">{d % 10}</span>
            ))}
          </span>
        </span>
      </div>

      {/* ---- Percent sign, right edge ---- */}
      <span
        data-meta
        className="absolute right-[4vw] top-1/2 -translate-y-1/2 font-serif text-[clamp(1rem,1.5vw,1.4rem)] leading-none"
        aria-hidden
      >
        %
      </span>

      {/* ---- Image stack card (hidden until act 2; images load during act 1) ---- */}
      <div data-card className="invisible absolute left-1/2 top-1/2 overflow-hidden" aria-hidden>
        {STACK.map((src, i) => (
          <div key={src} data-layer className="absolute inset-0 overflow-hidden">
            <img
              src={src}
              alt=""
              decoding="async"
              fetchPriority={i === STACK.length - 1 ? "high" : "auto"}
              // The hero photo keeps the same crop as the hero, so the handover is seamless.
              style={i === STACK.length - 1 ? { objectPosition: HERO_FOCUS } : undefined}
              className="h-full w-full object-cover will-change-transform"
            />
          </div>
        ))}
      </div>

      {/* ---- The couple's name, one absolutely placed letter each (positioned in act 2) ---- */}
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
        {NAME_CHARS.map((ch, i) => (
          <span
            key={i}
            data-letter
            className="absolute left-0 top-0 block text-center font-serif font-medium uppercase text-burgundy opacity-0 will-change-transform"
          >
            {ch}
          </span>
        ))}
        <Monogram data-mini-logo className="absolute left-0 top-0 block text-burgundy opacity-0" />
        {[NAME_PREFIX, NAME_SUFFIX].map((word) => (
          <span
            key={word}
            data-extra
            className="absolute left-0 top-0 block whitespace-nowrap font-serif font-medium uppercase text-ivory opacity-0 will-change-transform"
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
};

export default Loader;
