import assert from "node:assert/strict";
import test from "node:test";
import { MODULE, assemble, loadSources } from "../scripts/documents.mjs";
import { repairScene } from "../module/greyhawk-shadows/scripts/scene-repair.mjs";

const { scenes: [source], legacyLights } = assemble(await loadSources());
const template = { ...source, legacyLights: legacyLights[source._id] };
const defaultLevelId = "defaultLevel0000";
const fields = { Level: "levels", AmbientLight: "lights", Wall: "walls", Region: "regions", Note: "notes" };

function mockScene(source) {
  const data = structuredClone(source);
  return {
    id: data._id,
    name: data.name,
    toObject: () => structuredClone(data),
    get levels() { return new Map(data.levels.map(level => [level._id, level])); },
    get lights() { return this.getEmbeddedCollection("AmbientLight"); },
    getEmbeddedCollection(type) {
      return new Map(data[fields[type]].map(item => [item._id, { toObject: () => structuredClone(item) }]));
    },
    async createEmbeddedDocuments(type, documents, options) {
      assert.equal(options.keepId, true);
      const collection = fields[type];
      for (const document of documents) {
        assert(!data[collection].some(entry => entry._id === document._id));
        data[collection].push(structuredClone(document));
      }
    },
    async updateEmbeddedDocuments(type, updates) {
      for (const { _id, background, ...changes } of updates) {
        const item = data[fields[type]].find(record => record._id === _id);
        assert(item);
        Object.assign(item, structuredClone(changes));
        if (background) Object.assign(item.background, background);
      }
    },
    async update(changes) {
      for (const [key, value] of Object.entries(changes)) {
        const parts = key.split(".");
        const field = parts.pop();
        const parent = parts.reduce((object, part) => (object[part] ??= {}), data);
        parent[field] = value;
      }
    }
  };
}

test("a populated Vale House keeps its matching art and geometry until the updated Adventure is imported", async () => {
  const { scenes } = assemble(await loadSources());
  const current = scenes.find(scene => scene.flags[MODULE].sourceKey === "vale-estate");
  const previous = structuredClone(current);
  previous.flags[MODULE].sceneRevision = 4;
  previous.levels[0].background.src = previous.levels[0].background.src.replace("-revised", "");
  previous.walls[0].c[0] += 20;
  const live = mockScene(previous);

  assert.equal(await repairScene(live, current), false);
  assert.deepEqual(live.toObject(), previous);
});

test("blank Foundry level is reused once and its lights point to the reused ID", async () => {
  const scene = mockScene({
    ...template,
    flags: {},
    levels: [{ _id: defaultLevelId, name: "Default", background: { src: null } }],
    initialLevel: defaultLevelId,
    tokenVision: false,
    environment: { darknessLevel: 0 },
    lights: [], walls: [], regions: [], notes: []
  });

  assert.equal(await repairScene(scene, template), true);
  const repaired = scene.toObject();
  assert.equal(repaired.levels.length, 2);
  assert.equal(repaired.initialLevel, defaultLevelId);
  assert.equal(scene.levels.get(defaultLevelId).name, template.levels[1].name);
  assert.match(scene.levels.get(defaultLevelId).background.src, /streets-clear-night\.webp$/);
  assert.equal(repaired.tokenVision, true);
  assert.equal(repaired.environment.darknessLevel, template.environment.darknessLevel);
  assert.equal(repaired.lights.length, template.lights.length);
  assert(repaired.lights.some(light => light.levels.includes(defaultLevelId)));
  assert(repaired.lights.every(light => light.levels.every(id => scene.levels.has(id))));
  assert.equal(repaired.walls.length, template.walls.length);
  assert.equal(repaired.regions.length, template.regions.length);
  assert(repaired.regions[0].levels.includes(defaultLevelId));
  assert.equal(repaired.notes.length, template.notes.length);
  assert(repaired.notes.some(note => note.levels.includes(defaultLevelId)));

  assert.equal(await repairScene(scene, template), false);
  assert.deepEqual(scene.toObject(), repaired);
});

test("older shipped textures update while GM-authored textures and lights are retained", async () => {
  const existing = structuredClone(template);
  existing.flags[MODULE].sceneRevision = 1;
  existing.levels[0].background.src = "worlds/example/gm-custom.webp";
  existing.levels[1].background.src = existing.levels[1].background.src.replace("-clear-night", "");
  existing.lights[0].x += 20;
  const scene = mockScene(existing);

  assert.equal(await repairScene(scene, template), true);
  const repaired = scene.toObject();
  assert.equal(repaired.levels[0].background.src, existing.levels[0].background.src);
  assert.equal(repaired.levels[1].background.src, template.levels[1].background.src);
  assert.deepEqual(repaired.lights, existing.lights);
  assert.deepEqual(repaired.notes, existing.notes);
  assert.equal(await repairScene(scene, template), false);
});

test("v0.1.2 upgrades the original fixtures, leaves GM edits alone, and adds routes without duplicating notes", async () => {
  const existing = structuredClone(source);
  existing.flags[MODULE].sceneRevision = 2;
  existing.levels[1].background.src = existing.levels[1].background.src.replace("-clear", "");
  existing.tokenVision = false;
  existing.lights = structuredClone(template.legacyLights);
  existing.lights[1].x += 20;
  existing.lights[2].config.bright += 5;
  existing.regions = [];
  existing.walls = [];
  existing.notes = [{ _id: "ownMapNote000001", text: "GM note" }];
  const scene = mockScene(existing);

  assert.equal(await repairScene(scene, template), true);
  const repaired = scene.toObject();
  assert.equal(repaired.lights.length, template.lights.length);
  assert.equal(repaired.lights[0].x, template.lights[0].x);
  assert.equal(repaired.lights[0].config.animation.type, "torch");
  assert.deepEqual(repaired.lights[1], existing.lights[1]);
  assert.deepEqual(repaired.lights[2], existing.lights[2]);
  assert.equal(repaired.levels[1].background.src, template.levels[1].background.src);
  assert.equal(repaired.tokenVision, false);
  assert.deepEqual(repaired.regions, template.regions);
  assert.deepEqual(repaired.walls, template.walls);
  assert.deepEqual(repaired.notes, [...existing.notes, ...template.notes]);
  assert.equal(await repairScene(scene, template), false);
});

test("a similarly named scene with a different ID is untouched", async () => {
  const scene = mockScene({ ...template, _id: "anotherScene0000", levels: [], lights: [] });
  const before = scene.toObject();
  assert.equal(await repairScene(scene, template), false);
  assert.deepEqual(scene.toObject(), before);
});
