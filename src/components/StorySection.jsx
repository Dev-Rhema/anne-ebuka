import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";
import { PROFILES } from "../data/site";
import { PROFILE_IMAGES } from "../data/media";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin);

// How much bigger the pinned name gets while its block is on screen...
const EMPHASIS = 1.6;
// ...and how much smaller the other name gets meanwhile.
const DIMMED = 0.7;
// Colour of the 3D blocks behind the photos (a shade under the ivory page).
const DEPTH_FILL = "#e3dacb";
// Perspective of those blocks: each photo's back face is the photo shrunk to
// this size toward one shared vanishing point, so the four back faces leave a
// thin, straight-armed cross between them (as in the reference).
const BACK_SCALE = 0.18;
// How far the vanishing point slides toward the middle of the screen as you
// scroll (0 = stays on the grid, 1 = always mid-screen).
const PERSPECTIVE_FOLLOW = 0.23;

/** The long flourish under "Bride" / "Groom". */
const Swash = () => (
  <svg
    viewBox="0 0 400 40"
    fill="none"
    aria-hidden
    className="pointer-events-none absolute left-[0.2em] top-[72%] w-[2.9em] overflow-visible"
  >
    <path
      data-swash
      d="M2 22 C 30 38, 70 30, 120 22 S 230 12, 300 16 S 370 22, 398 18"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

// Convex hull (monotone chain) of a list of [x, y] points.
const hull = (points) => {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(pts), ...half(pts.reverse())];
};

/**
 * Draws the 3D blocks behind one photo grid. Every photo is the front of a
 * solid block seen in perspective: its back face is the photo scaled down
 * (BACK_SCALE) toward a single vanishing point, and the visible sides are the
 * outline joining front and back. The vanishing point sits at the grid's centre
 * and is pulled toward the middle of the screen, so the blocks tilt as you scroll.
 */
const drawDepth = (grid) => {
  const cards = grid.querySelectorAll("[data-card]");
  const paths = grid.querySelectorAll("[data-depth]");
  if (cards.length !== 4 || paths.length !== 4) return;

  const box = [...cards].map((c) => ({
    x0: c.offsetLeft,
    y0: c.offsetTop,
    x1: c.offsetLeft + c.offsetWidth,
    y1: c.offsetTop + c.offsetHeight,
  }));
  const [tl, , bl] = box;

  // Vanishing point: across, the middle of the whole grid; down, the middle of
  // the gap between the rows, pulled toward the middle of the screen.
  const ox = grid.offsetWidth / 2;
  const gapMid = (tl.y1 + bl.y0) / 2;
  const toScreenMid = window.innerHeight / 2 - (grid.getBoundingClientRect().top + gapMid);
  const oy = gapMid + toScreenMid * PERSPECTIVE_FOLLOW;

  box.forEach((b, i) => {
    const front = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
    const back = front.map(([x, y]) => [ox + (x - ox) * BACK_SCALE, oy + (y - oy) * BACK_SCALE]);
    const shape = hull([...front, ...back]);
    paths[i].setAttribute(
      "d",
      `M${shape.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z`
    );
  });
};

/** The four photos, staggered like the reference, with their extrusions behind. */
const PhotoGrid = ({ images, flip }) => (
  <div className="@container w-full">
    <div
      data-grid
      className={`relative grid gap-x-[18cqw] gap-y-[18cqw] ${
        flip ? "grid-cols-[37.5fr_44fr]" : "grid-cols-[44fr_37.5fr]"
      }`}
    >
      <svg data-depth-layer aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        {images.map((img) => (
          <path key={img.src} data-depth fill={DEPTH_FILL} />
        ))}
      </svg>
      {images.map((img, i) => (
        <div
          key={img.src}
          data-card
          data-clip
          className={`relative overflow-hidden ${i < 2 ? "self-end" : "self-start"}`}
          style={{ aspectRatio: img.ratio }}
        >
          <img
            src={img.src}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: img.focus }}
          />
        </div>
      ))}
    </div>
  </div>
);

/**
 * One "Meet the Bride" / "Meet the Groom" block: the photo grid on one side,
 * the words on the other. The bride's block has the photos on the left and the
 * words on the right; the groom's is the other way round.
 */
const Profile = ({ profile, flip }) => (
  <article
    data-block={profile.side}
    // Tablets (md to xl): the name on the text's side is small while this
    // block is in focus, so the text reaches a little into that margin and
    // gets a larger share of the row, rather than being squeezed.
    className={`flex flex-col md:min-h-[100vh] md:items-center ${
      flip ? "md:flex-row-reverse md:max-xl:-ml-[4vw]" : "md:flex-row md:max-xl:-mr-[4vw]"
    }`}
  >
    {/* Phones: the heading comes first, above the photos (the text column
        dissolves into the column so its heading can be reordered). */}
    <div className="w-full max-md:mb-8 md:w-[52%] xl:w-[60%]">
      <PhotoGrid images={PROFILE_IMAGES[profile.side]} flip={flip} />
    </div>

    <div className={`w-full max-md:contents md:w-[48%] xl:w-[40%] ${flip ? "md:pr-[4%] xl:pr-[7%]" : "md:pl-[4%] xl:pl-[7%]"}`}>
      <h2 className="font-serif leading-[0.9] text-cocoa max-md:order-first max-md:mb-10">
        <span data-rise className="block text-[clamp(2.4rem,3.6vw,4rem)] font-medium">
          {profile.title}
        </span>
        <span
          data-rise
          className="relative -mt-[0.05em] block pl-[0.12em] font-script text-[clamp(3.6rem,5.8vw,6.4rem)] leading-[1.05] text-burgundy"
        >
          {profile.script}
          <Swash />
        </span>
      </h2>
      {/* An optional line of words under the heading (PROFILES[].tagline). */}
      {profile.tagline?.length > 0 && (
        <p data-rise className="font-serif text-[0.78rem] uppercase tracking-[0.28em] text-cocoa/80 md:mt-7">
          {profile.tagline.join("  ·  ")}
        </p>
      )}
      <p
        data-rise
        className={`font-serif text-[clamp(1.35rem,1.65vw,1.8rem)] leading-snug text-cocoa ${profile.tagline?.length ? "mt-10" : "md:mt-10"}`}
      >
        {profile.heading}
      </p>
      <div className="mt-6 space-y-5 font-serif text-[clamp(1.05rem,1.15vw,1.2rem)] leading-[1.75] text-cocoa/85">
        {profile.paragraphs.map((p) => (
          <p data-rise key={p}>
            {p}
          </p>
        ))}
      </div>
    </div>
  </article>
);

/**
 * The section after the hero: "Meet the Bride" then "Meet the Groom", scrolling
 * between the pinned "ANNE" (left) and "EBUKA" (right). While a block is on
 * screen, its person's name grows (EMPHASIS) and is underlined while the other
 * shrinks (DIMMED). The names stay pinned to the end of the page (see
 * usePinnedNamesJourney).
 */
export const StorySection = ({ pinnedRef }) => {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      const names = pinnedRef?.current;
      if (!names) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // While a block is on screen, its person's name grows and is underlined,
      // and the other name shrinks. Ranges run back to back, so the focus hands
      // over as the next block reaches mid-screen; outside them both are equal.
      const blocks = gsap.utils.toArray("[data-block]");
      const sides = blocks.map((b) => b.dataset.block);
      const parts = Object.fromEntries(
        sides.map((side) => {
          const emph = names.querySelector(`[data-word="${side}"] [data-emph]`);
          if (emph) gsap.set(emph, { transformOrigin: side === "left" ? "0% 50%" : "100% 50%" });
          const line = emph?.querySelector("[data-underline]");
          if (line) gsap.set(line, { drawSVG: "0%" });
          return [side, { emph, line }];
        })
      );
      const focus = (active) => {
        const tween = { duration: reduced ? 0 : 0.9, ease: "power3.out", overwrite: "auto" };
        sides.forEach((side) => {
          const { emph, line } = parts[side];
          if (!emph) return;
          const scale = !active ? 1 : side === active ? EMPHASIS : DIMMED;
          // Cancel any change still under way (a quick scroll can start one
          // that hasn't rendered yet, which "auto" overwriting would miss).
          gsap.killTweensOf(emph, "scale,scaleX,scaleY");
          gsap.to(emph, { scale, ...tween });
          if (line) {
            gsap.killTweensOf(line);
            gsap.to(line, {
              drawSVG: side === active ? "100%" : "0%",
              ...tween,
              duration: reduced ? 0 : side === active ? 1.3 : 0.6,
              ease: side === active ? "power2.inOut" : "power2.in",
            });
          }
        });
      };
      // Worked out from the blocks' positions on every scroll update (not from
      // enter/leave events), so a fast scroll or a jump never leaves a stale focus.
      let current;
      const update = () => {
        const mid = window.innerHeight / 2;
        const i = blocks.findIndex((block, k) => {
          const r = block.getBoundingClientRect();
          const end = blocks[k + 1] ? blocks[k + 1].getBoundingClientRect().top : r.bottom;
          return r.top <= mid && end > mid;
        });
        const active = i < 0 ? undefined : sides[i];
        if (active !== current) focus((current = active));
      };
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: update, onRefresh: update });

      // The 3D extrusions behind the photos, redrawn as the page scrolls.
      gsap.utils.toArray("[data-grid]").forEach((grid) => {
        const draw = () => drawDepth(grid);
        ScrollTrigger.create({
          trigger: grid,
          start: "top bottom",
          end: "bottom top",
          onUpdate: draw,
          onRefresh: draw,
        });
        draw();
      });

      if (reduced) return;

      // Reveals as each block scrolls in.
      blocks.forEach((block) => {
        gsap
          .timeline({ scrollTrigger: { trigger: block, start: "top 78%", once: true } })
          .fromTo(
            block.querySelectorAll("[data-clip]"),
            { clipPath: "inset(100% 0% 0% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "power3.inOut", stagger: 0.12 },
            0
          )
          .from(
            block.querySelectorAll("[data-clip] img"),
            { scale: 1.25, duration: 1.6, ease: "power3.out", stagger: 0.12 },
            0
          )
          .from(block.querySelector("[data-depth-layer]"), { opacity: 0, duration: 1.2, ease: "power1.out" }, 0.5)
          .from(
            block.querySelectorAll("[data-rise]"),
            { y: 34, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08 },
            0.35
          )
          .from(
            block.querySelector("[data-swash]"),
            { drawSVG: "0%", duration: 1.4, ease: "power2.inOut" },
            0.8
          );
      });
    },
    { scope: sectionRef, dependencies: [pinnedRef] }
  );

  return (
    <section ref={sectionRef} className="relative bg-ivory">
      {/* Narrower than the screen so the side gutters hold the pinned names. */}
      <div className="mx-auto flex w-[88vw] flex-col gap-[16vh] py-[18vh] md:w-[min(65vw,1200px)] md:gap-[4vh] md:py-[6vh]">
        {PROFILES.map((profile, i) => (
          <Profile key={profile.side} profile={profile} flip={i % 2 === 1} />
        ))}
      </div>
    </section>
  );
};

export default StorySection;
