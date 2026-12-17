import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ALBUM } from "../data/site";
import { BOOK_PHOTOS } from "../data/media";
import { planPages } from "./book/layouts";
import { Finale } from "./Finale";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// The 3D book (three.js) is its own download, fetched only when this section
// comes near; nothing of it loads with the rest of the page.
const BookScene = lazy(() => import("./book/BookScene"));

const Arrow = ({ flip }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden className={`h-5 w-5 ${flip ? "-scale-x-100" : ""}`}>
    <path d="M14.5 5.5 L 8 12 L 14.5 18.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * "Our Album": the couple's photos in a 3D book with the monogram on its
 * cloth cover. Each page is a collage. Turn pages with the arrows, by tapping
 * the left or right half of the book, by swiping, or with the arrow keys.
 */
export const Album = ({ nameRef, settled }) => {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const [phone] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  // On phones each photo gets a page of its own, so it's big enough to see.
  const faces = useMemo(() => planPages(BOOK_PHOTOS, phone), [phone]);
  // Sheets: the cover, the collage sheets (two faces each), the back cover.
  const sheets = Math.ceil(faces.length / 2) + 2;
  const [page, setPage] = useState(0);
  const [near, setNear] = useState(false); // start loading the book
  const [onScreen, setOnScreen] = useState(false); // keep it rendering
  const [lite] = useState(() => window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);

  const go = (d) => setPage((p) => Math.min(sheets, Math.max(0, p + d)));

  // Setting the book up (its code, cover and first draw) takes a moment, and
  // done mid-scroll it froze the page and the book arrived late. So it's done
  // early, at a quiet moment just after the loader, while the visitor is
  // looking at the hero. (Scrolling close to it first also starts it.)
  useEffect(() => {
    if (!settled) return;
    let idle;
    const timer = setTimeout(() => {
      const start = () => setNear(true);
      idle = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 400);
    }, 800);
    return () => {
      clearTimeout(timer);
      if (idle) (window.cancelIdleCallback ?? clearTimeout)(idle);
    };
  }, [settled]);

  // It animates only around the time it's on screen, starting half a screen early.
  useEffect(() => {
    const el = stageRef.current;
    const loadIo = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "150% 0px" });
    const showIo = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: "50% 0px" });
    loadIo.observe(el);
    showIo.observe(el);
    return () => {
      loadIo.disconnect();
      showIo.disconnect();
    };
  }, []);

  // Tap the left/right half of the book to turn back/forward; swipe to turn.
  const press = useRef(null);
  const onPointerDown = (e) => (press.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e) => {
    const start = press.current;
    press.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return go(dx < 0 ? 1 : -1);
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      const r = stageRef.current.getBoundingClientRect();
      go(e.clientX < r.left + r.width / 2 ? -1 : 1);
    }
  };
  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap
        .timeline({ scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true } })
        .from("[data-head]", { y: 34, opacity: 0, duration: 1, ease: "power3.out" })
        .from(stageRef.current, { y: 60, opacity: 0, duration: 1.4, ease: "power3.out" }, 0.15);
    },
    { scope: sectionRef }
  );

  const label = page === 0 ? "Cover" : page === sheets ? "The end" : `${page} / ${sheets - 1}`;

  return (
    <section
      ref={sectionRef}
      aria-label={ALBUM.title}
      onKeyDown={onKeyDown}
      data-names-tone="light"
      className="relative overflow-x-clip px-[5vw] pt-[14vh] md:px-0"
      style={{ background: "radial-gradient(ellipse at 50% 45%, #93102f 0%, #6e0019 55%, #3f000e 100%)" }}
    >

      <div className="mx-auto w-full md:w-[min(74vw,1200px)]">
        <h2
          data-head
          className="text-center font-serif text-[clamp(2.8rem,6vw,6rem)] font-medium uppercase leading-[0.95] tracking-[0.1em] text-ivory md:text-left"
        >
          {ALBUM.title}
        </h2>

        <div
          ref={stageRef}
          aria-hidden
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          className="relative mt-[4vh] h-[min(44svh,420px)] cursor-pointer touch-pan-y select-none max-md:-mx-[5vw] md:h-[min(76svh,760px)] md:w-full"
        >
          {near && (
            // Larger than the box (see OVERSCAN in BookScene) so pages lifting
            // as they turn aren't cut off; it lets clicks through to the box
            // and the buttons below.
            <div className="pointer-events-none absolute -inset-x-[12%] -inset-y-[45%] z-10">
              <Suspense fallback={null}>
                <BookScene faces={faces} page={page} active={onScreen} lite={lite} phone={phone} />
              </Suspense>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-6 font-serif text-ivory">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={page === 0}
            aria-label="Previous page"
            className="grid h-11 w-11 place-items-center rounded-full border border-ivory/35 transition-colors hover:border-champagne hover:text-champagne disabled:opacity-30"
          >
            <Arrow />
          </button>
          <p className="min-w-[6.5em] text-center text-[0.8rem] uppercase tracking-[0.28em]" aria-live="polite">
            {label}
          </p>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={page === sheets}
            aria-label="Next page"
            className="grid h-11 w-11 place-items-center rounded-full border border-ivory/35 transition-colors hover:border-champagne hover:text-champagne disabled:opacity-30"
          >
            <Arrow flip />
          </button>
        </div>
      </div>

      {/* The end of the page: the names come back together. */}
      <Finale nameRef={nameRef} />
    </section>
  );
};

export default Album;
