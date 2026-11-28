const MODULE = "greyhawk-shadows";
const DEFAULT_LEVEL = "defaultLevel0000";

export async function repairScene(scene, template) {
  const existing = scene.toObject();
  const installed = existing.flags?.[MODULE];
  const expected = template.flags[MODULE];
  // Stable import IDs are primary. The source flag or name also ties the scene to this Adventure.
  if (scene.id !== template._id || (installed?.sourceKey !== expected.sourceKey && existing.name !== template.name)) {
    return false;
  }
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
    const oldImage = newImage.replace(/-night\.webp$/, ".webp");
    if (!current.background?.src || current.background.src === oldImage) {
      updates.push({ _id: targetId, background: { src: newImage } });
    }
  }

  if (updates.length) await scene.updateEmbeddedDocuments("Level", updates);
  if (creates.length) await scene.createEmbeddedDocuments("Level", creates, { keepId: true });
  for (const id of mapped.values()) {
    if (!scene.levels.has(id)) throw new Error(`${scene.name} could not restore level ${id}`);
  }

  // Repair missing preset lights without replacing lights the GM has already configured.
  const missingLights = template.lights.filter(light => !scene.lights.has(light._id)).map(light => ({
    ...light, levels: light.levels.map(id => mapped.get(id))
  }));
  if (missingLights.length) await scene.createEmbeddedDocuments("AmbientLight", missingLights, { keepId: true });

  const changes = {};
  const initial = mapped.get(template.initialLevel);
  if (!scene.levels.has(existing.initialLevel) || (upgrading && existing.initialLevel === DEFAULT_LEVEL)) {
    changes.initialLevel = initial;
  }
  if (upgrading) {
    changes.tokenVision = template.tokenVision;
    if (!(existing.environment?.darknessLevel > 0)) {
      changes["environment.darknessLevel"] = template.environment.darknessLevel;
    }
    changes[`flags.${MODULE}.sceneRevision`] = expected.sceneRevision;
  }
  if (Object.keys(changes).length) await scene.update(changes);
  return Boolean(creates.length || updates.length || missingLights.length || Object.keys(changes).length);
}

let repairInProgress;
async function repairWorldScenes() {
  if (repairInProgress) return repairInProgress;
  repairInProgress = (async () => {
    const response = await fetch(new URL("./scene-repair.json", import.meta.url));
    if (!response.ok) throw new Error(`Scene data returned HTTP ${response.status}`);
    const templates = await response.json();
    let count = 0;
    for (const template of templates) {
      const scene = game.scenes.get(template._id);
      if (scene && await repairScene(scene, template)) count++;
    }
    if (count) ui.notifications.info(`Greyhawk restored level artwork and lighting in ${count} scene(s).`);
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
