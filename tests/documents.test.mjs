import assert from "node:assert/strict";
import test from "node:test";
import { MODULE, assemble, loadSources, stableId, validateSources } from "../scripts/documents.mjs";

const source = await loadSources();

test("every location has unique identity and stated provenance", () => {
  validateSources(source);
  const keyedHighQuarter = source.locations.filter(record => /^H\d+$/.test(record.boxedSetMapId ?? ""));
  assert.deepEqual(keyedHighQuarter.map(record => record.boxedSetMapId),
    Array.from({ length: 17 }, (_, index) => `H${index + 1}`));
});

test("unknown coordinates stay unplaced", () => {
  const invalid = structuredClone(source);
  const unresolved = invalid.locations.find(row => row.verification !== "primary-marker-verified");
  unresolved.normalizedCoordinates = [0.5, 0.5];
  assert.throws(() => validateSources(invalid));
  const { adventures } = assemble(source);
  const notes = adventures[0].scenes.flatMap(scene => scene.notes);
  assert(!notes.some(note => note.entryId === stableId(unresolved.journalKey)));
});

test("Adventure notes link to included location pages on their correct level", () => {
  const { adventures } = assemble(source);
  const adventure = adventures[0];
  const study = adventure.scenes[0];
  const entryById = new Map(adventure.journal.map(entry => [entry._id, entry]));
  assert.equal(study.levels.length, 2);
  assert.equal(study.initialLevel, study.levels[1]._id);
  assert.equal(study.grid.distance, 30);
  assert.equal(study.grid.size, 100);
  assert(study.width <= 4096 && study.height <= 4096);
  assert(study.notes.some(note => note.elevation < 0));
  assert(study.notes.some(note => note.elevation === 0));
  for (const note of study.notes) {
    const entry = entryById.get(note.entryId);
    assert(entry?.pages.some(page => page._id === note.pageId));
    assert(note.x >= 0 && note.x < study.width && note.y >= 0 && note.y < study.height);
  }
});

test("draft content remains GM-only in both source pack and Adventure", () => {
  const result = assemble(source);
  const expectedCount = source.locations.length + 1;
  assert.equal(result.journals.length, expectedCount);
  assert.equal(result.adventures[0].journal.length, expectedCount);
  for (const pack of source.manifest.packs) assert.equal(pack.ownership.PLAYER, "NONE");
  for (const item of [...result.journals, ...result.adventures[0].journal]) {
    assert.equal(item.ownership.default, 0);
    for (const page of item.pages) assert.equal(page.ownership.default, 0);
  }
  assert.match(result.journals[0].pages[1].text.content, new RegExp(`Compendium\\.${MODULE}\\.journals`));
  assert.match(result.adventures[0].journal[0].pages[1].text.content, /@UUID\[JournalEntry\./);
});

test("regeneration makes the same IDs and content", () => {
  const first = assemble(source);
  assert.deepEqual(first, assemble(structuredClone(source)));
  assert.equal(stableId("location/grand-citadel"), "f4454bc8199800f5");
});
