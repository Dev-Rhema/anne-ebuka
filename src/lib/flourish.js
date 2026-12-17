// Geometry for the site's underline flourish: a hairline that drops into a
// small loop on the left, swells into a long wave, and ends in a thick hook
// curling back over itself on the right.
//
// The visible stroke is a filled outline whose width changes along the line
// (thin to thick, like a pen). Its centre line is also returned, so a
// component can use it as a mask and "draw" the flourish in with DrawSVG.

// The centre line, as cubic Béziers (each: start, control 1, control 2, end).
const P = [
  [305, 40],
  [268, 48], [212, 84], [150, 140],
  [112, 174], [84, 204], [64, 182],
  [55, 160], [85, 125], [150, 108],
  [230, 88], [380, 92], [500, 122],
  [610, 148], [740, 148], [815, 110],
  [865, 85], [880, 30], [850, 17],
  [832, 10], [814, 18], [812, 30],
];
const SEGMENTS = Array.from({ length: (P.length - 1) / 3 }, (_, i) => P.slice(i * 3, i * 3 + 4));
// The outline is built in two pieces that meet at the bottom of the loop, so
// where the line crosses itself both pieces stay solid.
const SPLIT_AFTER_SEGMENT = 1;

// Stroke width (in drawing units) along the line, by fraction of its length.
const PROFILE = [
  [0, 2.2], [0.1, 2.8], [0.2, 3.8], [0.32, 5], [0.45, 7],
  [0.62, 9], [0.84, 9], [0.93, 7.5], [1, 9],
];

export const FLOURISH_VIEWBOX = "48 2 842 200";
export const FLOURISH_ASPECT = 842 / 200;

// The centre line, run a little past both ends so a butt-capped mask stroke
// still uncovers the rounded tips.
export const FLOURISH_CENTER = `M 318 35 L ${P[0].join(" ")} ${SEGMENTS.map(
  ([, a, b, c]) => `C ${a.join(" ")}, ${b.join(" ")}, ${c.join(" ")}`
).join(" ")} L 811 44`;

const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map(
    (k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]
  );
};
const bezD = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [0, 1].map(
    (k) => 3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k])
  );
};
const widthAt = (f) => {
  const i = PROFILE.findIndex(([at]) => at >= f);
  if (i <= 0) return PROFILE[0][1];
  const [a, wa] = PROFILE[i - 1];
  const [b, wb] = PROFILE[i];
  return wa + ((wb - wa) * (f - a)) / (b - a);
};
const r1 = (n) => Math.round(n * 10) / 10;

const cache = new Map();

/**
 * The outline for a given weight (1 = as drawn; larger = bolder, for small
 * sizes). Returns the outline pieces (path data) and the two round tips.
 */
export const flourishShape = (weight = 1) => {
  if (cache.has(weight)) return cache.get(weight);
  const STEPS = 40;
  const pts = [];
  SEGMENTS.forEach((seg, si) => {
    for (let s = si === 0 ? 0 : 1; s <= STEPS; s++) {
      const t = s / STEPS;
      pts.push({ p: bez(...seg, t), d: bezD(...seg, t), seg: si });
    }
  });
  let len = 0;
  pts.forEach((pt, i) => {
    if (i) len += Math.hypot(pt.p[0] - pts[i - 1].p[0], pt.p[1] - pts[i - 1].p[1]);
    pt.s = len;
  });
  pts.forEach((pt) => {
    const w = (widthAt(pt.s / len) * weight) / 2;
    const m = Math.hypot(...pt.d) || 1;
    const [nx, ny] = [-pt.d[1] / m, pt.d[0] / m];
    pt.w = w;
    pt.l = [pt.p[0] + nx * w, pt.p[1] + ny * w];
    pt.r = [pt.p[0] - nx * w, pt.p[1] - ny * w];
  });
  const band = (list) =>
    `M ${list.map((q) => q.l.map(r1).join(" ")).join(" L ")} L ${list
      .slice()
      .reverse()
      .map((q) => q.r.map(r1).join(" "))
      .join(" L ")} Z`;
  const cut = pts.findIndex((q) => q.seg > SPLIT_AFTER_SEGMENT);
  const first = pts[0];
  const last = pts[pts.length - 1];
  const shape = {
    pieces: [band(pts.slice(0, cut + 1)), band(pts.slice(cut - 1))],
    tips: [
      { cx: r1(first.p[0]), cy: r1(first.p[1]), r: r1(first.w) },
      { cx: r1(last.p[0]), cy: r1(last.p[1]), r: r1(last.w * 1.08) },
    ],
  };
  cache.set(weight, shape);
  return shape;
};
