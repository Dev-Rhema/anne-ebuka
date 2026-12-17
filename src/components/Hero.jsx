import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { HERO_IMAGE, HERO_FOCUS, HERO_OPACITY, HERO_BACKDROP } from "../data/media";
import { Monogram } from "./Monogram";
import { Flourish } from "./Flourish";
import { COUPLE_NAME, NAME_PREFIX, NAME_SUFFIX, NAME_SETTLED_SCALE } from "../data/site";
import { nameGeometry, SPLIT_OPACITY } from "../lib/pinnedNames";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Horizontal breathing room on each side of the name, as a fraction of the width.
const SIDE_PAD = 0.02;
const BURGUNDY = "#800020";

// "Anne & Ebuka" -> ["Anne", "Ebuka"]
const [LEFT_NAME, RIGHT_NAME] = COUPLE_NAME.split("&").map((s) => s.trim());

// A narrow gap between words (in em of the name's font size).
const Gap = () => <span className="inline-block w-[0.1em]" />;

// The flourish under a name, drawn in by StorySection while that name is the
// focus (data-underline is the line it animates; hidden until then).
const NameFlourish = () => (
  <Flourish
    weight={1.3}
    className="absolute -left-[4%] top-[80%] w-[108%]"
    lineProps={{ "data-underline": true, style: { strokeDasharray: "0 9999" } }}
  />
);

// One name as individual letters (data-char), so the loader can land on each.
const Letters = ({ text }) =>
  [...text].map((ch, i) => (
    <span key={i} data-char className="inline-block">
      {ch}
    </span>
  ));

/**
 * Full-screen hero: the photo the loader expands into, with
 * "THE ANNE & EBUKA STORY" along the bottom. "Anne & Ebuka" is sized to
 * NAME_SETTLED_SCALE of full width (the loader assembles it at full width and
 * shrinks it to here). Each letter is its own span (data-char) and the small
 * words are data-extra spans, so the loader can land its letters on these exact spots.
 *
 * On scroll the name is fixed to the screen: "The", "&" and "Story" fade down,
 * while "Anne" slides to the left edge and "Ebuka" to the right, shrinking and
 * turning burgundy. They stay pinned there down the page (on phones they fade
 * away instead), and the Finale (end of the album) brings them back together.
 */
export const Hero = ({ nameRef, logoRef, loading }) => {
  const sectionRef = useRef(null);
  const fitRef = useRef(null);
  const mainRef = useRef(null);

  // Size the name so "Anne & Ebuka" spans NAME_SETTLED_SCALE of the width.
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const name = nameRef.current;
    const fit = fitRef.current;
    const main = mainRef.current;
    if (!section || !name || !fit || !main) return;

    const resize = () => {
      const available = section.clientWidth * (1 - SIDE_PAD * 2);
      // "Anne & Ebuka" alone would fill the width at this size...
      name.style.fontSize = "100px";
      const mainWidth = main.getBoundingClientRect().width;
      if (!mainWidth) return;
      let size = ((100 * available) / mainWidth) * NAME_SETTLED_SCALE;
      // ...settle it smaller, and make sure the whole line still fits.
      name.style.fontSize = `${size}px`;
      const total = fit.getBoundingClientRect().width;
      if (total > available) size *= available / total;
      name.style.fontSize = `${size}px`;
      // The split positions depend on the name's size, so re-measure them.
      ScrollTrigger.refresh();
    };

    resize();
    document.fonts?.ready.then(resize);
    const ro = new ResizeObserver(resize);
    ro.observe(section);
    return () => ro.disconnect();
  }, [nameRef]);

  // The split-on-scroll.
  useGSAP(
    () => {
      const name = nameRef.current;
      if (!name) return;
      const { left, right, fades, fontSize, splitScale, splitY, leftX, rightX } = nameGeometry(name);

      gsap.set(left, { transformOrigin: "0% 50%" });
      gsap.set(right, { transformOrigin: "100% 50%" });

      // Hero scrolling away: split the name out to the edges.
      gsap
        .timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .to(fades, { opacity: 0, y: () => fontSize() * 0.3, duration: 0.35, ease: "power1.in" }, 0)
        .to(left, {
          x: leftX,
          y: splitY(left),
          scale: splitScale,
          duration: 1,
          ease: "power2.inOut",
        }, 0)
        .to(right, {
          x: rightX,
          y: splitY(right),
          scale: splitScale,
          duration: 1,
          ease: "power2.inOut",
        }, 0)
        // The ivory section rises from the bottom, right behind the names, so
        // they turn burgundy straight away.
        .to([left, right], { color: BURGUNDY, duration: 0.12, ease: "none" }, 0)
        // Phones: rather than staying pinned, the names fade away (the finale
        // brings them back).
        .to([left, right], { opacity: SPLIT_OPACITY, duration: 0.45, ease: "power1.in" }, 0.2);
    },
    { dependencies: [nameRef] }
  );

  return (
    <section
      ref={sectionRef}
      className="relative h-dvh max-h-screen w-full overflow-hidden"
      style={{ background: HERO_BACKDROP }}
    >
      <img
        src={HERO_IMAGE}
        alt="Anne and Ebuka"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: HERO_FOCUS, opacity: HERO_OPACITY }}
      />
      {/* Gentle darkening toward the bottom so the ivory name stays legible. */}
      <div
        className={`absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent transition-opacity duration-1000 ${loading ? "opacity-0" : "opacity-100"}`}
      />

      {/* The burgundy AE monogram, top centre (the loader fades its copy in right here). */}
      <Monogram
        ref={logoRef}
        className="absolute left-1/2 top-[6vh] w-[clamp(72px,7vw,110px)] -translate-x-1/2 text-burgundy"
      />

      {/* Fixed to the screen so the names can stay pinned while the page scrolls. */}
      <h1
        ref={nameRef}
        aria-label={`${NAME_PREFIX} ${COUPLE_NAME} ${NAME_SUFFIX}`}
        className="pointer-events-none fixed inset-x-0 bottom-[0.06em] max-lg:bottom-[7svh] pointer-coarse:bottom-[7svh] z-30 whitespace-nowrap text-center font-serif font-medium uppercase leading-[0.8] text-ivory"
      >
        <span ref={fitRef} className="inline-block" aria-hidden>
          {/* "The", "&" and "Story" are set in the ornate italic; "The" and "Story"
              are smaller than the ampersand (0.3em vs 0.5em). */}
          <span data-extra className="inline-block font-fancy text-[0.3em] font-normal italic">{NAME_PREFIX}</span>
          <Gap />
          <span ref={mainRef} className="inline-block">
            <span data-word="left" className="inline-block will-change-transform">
              {/* data-emph: StorySection enlarges and underlines this while Anne's part is on screen. */}
              <span data-emph className="relative inline-block will-change-transform">
                <Letters text={LEFT_NAME} />
                <NameFlourish />
              </span>
            </span>
            <Gap />
            {/* The ampersand: ornate italic, half the size of the letters. */}
            <span data-char data-fade className="inline-block font-fancy text-[0.5em] font-normal italic">
              &amp;
            </span>
            <Gap />
            <span data-word="right" className="inline-block will-change-transform">
              <span data-emph className="relative inline-block will-change-transform">
                <Letters text={RIGHT_NAME} />
                <NameFlourish />
              </span>
            </span>
          </span>
          <Gap />
          <span data-extra className="inline-block font-fancy text-[0.3em] font-normal italic">{NAME_SUFFIX}</span>
        </span>
      </h1>
    </section>
  );
};

export default Hero;
