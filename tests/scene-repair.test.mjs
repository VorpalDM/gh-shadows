import assert from "node:assert/strict";
import test from "node:test";
import { MODULE, assemble, loadSources } from "../scripts/documents.mjs";
import { repairScene } from "../module/greyhawk-shadows/scripts/scene-repair.mjs";

const { scenes: [template] } = assemble(await loadSources());
const defaultLevelId = "defaultLevel0000";

function mockScene(source) {
  const data = structuredClone(source);
  return {
    id: data._id,
    name: data.name,
    toObject: () => structuredClone(data),
    get levels() { return new Map(data.levels.map(level => [level._id, level])); },
    get lights() { return new Map(data.lights.map(light => [light._id, light])); },
    async createEmbeddedDocuments(type, documents, options) {
      assert.equal(options.keepId, true);
      const collection = type === "Level" ? "levels" : "lights";
      for (const document of documents) {
        assert(!data[collection].some(entry => entry._id === document._id));
        data[collection].push(structuredClone(document));
      }
    },
    async updateEmbeddedDocuments(type, updates) {
      assert.equal(type, "Level");
      for (const { _id, background, ...fields } of updates) {
        const level = this.levels.get(_id);
        assert(level);
        Object.assign(level, structuredClone(fields));
        Object.assign(level.background, background);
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

test("blank Foundry level is reused once and its lights point to the reused ID", async () => {
  const scene = mockScene({
    ...template,
    flags: {},
    levels: [{ _id: defaultLevelId, name: "Default", background: { src: null } }],
    initialLevel: defaultLevelId,
    tokenVision: false,
    environment: { darknessLevel: 0 },
    lights: []
  });

  assert.equal(await repairScene(scene, template), true);
  const repaired = scene.toObject();
  assert.equal(repaired.levels.length, 2);
  assert.equal(repaired.initialLevel, defaultLevelId);
  assert.equal(scene.levels.get(defaultLevelId).name, template.levels[1].name);
  assert.match(scene.levels.get(defaultLevelId).background.src, /streets-night\.webp$/);
  assert.equal(repaired.tokenVision, true);
  assert.equal(repaired.environment.darknessLevel, template.environment.darknessLevel);
  assert.equal(repaired.lights.length, template.lights.length);
  assert(repaired.lights.some(light => light.levels.includes(defaultLevelId)));
  assert(repaired.lights.every(light => light.levels.every(id => scene.levels.has(id))));
  assert.deepEqual(repaired.notes, template.notes);

  assert.equal(await repairScene(scene, template), false);
  assert.deepEqual(scene.toObject(), repaired);
});

test("older shipped textures update while GM-authored textures and lights are retained", async () => {
  const existing = structuredClone(template);
  existing.flags[MODULE].sceneRevision = 1;
  existing.levels[0].background.src = "worlds/example/gm-custom.webp";
  existing.levels[1].background.src = existing.levels[1].background.src.replace("-night", "");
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

test("a similarly named scene with a different ID is untouched", async () => {
  const scene = mockScene({ ...template, _id: "anotherScene0000", levels: [], lights: [] });
  const before = scene.toObject();
  assert.equal(await repairScene(scene, template), false);
  assert.deepEqual(scene.toObject(), before);
});
