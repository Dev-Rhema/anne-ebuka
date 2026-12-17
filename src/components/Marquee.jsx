/** One run of the phrase. */
const Phrase = () => (
  <span className="whitespace-nowrap px-[0.3em]">
    Bride <span className="font-script text-[0.85em] font-normal">and</span> Groom
  </span>
);

/**
 * A faint "Bride and Groom" band that drifts sideways forever. The strip holds
 * the phrase twice over and slides by half its width, so the loop is seamless.
 */
export const Marquee = () => (
  <section aria-hidden className="overflow-hidden py-[7vh]" style={{ background: "#f4efe6" }}>
    <div className="flex w-max animate-marquee font-serif text-[clamp(4.5rem,11vw,11rem)] font-medium leading-none text-cocoa/[0.09]">
      {[0, 1].map((half) => (
        <div key={half} className="flex shrink-0">
          <Phrase />
          <Phrase />
          <Phrase />
        </div>
      ))}
    </div>
  </section>
);

export default Marquee;
