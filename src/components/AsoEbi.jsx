import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ASO_EBI } from "../data/site";
import { Flourish } from "./Flourish";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Until there are photos of the material: fabric-like swatches in the colours
// of the day (burgundy velvet, champagne-gold lace, olive damask).
const FABRICS = {
  velvet: {
    backgroundColor: "#800020",
    backgroundImage: [
      "radial-gradient(ellipse at 30% 20%, rgb(255 255 255 / 0.22), transparent 55%)",
      "radial-gradient(ellipse at 75% 85%, rgb(0 0 0 / 0.38), transparent 60%)",
      "repeating-linear-gradient(115deg, rgb(255 255 255 / 0.05) 0 2px, transparent 2px 7px)",
    ].join(","),
  },
  lace: {
    backgroundColor: "#c9a43a",
    backgroundImage: [
      "radial-gradient(ellipse at 70% 25%, rgb(255 255 255 / 0.35), transparent 55%)",
      "radial-gradient(circle, rgb(255 250 235 / 0.55) 0 2.5px, transparent 3.5px)",
      "radial-gradient(circle, rgb(120 90 20 / 0.35) 0 6px, transparent 7px)",
    ].join(","),
    backgroundSize: "auto, 18px 18px, 18px 18px",
    backgroundPosition: "0 0, 0 0, 9px 9px",
  },
  damask: {
    backgroundColor: "#556b2f",
    backgroundImage: [
      "radial-gradient(ellipse at 25% 75%, rgb(255 255 255 / 0.18), transparent 55%)",
      "radial-gradient(ellipse 10px 16px, rgb(255 255 255 / 0.16) 0 60%, transparent 62%)",
      "repeating-linear-gradient(0deg, rgb(0 0 0 / 0.08) 0 1px, transparent 1px 5px)",
    ].join(","),
    backgroundSize: "auto, 30px 40px, auto",
  },
};

// The three frames, each a different size, overlapping like a mood board:
// a tall portrait (left), a small square (top right) and a wide one (bottom right).
const FRAMES = [
  "left-0 top-[7%] h-[70%] w-[50%]",
  "right-[2%] top-0 h-[38%] w-[38%]",
  "bottom-0 right-0 z-10 h-[45%] w-[60%]",
];
// How fast each frame drifts as the page scrolls (px over the section).
const DRIFT = [-30, 40, -60];

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-[1.2em] w-[1.2em] shrink-0">
    <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <rect x="8.5" y="8.5" width="11" height="12" rx="1.8" />
      <path d="M15.5 8.5 V 5.3 A 1.8 1.8 0 0 0 13.7 3.5 H 6.3 A 1.8 1.8 0 0 0 4.5 5.3 V 14.7 A 1.8 1.8 0 0 0 6.3 16.5 H 8.5" />
    </g>
  </svg>
);
const TickIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-[1.2em] w-[1.2em] shrink-0">
    <path d="M5 12.5 L 10 17 L 19 7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ChatIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-[1.35em] w-[1.35em] shrink-0">
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20 L 5.3 16.2 A 8.2 8.2 0 1 1 8.2 18.9 Z" />
      <path d="M9 10.5 H 15 M9 13.5 H 13" />
    </g>
  </svg>
);

// Copy to the clipboard, with a fallback for browsers (or plain-http pages)
// without the Clipboard API.
const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = Object.assign(document.createElement("textarea"), { value: text });
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
};

const Detail = ({ label, children }) => (
  <div data-detail className="py-[0.45rem] md:py-[0.55rem]">
    <p className="text-[0.68rem] font-bold uppercase tracking-[0.28em] text-cocoa/80 md:text-[0.72rem]">{label}</p>
    <div className="mt-1">{children}</div>
  </div>
);

/**
 * Aso Ebi: three photos of the fabric in frames of different sizes on the
 * left, and the account to pay into on the right (the number copies with one
 * tap), with a button to send the receipt on WhatsApp.
 */
export const AsoEbi = () => {
  const sectionRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const { account, receipt } = ASO_EBI;

  const onCopy = async () => {
    if (!(await copyText(account.number))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const frames = gsap.utils.toArray("[data-frame]");

      gsap
        .timeline({ scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true } })
        .from("[data-head]", { y: 34, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.1 })
        .fromTo(
          frames,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "power3.inOut", stagger: 0.18 },
          0.2
        )
        .from("[data-frame] > div", { scale: 1.3, duration: 1.8, ease: "power3.out", stagger: 0.18 }, 0.2)
        .from("[data-detail], [data-cta]", { y: 26, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 }, 0.6);

      // Each frame drifts at its own pace, for depth.
      frames.forEach((frame, i) => {
        gsap.fromTo(
          frame,
          { y: -DRIFT[i] },
          {
            y: DRIFT[i],
            ease: "none",
            scrollTrigger: { trigger: sectionRef.current, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} aria-label="Aso Ebi" className="relative overflow-clip bg-ivory px-[5vw] py-[14vh] md:px-0">

      <div className="mx-auto w-full md:w-[min(74vw,1200px)]">
        <header className="text-center md:text-left">
          <h2
            data-head
            className="font-serif text-[clamp(2.8rem,6vw,6rem)] font-medium uppercase leading-[0.95] tracking-[0.1em] text-cocoa"
          >
            {ASO_EBI.title}
          </h2>
          <p data-head className="mx-auto mt-4 max-w-[34em] font-serif text-[clamp(1.05rem,1.3vw,1.3rem)] leading-snug text-cocoa/90 md:mx-0">
            {ASO_EBI.intro}
          </p>
        </header>

        <div className="mt-[7vh] flex flex-col gap-[8vh] lg:flex-row lg:items-center lg:gap-[6%]">
          {/* The fabric. */}
          <div className="relative aspect-[1/1.02] w-full lg:w-[54%] lg:shrink-0">
            {ASO_EBI.images.map((img, i) => (
              <figure
                key={i}
                data-frame
                className={`absolute overflow-hidden shadow-[0_24px_50px_-24px_rgb(42_31_23/0.55)] ${FRAMES[i]}`}
              >
                <div className="absolute inset-0 will-change-transform" style={img.src ? undefined : FABRICS[img.fabric]}>
                  {img.src && <img src={img.src} alt={img.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
                </div>
              </figure>
            ))}
          </div>

          {/* Where to pay. */}
          <div className="w-full font-serif text-[#2a1f17] lg:flex-1">
            <h3
              data-detail
              className="relative w-fit pb-[0.95em] text-[clamp(1.5rem,2.2vw,2.2rem)] font-medium uppercase tracking-[0.14em] text-cocoa"
            >
              Account details
              {/* The site's flourish, centred under the heading. */}
              <Flourish
                weight={1.3}
                className="absolute left-1/2 top-[1.25em] w-[38%] -translate-x-1/2 text-[#aa8040]"
              />
            </h3>

            <div className="mt-2">
              <Detail label="Bank name">
                <p className="text-[clamp(1.25rem,1.6vw,1.6rem)] uppercase tracking-[0.06em]">{account.bank}</p>
              </Detail>
              <Detail label="Account number">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <p className="text-[clamp(1.9rem,2.8vw,2.8rem)] font-semibold leading-none tracking-[0.12em] text-burgundy lining-nums tabular-nums">
                    {account.number}
                  </p>
                  <button
                    type="button"
                    onClick={onCopy}
                    aria-label={copied ? "Account number copied" : "Copy the account number"}
                    className="inline-flex items-center gap-[0.5em] rounded-full border border-[#aa8040]/70 px-[1em] py-[0.5em] text-[0.7rem] font-bold uppercase tracking-[0.2em] text-cocoa transition-colors duration-300 hover:border-burgundy hover:text-burgundy"
                  >
                    {copied ? <TickIcon /> : <CopyIcon />}
                    <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </Detail>
              <Detail label="Account name">
                <p className="text-[clamp(1.25rem,1.6vw,1.6rem)] uppercase tracking-[0.06em]">{account.name}</p>
              </Detail>
            </div>

            <a
              data-cta
              href={`https://wa.me/${receipt.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(receipt.message)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-[0.7em] rounded-full bg-burgundy px-[1.8em] py-[1em] text-[0.78rem] font-bold uppercase tracking-[0.2em] text-ivory transition-colors duration-300 hover:bg-[#5c0017] focus-visible:bg-[#5c0017] focus-visible:outline-none md:text-[0.82rem]"
            >
              <ChatIcon />
              {receipt.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AsoEbi;
