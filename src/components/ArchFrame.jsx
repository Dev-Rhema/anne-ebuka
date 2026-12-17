// The gold arch-and-pillars line drawing (the drawing in
// public/images/save-the-date/arch-roses.png, without the roses), as live SVG
// so the lines can draw themselves in. Every shape is tagged data-arch-line.

// How much shorter than the original drawing the shaft and the pedestal are.
const SHAFT_CUT = 0;
const PEDESTAL_CUT = 0;

export const ARCH_W = 941;
export const ARCH_H = 1672 - SHAFT_CUT - PEDESTAL_CUT;
const GOLD = "#aa8040";
const cx = ARCH_W / 2;
const cy = 458; // the arch springs from the top of the capitals

const Rect = ({ x1, y1, x2, y2 }) => (
  <rect data-arch-line x={x1} y={y1} width={x2 - x1} height={y2 - y1} />
);
const Line = ({ x1, y1, x2, y2 }) => <line data-arch-line x1={x1} y1={y1} x2={x2} y2={y2} />;

// One pillar (the left; the right is its mirror): capital, panelled shaft
// (front face + inner side face), mid mouldings with the wall line running off
// the outer edge, panelled pedestal, and a bevelled base.
// Coordinates below are from the original (taller) drawing; sy() shortens them.
const sy = (y) => (y >= 1558 ? y - SHAFT_CUT - PEDESTAL_CUT : y >= 1040 ? y - SHAFT_CUT : y);
const RECTS = [
  [10, 446, 182, 458], [12, 458, 180, 472], [18, 472, 174, 488],
  [22, 488, 140, 1062], [140, 488, 170, 1062], [42, 512, 120, 1040], [148, 512, 162, 1040],
  [14, 1062, 178, 1078], [20, 1078, 172, 1090], [12, 1100, 180, 1118], [20, 1118, 172, 1130],
  [22, 1130, 140, 1582], [140, 1130, 170, 1582], [42, 1154, 120, 1558], [148, 1154, 162, 1558],
  [14, 1582, 148, 1640],
];
const LINES = [
  [-40, 1084, 14, 1084], [-40, 1090, 20, 1090], [14, 1598, 148, 1598], [148, 1598, 178, 1592],
];
const Pillar = () => (
  <>
    {RECTS.map(([x1, y1, x2, y2]) => (
      <Rect key={`r${x1}-${y1}`} x1={x1} y1={sy(y1)} x2={x2} y2={sy(y2)} />
    ))}
    {LINES.map(([x1, y1, x2, y2]) => (
      <Line key={`l${x1}-${y1}-${x2}`} x1={x1} y1={sy(y1)} x2={x2} y2={sy(y2)} />
    ))}
    <polygon
      data-arch-line
      points={[[148, 1582], [178, 1582], [178, 1622], [148, 1640]].map(([x, y]) => `${x},${sy(y)}`).join(" ")}
    />
  </>
);

// The arch: a thin double outer line, and a band of brick-like segments.
const R_OUT = 430;
const R_OUT2 = 421;
const R_BAND = 346;
const R_IN = 300;
const Arc = ({ r }) => (
  <path data-arch-line d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} />
);
const TICKS = Array.from({ length: 41 }, (_, i) => {
  const t = (Math.PI * i * 4.5) / 180;
  return [
    cx - R_IN * Math.cos(t), cy - R_IN * Math.sin(t),
    cx - R_BAND * Math.cos(t), cy - R_BAND * Math.sin(t),
  ].map((n) => +n.toFixed(1));
});

export const ArchFrame = (props) => (
  <svg viewBox={`0 0 ${ARCH_W} ${ARCH_H}`} fill="none" aria-hidden overflow="visible" {...props}>
    <g stroke={GOLD} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      {[R_OUT, R_OUT2, R_BAND, R_IN].map((r) => (
        <Arc key={r} r={r} />
      ))}
      {TICKS.map(([x1, y1, x2, y2]) => (
        <Line key={`t${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
      <g>
        <Pillar />
      </g>
      <g transform={`translate(${ARCH_W} 0) scale(-1 1)`}>
        <Pillar />
      </g>
    </g>
  </svg>
);

// Where the roses sit on the arch (same spot as in arch-roses.png), in % of the frame.
export const ROSES_BOX = {
  left: `${(-14 / ARCH_W) * 100}%`,
  top: `${(168 / ARCH_H) * 100}%`,
  width: `${((1536 * 0.42) / ARCH_W) * 100}%`,
};

export default ArchFrame;
