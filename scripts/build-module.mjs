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
const collection = { Adventure: "adventures", Scene: "scenes", JournalEntry: "journal", Item: "items", RollTable: "tables" };
const writeJson = (file, value) => writeFile(file, JSON.stringify(value, null, 2) + "\n");

await mkdir(staged, { recursive: true });
await cp(path.join(source, "module.json"), path.join(staged, "module.json"));
for (const asset of [...data.manifest.esmodules, ...data.manifest.styles, "templates/factions.hbs"]) {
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

const textureFiles = new Set();
for (const scene of content.scenes) {
  for (const level of scene.levels) textureFiles.add(level.background.src);
}
for (const src of textureFiles) {
  assert.match(src, /^modules\/greyhawk-shadows\/assets\/(citadel|calibration|artisans|vale)\/[a-z]+(?:-clear)?-night\.webp$/);
  const local = src.split("/").slice(2);
  const target = path.join(staged, ...local);
  await mkdir(path.dirname(target), { recursive: true });
  await cp(path.join(source, ...local), target);
}

function snapshot(docs) {
  return docs.map(doc => ({
    id: doc._id, name: doc.name, type: doc.type, formula: doc.formula, results: doc.results?.map(({ _key, ...result }) => result),
    tables: doc.tables?.length ? snapshot(doc.tables) : undefined, system: typeof doc.system === "object" ? doc.system : undefined,
    scenes: Array.isArray(doc.scenes) ? snapshot(doc.scenes) : undefined,
    journal: Array.isArray(doc.journal) ? snapshot(doc.journal) : doc.journal,
    pages: doc.pages?.map(page => [page._id, page.ownership.default, page.text.content]),
    levels: doc.levels?.map(level => [level._id, level.background.src, level.elevation]),
    grid: doc.grid, initialLevel: doc.initialLevel, width: doc.width, height: doc.height,
    tokenVision: doc.tokenVision, environment: doc.environment,
    lights: doc.lights?.map(light => [light._id, light.x, light.y, light.elevation, light.levels, light.config]),
    walls: doc.walls?.map(wall => [wall._id, wall.c, wall.levels, wall.sight, wall.move, wall.light, wall.sound]),
    regions: doc.regions?.map(region => [region._id, region.levels, region.shapes, region.behaviors?.map(behavior =>
      [behavior._id, behavior.type, behavior.system])]),
    notes: doc.notes?.map(note => [note._id, note.entryId, note.pageId, note.x, note.y, note.elevation, note.levels])
  })).sort((a, b) => a.id.localeCompare(b.id));
}

function cliSource(document, collectionName) {
  const result = structuredClone(document);
  result._key = `!${collectionName}!${document._id}`;
  const embeddedCollections = { scenes: ["levels", "notes", "lights", "walls", "regions"], journal: ["pages"], tables: ["results"] };
  for (const name of embeddedCollections[collectionName] ?? []) {
    for (const child of result[name] ?? []) {
      child._key = `!${collectionName}.${name}!${document._id}.${child._id}`;
      if (name === "regions") {
        for (const behavior of child.behaviors ?? []) {
          behavior._key = `!scenes.regions.behaviors!${document._id}.${child._id}.${behavior._id}`;
        }
      }
    }
  }
  return result;
}

for (const pack of data.manifest.packs) {
  assert.match(pack.path, /^packs\/[a-z]+$/);
  const documents = content[pack.name];
  assert(documents.length > 0, `Empty source pack: ${pack.name}`);
  const input = path.join(work, "documents", pack.name);
  const output = path.join(staged, pack.path);
  const readback = path.join(work, "readback", pack.name);
  await mkdir(input, { recursive: true });
  await mkdir(path.dirname(output), { recursive: true });
  await Promise.all(documents.map(doc => writeJson(path.join(input, `${doc._id}.json`),
    cliSource(doc, collection[pack.type]))));
  await compilePack(input, output);
  await extractPack(output, readback, { documentType: pack.type });
  const files = await readdir(readback);
  const extracted = await Promise.all(files.map(file => readJson(path.join(readback, file))));
  assert.deepEqual(snapshot(extracted), snapshot(documents), `${pack.name} round trip`);
  assert.deepEqual(extracted.map(doc => doc._key).sort(), documents.map(doc =>
    `!${collection[pack.type]}!${doc._id}`).sort(), `${pack.name} document types and keys`);
  console.log(`${pack.name}: ${documents.length} documents compiled and verified`);
}
const notes = content.adventures.flatMap(adventure => adventure.scenes.flatMap(scene => scene.notes)).length;
await writeJson(path.join(root, "build", "latest-module.json"), {
  module: path.relative(root, staged).split(path.sep).join("/"),
  journals: content.journals.length, scenes: content.scenes.length, adventures: content.adventures.length, notes
});
console.log(`Module staged at ${staged} with ${notes} Adventure map notes.`);
