// The collage patterns for the album pages. Each slot is
// [x, y, width, height, tilt°] as fractions of the page.

const LAYOUTS = {
  hero: { frame: "corners", slots: [[0.12, 0.1, 0.76, 0.8]] },
  stack: {
    frame: "border",
    slots: [
      [0.1, 0.07, 0.8, 0.41],
      [0.1, 0.52, 0.8, 0.41],
    ],
  },
  bigTwo: {
    frame: "border",
    slots: [
      [0.09, 0.07, 0.82, 0.5],
      [0.09, 0.61, 0.395, 0.32],
      [0.515, 0.61, 0.395, 0.32],
    ],
  },
  tallTwo: {
    frame: "border",
    slots: [
      [0.08, 0.08, 0.5, 0.84],
      [0.61, 0.08, 0.31, 0.405],
      [0.61, 0.515, 0.31, 0.405],
    ],
  },
  polaroids: {
    frame: "polaroid",
    slots: [
      [0.08, 0.06, 0.58, 0.5, -5],
      [0.34, 0.44, 0.58, 0.5, 4],
    ],
  },
  grid: {
    frame: "border",
    slots: [
      [0.08, 0.08, 0.41, 0.41],
      [0.51, 0.08, 0.41, 0.41],
      [0.08, 0.51, 0.41, 0.41],
      [0.51, 0.51, 0.41, 0.41],
    ],
  },
  trio: {
    frame: "polaroid",
    slots: [
      [0.06, 0.05, 0.5, 0.42, 3],
      [0.44, 0.3, 0.5, 0.42, -4],
      [0.1, 0.55, 0.5, 0.42, 2],
    ],
  },
};

// The order the patterns come in, page after page.
const SEQUENCE = ["hero", "bigTwo", "polaroids", "tallTwo", "grid", "stack", "trio", "bigTwo", "hero", "tallTwo", "polaroids", "grid"];

// The best pattern for however many photos are left at the end.
const FOR_COUNT = { 1: "hero", 2: "stack", 3: "bigTwo", 4: "grid" };

/**
 * Lay the photos out over pages: returns one entry per page side,
 * { photos: [src...], layout }, in reading order.
 */
// Phones: one photo to a page, as big as the page allows. `fit` sizes the
// print to the photo's own shape (so nothing is cropped), within this box.
const SINGLES = [
  { frame: "border", fit: true, slots: [[0.07, 0.06, 0.86, 0.88]] },
  { frame: "corners", fit: true, slots: [[0.08, 0.07, 0.84, 0.86]] },
];

export const planPages = (photos, phone = false) => {
  if (phone) return photos.map((src, i) => ({ photos: [src], layout: SINGLES[i % SINGLES.length] }));
  const faces = [];
  let i = 0;
  let k = 0;
  while (i < photos.length) {
    let name = SEQUENCE[k++ % SEQUENCE.length];
    const left = photos.length - i;
    if (LAYOUTS[name].slots.length > left) name = FOR_COUNT[left];
    const n = LAYOUTS[name].slots.length;
    faces.push({ photos: photos.slice(i, i + n), layout: LAYOUTS[name] });
    i += n;
  }
  return faces;
};
