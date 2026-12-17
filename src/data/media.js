// Anne & Ebuka's photos. The originals are in src/assets/images; the site uses
// web-sized copies in public/images/photos (2400px long edge for the hero,
// 1600px for the rest). To add a photo, make a resized copy there first, e.g.
//   sips -Z 1600 -s format jpeg -s formatOptions 65 src/assets/images/X.jpg --out public/images/photos/X.jpg
const photo = (id) => `/images/photos/6J4A${id}.jpg`;

// Shown one after another inside the loader's growing card.
export const LOADER_STACK = [
  photo("9872"), // the ring
  photo("0305"), // the proposal
  photo("0713"), // Anne
  photo("0370"), // the two of them, flowers in hand
  photo("0686"), // Ebuka
  photo("0720"), // Anne seated, Ebuka behind
  photo("0541"), // side by side at the arch
  photo("0377"), // laughing with the bouquet
  photo("0738"), // seated portrait
  photo("0983"), // Anne in front, Ebuka behind
  photo("1023"), // the hug
];

// The last image in the stack; it expands to fill the screen and becomes the hero.
// Landscape, with the couple near the centre so it also works as a portrait card.
export const HERO_IMAGE = photo("0338");
// Which part of the hero photo stays in view when the screen crops it
// (CSS object-position). "50% 0%" keeps the top edge, "50% 100%" the bottom;
// higher numbers move the photo up.
export const HERO_FOCUS = "50% 25%";
// The hero photo is shown faded back over a deep brown, so it sits quieter
// behind the name (0 = hidden, 1 = full strength).
export const HERO_OPACITY = 0.7;
export const HERO_BACKDROP = "#1b1411";

// The column of photos that scrolls between the pinned names.
export const STORY_IMAGES = [
  photo("0305"),
  photo("0370"),
  photo("0577"),
  photo("0324"),
  photo("0720"),
  photo("0983"),
  photo("0541"),
  photo("0738"),
  photo("0985"),
  photo("0993"),
];

// Also prepared (landscape), not used yet: 0837 (laughing at the table), 0323 (B&W proposal).
export const EXTRA_IMAGES = [photo("0837"), photo("0323")];

// "Meet the Bride" / "Meet the Groom": four photos each, in a staggered 2x2
// grid (top-left, top-right, bottom-left, bottom-right). `ratio` is the frame
// shape (width/height) and `focus` the object-position of the crop.
// Order follows the grid on screen: the tall photo goes on the outer side.
export const PROFILE_IMAGES = {
  // Anne only. Her photos sit on the left, so the tall one is top-left.
  left: [
    { src: "/images/photos/IMG_0898.jpg", ratio: "3/4", focus: "50% 40%" }, // with the "Engaged" roses
    { src: "/images/photos/6J4A0978-close.jpg", ratio: "4/3", focus: "50% 40%" }, // in the gown by the arch (close crop of 0978)
    { src: photo("0971"), ratio: "2/1", focus: "50% 38%" },                // at the "Will you marry me?" sign
    { src: "/images/photos/IMG_0896.jpg", ratio: "1/1", focus: "50% 28%" }, // standing by the arch
  ],
  // Ebuka only. His photos sit on the right, so the tall one is top-right.
  right: [
    { src: photo("0674"), ratio: "4/3", focus: "28% 50%" },                     // standing by the sign
    { src: photo("0665"), ratio: "3/4", focus: "50% 30%" },                     // with the "Engaged" bouquet
    { src: photo("0686"), ratio: "1/1", focus: "50% 32%" },                     // seated
    { src: photo("0709"), ratio: "2/1", focus: "50% 30%" },                     // smiling
  ],
};

// The photo album (the 3D book): small copies made for it in public/images/book
// (1024px long edge), used on phones and tablets; larger screens use the copy
// of the same name in public/images/photos. Two photos per sheet, front then
// back, in this order. To add one, put a copy in both folders and list it here.
const book = (name) => `/images/book/${name}.jpg`;
export const BOOK_PHOTOS = [
  "6J4A9872", "6J4A0323", "6J4A0305", "6J4A0324", "6J4A0370", "6J4A0377",
  "6J4A0541", "6J4A0577", "6J4A0713", "6J4A0686", "IMG_0898", "IMG_0896",
  "6J4A0720", "6J4A0738", "6J4A0665", "6J4A0674", "6J4A0709", "6J4A0971",
  "6J4A0978", "6J4A0983", "6J4A0985", "6J4A0993", "IMG_0874", "IMG_0877",
  "IMG_0878", "IMG_0910", "IMG_0911", "6J4A0837", "6J4A1023", "6J4A0338",
].map(book);
