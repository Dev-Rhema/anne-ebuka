import { CanvasTexture, SRGBColorSpace } from "three";
import { LOGO_PATHS, LOGO_VIEWBOX } from "../logoPaths";

// Everything on the book is drawn here on canvases (nothing extra to
// download): the cloth cover with the monogram inscribed in gold, the
// endpapers, and each album page (a photo mounted on cream paper).

export const TEX_W = 768;
export const TEX_H = 1024;
// The pages: a warm parchment, deep enough for the white photo borders to stand out.
const PAPER = "#d9c6a0";

let anisotropy = 4;
export const setAnisotropy = (n) => (anisotropy = Math.min(16, n || 1));

// Album pages are drawn at `pageScale` × TEX_W/TEX_H. Big screens get twice the
// detail (and the larger copies of the photos), so the prints stay crisp on a
// retina laptop; phones and tablets keep the lighter version.
let pageScale = 1;
let photoSrc = (src) => src;
export const setPageDetail = (high) => {
  pageScale = high ? 2 : 1;
  photoSrc = high ? (src) => src.replace("/images/book/", "/images/photos/") : (src) => src;
};

const canvas = (w = TEX_W, h = TEX_H) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const toTexture = (c, color = true) => {
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
};

// A small tile of random grain, used for the cloth and the paper.
let grainTile;
const grain = (ctx) => {
  if (!grainTile) {
    grainTile = canvas(128, 128);
    const g = grainTile.getContext("2d");
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  return ctx.createPattern(grainTile, "repeat");
};

// ---- The cover ---------------------------------------------------------------

const [VB_X, VB_Y, VB_W, VB_H] = LOGO_VIEWBOX.split(" ").map(Number);
const logoPath = (() => {
  let p;
  return () => {
    if (!p) {
      p = new Path2D();
      LOGO_PATHS.forEach((d) => p.addPath(new Path2D(d)));
    }
    return p;
  };
})();

/** Run `draw` with the monogram's coordinates set up: `width` wide, centred at (cx, cy). */
const atLogo = (ctx, cx, cy, width, draw) => {
  const s = width / VB_W;
  ctx.save();
  ctx.translate(cx - (VB_W * s) / 2, cy - (VB_H * s) / 2);
  ctx.scale(s, s);
  ctx.translate(-VB_X, -VB_Y);
  draw(s);
  ctx.restore();
};

const goldFill = (ctx, y0, y1) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, "#f6e3a1");
  g.addColorStop(0.35, "#d8b04a");
  g.addColorStop(0.6, "#b8892c");
  g.addColorStop(1, "#e9cf7f");
  return g;
};

/** The double gold rule around the cover. */
const frame = (ctx, w, h, color, width) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(w * 0.07, h * 0.055, w * 0.86, h * 0.89);
  ctx.lineWidth = width * 0.5;
  ctx.strokeRect(w * 0.085, h * 0.067, w * 0.83, h * 0.866);
};

/**
 * Maps for a cloth cover: colour (olive cloth, gold monogram and rule),
 * bump (the monogram pressed into the cloth, standing proud), and
 * roughness/metalness (the gold is shiny metal, the cloth is matte).
 * `logoWidth` is a fraction of the cover's width.
 */
export const makeCover = ({ logoWidth = 0.66, logoY = 0.47, withFrame = true } = {}) => {
  const w = 1024;
  const h = Math.round((1024 * TEX_H) / TEX_W);
  const cx = w / 2;
  const cy = h * logoY;
  const lw = w * logoWidth;

  // Colour.
  const color = canvas(w, h);
  let ctx = color.getContext("2d");
  const base = ctx.createRadialGradient(cx, h * 0.42, w * 0.1, cx, h * 0.5, h * 0.75);
  // Olive cloth.
  base.addColorStop(0, "#5f7531");
  base.addColorStop(0.6, "#4b5f29");
  base.addColorStop(1, "#2c3917");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.09;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = grain(ctx);
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  if (withFrame) frame(ctx, w, h, goldFill(ctx, 0, h), 6);
  atLogo(ctx, cx, cy, lw, (s) => {
    // A soft dark rim first, so the gold reads as pressed into the cloth.
    ctx.shadowColor = "rgba(14, 20, 4, 0.55)";
    ctx.shadowBlur = 10 / s;
    ctx.shadowOffsetY = 4 / s;
    ctx.fillStyle = goldFill(ctx, VB_Y, VB_Y + VB_H);
    ctx.fill(logoPath(), "evenodd");
  });

  // Bump: mid-grey cloth, the monogram and rule raised.
  const bump = canvas(w, h);
  ctx = bump.getContext("2d");
  ctx.fillStyle = "#777";
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = grain(ctx);
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  if (withFrame) frame(ctx, w, h, "#fff", 6);
  ctx.filter = "blur(2px)";
  atLogo(ctx, cx, cy, lw, () => {
    ctx.fillStyle = "#fff";
    ctx.fill(logoPath(), "evenodd");
  });
  ctx.filter = "none";

  // Roughness (green channel) and metalness (blue channel) in one map.
  const rm = canvas(w, h);
  ctx = rm.getContext("2d");
  ctx.fillStyle = "rgb(0, 235, 0)";
  ctx.fillRect(0, 0, w, h);
  const gold = "rgb(0, 90, 255)";
  if (withFrame) frame(ctx, w, h, gold, 6);
  atLogo(ctx, cx, cy, lw, () => {
    ctx.fillStyle = gold;
    ctx.fill(logoPath(), "evenodd");
  });

  return { map: toTexture(color), bumpMap: toTexture(bump, false), roughMetal: toTexture(rm, false) };
};

/** Inside of the covers: light olive with a gold diamond pattern; `spineOnLeft` shades the spine side. */
export const makeEndpaper = (spineOnLeft) => {
  const c = canvas(512, Math.round((512 * TEX_H) / TEX_W));
  const ctx = c.getContext("2d");
  const { width: w, height: h } = c;
  // A lighter olive than the cover, unlike the parchment pages.
  ctx.fillStyle = "#7a8752";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(226, 196, 120, 0.4)";
  ctx.lineWidth = 1.2;
  const step = 34;
  for (let y = -step; y < h + step; y += step) {
    for (let x = ((y / step) % 2) * (step / 2) - step; x < w + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 8);
      ctx.lineTo(x - 6, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  spineShade(ctx, w, h, spineOnLeft);
  return toTexture(c);
};

// A soft shadow along the spine edge of a page.
const spineShade = (ctx, w, h, spineOnLeft) => {
  const g = ctx.createLinearGradient(spineOnLeft ? 0 : w, 0, spineOnLeft ? w * 0.16 : w * 0.84, 0);
  g.addColorStop(0, "rgba(60, 40, 20, 0.28)");
  g.addColorStop(1, "rgba(60, 40, 20, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
};

// ---- Album pages -------------------------------------------------------------

/** A blank cream page (shown until its photo has loaded). */
export const makeBlankPage = (spineOnLeft) => {
  const c = canvas(256, Math.round((256 * TEX_H) / TEX_W));
  const ctx = c.getContext("2d");
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, c.width, c.height);
  spineShade(ctx, c.width, c.height, spineOnLeft);
  return toTexture(c);
};

const loadImage = async (src) => {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
};

/** Draw `img` to fill the box. Any cropping comes off the sides or the bottom, never the top. */
const drawCover = (ctx, img, x, y, w, h) => {
  const r = img.naturalWidth / img.naturalHeight;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (r > w / h) sw = sh * (w / h);
  else sh = sw / (w / h);
  const sx = (img.naturalWidth - sw) / 2;
  const sy = 0;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
};

// Little gold photo corners, as in an old album.
const corners = (ctx, x, y, w, h, k) => {
  const s = Math.min(w, h) * 0.13;
  const o = 4 * k;
  ctx.fillStyle = "#b8904a";
  [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx - dx * o, cy - dy * o);
    ctx.lineTo(cx + dx * s, cy - dy * o);
    ctx.lineTo(cx - dx * o, cy + dy * s);
    ctx.closePath();
    ctx.fill();
  });
};

/**
 * One collage page: the photos laid out in `layout` (see ./layouts.js) on
 * cream paper. Frames are "corners" (gold photo corners), "border" (a white
 * print border) or "polaroid" (a thick white frame, tilted). Resolves to a texture.
 */
export const loadCollagePage = async (srcs, layout, spineOnLeft) => {
  const imgs = await Promise.all(srcs.map((src) => loadImage(photoSrc(src))));
  const k = pageScale;
  const W = TEX_W * k;
  const H = TEX_H * k;

  const c = canvas(W, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = grain(ctx);
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;

  layout.slots.forEach(([fx, fy, fw, fh, rot = 0], i) => {
    const img = imgs[i];
    if (!img) return;
    let x = fx * W;
    let y = fy * H;
    let w = fw * W;
    let h = fh * H;
    if (layout.fit) {
      // Shrink the box to the photo's shape (plus its border), centred.
      const pad0 = layout.frame === "border" ? 7 * k : 0;
      const r = img.naturalWidth / img.naturalHeight;
      const fitW = Math.min(w, (h - pad0 * 2) * r + pad0 * 2);
      const fitH = (fitW - pad0 * 2) / r + pad0 * 2;
      x += (w - fitW) / 2;
      y += (h - fitH) / 2;
      w = fitW;
      h = fitH;
    }
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.translate(-w / 2, -h / 2);

    // The print (or polaroid) and its shadow on the page.
    const pad = layout.frame === "polaroid" ? w * 0.05 : layout.frame === "border" ? 7 * k : 0;
    const padBottom = layout.frame === "polaroid" ? w * 0.16 : pad;
    ctx.save();
    ctx.shadowColor = "rgba(40, 25, 10, 0.35)";
    ctx.shadowBlur = 14 * k;
    ctx.shadowOffsetY = 5 * k;
    ctx.fillStyle = "#fbf8f2";
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    drawCover(ctx, img, pad, pad, w - pad * 2, h - pad - padBottom);
    if (layout.frame === "corners") corners(ctx, 0, 0, w, h, k);
    ctx.restore();
  });

  spineShade(ctx, W, H, spineOnLeft);
  return toTexture(c);
};
