import { createRequire } from "node:module";
import path from "node:path";

const sharp = createRequire(import.meta.url)(process.env.GREYHAWK_SHARP || "sharp");
const input = process.argv[2];
if (!input) throw new Error("Usage: node scripts/render-016-art.mjs INPUT_DIRECTORY");
const output = "module/greyhawk-shadows/assets";

const origins = path.join(input, "origins.png");
const { width, height } = await sharp(origins).metadata();
const half = Math.floor(width / 2);
await Promise.all([
  ...["basement", "estate", "upper"].map(floor =>
    sharp(path.join(input, `${floor}.png`)).resize(3000, 2000, { fit: "fill" })
      .webp({ quality: 89 }).toFile(path.join(output, "vale", `${floor}-revised-night.webp`))),
  ...["root-tender", "culvert-listener"].map((key, index) =>
    sharp(origins).extract({ left: index * half, top: 0, width: half, height }).resize(256, 256)
      .webp({ quality: 89 }).toFile(path.join(output, "cards", "backgrounds", `${key}.webp`)))
]);
