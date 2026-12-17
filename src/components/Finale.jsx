import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { nameGeometry, PHONE, SPLIT_OPACITY } from "../lib/pinnedNames";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * The last screen of the page. As it scrolls in, ANNE and EBUKA leave the
 * sides of the screen and come back together in the middle, full size, while
 * "The", "&" and "Story" return: "THE ANNE & EBUKA STORY", as the hero began.
 * The name itself is the hero's fixed h1 (nameRef); this only moves it.
 * It sits inside the album section, on the same burgundy.
 */
export const Finale = ({ nameRef }) => {
  const ref = useRef(null);

  useGSAP(
    () => {
      const name = nameRef.current;
      if (!name || !ref.current) return;
      const { left, right, fades, fontSize, splitScale, splitY, leftX, rightX, centreY } = nameGeometry(name);

      // From exactly where the hero left the names (so nothing jumps), to the
      // whole name in the middle. immediateRender off: until this is reached,
      // the hero's own animation is in charge of the names.
      const from = { immediateRender: false, duration: 1, ease: "power2.inOut" };
      gsap
        .timeline({
          scrollTrigger: {
            trigger: ref.current,
            start: "top bottom",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(left, { x: leftX, y: splitY(left), scale: splitScale }, { ...from, x: 0, y: centreY, scale: 1 }, 0)
        .fromTo(right, { x: rightX, y: splitY(right), scale: splitScale }, { ...from, x: 0, y: centreY, scale: 1 }, 0)
        // Phones: the names were hidden down the page; they fade back in here,
        // once the album has scrolled up out of their way.
        .fromTo(
          [left, right],
          { opacity: SPLIT_OPACITY },
          { immediateRender: false, opacity: 1, duration: PHONE() ? 0.3 : 0.4, ease: "power1.out" },
          PHONE() ? 0.65 : 0
        )
        .fromTo(
          fades,
          { opacity: 0, y: () => centreY() + fontSize() * 0.3 },
          { immediateRender: false, opacity: 1, y: centreY, duration: 0.4, ease: "power1.out" },
          0.6
        );
    },
    { dependencies: [nameRef] }
  );

  return <div ref={ref} className="relative h-svh" aria-hidden />;
};

export default Finale;
