import assert from "node:assert/strict";

const CORE_FOR_RELEASE = ["14.369", "14.370", "14.371"];
const DND5E_FOR_RELEASE = ["6.0.0", "6.0.6", "6.1.2", "6.99.0"];
const REPOSITORY = "https://github.com/VorpalDM/gh-shadows";

// Foundry treats a one-part core maximum as a generation cap. Related package bounds
// compare full versions, including the number of components when the prefix is equal.
function compareVersion(left, right, { generationOnly = false } = {}) {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  if (generationOnly) return a[0] - b[0];
  for (let index = 0; index < Math.min(a.length, b.length); index++) {
    if (a[index] !== b[index]) return a[index] - b[index];
  }
  return a.length - b.length;
}

function validateBounds(label, bounds, supported, excluded, { core = false } = {}) {
  assert(bounds?.minimum && bounds.maximum, `${label} needs explicit minimum and maximum versions.`);
  for (const field of ["minimum", "maximum", "verified"]) {
    if (field === "verified" && bounds[field] === undefined) continue;
    assert.match(bounds[field], /^\d+(?:\.\d+){0,2}$/, `${label} ${field} must use dotted numeric version syntax.`);
  }
  const generationOnly = core && !bounds.maximum.includes(".");
  const accepts = version => compareVersion(version, bounds.minimum) >= 0
    && compareVersion(version, bounds.maximum, { generationOnly }) <= 0;
  for (const version of supported) {
    assert(accepts(version), `${label} ${version} is excluded by the manifest compatibility range.`);
  }
  for (const version of excluded) {
    assert(!accepts(version), `${label} ${version} should fall outside the release's supported range.`);
  }
  if (bounds.verified) assert(accepts(bounds.verified), `${label} verified is outside the compatibility range.`);
}

export function validateReleaseManifest(manifest) {
  const { id, version, compatibility, relationships, packs } = manifest;
  assert.equal(id, "greyhawk-shadows");
  assert.match(version, /^\d+\.\d+\.\d+$/);
  validateBounds("Foundry", compatibility, CORE_FOR_RELEASE, ["14.368", "15.0"], { core: true });
  assert.equal(relationships.systems.length, 1);
  const [system] = relationships.systems;
  assert.equal(system.id, "dnd5e");
  assert.equal(system.type, "system");
  validateBounds("dnd5e", system.compatibility, DND5E_FOR_RELEASE, ["5.3.3", "7.0.0"]);
  assert.equal(relationships.requires?.length ?? 0, 0, "The module has no additional dependencies.");
  assert.deepEqual(Object.fromEntries(packs.map(pack => [pack.name, pack.type])), {
    adventures: "Adventure", scenes: "Scene", journals: "JournalEntry", encounters: "RollTable",
    backgrounds: "Item", factions: "Item", actors: "Actor", tools: "Item"
  });
  assert.equal(packs.length, 8);
  for (const pack of packs) {
    assert.equal(pack.path, `packs/${pack.name}`);
    assert.equal(pack.ownership.PLAYER, ["backgrounds", "tools"].includes(pack.name) ? "OBSERVER" : "NONE");
    if (pack.type === "Adventure") assert.equal(pack.system, system.id);
  }
  assert.equal(manifest.url, REPOSITORY);
  assert.equal(manifest.manifest, `${REPOSITORY}/releases/latest/download/module.json`);
  assert.equal(manifest.download, `${REPOSITORY}/releases/download/v${version}/${id}-${version}.zip`);
}
