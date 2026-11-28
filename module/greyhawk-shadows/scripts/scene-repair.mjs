const MODULE = "greyhawk-shadows";
const DEFAULT_LEVEL = "defaultLevel0000";

function matchesSettings(current, preset) {
  return Object.entries(preset).every(([key, value]) =>
    value && typeof value === "object" ? matchesSettings(current?.[key], value) : current?.[key] === value);
}

async function restoreEmbedded(scene, type, documents, mapped) {
  const collection = scene.getEmbeddedCollection(type);
  const missing = documents.filter(document => !collection.has(document._id)).map(document => ({
    ...document, levels: document.levels.map(id => mapped.get(id))
  }));
  if (!missing.length) return false;
  await scene.createEmbeddedDocuments(type, missing, { keepId: true, keepEmbeddedIds: true });
  return true;
}

export async function repairScene(scene, template) {
  const existing = scene.toObject();
  const installed = existing.flags?.[MODULE];
  const expected = template.flags[MODULE];
  // Stable import IDs are primary. The source flag or name also ties the scene to this Adventure.
  if (scene.id !== template._id || (installed?.sourceKey !== expected.sourceKey && existing.name !== template.name)) {
    return false;
  }
  // The estate's wall, light and journal changes ship together in the Adventure.
  if (expected.sourceKey === "vale-estate" && (installed?.sceneRevision ?? 0) < expected.sceneRevision
      && existing.levels?.some(level => level.background?.src)) return false;
  const upgrading = (installed?.sceneRevision ?? 0) < expected.sceneRevision;
  const mapped = new Map();
  const creates = [];
  const updates = [];
  const levels = new Map((existing.levels ?? []).map(level => [level._id, level]));
  const defaultLevel = levels.get(DEFAULT_LEVEL);
  for (const level of template.levels) {
    let targetId = level._id;
    if (defaultLevel?.flags?.[MODULE]?.sourceLevelId === level._id && !levels.has(level._id)) {
      targetId = DEFAULT_LEVEL;
    } else if (!levels.has(level._id) && level._id === template.initialLevel && levels.size === 1
        && defaultLevel && !defaultLevel.background?.src) {
      // A Scene created without levels gets one blank default. Reuse it in place.
      mapped.set(level._id, DEFAULT_LEVEL);
      updates.push({ ...level, _id: DEFAULT_LEVEL, flags: { [MODULE]: { sourceLevelId: level._id } } });
      continue;
    }
    mapped.set(level._id, targetId);
    const current = levels.get(targetId);
    if (!current) {
      creates.push(level);
      continue;
    }
    const newImage = level.background.src;
    const previous = newImage.replace(/-clear-night\.webp$/, "-night.webp");
    const originals = new Set([previous.replace(/-night\.webp$/, ".webp"), previous]);
    originals.delete(newImage);
    if (!current.background?.src || originals.has(current.background.src)) {
      updates.push({ _id: targetId, background: { src: newImage } });
    }
  }

  if (updates.length) await scene.updateEmbeddedDocuments("Level", updates);
  if (creates.length) await scene.createEmbeddedDocuments("Level", creates, { keepId: true });
  for (const id of mapped.values()) {
    if (!scene.levels.has(id)) throw new Error(`${scene.name} could not restore level ${id}`);
  }

  const priorLights = new Map((template.legacyLights ?? []).map(light => [light._id, light]));
  const lightUpdates = [];
  if (upgrading) {
    for (const light of template.lights) {
      const prior = priorLights.get(light._id);
      const current = scene.lights.get(light._id)?.toObject();
      if (!prior || !current || current.x !== prior.x || current.y !== prior.y || current.elevation !== prior.elevation
          || current.hidden || !matchesSettings(current.config, prior.config)
          || (current.config.animation?.type ?? null) !== (prior.config.animation?.type ?? null)
          || (current.config.attenuation ?? 0.5) !== 0.5
          || (!prior.config.darkness && ((current.config.darkness?.min ?? 0) !== 0
            || (current.config.darkness?.max ?? 1) !== 1))) continue;
      if (current.levels.length !== 1 || current.levels[0] !== mapped.get(prior.levels[0])) continue;
      const config = { darkness: { min: 0, max: 1 }, animation: { type: null }, ...light.config };
      lightUpdates.push({ ...light, config, levels: light.levels.map(id => mapped.get(id)) });
    }
  }
  if (lightUpdates.length) await scene.updateEmbeddedDocuments("AmbientLight", lightUpdates);

  let added = false;
  for (const [type, documents] of [
    ["AmbientLight", template.lights], ["Wall", template.walls], ["Region", template.regions], ["Note", template.notes]
  ]) {
    if (documents?.length && await restoreEmbedded(scene, type, documents, mapped)) added = true;
  }

  const changes = {};
  const initial = mapped.get(template.initialLevel);
  if (!scene.levels.has(existing.initialLevel) || (upgrading && existing.initialLevel === DEFAULT_LEVEL)) {
    changes.initialLevel = initial;
  }
  if ((installed?.sceneRevision ?? 0) < 2) {
    changes.tokenVision = template.tokenVision;
    if (!(existing.environment?.darknessLevel > 0)) {
      changes["environment.darknessLevel"] = template.environment.darknessLevel;
    }
  }
  if (upgrading) changes[`flags.${MODULE}.sceneRevision`] = expected.sceneRevision;
  if (Object.keys(changes).length) await scene.update(changes);
  return Boolean(creates.length || updates.length || lightUpdates.length || added || Object.keys(changes).length);
}

let repairInProgress;
async function repairWorldScenes() {
  if (repairInProgress) return repairInProgress;
  repairInProgress = (async () => {
    const response = await fetch(new URL("./scene-repair.json", import.meta.url), { cache: "no-cache" });
    if (!response.ok) throw new Error(`Scene data returned HTTP ${response.status}`);
    const templates = await response.json();
    let count = 0;
    for (const template of templates) {
      const scene = game.scenes.get(template._id);
      if (scene && await repairScene(scene, template)) count++;
    }
    if (count) ui.notifications.info(`Greyhawk updated artwork, lighting or level features in ${count} scene(s).`);
    return count;
  })();
  try {
    return await repairInProgress;
  } finally {
    repairInProgress = undefined;
  }
}

function queueRepair() {
  repairWorldScenes().catch(error => {
    console.error("Greyhawk scene repair failed", error);
    ui.notifications.error("Greyhawk scene repair failed. See the browser console for details.");
  });
}

if (typeof Hooks !== "undefined") {
  Hooks.once("ready", () => {
    if (game.user.isGM && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) queueRepair();
  });
  Hooks.on("importAdventure", (adventure, _options, created, updated) => {
    const pack = game.packs.get(adventure.pack);
    if (game.user.isGM && pack?.metadata.packageName === MODULE
        && (created?.Scene?.length || updated?.Scene?.length)) queueRepair();
  });
}
