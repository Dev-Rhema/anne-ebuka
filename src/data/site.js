// The couple's name as it appears in the loader and the hero.
export const COUPLE_NAME = "Anne & Ebuka";

// Small words either side of the name in the hero: "The Anne & Ebuka Story".
export const NAME_PREFIX = "The";
export const NAME_SUFFIX = "Story";

// The name assembles at full width in the loader, then shrinks to this fraction
// of that size as it settles into the hero.
export const NAME_SETTLED_SCALE = 0.8;

// "Meet the Bride" / "Meet the Groom", the section after the hero.
// `side` says which pinned name grows while the block is on screen.
// PLACEHOLDER COPY: swap the tagline, heading and paragraphs for your own words.
export const PROFILES = [
  {
    side: "left", // ANNE
    title: "Meet the",
    script: "Bride",
    heading: "Anne fills every room she walks into with warmth.",
    paragraphs: [
      "Ask anyone who knows her and they will tell you the same thing: Anne makes people feel at home. Her laugh arrives before she does, and it stays long after she has gone.",
      "She brings colour to everything she touches, from the way she dresses to the way she loves, and she has found someone who loves her just the same.",
    ],
  },
  {
    side: "right", // EBUKA
    title: "Meet the",
    script: "Groom",
    heading: "Ebuka is the calm, steady heart of every gathering.",
    paragraphs: [
      "Quiet strength, a ready smile and a gift for making everyone around him feel looked after: that is Ebuka.",
      "He planned the question, the flowers and the candlelight, and when the moment came, he went down on one knee and asked her to be his for life.",
    ],
  },
];

// The handwritten invitation letter (the section after "Meet the Bride/Groom").
// PLACEHOLDER COPY: rewrite the letter in your own words.
export const INVITATION = {
  // Heading beside the letter: a small label, then "A letter" + script "for you".
  label: "Invitation",
  title: "A message",
  script: "for you",
  greeting: "Dearest friend,",
  paragraphs: [
    "With hearts full of joy, and together with our families, we would be honoured to have you with us as we begin our forever.",
    "You have been part of our story, in every laugh, every late-night talk and every kind word along the way, and the day we say “I do” would not feel complete without you.",
    "So come and celebrate with us in Akure, dressed in your finest and ready to dance.",
  ],
  closing: "With all our love,",
  signature: "Anne & Ebuka",
  // Runs around the rim of the rubber stamp.
  stamp: "Anne & Ebuka ✦ With love ✦",
};

// "Save the Date": the details written inside the arch.
// PLACEHOLDERS: replace the date, time and calendar times with the real details.
export const SAVE_THE_DATE = {
  invite: "We’d love to invite you to celebrate",
  inviteStrong: "our wedding",
  day: "Saturday",
  date: "April 00, 2027", // PLACEHOLDER day of the month
  time: "At 00:00", // PLACEHOLDER e.g. "At twelve noon"
  // What the "Add to calendar" button saves. Times are Akure time (WAT, UTC+1).
  calendar: {
    title: "Anne & Ebuka’s Wedding",
    start: "2027-04-03T12:00", // PLACEHOLDER: set the real day and start time
    end: "2027-04-03T18:00", // PLACEHOLDER: set when it ends
    location: "Akure, Ondo State",
    details: "We’d love to celebrate with you.",
  },
};

// "Colours of the day", shown under the Add to calendar button.
export const COLOURS_OF_THE_DAY = {
  label: "Colours of the day",
  colours: [
    { name: "Burgundy", hex: "#800020" },
    { name: "Champagne gold", hex: "#D4AF37" },
    { name: "Olive", hex: "#556B2F" },
  ],
};

// "Venue": one card per place, stacking sideways as the page scrolls.
// PLACEHOLDERS: replace the names, addresses, directions and phone numbers,
// Each venue's photos (outside first, then inside) are in public/images/venues.
// The map button searches Google Maps for `map` (or the name and address).
export const VENUE = {
  title: "Venue",
  // The faded photo of the two of them behind the section, and how see-through it is.
  background: "/images/photos/6J4A0837.jpg",
  backgroundOpacity: 0.22,
  places: [
    {
      kind: "The Church",
      name: "Church name",
      address: ["Street address", "Akure, Ondo State"],
      directions:
        "Directions to the church: a landmark to look out for, which turn to take, and where to park.",
      phone: "+234 000 000 0000",
      map: "",
      images: [
        {
          src: "/images/venues/church-outside.jpeg",
          alt: "The church from outside",
        },
        { src: "/images/venues/church-inside.jpeg", alt: "Inside the church" },
      ],
    },
    {
      kind: "The Reception",
      name: "Reception hall name",
      address: ["Street address", "Akure, Ondo State"],
      directions:
        "Directions from the church to the hall: how long the drive is, the route to follow, and where to park.",
      phone: "+234 000 000 0000",
      map: "",
      images: [
        {
          src: "/images/venues/hall-outside.jpeg",
          alt: "The reception venue from outside",
        },
        {
          src: "/images/venues/hall-inside.jpeg",
          alt: "Inside the reception hall",
        },
      ],
    },
  ],
};

// "Aso Ebi": three photos of the fabric (left) and where to pay (right).
// PLACEHOLDERS: set each image's `src` to a photo of the material
// (e.g. "/images/aso-ebi/fabric-1.jpg"), and fill in the real account
// details and the WhatsApp number receipts should go to (like the other
// phone numbers: "+234" then the number, e.g. "+234 801 234 5678").
export const ASO_EBI = {
  title: "Aso Ebi",
  intro:
    "Wear our colours on the day. To get yours, pay into the account below, then send us your receipt.",
  images: [
    { src: null, alt: "Aso Ebi fabric", fabric: "velvet" },
    { src: null, alt: "Aso Ebi fabric", fabric: "lace" },
    { src: null, alt: "Aso Ebi fabric", fabric: "damask" },
  ],
  account: {
    bank: "Providus Bank",
    number: "123456789",
    name: "Ebuka Anne",
  },
  receipt: {
    label: "Send your receipt",
    whatsapp: "+234 000 000 0000",
    message:
      "Hello! Here is my Aso Ebi payment receipt for Anne & Ebuka’s wedding.",
  },
};

// The photo album: a 3D book with the monogram on its cover.
export const ALBUM = {
  title: "Our Album",
};
