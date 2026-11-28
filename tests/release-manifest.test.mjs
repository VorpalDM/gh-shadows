import assert from "node:assert/strict";
import test from "node:test";
import { loadSources } from "../scripts/documents.mjs";
import { validateReleaseManifest } from "../scripts/release-manifest.mjs";

const { manifest } = await loadSources();

test("release manifest admits all three target Foundry builds and dotted dnd5e 6.x versions", () => {
  validateReleaseManifest(manifest);
  assert.equal(manifest.compatibility.verified, "14.371");
});

test("a bare dnd5e maximum excludes dotted versions even with a valid core cap", () => {
  const regression = structuredClone(manifest);
  regression.relationships.systems[0].compatibility.maximum = "6";
  assert.throws(() => validateReleaseManifest(regression), /dnd5e 6.0.0 is excluded/);
});

test("dated release ZIP must match the module version", () => {
  const stale = { ...manifest, download: manifest.download.replaceAll(manifest.version, "0.1.0") };
  assert.throws(() => validateReleaseManifest(stale));
});
