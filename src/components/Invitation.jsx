import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";
import { INVITATION } from "../data/site";
import { LOGO_PATHS, LOGO_VIEWBOX } from "./logoPaths";
import { Flourish } from "./Flourish";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, DrawSVGPlugin);

// Iron-gall brown for the handwriting, burgundy for the stamp.
const INK = "#3a2817";
const STAMP_INK = "#800020";
// How the letter lies on the table.
const PAPER_TILT = -1.4;
const STAMP_TILT = -11;

/** The patchy ink of a rubber stamp, for the stamp on the letter. */
const Filters = () => (
  <svg aria-hidden className="absolute h-0 w-0">
    <defs>
      <filter id="stamp-ink" x="-10%" y="-10%" width="120%" height="120%">
        {/* Speckle: little gaps where the rubber didn't take ink. */}
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="11" result="grain" />
        <feColorMatrix
          in="grain"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  7 0 0 0 -2.25"
          result="speckle"
        />
        {/* Pressure: one side pressed harder than the other. */}
        <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="4" result="press" />
        <feColorMatrix
          in="press"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -0.6"
          result="pressure"
        />
        <feComposite in="speckle" in2="pressure" operator="arithmetic" k1="1" result="mask" />
        <feComposite in="SourceGraphic" in2="mask" operator="in" result="inked" />
        {/* Rough, bled edges. */}
        <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="9" result="wobble" />
        <feDisplacementMap in="inked" in2="wobble" scale="3.5" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

/** The AE monogram as a round rubber stamp, with words around the rim. */
const Stamp = (props) => (
  <svg viewBox="0 0 200 200" aria-label="Anne & Ebuka stamp" {...props}>
    <defs>
      <path id="stamp-rim" d="M100,100 m-71,0 a71,71 0 1,1 142,0 a71,71 0 1,1 -142,0" />
    </defs>
    <g filter="url(#stamp-ink)" fill={STAMP_INK} stroke={STAMP_INK}>
      <circle cx="100" cy="100" r="94" fill="none" strokeWidth="4.5" />
      <circle cx="100" cy="100" r="86" fill="none" strokeWidth="1.4" />
      <circle cx="100" cy="100" r="60" fill="none" strokeWidth="1.4" />
      <text
        stroke="none"
        className="font-serif uppercase"
        style={{ fontSize: 15.5, fontWeight: 500, letterSpacing: "0.12em" }}
      >
        <textPath href="#stamp-rim" startOffset="0" textLength="440" lengthAdjust="spacing">
          {INVITATION.stamp}
        </textPath>
      </text>
      <svg x="52" y="63" width="96" height="75" viewBox={LOGO_VIEWBOX} stroke="none">
        <path d={LOGO_PATHS.join(" ")} fillRule="evenodd" />
      </svg>
    </g>
  </svg>
);

/**
 * The invitation: "A letter for you" on the left, and on the right a
 * handwritten letter on aged paper, lying on burgundy velvet.
 * The paper rises into place as you scroll to it, the letter writes itself in
 * line by line, and the AE monogram is rubber-stamped at the bottom.
 */
export const Invitation = () => {
  const sectionRef = useRef(null);
  const paperRef = useRef(null);
  const letterRef = useRef(null);
  const stampRef = useRef(null);

  useGSAP(
    (context, contextSafe) => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const paper = paperRef.current;
      const letter = letterRef.current;
      const stamp = stampRef.current;

      gsap.set(paper, { rotate: PAPER_TILT });
      gsap.set(stamp, { rotate: STAMP_TILT });
      if (reduced) return;

      // The heading rises in, then its flourish draws.
      gsap
        .timeline({ scrollTrigger: { trigger: sectionRef.current, start: "top 65%", once: true } })
        .from(sectionRef.current.querySelectorAll("[data-head]"), {
          y: 40,
          opacity: 0,
          duration: 1.1,
          ease: "power3.out",
          stagger: 0.12,
        })
        .from(
          sectionRef.current.querySelector("[data-head-swash]"),
          { drawSVG: "0%", duration: 1.4, ease: "power2.inOut" },
          0.5
        );

      // The letter slides up and settles onto the table.
      gsap.fromTo(
        paper,
        { y: () => window.innerHeight * 0.25, rotate: PAPER_TILT + 5 },
        {
          y: 0,
          rotate: PAPER_TILT,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "top 15%",
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );

      // Each line is written in from left to right, then the stamp comes down.
      // The letter is split into lines once the handwriting fonts have loaded
      // (or the breaks would follow a stand-in font), and with the paper's tilt
      // switched off for that moment: SplitText finds line breaks by where the
      // words sit on screen, and on a tilted sheet every line looks like two.
      // It re-splits when the paper's width changes. Hidden until split.
      const targets = letter.querySelectorAll("[data-write]");
      let split;
      let tl;
      let written = false;

      const write = contextSafe(() => {
        split?.revert();
        tl?.scrollTrigger?.kill();
        tl?.kill();

        const tilt = paper.style.transform;
        paper.style.transform = "none";
        split = SplitText.create(targets, { type: "lines", linesClass: "write-line" });
        paper.style.transform = tilt;
        gsap.set(letter, { autoAlpha: 1 });

        // Already written (e.g. the window was resized afterwards): show it all.
        if (written) {
          gsap.set(stamp, { scale: 1, opacity: 0.92, rotate: STAMP_TILT });
          return;
        }
        gsap.set(split.lines, { clipPath: "inset(-60% 100% -60% -4%)" });
        gsap.set(stamp, { opacity: 0 });
        tl = gsap
          .timeline({
            scrollTrigger: { trigger: letter, start: "top 62%", once: true },
            onStart: () => (written = true),
          })
          // Negative insets leave room for loops above and below the line.
          .to(split.lines, {
            clipPath: "inset(-60% -4% -60% -4%)",
            duration: 0.475,
            ease: "power1.inOut",
            stagger: 0.21,
          })
          .fromTo(
            stamp,
            { scale: 2.4, opacity: 0, rotate: STAMP_TILT - 18 },
            { scale: 1, opacity: 0.92, rotate: STAMP_TILT, duration: 0.2, ease: "power4.in" },
            "+=0.12"
          )
          // The thump: the paper gives a little, the stamp settles.
          .to(paper, { y: 4, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.out" })
          .fromTo(stamp, { scale: 0.96 }, { scale: 1, duration: 0.35, ease: "back.out(3)" }, "<");
      });

      gsap.set(letter, { autoAlpha: 0 });
      let width = 0;
      let timer;
      const ro = new ResizeObserver(([entry]) => {
        const w = Math.round(entry.contentRect.width);
        if (!width || w === width) return void (width = w);
        width = w;
        clearTimeout(timer);
        timer = setTimeout(write, 150);
      });
      Promise.all([
        document.fonts.load('1em "La Belle Aurore"'),
        document.fonts.load('1em "Pinyon Script"'),
      ])
        .catch(() => {})
        .then(() => {
          write();
          ro.observe(letter);
        });

      return () => {
        ro.disconnect();
        clearTimeout(timer);
        split?.revert();
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Invitation"
      data-names-tone="light"
      className="relative overflow-clip px-[4vw] py-[16vh]"
      style={{
        background:
          "radial-gradient(ellipse at 50% 40%, #93102f 0%, #6e0019 55%, #3f000e 100%)",
      }}
    >
      <Filters />

      <div className="mx-auto flex max-w-[min(1200px,74vw)] flex-col max-lg:max-w-[1200px] items-center gap-[8vh] lg:flex-row lg:justify-between lg:gap-[5vw]">
      {/* "A letter for you", on the left (above the letter on phones). */}
      <div className="text-center lg:flex-1 lg:text-left">
        <p data-head className="font-serif text-[0.8rem] uppercase tracking-[0.32em] text-champagne/85">
          {INVITATION.label}
        </p>
        <h2 className="mt-5 font-serif leading-[0.9] text-ivory">
          <span data-head className="block text-[clamp(3rem,5.4vw,5.8rem)] font-medium">
            {INVITATION.title}
          </span>
          <span
            data-head
            className="relative inline-block pl-[0.1em] font-script text-[clamp(4rem,7.4vw,8rem)] leading-[1.15] text-champagne"
          >
            {INVITATION.script}
            <Flourish
              className="absolute left-[0.1em] top-[72%] w-[105%]"
              lineProps={{ "data-head-swash": true }}
            />
          </span>
        </h2>
      </div>

      {/* An A4 sheet (210 x 297), sized to fit on screen; the writing scales with it. */}
      <div
        ref={paperRef}
        className="@container relative aspect-[210/297] w-[min(90vw,600px,calc(90svh*210/297))] shrink-0 will-change-transform lg:w-[min(52vw,600px,calc(90svh*210/297))]"
      >
        {/* The sheet itself: aged paper with torn (deckled) edges, the words
            sit above it. A picture rather than drawn live: the torn edge is a
            filter that phones (Safari above all) would redraw on every frame
            as the letter moves with the scroll. It reaches a little past the
            box all round, for the edge. */}
        <img
          src="/images/invitation/paper.webp"
          alt=""
          aria-hidden
          decoding="async"
          draggable={false}
          className="pointer-events-none absolute max-w-none select-none"
          style={{ left: "-4%", top: "-2.83%", width: "108%", height: "105.65%" }}
        />

        <div
          ref={letterRef}
          className="relative flex min-h-full flex-col px-[9cqw] pb-[9cqw] pt-[8cqw] font-hand text-[max(16px,4.5cqw)] leading-[1.8]"
          style={{ color: INK }}
        >
          <p data-write className="font-script text-[1.5em] leading-[1.3]">
            {INVITATION.greeting}
          </p>
          {INVITATION.paragraphs.map((text) => (
            <p data-write key={text} className="indent-first mt-[0.25em]">
              {text}
            </p>
          ))}
          {/* Closing and signature sit at the foot of the page, by the stamp. */}
          <p data-write className="mt-auto pt-[1.2em]">
            {INVITATION.closing}
          </p>
          <p data-write className="mt-[0.1em] font-script text-[1.85em] leading-[1.2]">
            {INVITATION.signature}
          </p>
        </div>

        {/* The rubber stamp, pressed over the bottom of the letter. */}
        <div
          ref={stampRef}
          className="pointer-events-none absolute bottom-[4%] right-[7%] w-[25%] opacity-90 mix-blend-multiply"
        >
          <Stamp className="block h-auto w-full" />
        </div>
      </div>
      </div>
    </section>
  );
};

export default Invitation;
