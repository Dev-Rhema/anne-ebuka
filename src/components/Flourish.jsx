import { useId } from "react";
import { FLOURISH_CENTER, FLOURISH_VIEWBOX, flourishShape } from "../lib/flourish";

/**
 * The site's underline: a hairline loop on the left, a swelling wave and a
 * curled hook on the right, in the text colour (currentColor).
 *
 * It is revealed through a mask that follows its centre line, so animating the
 * mask line with DrawSVG draws the flourish in from the loop to the hook. Pass
 * the attribute the animation looks for (e.g. { "data-swash": true }) and any
 * starting style in `lineProps`; they go on that mask line.
 *
 * `weight` thickens the stroke for small sizes (1 = as drawn).
 */
export const Flourish = ({ className = "", style, weight = 1, lineProps }) => {
  const id = `flourish-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { pieces, tips } = flourishShape(weight);
  return (
    <svg
      viewBox={FLOURISH_VIEWBOX}
      fill="none"
      aria-hidden
      overflow="visible"
      className={`pointer-events-none ${className}`}
      style={style}
    >
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="-100" y="-100" width="1100" height="420">
          <path
            d={FLOURISH_CENTER}
            stroke="#fff"
            strokeWidth={30 * weight}
            strokeLinejoin="round"
            fill="none"
            {...lineProps}
          />
        </mask>
      </defs>
      <g mask={`url(#${id})`} fill="currentColor">
        {pieces.map((d, i) => (
          <path key={i} d={d} />
        ))}
        {tips.map(({ cx, cy, r }, i) => (
          <circle key={`t${i}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
    </svg>
  );
};

export default Flourish;
