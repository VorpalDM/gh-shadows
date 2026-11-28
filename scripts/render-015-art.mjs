import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { portraitSheets } from "../source-data/artisans-people.mjs";
import { backgrounds, factions } from "../source-data/campaign-backgrounds.mjs";

const sharp = createRequire(import.meta.url)(process.env.GREYHAWK_SHARP || "sharp");
const input = process.argv[2];
if (!input) throw new Error("Usage: node scripts/render-015-art.mjs INPUT_DIRECTORY");
const output = "module/greyhawk-shadows/assets";
const photo = name => path.join(input, name + ".png");
const makePath = (...parts) => path.join(output, ...parts);
const svg = (width, height, body) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`);

async function tiles(source, cols, rows, keys, exportTile) {
  const { width, height } = await sharp(source).metadata();
  for (const [index, key] of keys.entries()) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const inset = 2;
    const left = Math.round(col * width / cols) + inset;
    const top = Math.round(row * height / rows) + inset;
    const right = Math.round((col + 1) * width / cols) - inset;
    const bottom = Math.round((row + 1) * height / rows) - inset;
    const tile = await sharp(source).extract({ left, top, width:right-left, height:bottom-top }).toBuffer();
    await exportTile(key, tile);
  }
}

async function portraits(sheet, keys) {
  await tiles(photo(sheet), 3, 2, keys, async (key, tile) => {
    const portrait = await sharp(tile).resize(512,512).webp({ quality: 89 }).toBuffer();
    await sharp(portrait).toFile(makePath("people", key + "-portrait.webp"));
    const mask = svg(256,256,'<circle cx="128" cy="128" r="120" fill="white"/>');
    const head = await sharp(portrait).extract({ left:56, top:5, width:400, height:400 }).resize(256,256)
      .ensureAlpha().composite([{ input:mask, blend:"dest-in" }]).png().toBuffer();
    const ring = svg(256,256,'<circle cx="128" cy="128" r="121" fill="none" stroke="#2a1d19" stroke-width="10"/><circle cx="128" cy="128" r="116.5" fill="none" stroke="#bd9365" stroke-width="3"/><circle cx="128" cy="128" r="123" fill="none" stroke="#6b4b37" stroke-width="2"/>');
    await sharp(head).composite([{ input:ring }]).webp({ quality: 91 }).toFile(makePath("people", key + "-token.webp"));
  });
}

async function cards(category, cols, rows, keys) {
  await tiles(photo(category + "-emblems"), cols, rows, keys, (key, tile) =>
    sharp(tile).resize(256,256).webp({ quality: 89 }).toFile(makePath("cards", category === "background" ? "backgrounds" : "factions", key + ".webp")));
}

const letter = (x,y,word) => `<text x="${x}" y="${y}" stroke="none" font-size="51" text-anchor="middle">${word}</text>`;
const pathInk = d => `<path d="${d}" fill="none"/>`;
const room = (x,y,w,h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#b98044" fill-opacity=".1"/>`;
const stairs = (x,y,number) => `<g transform="translate(${x},${y})"><rect width="91" height="129" fill="#82502f" fill-opacity=".13"/><path d="M0 26H91M0 52H91M0 78H91M0 104H91"/><circle cx="45" cy="151" r="24" fill="#ebcb8d"/><text x="45" y="169" stroke="none" font-size="45" text-anchor="middle">${number}</text></g>`;

const plans = [
  [
    "Basement", "Past the service stair, details are uncertain.",
    pathInk("M75 790V145L128 82H480V150H960V82H1420V658L1290 850H800V907H570V850H136Z"),
    room(128,151,354,179), room(115,406,320,315), room(600,400,340,299),
    '<path d="M1056 402H1350V698H1098V443M1058 736V420" fill="url(#hatch)" stroke-dasharray="18 13"/>',
    stairs(463,495,"A"), letter(277,246,"Furnace"), letter(275,562,"Casks"), letter(758,559,"Stores"),
    letter(1200,553,"?"), letter(1173,603,"Back rooms")
  ],
  [
    "First floor", "The main gate faces south. Deliveries use the west.",
    '<path d="M58 550V145L137 79H878M940 79H1417L1428 556M1440 620L1370 738L1270 828H777M632 828H144L60 745V607" fill="none"/>',
    room(113,146,312,230), room(125,405,233,294), room(512,166,374,353),
    room(941,169,237,176),room(941,352,237,218),
    stairs(441,432,"A"), stairs(863,430,"B"),
    letter(270,268,"Kitchen"), letter(242,560,"Loading"), letter(694,346,"Gallery"),
    letter(1055,267,"Dining"), letter(1055,472,"Office"), letter(1294,400,"Garden"), letter(695,738,"Court"),
    letter(705,990,"South gate")
  ],
  [
    "Second floor", "Go up the main stair. I could see a front balcony.",
    pathInk("M174 466V181H399V166H1191V599H949V616H758V653H573V596H413V467Z"),
    room(182,187,214,271), room(502,250,312,341), room(949,176,231,200),room(949,385,231,210),
    stairs(429,436,"A"), stairs(855,432,"B"), letter(288,313,"Guest"), letter(288,365,"room"),
    letter(658,404,"Drawing"), letter(658,455,"room"), letter(1058,288,"Private"), letter(1061,504,"Lodging"),
    letter(665,734,"Balcony")
  ]
];

async function parchment() {
  const ink = svg(1800,1200,`
    <defs><pattern id="hatch" width="23" height="23" patternUnits="userSpaceOnUse" patternTransform="rotate(36)"><path d="M0 0V23" stroke="#69452b" stroke-width="2" opacity=".25"/></pattern></defs>
    <g fill="#3e2518" font-family="Georgia, serif" font-style="italic">
      <text x="104" y="153" font-size="104" letter-spacing="-3">Vale House</text>
      <text x="114" y="204" font-size="34">Estate survey copied for Nell Ledger</text>
      <path d="M108 241Q815 254 1691 238" stroke="#533720" stroke-width="3.5" fill="none"/>
      <g transform="translate(1580 111)" stroke="#4a2a19" stroke-width="3">
        <path d="M0 70V0M-14 23L0 0L14 23M-25 61H25" fill="none"/>
        <text x="0" y="-10" text-anchor="middle" font-size="28" stroke="none">N</text>
      </g>
      ${plans.map(([name, detail, ...drawings], i) => {
        const x = [111,651,1191][i];
        const words = detail.split(" ");
        const first = words.slice(0,6).join(" "), second = words.slice(6).join(" ");
        return `<g transform="translate(${x},302)"><text x="0" y="0" font-size="43">${name}</text>
          <g transform="translate(0,46) scale(.308)" stroke="#5a3821" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">${drawings.join("")}</g>
          <text x="1" y="408" font-size="24">${first}</text><text x="1" y="443" font-size="24">${second}</text></g>`;
      }).join("")}
      <path d="M108 816Q824 801 1692 819" stroke="#633c25" stroke-width="2.3" fill="none"/>
      <text x="119" y="892" font-size="35">A · West service stair</text><text x="638" y="892" font-size="35">B · East main stair</text>
      <path d="M1170 881H1240" stroke="#553721" stroke-width="3.2" stroke-dasharray="10 8"/>
      <text x="1261" y="892" font-size="31">Reported only</text>
      <text x="121" y="990" font-size="36">Ask where the cooks leave. Trust that before the old survey.</text>
      <text x="1592" y="1070" text-anchor="end" font-size="30">N.</text>
    </g>`);
  await sharp(photo("vale-parchment")).resize(1800,1200).composite([{ input:ink }]).webp({ quality: 91 })
    .toFile(makePath("vale", "scouting-map.webp"));
}

if (process.argv.includes("--parchment-only")) {
  await parchment();
} else {
  for (const dir of ["vale","people","cards/backgrounds","cards/factions"]) await mkdir(makePath(dir), { recursive: true });
  const sheets = ["npc-named","npc-trades","npc-watchstage","npc-market"];
  await Promise.all([
    sharp(photo("vale-basement")).resize(3000,2000).webp({ quality: 88 }).toFile(makePath("vale","basement-night.webp")),
    sharp(photo("vale-second")).resize(3000,2000).webp({ quality: 88 }).toFile(makePath("vale","upper-night.webp")),
    cards("background",4,3,backgrounds.slice(0, 12).map(entry => entry.key)),
    cards("faction",6,4,Object.keys(factions)),
    parchment(),
    ...sheets.map((name, index) => portraits(name, portraitSheets[index]))
  ]);
}
