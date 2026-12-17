import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";
import { ArchFrame, ARCH_W, ARCH_H, ROSES_BOX } from "./ArchFrame";
import { COLOURS_OF_THE_DAY, COUPLE_NAME, SAVE_THE_DATE as D } from "../data/site";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin);

const GOLD = "#aa8040";
const INK = "#2a1f17";
const TEXT_TOP = 360; // where the title starts, in arch-drawing units

/** A thin gold rule with a small looped heart (or a scroll) in the middle. */
const Divider = ({ scroll = false, className = "" }) => (
  <svg viewBox="0 0 240 24" fill="none" aria-hidden className={className}>
    <g stroke={GOLD} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path data-rule d="M6 12 H 100" />
      <path data-rule d="M234 12 H 140" />
      {scroll ? (
        <path data-rule d="M104 12 C 110 4, 118 4, 120 12 C 122 20, 130 20, 136 12 M 113 12 a 3 3 0 1 0 0.1 0 M 127 12 a 3 3 0 1 0 0.1 0" />
      ) : (
        <path data-rule d="M120 21 C 111 14, 108 9, 112 5.5 C 115 3, 119 4.5, 120 8 C 121 4.5, 125 3, 128 5.5 C 132 9, 129 14, 120 21 C 117 18.5, 114 19, 112 20.5" />
      )}
    </g>
  </svg>
);

/** A small line calendar with a heart, in the button's colour. */
const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-[1.35em] w-[1.35em] shrink-0">
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5 H 20.5 M8 3 V 6.5 M16 3 V 6.5" />
      <path d="M12 18 C 9.6 16.3, 9 15, 9.9 14 C 10.7 13.2, 11.7 13.6, 12 14.4 C 12.3 13.6, 13.3 13.2, 14.1 14 C 15 15, 14.4 16.3, 12 18 Z" />
    </g>
  </svg>
);

// Akure time (WAT) is UTC+1 all year; calendars get the times in UTC.
const icsTime = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
const toUtc = (local) => icsTime(new Date(`${local}:00+01:00`));

/**
 * Android goes to Google Calendar's "new event" page; everything else
 * (iPhone, Mac, Windows/Outlook) gets an .ics file that opens in the calendar app.
 */
const addToCalendar = () => {
  const { title, start, end, location, details } = D.calendar;
  const [from, to] = [toUtc(start), toUtc(end)];

  if (/android/i.test(navigator.userAgent)) {
    const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${from}/${to}`, location, details });
    window.open(`https://calendar.google.com/calendar/render?${q}`, "_blank", "noopener");
    return;
  }

  const esc = (t) => t.replace(/([,;\\])/g, "\\$1");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Anne & Ebuka//Save the Date//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:anne-ebuka-wedding-${from}@save-the-date`,
    `DTSTAMP:${icsTime(new Date())}`,
    `DTSTART:${from}`,
    `DTEND:${to}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(location)}`,
    `DESCRIPTION:${esc(details)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "anne-and-ebuka-wedding.ics" });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Save the Date: the gold arch with roses at the top left, and the wedding
 * details written inside it (after the reference invitation). On scroll the
 * arch draws itself, the roses bloom, then the words rise in.
 */
export const SaveTheDate = () => {
  const sectionRef = useRef(null);
  const frameRef = useRef(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frame = frameRef.current;
      gsap
        .timeline({ scrollTrigger: { trigger: frame, start: "top 72%", once: true } })
        .from(frame.querySelectorAll("[data-arch-line]"), {
          drawSVG: "0%",
          duration: 2.2,
          ease: "power2.inOut",
          stagger: { each: 0.012, from: "random" },
        })
        .from(
          frame.querySelector("[data-roses]"),
          {
            opacity: 0,
            scale: 0.55,
            rotate: -10,
            transformOrigin: "18% 85%",
            duration: 1.8,
            ease: "power3.out",
          },
          0.9
        )
        .from(
          frame.querySelectorAll("[data-std]"),
          { y: 28, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.09 },
          1.1
        )
        .from(
          frame.querySelectorAll("[data-rule]"),
          { drawSVG: "50% 50%", duration: 1.2, ease: "power2.inOut", stagger: 0.05 },
          1.5
        );
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} aria-label="Save the date" className="relative overflow-clip bg-ivory px-[2.5vw] py-[12vh]">
      <div
        ref={frameRef}
        className="@container relative mx-auto w-[min(95vw,620px)]"
        style={{ aspectRatio: `${ARCH_W} / ${ARCH_H}` }}
      >
        <ArchFrame className="absolute inset-0 h-full w-full" />
        <img
          data-roses
          src="/images/save-the-date/roses.webp"
          alt=""
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute h-auto max-w-none"
          style={ROSES_BOX}
        />

        {/* The details, inside the arch. */}
        <div
          className="absolute inset-x-[19%] flex flex-col items-center text-center font-serif lining-nums"
          style={{ color: INK, top: `${(TEXT_TOP / ARCH_H) * 100}%` }}
        >
          <h2 className="leading-none">
            <span
              data-std
              className="relative z-10 -mb-[0.42em] block -translate-x-[4%] font-script text-[max(32px,11cqw)] leading-none"
            >
              save
            </span>
            <span
              data-std
              className="block whitespace-nowrap text-[max(48px,16cqw)] font-medium leading-[0.85] tracking-[-0.02em]"
            >
              the Date
            </span>
          </h2>

          <Divider className="mt-[4cqw] w-[34cqw] min-w-[130px]" />

          <p
            data-std
            className="mt-[2.5cqw] text-[max(17px,6.4cqw)] font-semibold uppercase leading-tight tracking-[0.12em] text-burgundy"
          >
            {COUPLE_NAME}
          </p>
          <p data-std className="mt-[2.5cqw] text-[max(9px,2.4cqw)] uppercase tracking-[0.14em]">
            {D.invite}
          </p>
          <p data-std className="mt-[0.6cqw] text-[max(10px,2.7cqw)] font-bold uppercase tracking-[0.18em]">
            {D.inviteStrong}
          </p>

          <Divider scroll className="mt-[3cqw] w-[34cqw] min-w-[130px]" />

          <p data-std className="mt-[2.5cqw] text-[max(10px,3cqw)] font-bold uppercase tracking-[0.16em]">
            {D.day}
          </p>
          <p
            data-std
            className="mt-[0.8cqw] text-[max(16px,5.8cqw)] font-bold uppercase leading-tight tracking-[0.08em] text-burgundy"
          >
            {D.date}
          </p>
          <p data-std className="mt-[0.8cqw] text-[max(10px,2.8cqw)] uppercase tracking-[0.14em]">
            {D.time}
          </p>

          <Divider className="mt-[3cqw] w-[34cqw] min-w-[130px]" />

          <button
            data-std
            type="button"
            onClick={addToCalendar}
            className="group mt-[4cqw] inline-flex items-center gap-[0.6em] rounded-full border border-burgundy px-[1.2em] py-[0.75em] text-[max(10px,2.6cqw)] font-bold uppercase tracking-[0.12em] @[420px]:gap-[0.7em] @[420px]:px-[1.5em] @[420px]:tracking-[0.18em] text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory focus-visible:bg-burgundy focus-visible:text-ivory focus-visible:outline-none"
          >
            <CalendarIcon />
            Add to calendar
          </button>

          {/* Colours of the day: three velvet-like swatches ringed in gold. */}
          <p data-std className="mt-[4cqw] font-fancy text-[max(17px,4.6cqw)] italic leading-none text-cocoa">
            {COLOURS_OF_THE_DAY.label}
          </p>
          <ul className="mt-[2.4cqw] flex items-start justify-center gap-[max(14px,4.5cqw)]">
            {COLOURS_OF_THE_DAY.colours.map(({ name, hex }) => (
              <li data-std key={name} className="flex max-w-[20cqw] flex-col items-center gap-[1.4cqw] text-center">
                <span
                  data-swatch
                  aria-hidden
                  className="block aspect-square w-[max(24px,8cqw)] rounded-full ring-1 ring-[#aa8040] ring-offset-[max(2px,0.6cqw)] ring-offset-ivory"
                  style={{
                    backgroundColor: hex,
                    backgroundImage:
                      "radial-gradient(circle at 32% 28%, rgb(255 255 255 / 0.38), transparent 42%), radial-gradient(circle at 70% 80%, rgb(0 0 0 / 0.28), transparent 60%)",
                  }}
                />
                <span className="text-[max(9px,2.1cqw)] font-bold uppercase leading-tight tracking-[0.12em]">{name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default SaveTheDate;
