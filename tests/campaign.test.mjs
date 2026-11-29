import assert from "node:assert/strict";
import test from "node:test";
import { assemble, loadSources } from "../scripts/documents.mjs";
import { gear } from "../source-data/campaign-backgrounds.mjs";
import { checkBackgrounds, factionRows, resultant } from "../module/greyhawk-shadows/scripts/campaign.mjs";

const moduleKey = "greyhawk-shadows";
const data = assemble(await loadSources());

test("opening heist includes an estate, district, both encounter tables and resolvable map pins", () => {
  const adventure = data.adventures.find(entry => entry.name === "A Gentleman’s Misfortune");
  assert.equal(adventure.tables.length, 2);
  assert(adventure.tables.every(table => table.formula === "1d12" && table.results.length === 12
    && table.results.every((row, index) => row.type === "text" && row.range[0] === index + 1 && row.range[1] === index + 1)));
  const [city, estate] = adventure.scenes;
  assert.equal(city.regions.length, 2);
  assert.equal(estate.grid.distance, 5);
  assert.deepEqual(estate.levels.map(level => level.name), ["Basement", "First Floor", "Second Floor"]);
  assert.equal(estate.initialLevel, estate.levels[1]._id);
  for (const level of estate.levels) {
    assert(estate.walls.some(wall => wall.levels.includes(level._id) && wall.door));
    assert(estate.notes.some(note => note.levels.includes(level._id) && note.entryId));
  }
  assert.deepEqual(estate.regions.map(region => region.levels),
    [[estate.levels[1]._id, estate.levels[0]._id], [estate.levels[1]._id, estate.levels[2]._id],
      [estate.levels[1]._id, estate.levels[2]._id]]);
  for (const region of estate.regions) {
    assert.equal(region.behaviors[0].type, "changeLevel");
    assert.deepEqual(estate.notes.filter(note => note.text.startsWith(region.name)).flatMap(note => note.levels), region.levels);
  }
  for (const scene of [city, estate]) {
    const pins = scene.notes.filter(pin => pin.entryId);
    assert(pins.length >= 8);
    for (const pin of pins) {
      assert(adventure.journal.some(entry => entry._id === pin.entryId && entry.pages.some(page => page._id === pin.pageId)));
      assert(pin.x >= 0 && pin.x < scene.width && pin.y >= 0 && pin.y < scene.height);
    }
  }
});

test("the 5-foot estate walls and stairs use whole squares, with closed secret panels", () => {
  const estate = data.adventures.flatMap(adventure => adventure.scenes).find(scene => scene.name.startsWith("Vale House"));
  const size = estate.grid.size;
  assert.equal(estate.grid.distance, 5);
  for (const wall of estate.walls) {
    assert(wall.c.every(coordinate => coordinate % size === 0));
    assert.notDeepEqual(wall.c.slice(0, 2), wall.c.slice(2));
  }
  for (const region of estate.regions) {
    const { x, y, width, height } = region.shapes[0];
    assert.equal(x % size, 0);
    assert.equal(y % size, 0);
    assert.deepEqual([width, height], [size, size]);
  }
  const [basement, first, second] = estate.levels;
  const secrets = estate.walls.filter(wall => wall.door === 2);
  assert.deepEqual(secrets.map(wall => wall.levels[0]), [basement._id, second._id, second._id, second._id]);
  assert(secrets.every(wall => wall.ds === 0 && wall.move === 20 && wall.light === 20));
  assert.deepEqual(secrets[0].c, [300, 1400, 400, 1400]);
  assert(!estate.lights.some(light => light.levels.includes(basement._id)
    && light.x >= 200 && light.x <= 400 && light.y >= 1400 && light.y <= 1600));
  assert(estate.notes.some(note => note.levels.includes(first._id) && note.text.includes("Dining hall")));
  assert(estate.notes.some(note => note.levels.includes(second._id) && note.text.includes("servants’ gallery")));
});

test("world and compendium filing preserve resident art, player handouts and GM ownership", () => {
  const adventure = data.adventures.find(entry => entry.name === "A Gentleman’s Misfortune");
  const folders = new Map(adventure.folders.map(folder => [folder._id, folder]));
  const folderPath = folder => folder ? [...folderPath(folders.get(folder.folder)), folder.name] : [];
  const handout = adventure.journal.find(entry => entry.name === "Vale House · Player scouting map");
  assert.deepEqual(folderPath(folders.get(handout.folder)),
    ["GC: Adventures", "01 · A Gentleman’s Misfortune", "Player Handouts"]);
  assert.match(handout.pages.find(page => page.type === "image").src, /\/scouting-map\.webp$/);
  assert.equal(handout.ownership.default, 0);
  for (const entry of data.journals) assert(folders.has(entry.folder));
  assert.equal(data.actors.length, 78);
  assert.equal(adventure.actors.length, 24);
  assert.equal(new Set(adventure.actors.map(actor => actor.img)).size, adventure.actors.length);
  for (const actor of adventure.actors) {
    assert.equal(actor.type, "npc");
    assert.equal(folders.get(actor.folder).type, "Actor");
    assert.match(actor.img, /-portrait\.webp$/);
    assert.equal(actor.prototypeToken.texture.src, actor.img.replace("-portrait", "-token"));
    assert.match(actor.system.details.biography.value, /class="secret"/);
    assert.match(actor.system.details.biography.public, /^<p>.+<\/p>$/);
    assert(!actor.system.details.biography.public.includes("GM ·"));
  }
});

test("all fourteen backgrounds have native 2024 advancements and a 50 gp starting choice", () => {
  assert.equal(data.backgrounds.length, 14);
  assert.equal(new Set(data.backgrounds.map(item => item.img)).size, 14);
  const price = new Map(Object.values(gear).map(([, id, cost]) => [id, cost]));
  for (const background of data.backgrounds) {
    const { advancement, startingEquipment, wealth, source } = background.system;
    assert.equal(background.type, "background");
    assert.match(background.img, /\/cards\/backgrounds\/.+\.webp$/);
    assert.equal(source.rules, "2024");
    assert.equal(wealth, "50");
    const [abilities, feat, traits, languages] = advancement;
    assert.equal(abilities.type, "AbilityScoreImprovement");
    assert.equal(abilities.configuration.points, 3);
    assert.equal(abilities.configuration.locked.length, 3);
    assert.equal(feat.type, "ItemGrant");
    assert.equal(feat.configuration.items.length, 1);
    assert.equal(traits.configuration.grants.filter(value => value.startsWith("skills:")).length, 2);
    assert.equal(traits.configuration.grants.filter(value => value.startsWith("tool:")).length, 1);
    assert.equal(languages.configuration.choices[0].count, 2);
    const total = startingEquipment.slice(1).reduce((sum, item) =>
      sum + (item.type === "currency" ? item.count * (item.key === "gp" ? 10 : 1) : price.get(item.key.split(".").pop())), 0);
    assert.equal(total, 500);
    assert.equal(checkBackgrounds([background]), null);
  }
  assert.match(checkBackgrounds([{ type: "background" }]), /Greyhawk Campaign Backgrounds/);
  assert.match(checkBackgrounds(data.backgrounds.slice(0, 2)), /exactly one/);
});

test("both Children of the Root backgrounds seed their faction in the PC and Party views", () => {
  const key = "children-of-the-root";
  const origins = data.backgrounds.filter(item => item.flags[moduleKey].campaignBackground.affiliation?.key === key);
  assert.deepEqual(origins.map(item => item.name), ["Root-Tender", "Culvert Listener"]);
  for (const background of origins) {
    const pc = { id: "member", type: "character", items: [{
      type: "background", getFlag: (module, flag) => background.flags[module][flag]
    }], getFlag: () => ({}) };
    const party = { type: "group", system: { playerCharacters: [pc] }, getFlag: () => ({}) };
    assert.equal(factionRows(pc).find(row => row.key === key).members[0].score, 1);
    assert.equal(factionRows(party).find(row => row.key === key).average, "1.00");
  }
});

test("resultant uses the signed mathematical average and excludes an empty party", () => {
  assert.deepEqual(resultant([]), { label: "No PCs", average: null });
  assert.deepEqual(resultant([-1, 1]), { label: "Indifferent", average: 0 });
  assert.deepEqual(resultant([1, 0, 0]), { label: "Friendly", average: 1 / 3 });
  assert.deepEqual(resultant([-1, -1, 1, 0]), { label: "Hostile", average: -1 / 4 });
  assert(data.factions.some(item => item.flags[moduleKey].factionKey === "city-watch"));
  assert.equal(data.factions.length, 22);
  assert.equal(new Set(data.factions.map(item => item.img)).size, 22);
});

test("both sheets use Renown, Party changes shift one step, and PC edits stay individual", async () => {
  const callbacks = {};
  const save = (event, callback) => { callbacks[event] = callback; };
  class PartySheet {
    static TABS = [{ tab: "members" }];
    static PARTS = { members: {} };
  }
  class CharacterSheet {
    static TABS = [{ tab: "details" }, { tab: "renown", condition: () => false }];
    static PARTS = { details: {}, renown: { template: "native-renown", scrollable: [""] } };
  }
  const flags = {};
  function applyFlags(store, updates) {
    for (const [path, value] of Object.entries(updates)) {
      if (!path.startsWith("flags.greyhawk-shadows.factions.")) continue;
      const [, , , key, property] = path.split(".");
      (store[key] ??= {})[property] = value;
    }
  }
  globalThis.Hooks = { once: save, on: save };
  globalThis.game = { user: { isGM: true },
    dnd5e: { applications: { actor: { GroupActorSheet: PartySheet, CharacterActorSheet: CharacterSheet } } } };
  const background = data.backgrounds.find(item => item.name === "Cat Burglar");
  const pc = { id: "pc-one", name: "Cat", type: "character", isOwner: true,
    items: [{ type: "background", getFlag: (module, key) => background.flags[module][key] }],
    getFlag: () => flags, update: async change => {
      pc.change = change;
      applyFlags(flags, change);
    }
  };
  const otherFlags = {};
  const other = { id: "pc-two", name: "Ledger", type: "character", isOwner: true, items: [], getFlag: () => otherFlags };
  const partyFlags = { "city-watch": { name: "City Watch", standings: { "pc-one": -1, "pc-two": 0 } },
    "old-guild": { name: "Old Guild", standings: { "pc-one": -1 } } };
  const party = {
    id: "party", type: "group", isOwner: true, system: { playerCharacters: [pc, other] },
    getFlag: () => partyFlags, update: async change => applyFlags(partyFlags, change)
  };
  globalThis.Actor = { updateDocuments: async edits => {
    for (const edit of edits) applyFlags(edit._id === pc.id ? flags : otherFlags, edit);
  } };
  const card = { documentName: "Item", name: "Thieves’ Guild", getFlag: () => "thieves-guild" };
  globalThis.fromUuid = async () => card;
  game.actors = [pc, other, party];
  try {
    await import("../module/greyhawk-shadows/scripts/campaign.mjs?foundry-hooks");
    callbacks.setup();
    assert.deepEqual(PartySheet.TABS.map(tab => tab.tab), ["members", "renown"]);
    assert.deepEqual(CharacterSheet.TABS.map(tab => tab.tab), ["details", "renown"]);
    assert.equal(CharacterSheet.TABS[1].condition(pc), true);
    assert(CharacterSheet.PARTS.renown.template.endsWith("/renown.hbs"));
    assert(PartySheet.PARTS.renown.template.endsWith("/renown.hbs"));
    const sheet = { actor: party, render: async () => true, changeTab: tab => { sheet.activeTab = tab; } };
    const context = {};
    callbacks["dnd5e.prepareSheetContext"](sheet, "renown", context);
    assert.equal(context.factions[0].name, "City Watch");
    assert.equal(context.factions[0].average, "-0.50");
    assert.equal(context.factions[0].label, "Hostile");
    assert.equal(factionRows(pc, game.actors)[1].members[0].label, "Hostile");
    const listeners = {};
    const tab = {
      dataset: {},
      querySelector: () => null,
      addEventListener: (event, callback) => { listeners[event] = callback; }
    };
    const root = { querySelector: () => tab, addEventListener: tab.addEventListener };
    callbacks.renderGroupActorSheet(sheet, root);
    let intercepted = false;
    const drop = {
      dataTransfer: { getData: () => JSON.stringify({ type: "Item", uuid: "Compendium.greyhawk-shadows.factions.Item.draft" }) },
      preventDefault() {}, stopImmediatePropagation() { intercepted = true; }
    };
    await listeners.drop(drop);
    assert(intercepted);
    assert.equal(sheet.activeTab, "renown");
    assert.equal(factionRows(pc).find(row => row.key === "thieves-guild").members[0].score, 0);
    assert.equal(factionRows(other).find(row => row.key === "thieves-guild").members[0].score, 0);
    assert.equal(factionRows(party).find(row => row.key === "thieves-guild").average, "0.00");
    assert.equal(factionRows(pc).find(row => row.key === "old-guild").members[0].score, -1);
    await listeners.change({ target: { dataset: { faction: "city-watch" }, value: "0" } });
    assert.equal(flags["city-watch"].standing, 0);
    assert.equal(otherFlags["city-watch"].standing, 1);
    assert.equal(factionRows(party)[0].average, "0.50");
    callbacks["dnd5e.prepareSheetContext"]({ actor: pc }, "renown", context);
    assert.equal(context.factions[0].members[0].label, "Indifferent");
    assert.equal(context.factionParty, false);
    callbacks.renderCharacterActorSheet({ actor: pc }, { querySelector: () => ({ ...tab, dataset: {} }) });
    await listeners.change({ target: { dataset: { faction: "city-watch" }, value: "-1" } });
    assert.equal(factionRows(party, game.actors)[0].average, "0.00");
    assert.equal(otherFlags["city-watch"].standing, 1);
    await listeners.change({ target: { dataset: { faction: "thieves-guild" }, value: "1" } });
    await callbacks.renderGroupActorSheet(sheet, root);
    await listeners.drop(drop);
    assert.equal(factionRows(party).find(row => row.key === "thieves-guild").average, "0.50");
    game.user.isGM = false;
    callbacks["dnd5e.prepareSheetContext"](sheet, "renown", context);
    assert.equal(context.factionEditor, false);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.Actor;
    delete globalThis.fromUuid;
  }
});
