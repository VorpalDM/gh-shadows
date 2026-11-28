import assert from "node:assert/strict";

const darkness = { min: 0.48, max: 1 };
const torch = { color: "#ff9d42", alpha: 0.25, bright: 20, dim: 45, attenuation: 0.65,
  animation: { type: "torch", speed: 3, intensity: 3 } };
const oil = { color: "#f5c079", alpha: 0.21, bright: 17, dim: 37, attenuation: 0.65,
  animation: { type: "flame", speed: 2, intensity: 2 } };
const gas = { color: "#86bdff", alpha: 0.22, bright: 18, dim: 42, attenuation: 0.65, darkness };
const presets = {
  torch: { ...torch, darkness },
  oil: { ...oil, darkness },
  gas,
  "gas-flicker": { ...gas, animation: { type: "flame", speed: 1, intensity: 1 } },
  "oil-underground": { ...oil, bright: 12, dim: 30 },
  "torch-underground": { ...torch, bright: 15, dim: 34 }
};

const previousPresets = {
  blue: { color: "#82beff", alpha: 0.25, bright: 30, dim: 80, darkness: { min: 0.45, max: 1 } },
  torch: { color: "#ff9d42", alpha: 0.32, bright: 25, dim: 65, darkness: { min: 0.55, max: 1 },
    animation: { type: "torch", speed: 2, intensity: 2 } },
  oil: { color: "#f5c079", alpha: 0.22, bright: 20, dim: 55, darkness: { min: 0.5, max: 1 } },
  "oil-underground": { color: "#f5c079", alpha: 0.24, bright: 20, dim: 45 },
  sewer: { color: "#66a7a3", alpha: 0.22, bright: 15, dim: 40 }
};

export function sceneLights(id, levelByKey, size, records, legacy = false) {
  const profiles = legacy ? previousPresets : presets;
  return records.map(([key, levelKey, at, preset, fixture]) => {
    const level = levelByKey.get(levelKey);
    const units = legacy ? 1 : 1000;
    assert(level && Object.hasOwn(profiles, preset), `Invalid light: ${key}`);
    assert(at.length === 2 && at.every(n => Number.isFinite(n) && n >= 0 && n < units), key);
    return {
      _id: id("light", key), x: Math.round(at[0] * size[0] / units), y: Math.round(at[1] * size[1] / units),
      elevation: level.elevation.bottom + 1, levels: [level._id], config: structuredClone(profiles[preset]),
      ...(fixture && { flags: { "greyhawk-shadows": { fixture, preset } } })
    };
  });
}

export function sceneNavigation(id, levelByKey, size, design) {
  const pixel = (at, axis) => Math.round(at * size[axis] / 1000);
  const walls = design.walls.flatMap(([key, points]) =>
    points.slice(1).map((endpoint, index) => ({
      _id: id("wall", `${key}/${index}`),
      c: [...points[index], ...endpoint].map((at, axis) => pixel(at, axis % 2)),
      levels: [levelByKey.get("undercity")._id], sight: 20, light: 20, move: 20, sound: 20
    })));
  const regions = [];
  const notes = [];
  for (const [key, name, keys, [left, top, right, bottom]] of design.routes) {
    const [x, y, x2, y2] = [left, top, right, bottom].map((at, axis) => pixel(at, axis % 2));
    const levels = keys.map(key => levelByKey.get(key));
    assert(levels.every(Boolean) && new Set(keys).size === 2 && x < x2 && y < y2, name);
    regions.push({
      _id: id("region", key), name, color: "#89bcdd",
      levels: levels.map(level => level._id),
      shapes: [{ type: "rectangle", x, y, width: x2 - x, height: y2 - y }],
      behaviors: [{ _id: id("region-behavior", key), name, type: "changeLevel", system: { movementActions: [] } }]
    });
    for (const [index, level] of levels.entries()) {
      notes.push({
        _id: id("note", `route/${key}/${keys[index]}`), text: `${name} · move here to change level`,
        x: Math.round((x + x2) / 2), y: Math.round((y + y2) / 2),
        elevation: level.elevation.bottom, levels: [level._id], author: null, global: false,
        iconSize: 40, texture: { src: "icons/svg/ladder.svg" }
      });
    }
  }
  return { walls, regions, notes };
}
