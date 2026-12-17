import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Where the hero's name ends up once it splits into "ANNE" (left) and "EBUKA"
// (right), pinned to the sides of the screen while the page scrolls.

// Each name sits this far from its edge of the screen...
export const SPLIT_EDGE = () => Math.max(16, window.innerWidth * 0.03);
// ...at this font size (px). Kept small so the enlarged name (see EMPHASIS in
// StorySection) still fits beside the content.
export const SPLIT_SIZE = () => gsap.utils.clamp(20, 44, window.innerWidth * 0.025);
// Phones: the names don't stay pinned down the page; they fade away as the
// hero scrolls off and only come back for the finale.
export const PHONE = () => window.innerWidth < 768;
// How visible the split names are: hidden on phones.
export const SPLIT_OPACITY = () => (PHONE() ? 0 : 1);
// Where the split names sit vertically: mid-screen, or along the top on phones.
export const SPLIT_Y = () => (PHONE() ? window.innerHeight * 0.075 : window.innerHeight / 2);

/**
 * Measurements of the hero's name (the fixed h1), shared by the hero, which
 * splits it out to the sides, and the finale, which brings it back together.
 * Offsets are measured without transforms, relative to the screen.
 */
export const nameGeometry = (name) => {
  const left = name.querySelector('[data-word="left"]');
  const right = name.querySelector('[data-word="right"]');
  const fades = name.querySelectorAll("[data-extra], [data-fade]");
  const box = (el) => ({
    left: name.offsetLeft + el.offsetLeft,
    top: name.offsetTop + el.offsetTop,
    width: el.offsetWidth,
    height: el.offsetHeight,
  });
  const fontSize = () => parseFloat(getComputedStyle(name).fontSize);
  return {
    left,
    right,
    fades,
    fontSize,
    // Split: each word at its edge of the screen, small, at SPLIT_Y.
    splitScale: () => SPLIT_SIZE() / fontSize(),
    splitY: (el) => () => {
      const b = box(el);
      return SPLIT_Y() - (b.top + b.height / 2);
    },
    leftX: () => SPLIT_EDGE() - box(left).left,
    rightX: () => window.innerWidth - SPLIT_EDGE() - (box(right).left + box(right).width),
    // Whole: the line as the hero sets it, moved up to the middle of the screen.
    centreY: () => {
      const b = box(left);
      return window.innerHeight / 2 - (b.top + b.height / 2);
    },
  };
};

const IVORY = "#ede6da";
const BURGUNDY = "#800020";

/**
 * The pinned names' journey down the page:
 * they stay pinned to the sides all the way to the end of the page (not on
 * phones, where they're hidden until the finale), turning
 * ivory over a section marked data-names-tone="light" (a dark background) and
 * back to burgundy when they leave it. Runs in App, after every section has mounted.
 */
export const usePinnedNamesJourney = (nameRef) =>
  useGSAP(
    () => {
      const names = nameRef.current;
      if (!names) return;
      const words = names.querySelectorAll("[data-emph]");
      const at = () => `top ${SPLIT_Y()}px`;
      const until = () => `bottom ${SPLIT_Y()}px`;

      // The words' own colour comes from the hero's split animation (ivory on
      // the photo, burgundy after). This tints their inner spans over dark
      // sections, then clears so the hero's colour shows through again.
      const tone = (color) =>
        gsap.to(words, {
          color: color ?? BURGUNDY,
          duration: 0.45,
          ease: "power1.out",
          overwrite: "auto",
          onComplete: color ? undefined : () => gsap.set(words, { clearProps: "color" }),
        });
      document.querySelectorAll('[data-names-tone="light"]').forEach((section) => {
        ScrollTrigger.create({
          trigger: section,
          start: at,
          end: until,
          invalidateOnRefresh: true,
          onEnter: () => tone(IVORY),
          onEnterBack: () => tone(IVORY),
          onLeave: () => tone(),
          onLeaveBack: () => tone(),
        });
      });
    },
    { dependencies: [nameRef] }
  );
