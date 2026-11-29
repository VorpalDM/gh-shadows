import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";
import { MODULE, assemble, loadSources, readJson } from "./documents.mjs";
import { validateReleaseManifest } from "./release-manifest.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const work = await mkdtemp(path.join(root, "build", "module-"));
const source = path.join(root, "module", MODULE);
const staged = path.join(work, MODULE);
const data = await loadSources();
validateReleaseManifest(data.manifest);
const content = assemble(data);
const collection = { Adventure: "adventures", Scene: "scenes", JournalEntry: "journal", Item: "items", RollTable: "tables",
  Actor: "actors", Folder: "folders" };
const writeJson = (file, value) => writeFile(file, JSON.stringify(value, null, 2) + "\n");

await mkdir(staged, { recursive: true });
await cp(path.join(source, "module.json"), path.join(staged, "module.json"));
await cp(path.join(root, "ATTRIBUTION.md"), path.join(staged, "ATTRIBUTION.md"));
for (const asset of [...data.manifest.esmodules, ...data.manifest.styles,
  "templates/faction-rows.hbs", "templates/renown.hbs"]) {
  const dest = path.join(staged, asset);
  await mkdir(path.dirname(dest), { recursive: true });
  await cp(path.join(source, asset), dest);
}
await writeJson(path.join(staged, "scripts", "scene-repair.json"), content.scenes.map(scene => ({
  _id: scene._id, name: scene.name, levels: scene.levels, initialLevel: scene.initialLevel,
  lights: scene.lights, legacyLights: content.legacyLights[scene._id], walls: scene.walls,
  regions: scene.regions, notes: scene.notes, flags: scene.flags, tokenVision: scene.tokenVision,
  environment: scene.environment
})));
await writeJson(path.join(staged, "scripts", "journal-folders.json"), {
  folders: content.journalFolders,
  placement: content.journals.map(({ _id, folder }) => [_id, folder])
});
await writeJson(path.join(staged, "scripts", "faction-cards.json"), Object.fromEntries(content.factions.map(card => [
  card.flags[MODULE].factionKey, { img: card.img, description: card.system.description.value,
    uuid: `Compendium.${MODULE}.factions.Item.${card._id}` }
])));

const textureFiles = new Set();
for (const scene of content.scenes) {
  for (const level of scene.levels) textureFiles.add(level.background.src);
}
for (const src of textureFiles) {
  assert.match(src, /^modules\/greyhawk-shadows\/assets\/(citadel|calibration|artisans|vale)\/[a-z]+(?:-clear|-revised)?-night\.webp$/);
}
const extraTextures = [
  ...content.backgrounds.map(item => [item.img, [256,256]]),
  ...content.factions.map(item => [item.img, [256,256]]),
  ...content.actors.filter(actor => actor.img.startsWith(`modules/${MODULE}/`))
    .flatMap(actor => [[actor.img, [512,512]], [actor.prototypeToken.texture.src, [256,256]]]),
  ...content.journals.flatMap(entry => entry.pages.filter(page => page.type === "image").map(page => [page.src, [1800,1200]])),
  ...["basement", "estate", "upper"].map(name => [`modules/${MODULE}/assets/vale/${name}-night.webp`, [3000,2000]])
];
for (const [src] of extraTextures) {
  assert.match(src, /^modules\/greyhawk-shadows\/assets\/(?:cards\/(?:backgrounds|factions)\/[a-z0-9-]+|people\/[a-z0-9-]+-(?:portrait|token)|vale\/(?:scouting-map|(?:basement|estate|upper)-night))\.webp$/);
  textureFiles.add(src);
}
for (const src of textureFiles) {
  const local = src.split("/").slice(2);
  const target = path.join(staged, ...local);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(path.join(source, ...local), target);
}

function snapshot(docs) {
  return docs.map(doc => ({
    id: doc._id, name: doc.name, type: doc.type, img: doc.img, folder: doc.folder,
    formula: doc.formula, results: doc.results?.map(({ _key, ...result }) => result),
    actors: doc.actors?.length ? snapshot(doc.actors) : undefined,
    folders: doc.folders?.length ? snapshot(doc.folders) : undefined,
    items: doc.items?.length ? snapshot(doc.items) : undefined,
    effects: doc.effects?.length ? doc.effects.map(({_key,...effect}) => effect) : undefined,
    token: doc.prototypeToken?.texture?.src,
    tables: doc.tables?.length ? snapshot(doc.tables) : undefined, system: typeof doc.system === "object" ? doc.system : undefined,
    scenes: Array.isArray(doc.scenes) ? snapshot(doc.scenes) : undefined,
    journal: Array.isArray(doc.journal) ? snapshot(doc.journal) : doc.journal,
    pages: doc.pages?.map(page => [page._id, page.ownership.default, page.text?.content, page.src]),
    levels: doc.levels?.map(level => [level._id, level.background.src, level.elevation]),
    grid: doc.grid, initialLevel: doc.initialLevel, width: doc.width, height: doc.height,
    tokenVision: doc.tokenVision, environment: doc.environment,
    lights: doc.lights?.map(light => [light._id, light.x, light.y, light.elevation, light.levels, light.config]),
    walls: doc.walls?.map(wall => [wall._id, wall.c, wall.levels, wall.sight, wall.move, wall.light, wall.sound, wall.door, wall.ds]),
    regions: doc.regions?.map(region => [region._id, region.levels, region.shapes, region.behaviors?.map(behavior =>
      [behavior._id, behavior.type, behavior.system])]),
    notes: doc.notes?.map(note => [note._id, note.entryId, note.pageId, note.x, note.y, note.elevation, note.levels])
  })).sort((a, b) => a.id.localeCompare(b.id));
}

function cliSource(document, collectionName) {
  const result = structuredClone(document);
  const embeddedCollections = { scenes: ["levels", "notes", "lights", "walls", "regions"], journal: ["pages"], tables: ["results"],
    actors: ["items", "effects"], items: ["effects"], regions: ["behaviors"] };
  function addKeys(doc, name, sublevel, ids) {
    const key = `${ids}${doc._id}`;
    doc._key = `!${sublevel}!${key}`;
    for (const type of embeddedCollections[name] ?? []) {
      for (const child of doc[type] ?? []) addKeys(child, type, `${sublevel}.${type}`, `${key}.`);
    }
  }
  addKeys(result, collectionName, collectionName, "");
  return result;
}

for (const pack of data.manifest.packs) {
  assert.match(pack.path, /^packs\/[a-z]+$/);
  const documents = content[pack.name];
  const folders = { journals: content.journalFolders, actors: content.actorFolders,
    encounters: content.encounterFolders, tools: content.toolFolders }[pack.name] ?? [];
  assert(documents.length > 0, `Empty source pack: ${pack.name}`);
  const input = path.join(work, "documents", pack.name);
  const output = path.join(staged, pack.path);
  const readback = path.join(work, "readback", pack.name);
  await mkdir(input, { recursive: true });
  await mkdir(path.dirname(output), { recursive: true });
  const sourceDocuments = [...documents.map(doc => cliSource(doc, collection[pack.type])),
    ...folders.map(doc => cliSource(doc, collection.Folder))];
  await Promise.all(sourceDocuments.map(doc => writeJson(path.join(input, `${doc._id}.json`), doc)));
  await compilePack(input, output);
  await extractPack(output, readback, { documentType: pack.type });
  const files = await readdir(readback);
  const extracted = await Promise.all(files.map(file => readJson(path.join(readback, file))));
  assert.deepEqual(snapshot(extracted), snapshot([...documents, ...folders]), `${pack.name} round trip`);
  assert.deepEqual(extracted.map(doc => doc._key).sort(), sourceDocuments.map(doc => doc._key).sort(),
    `${pack.name} document types and keys`);
  console.log(`${pack.name}: ${documents.length} documents compiled and verified`);
}
const notes = content.adventures.flatMap(adventure => adventure.scenes.flatMap(scene => scene.notes)).length;
await writeJson(path.join(root, "build", "latest-module.json"), {
  module: path.relative(root, staged).split(path.sep).join("/"),
  journals: content.journals.length, scenes: content.scenes.length, adventures: content.adventures.length, notes,
  extraTextures: Object.fromEntries(extraTextures.map(([src, size]) => [src.split("/").slice(2).join("/"), size]))
});
console.log(`Module staged at ${staged} with ${notes} Adventure map notes.`);
