// Reproject selected generated artwork onto the original Foundry scene pixels.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require(process.env.GREYHAWK_SHARP || "sharp");
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Usage: node scripts/register-night-art.mjs INPUT_DIRECTORY OUTPUT_DIRECTORY");
const { art } = JSON.parse(await readFile(new URL("../source-data/night-art.json", import.meta.url), "utf8"));

function radial(x, y, a, b) {
  const r2 = (x - a) ** 2 + (y - b) ** 2;
  return r2 ? r2 * Math.log(r2) : 0;
}

// Thin plate spline with independent x/y outputs and a shared factorization.
function fit(ties) {
  const n = ties.length;
  const rows = ties.map(([x, y, u, v], i) => [
    ...ties.map(([a, b], j) => radial(x, y, a, b) + (i === j ? 0.00002 : 0)),
    1, x, y, u - x, v - y
  ]);
  for (const field of [() => 1, ([x]) => x, ([, y]) => y]) rows.push([...ties.map(field), 0, 0, 0, 0, 0]);
  for (let i = 0; i < rows.length; i++) {
    let pivot = i;
    for (let j = i + 1; j < rows.length; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[pivot][i])) pivot = j;
    assert(Math.abs(rows[pivot][i]) > 1e-9, "Art controls are degenerate.");
    [rows[i], rows[pivot]] = [rows[pivot], rows[i]];
    const divisor = rows[i][i];
    rows[i] = rows[i].map(value => value / divisor);
    for (let j = 0; j < rows.length; j++) {
      if (j === i) continue;
      const coefficient = rows[j][i];
      rows[j] = rows[j].map((value, k) => value - coefficient * rows[i][k]);
    }
  }
  return (x, y) => {
    let u = x + rows[n][n + 3] + rows[n + 1][n + 3] * x + rows[n + 2][n + 3] * y;
    let v = y + rows[n][n + 4] + rows[n + 1][n + 4] * x + rows[n + 2][n + 4] * y;
    for (let i = 0; i < n; i++) {
      const k = radial(x, y, ties[i][0], ties[i][1]);
      u += rows[i][n + 3] * k;
      v += rows[i][n + 4] * k;
    }
    return [u, v];
  };
}

const lerp = (a, b, f) => a + (b - a) * f;
const clamp = (a, high) => Math.max(0, Math.min(high, a));
for (const { scene, level, sourceSize, guideSize, size, ties: pixelTies } of art) {
  const [width, height] = size;
  const [srcWidth, srcHeight] = sourceSize;
  const { data, info } = await sharp(path.join(input, `${scene}-${level}.png`))
    .flatten({ background: "#101820" }).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [srcWidth, srcHeight, 3]);
  const ties = pixelTies.map((row) => row.map((value, index) =>
    value / (index < 2 ? guideSize[index] : sourceSize[index - 2])));
  ties.push(...[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>[x,y,x,y]));
  const warp = fit(ties);
  const residual = Math.max(...ties.map(([x,y,u,v]) =>
    Math.hypot(...warp(x,y).map((n,i)=>(n-[u,v][i])*size[i]))));
  assert(residual < 10, `${scene}/${level} failed tie-point fit.`);

  const subdivisions = 160;
  const grid = Array.from({ length: subdivisions + 1 }, (_, y) =>
    Array.from({ length: subdivisions + 1 }, (_, x) => warp(x / subdivisions, y / subdivisions)));
  const pixels = Buffer.alloc(width * height * 3);
  for (let row = 0; row < height; row++) {
    const y = row * subdivisions / height;
    const yf = y % 1;
    const y0 = Math.floor(y);
    for (let col = 0; col < width; col++) {
      const x = col * subdivisions / width;
      const xf = x % 1;
      const x0 = Math.floor(x);
      const a = grid[y0][x0];
      const b = grid[y0][x0 + 1];
      const c = grid[y0 + 1][x0];
      const d = grid[y0 + 1][x0 + 1];
      const u = clamp(lerp(lerp(a[0], b[0], xf), lerp(c[0], d[0], xf), yf) * srcWidth, srcWidth - 1);
      const v = clamp(lerp(lerp(a[1], b[1], xf), lerp(c[1], d[1], xf), yf) * srcHeight, srcHeight - 1);
      const ui = Math.floor(u);
      const vi = Math.floor(v);
      const nextU = Math.min(ui + 1, srcWidth - 1);
      const nextV = Math.min(vi + 1, srcHeight - 1);
      const dest = (row * width + col) * 3;
      for (let channel = 0; channel < 3; channel++) {
        const pixel = (px, py) => data[(py * srcWidth + px) * 3 + channel];
        pixels[dest + channel] = Math.round(lerp(
          lerp(pixel(ui, vi), pixel(nextU, vi), u - ui),
          lerp(pixel(ui, nextV), pixel(nextU, nextV), u - ui), v - vi
        ));
      }
    }
  }
  const dest = path.join(output, scene);
  await mkdir(dest, { recursive: true });
  await sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ quality: 87, effort: 5 })
    .toFile(path.join(dest, `${level}-night.webp`));
  console.log(`${scene}/${level}: ${width} × ${height}, ${ties.length} controls, max fitted residual ${residual.toFixed(2)} px`);
}
