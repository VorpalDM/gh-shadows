import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { sceneLights, sceneNavigation } from "./scene-details.mjs";
import { campaignDocuments } from "./campaign-documents.mjs";
import { journalOrganization } from "./journal-folders.mjs";
import { approvedEquipment } from "./approved-equipment.mjs";
import { boxedSetLinks, cityHandout } from "./city-journals.mjs";
import { quarterDocuments } from "./quarter-documents.mjs";
import { cityDescriptions } from "../source-data/city-descriptions.mjs";

export const MODULE = "greyhawk-shadows";
export const SOURCE_ROOT = new URL("../source-data/", import.meta.url);
const manifestUrl = new URL(`../module/${MODULE}/module.json`, import.meta.url);
const OWNERSHIP_NONE = 0;
const TEXT_FORMAT_HTML = 1;

export const readJson = async file => JSON.parse(await readFile(file, "utf8"));
export const stableId = key => createHash("sha256").update(`${MODULE}/${key}`).digest("hex").slice(0, 16);

export async function loadSources() {
  const [manifest, locations, sources, districts, frame, study, calibration, lighting, legacyLighting, navigation] = await Promise.all([
    readJson(manifestUrl),
    ...["locations", "sources", "districts", "city-frame", "citadel-study", "calibration",
      "scene-lighting", "scene-lighting-v012", "scene-navigation"].map(
      name => readJson(new URL(`${name}.json`, SOURCE_ROOT))
    )
  ]);
  return { manifest, locations, sources, districts, frame, study, calibration, lighting, legacyLighting, navigation };
}

const html = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

function page(journalKey, key, name, content, sort = 0) {
  return {
    _id: stableId(`${journalKey}/${key}`), name, sort, type: "text",
    text: { content, format: TEXT_FORMAT_HTML }, title: { show: true, level: 1 },
    ownership: { default: OWNERSHIP_NONE }
  };
}

function journal(key, name, pages) {
  return {
    _id: stableId(key), name, pages, ownership: { default: OWNERSHIP_NONE },
    flags: { [MODULE]: { sourceKey: key } }
  };
}

function formatSource(ref, sources) {
  const source = sources[ref.source];
  const parts = [source.title, ref.book, ref.map ? `${ref.map} map` : null,
    ref.printedPage ? `printed p. ${ref.printedPage}` : null, `PDF p. ${ref.pdfPage}`];
  return parts.filter(Boolean).map(html).join(", ");
}

function locationJournal(record, sources, world) {
  const key = record.journalKey;
  const [, description] = cityDescriptions[record.id];
  const handout = `@UUID[${world ? "JournalEntry" : `Compendium.${MODULE}.journals.JournalEntry`}.${stableId(`handout/${key}`)}]{Open player handout}`;
  const reference = record.sourceReferences.map(ref => `<li>${formatSource(ref, sources)}</li>`).join("");
  const preview = record.sourceReferences.find(ref => ref.source === "cog-1989-preview");
  const previewLink = preview ? `<p><a href="${html(sources[preview.source].url)}#page=${Number(preview.pdfPage)}">Publisher’s adventure-card preview, PDF p. ${html(preview.pdfPage)}</a></p>` : "";
  const people = record.associatedNpcs.length ? html(record.associatedNpcs.join(", ")) : "Pending source review.";
  const details = [
    record.boxedSetMapId ? `Map key ${html(record.boxedSetMapId)}.` : "",
    record.unresolved ? html(record.unresolved) : "Marker reviewed on the primary map.",
    record.coordinateEvidence ? `Anchor recorded on the ${html(record.coordinateEvidence.map)} sheet.` : ""
  ].filter(Boolean).join(" ");
  return journal(key, record.name, [
    page(key, "description", "Player description", `<p>${html(description)}</p><p>${handout}</p>`),
    page(key, "gm", "GM reference", `<p>${html(record.canonicalDescriptionSummary)}</p><p>${details}</p><p>NPC leads: ${people}</p>${boxedSetLinks(record.sourceReferences.filter(ref => ref.source === "cog-1989").map(ref => Number(ref.pdfPage)))}${previewLink}`, 100000),
    page(key, "sources", "Sources and conversion", `<ul>${reference}</ul>`, 200000)
  ]);
}

function guide(locations, world) {
  const key = "journal/cartography";
  const worldPrefix = world ? "JournalEntry" : `Compendium.${MODULE}.journals.JournalEntry`;
  const links = locations.map(location =>
    `<li>@UUID[${worldPrefix}.${stableId(location.journalKey)}]{${html(location.name)}}</li>`
  ).join("");
  return journal(key, "Cartography and Source Index", [
    page(key, "guide", "Using the study", "<p>This GM study contains the north Citadel approach and the passages directly beneath it. Use the Scene Levels selector to compare the artwork. The 30-foot grid uses a provisional scale transferred from the supplemental streets plan.</p><p>The separate Service Court fixture is an original material and texture benchmark.</p>"),
    page(key, "locations", "Location index", `<ul>${links}</ul>`, 100000)
  ]);
}

function makeScene(config, folder, size, detail) {
  const levels = config.levels.map(({ id, image, label, bottom, top }, index) => ({
    _id: stableId(`scene/${config.id}/level/${id}`),
    name: label, sort: index * 100000, elevation: { bottom, top },
    background: { src: `modules/${MODULE}/assets/${folder}/${image.replace(".webp", "-clear-night.webp")}` }
  }));
  const levelByKey = new Map(config.levels.map(({id}, index) => [id, levels[index]]));
  const id = (kind, key) => stableId(`scene/${config.id}/${kind}/${key}`);
  const lights = sceneLights(id, levelByKey, size, detail.lighting[config.id]);
  const legacyLights = sceneLights(id, levelByKey, size, detail.legacyLighting[config.id], true);
  const { walls, regions, notes: routeNotes } = sceneNavigation(id, levelByKey, size, detail.navigation[config.id]);
  return {
    _id: stableId(`scene/${config.id}`),
    name: config.name, width: size[0], height: size[1], padding: 0,
    active: false, navigation: false, tokenVision: true,
    environment: { darknessLevel: 0.68, globalLight: { enabled: false } },
    grid: { type: 1, size: config.pixelSize, distance: config.gridFeet, units: "ft", alpha: 0.12 },
    levels, initialLevel: levels[config.levels.findIndex(level => level.id === "streets")]._id,
    notes: routeNotes, lights, walls, regions,
    flags: { [MODULE]: { purpose: config.purpose, sourceKey: config.id, sceneRevision: 3 } },
    legacyLights
  };
}

export function validateSources({ manifest, locations, sources, districts, frame, study }) {
  assert.equal(manifest.id, MODULE);
  assert.equal(manifest.packs.find(pack => pack.type === "Adventure").system, "dnd5e");
  assert.equal(frame.authority, "cog-1989");
  assert.equal(frame.view.gridFeet, 30);
  assert.equal(study.gridFeet, frame.view.gridFeet);
  assert.equal(study.pixelSize, frame.view.targetPixelsPerSquare);
  assert.deepEqual(frame.maps.map(map => map.pdfPage), [247, 248, 249]);
  const [left, top, right, bottom] = study.keyedCrop;
  assert(left >= 0 && top >= 0 && right > left && bottom > top);
  assert(right <= frame.keyWorkingSize[0] && bottom <= frame.keyWorkingSize[1]);
  const districtKeys = new Set(districts.quarters.map(row => row.id));
  const usedKeys = new Set();
  const usedMapIds = new Set();
  for (const record of locations) {
    assert.match(record.id, /^[a-z0-9-]+$/);
    assert.equal(record.journalKey, `location/${record.id}`);
    assert(!usedKeys.has(record.id), `Duplicate location key ${record.id}`);
    usedKeys.add(record.id);
    if (record.boxedSetMapId) {
      assert(!usedMapIds.has(record.boxedSetMapId), `Duplicate map key ${record.boxedSetMapId}`);
      usedMapIds.add(record.boxedSetMapId);
    }
    if (record.quarter) assert(districtKeys.has(record.quarter), record.quarter);
    assert(frame.levels.some(level => level.id === record.level), record.level);
    for (const ref of record.sourceReferences) {
      assert(Object.hasOwn(sources, ref.source), `Unrecognized source ${ref.source}`);
      assert(Number.isInteger(ref.pdfPage) && ref.pdfPage > 0);
      if (sources[ref.source].pdfPages) assert(ref.pdfPage <= sources[ref.source].pdfPages);
    }
    assert.equal(record.discoveryStatus, "gm-only");
    if (record.verification !== "primary-marker-verified") {
      assert.equal(record.normalizedCoordinates, null);
      assert.equal(record.sceneCoordinates, null);
      continue;
    }
    const map = frame.maps.find(map => map.id === record.coordinateEvidence?.map);
    assert(map && record.sourceReferences.some(ref => ref.map === map.id && ref.pdfPage === map.pdfPage));
    assert.equal(record.normalizedCoordinates.length, 2);
    assert(record.normalizedCoordinates.every(n => Number.isFinite(n) && n >= 0 && n <= 1));
    const regenerated = record.normalizedCoordinates.map((n, i) =>
      Math.round(n * frame.extentFeet[i] * frame.view.targetPixelsPerSquare / frame.view.gridFeet));
    assert.deepEqual(regenerated, record.sceneCoordinates, record.id);
  }
}

function studyNotes(locations, frame, config, size) {
  const originFeet = config.keyedCrop.slice(0, 2).map(v => v * frame.scaleEvidence.feetPerKeyWorkingPixel);
  return locations.flatMap(location => {
    if (!location.normalizedCoordinates) return [];
    const level = config.levels.find(level => level.id === location.level);
    if (!level) return [];
    const [x, y] = location.normalizedCoordinates.map((coord, axis) => Math.round(
      (coord * frame.extentFeet[axis] - originFeet[axis]) * config.pixelSize / config.gridFeet
    ));
    if (x < 0 || y < 0 || x >= size[0] || y >= size[1]) return [];
    return [{
      _id: stableId(`scene/${config.id}/note/${location.id}`), x, y, elevation: level.elevation,
      entryId: stableId(location.journalKey), pageId: stableId(`${location.journalKey}/description`),
      texture: { src: "icons/svg/book.svg" }, iconSize: 32, global: true, text: location.name
    }];
  });
}

export function assemble(data) {
  validateSources(data);
  const { locations, sources, frame, study, calibration } = data;
  const factor = study.pixelSize / study.gridFeet * frame.scaleEvidence.feetPerKeyWorkingPixel;
  const [x1, y1, x2, y2] = study.keyedCrop;
  const studySize = [x2 - x1, y2 - y1].map(v => Math.round(v * factor));
  const calibrationSize = calibration.sizeFeet.map(v => Math.round(v * calibration.pixelSize / calibration.gridFeet));
  const cityHandouts = locations.map(location => cityHandout({ stableId, html, page, journal }, location));
  const notes = studyNotes(locations, frame, study, studySize);
  const { legacyLights: controlLegacy, ...control } = makeScene(calibration, "calibration", calibrationSize, data);
  const { legacyLights: studyLegacy, ...packedStudy } = makeScene(study, "citadel", studySize, data);
  const linkedStudy = { ...packedStudy, journal: stableId("journal/cartography"), notes: [...notes, ...packedStudy.notes] };
  const adventure = {
    _id: stableId("adventure/cartographic-foundation"),
    name: "Cartographic Foundation",
    caption: "Private campaign · Release 0.1 development build",
    description: "<p>Import the registered north Citadel map study, GM location notes, source journals and the Service Court calibration scene as a group.</p>",
    scenes: [linkedStudy, control], journal: [guide(locations, true),
      ...locations.map(location => locationJournal(location, sources, true)), ...cityHandouts],
    flags: { [MODULE]: { release: "0.1" } }
  };
  const campaign = campaignDocuments({ stableId, html, page, journal });
  const expanded = quarterDocuments({ stableId, html, page, journal }, false);
  const expandedWorld = quarterDocuments({ stableId, html, page, journal }, true);
  const cityAdventure = {
    _id: stableId("adventure/greyhawk-quarters"), name: "Greyhawk City · District Guide",
    caption: "Locations, contacts and encounters",
    description: "<p>Import the additional quarter guides, NPCs, shareable location handouts and encounter tables.</p>",
    scenes: [], actors: expandedWorld.actors, journal: expandedWorld.journals, tables: expandedWorld.tables,
    folders: [...expandedWorld.folders, ...expandedWorld.tableFolders]
  };
  const { folders: journalFolders, distribute } = journalOrganization(stableId, locations);
  return { ...campaign,
    ...approvedEquipment({ stableId, html }),
    adventures: [adventure, ...campaign.adventures, cityAdventure].map(entry => ({
      ...entry, folders: [...journalFolders, ...(entry.folders ?? [])], journal: entry.journal.map(distribute)
    })),
    scenes: [packedStudy, control, ...campaign.scenes],
    journals: [guide(locations, false), ...locations.map(location => locationJournal(location, sources, false)),
      ...cityHandouts, ...campaign.journals, ...expanded.journals].map(distribute),
    actors: [...campaign.actors, ...expanded.actors],
    actorFolders: [...campaign.actorFolders, ...expanded.folders],
    encounters: [...campaign.encounters, ...expanded.tables],
    encounterFolders: expanded.tableFolders,
    journalFolders,
    legacyLights: { [packedStudy._id]: studyLegacy, [control._id]: controlLegacy } };
}
