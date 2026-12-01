// Generates the PWA / home-screen icons from public/logo.svg (or a path you pass).
// Usage:  node scripts/generate-icons.mjs [path/to/logo.(svg|png)]
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const src = process.argv[2] ?? "public/logo.svg";
const out = "public/icons";
const bg = "#1e3a5f"; // keep in sync with SITE.themeColor

await mkdir(out, { recursive: true });

const plain = (size, file) =>
  sharp(src, { density: 384 }).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(`${out}/${file}`);

// Maskable/apple icons: logo at ~70% on a solid background so OS masks don't crop it.
const padded = async (size, file) => {
  const inner = Math.round(size * 0.7);
  const logo = await sharp(src, { density: 384 }).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: bg } })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(`${out}/${file}`);
};

await plain(192, "icon-192.png");
await plain(512, "icon-512.png");
await padded(512, "maskable-512.png");
await padded(180, "apple-touch-icon.png");
await plain(32, "favicon-32.png");
console.log(`Icons written to ${out}/`);
