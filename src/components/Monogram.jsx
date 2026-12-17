import { LOGO_PATHS, LOGO_VIEWBOX } from "./logoPaths";

/** The AE monogram as a solid shape; it takes the current text colour. */
export const Monogram = (props) => (
  <svg viewBox={LOGO_VIEWBOX} fill="currentColor" aria-hidden {...props}>
    <path d={LOGO_PATHS.join(" ")} fillRule="evenodd" />
  </svg>
);

export default Monogram;
