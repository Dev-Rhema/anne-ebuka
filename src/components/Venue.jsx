import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Flourish } from "./Flourish";
import { VENUE } from "../data/site";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const GOLD = "#aa8040";
// How far the page scrolls (in screen heights) for each card that slides in.
const SCROLL_PER_CARD = 1.1;

const mapUrl = ({ map, name, address }) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map || [name, ...address].join(", "))}`;

const PinIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-[1.35em] w-[1.35em] shrink-0">
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21 C 12 21, 5 14.6, 5 9.6 A 7 7 0 0 1 19 9.6 C 19 14.6, 12 21, 12 21 Z" />
      <circle cx="12" cy="9.6" r="2.6" />
    </g>
  </svg>
);

// How long each venue photo stays before the next fades in (ms).
const PHOTO_INTERVAL = 5000;

/**
 * The venue's photos in a frame, one at a time, cross-fading to the next every
 * few seconds. A bar under the frame (one segment per photo) fills up as the
 * current photo's time runs; when it's full the next photo comes in.
 */
const VenuePhotos = ({ images }) => {
  const [shown, setShown] = useState(0);
  const next = () => setShown((i) => (i + 1) % images.length);
  return (
    <div className="flex min-h-[72px] flex-1 flex-col px-[7%] pb-[2.5%] pt-[5%] md:absolute md:flex-none md:inset-y-[9%] md:right-[5%] md:h-auto md:w-[42%] md:p-0">
      <div className="relative flex-1 overflow-hidden shadow-[0_18px_40px_-22px_rgb(42_31_23/0.6)]">
        <div data-photo className="absolute inset-0 will-change-transform">
          {images.map(({ src, alt }, i) => (
            <img
              key={src}
              src={src}
              alt={alt}
              decoding="async"
              aria-hidden={i !== shown}
              className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1400ms] ease-out motion-reduce:transition-none ${
                i === shown ? "scale-100 opacity-100" : "scale-[1.06] opacity-0"
              }`}
            />
          ))}
        </div>
      </div>
      {images.length > 1 && (
        <div className="mt-[8px] flex gap-[6px] md:mt-[14px]" aria-hidden>
          {images.map(({ src }, i) => (
            <span key={src} className="relative h-[2px] flex-1 overflow-hidden bg-cocoa/15">
              {i < shown && <span className="absolute inset-0 bg-burgundy" />}
              {i === shown && (
                <span
                  key={`run-${shown}`}
                  onAnimationEnd={next}
                  className="absolute inset-y-0 left-0 bg-burgundy"
                  style={{ animation: `venue-progress ${PHOTO_INTERVAL}ms linear forwards` }}
                />
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * One venue: details on the left, its photo on the right (on phones: the
 * photo on top, details below). The photos take turns, one at a time.
 */
const VenueCard = ({ place }) => (
  <article
    data-card
    aria-label={place.kind}
    className="absolute inset-0 flex flex-col overflow-hidden bg-[#e7dece] shadow-[0_30px_60px_-30px_rgb(42_31_23/0.45)] will-change-transform md:flex-row"
  >
    {place.images?.length > 0 && <VenuePhotos images={place.images} />}

    {/* The details. */}
    <div className="relative z-10 flex shrink-0 flex-col justify-center px-[7%] pb-[5%] pt-[1%] font-serif text-[#2a1f17] md:w-[52%] md:flex-none md:py-[5%] md:pl-[5.5%] md:pr-[3%]">
      <h3 className="text-[clamp(1.45rem,3.6vw,3.6rem)] font-medium uppercase leading-[0.95] tracking-[0.04em] text-cocoa">
        {place.name}
      </h3>
      <address className="mt-[0.6em] text-[clamp(0.78rem,1.1vw,1.05rem)] md:mt-[0.9em] uppercase not-italic leading-snug tracking-[0.14em]">
        {place.address.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </address>

      <svg viewBox="0 0 240 2" aria-hidden className="mt-[0.9em] w-[min(46%,200px)] md:mt-[1.4em]">
        <path d="M0 1 H 240" stroke={GOLD} strokeWidth="1.4" />
      </svg>

      <p className="mt-[0.8em] text-[0.64rem] font-bold uppercase tracking-[0.26em] text-cocoa md:mt-[1.1em] md:text-[0.72rem]">
        Directions
      </p>
      <p className="mt-[0.3em] max-w-[34em] text-[clamp(0.88rem,1.2vw,1.15rem)] leading-[1.42] text-[#2a1f17]/85 md:leading-[1.5]">
        {place.directions}
      </p>

      <p className="mt-[0.7em] text-[0.64rem] font-bold uppercase tracking-[0.26em] text-cocoa md:mt-[1em] md:text-[0.72rem]">
        Call
      </p>
      <a
        href={`tel:${place.phone.replace(/[^\d+]/g, "")}`}
        className="relative mt-[0.15em] w-fit pb-[0.7em] text-[clamp(0.95rem,1.3vw,1.25rem)] tracking-[0.06em] transition-colors hover:text-burgundy"
      >
        {place.phone}
        <Flourish weight={1.3} className="absolute -left-[2%] top-[52%] w-[85%] text-[#aa8040]" />
      </a>

      <a
        href={mapUrl(place)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-[1em] inline-flex w-fit items-center gap-[0.7em] rounded-full border border-burgundy px-[1.4em] py-[0.75em] text-[0.68rem] md:mt-[1.6em] md:px-[1.5em] md:py-[0.8em] font-bold uppercase tracking-[0.2em] text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory focus-visible:bg-burgundy focus-visible:text-ivory focus-visible:outline-none md:text-[0.8rem]"
      >
        <PinIcon />
        Locate on map
      </a>
    </div>

    {/* Darkens the card as the next one slides over it. */}
    <div data-dim className="pointer-events-none absolute inset-0 z-20 bg-[#2a1f17] opacity-0" />
  </article>
);

/**
 * Venue: the church and the reception as cards. The section pins, and as the
 * page scrolls each card slides in from the right over the one before it,
 * which sinks back and darkens, so they stack sideways.
 */
export const Venue = () => {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);

  useGSAP(
    () => {
      const cards = gsap.utils.toArray("[data-card]");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Every card after the first waits off to the right.
      gsap.set(cards.slice(1), { xPercent: 101 });

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: {
          trigger: stageRef.current,
          start: "top top",
          end: () => `+=${(cards.length - 1) * window.innerHeight * SCROLL_PER_CARD}`,
          pin: true,
          scrub: reduced ? true : 0.8,
          invalidateOnRefresh: true,
        },
      });
      cards.slice(1).forEach((card, k) => {
        const prev = cards[k];
        tl.to(card, { xPercent: 0 }, k)
          // The photos settle from a slight zoom as their card arrives, for depth.
          .fromTo(card.querySelector("[data-photo]"), { scale: 1.2 }, { scale: 1 }, k)
          .to(prev, { scale: 0.9, xPercent: -7, transformOrigin: "0% 50%" }, k)
          .to(prev.querySelector("[data-dim]"), { opacity: 0.35 }, k);
      });
      // A short hold on the last card before the page moves on.
      tl.to({}, { duration: 0.25 });

      if (reduced) return;
      gsap
        .timeline({ scrollTrigger: { trigger: sectionRef.current, start: "top 75%", once: true } })
        .from("[data-head]", { y: 30, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.1 })
        .from("[data-deck]", { y: 60, opacity: 0, duration: 1.2, ease: "power3.out" }, 0.25);
    },
    { scope: sectionRef }
  );

  const { places } = VENUE;
  return (
    <section ref={sectionRef} aria-label="Venue" className="relative bg-ivory">
      <div
        ref={stageRef}
        className="relative isolate flex h-svh flex-col overflow-hidden px-[5vw] pb-[4svh] pt-[9svh] md:px-0 md:pb-[7vh] md:pt-[9vh]"
      >
        {/* Anne and Ebuka, faded into the parchment behind everything. */}
        <img
          src={VENUE.background}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          style={{ opacity: VENUE.backgroundOpacity, objectPosition: "50% 30%" }}
        />
        <header className="mx-auto w-full text-center md:w-[min(74vw,1200px)] md:text-left">
          <h2
            data-head
            className="font-serif text-[clamp(2.4rem,6vw,6rem)] font-medium uppercase leading-[0.95] tracking-[0.1em] text-cocoa"
          >
            {VENUE.title}
          </h2>
        </header>

        {/* The cards, stacked in one frame; later cards sit on top. */}
        <div data-deck className="relative mx-auto mt-[2.5svh] w-full flex-1 md:mt-[3.5vh] md:w-[min(74vw,1200px)]">
          <div className="absolute inset-0 overflow-hidden">
            {places.map((place) => (
              <VenueCard key={place.kind} place={place} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Venue;
