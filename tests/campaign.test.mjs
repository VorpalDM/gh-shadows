import assert from "node:assert/strict";
import test from "node:test";
import { assemble, loadSources } from "../scripts/documents.mjs";
import { gear } from "../source-data/campaign-backgrounds.mjs";
import { checkBackgrounds, resultant } from "../module/greyhawk-shadows/scripts/campaign.mjs";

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
  assert(estate.walls.some(wall => wall.door));
  for (const scene of [city, estate]) {
    const pins = scene.notes.filter(pin => pin.entryId);
    assert(pins.length >= 8);
    for (const pin of pins) {
      assert(adventure.journal.some(entry => entry._id === pin.entryId && entry.pages.some(page => page._id === pin.pageId)));
      assert(pin.x >= 0 && pin.x < scene.width && pin.y >= 0 && pin.y < scene.height);
    }
  }
});

test("all twelve backgrounds have native 2024 advancements and a 50 gp starting choice", () => {
  assert.equal(data.backgrounds.length, 12);
  const price = new Map(Object.values(gear).map(([, id, cost]) => [id, cost]));
  for (const background of data.backgrounds) {
    const { advancement, startingEquipment, wealth, source } = background.system;
    assert.equal(background.type, "background");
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

test("resultant uses the signed mathematical average and excludes an empty party", () => {
  assert.deepEqual(resultant([]), { label: "No PCs", average: null });
  assert.deepEqual(resultant([-1, 1]), { label: "Indifferent", average: 0 });
  assert.deepEqual(resultant([1, 0, 0]), { label: "Friendly", average: 1 / 3 });
  assert.deepEqual(resultant([-1, -1, 1, 0]), { label: "Hostile", average: -1 / 4 });
  assert(data.factions.some(item => item.flags[moduleKey].factionKey === "city-watch"));
});

test("the Party extension adds a tab, seeds City Watch and persists a GM change", async () => {
  const callbacks = {};
  const save = (event, callback) => { callbacks[event] = callback; };
  class PartySheet {
    static TABS = [{ tab: "members" }];
    static PARTS = { members: {} };
  }
  globalThis.Hooks = { once: save, on: save };
  globalThis.game = { user: { isGM: true }, dnd5e: { applications: { actor: { GroupActorSheet: PartySheet } } } };
  const background = data.backgrounds.find(item => item.name === "Cat Burglar");
  const pc = { id: "pc-one", name: "Cat", items: [{ type: "background", getFlag: (module, key) => background.flags[module][key] }] };
  const party = {
    type: "group", isOwner: true, system: { playerCharacters: [pc, { id: "pc-two", name: "Ledger", items: [] }] },
    getFlag: () => ({}), update: async change => { party.change = change; }
  };
  try {
    await import("../module/greyhawk-shadows/scripts/campaign.mjs?foundry-hooks");
    callbacks.setup();
    assert.deepEqual(PartySheet.TABS.map(tab => tab.tab), ["members", "greyhawkFactions"]);
    assert(PartySheet.PARTS.greyhawkFactions.template.endsWith("/factions.hbs"));
    const sheet = { actor: party, render: async () => true };
    const context = {};
    callbacks["dnd5e.prepareSheetContext"](sheet, "greyhawkFactions", context);
    assert.equal(context.factions[0].name, "City Watch");
    assert.equal(context.factions[0].average, "-0.50");
    assert.equal(context.factions[0].label, "Hostile");
    const listeners = {};
    const tab = {
      dataset: {},
      querySelector: () => null,
      addEventListener: (event, callback) => { listeners[event] = callback; }
    };
    callbacks.renderGroupActorSheet(sheet, { querySelector: () => tab });
    listeners.change({ target: { dataset: { faction: "city-watch", actor: "pc-one" }, value: "1" } });
    assert.equal(party.change["flags.greyhawk-shadows.factions.city-watch.standings.pc-one"], 1);
    game.user.isGM = false;
    callbacks["dnd5e.prepareSheetContext"](sheet, "greyhawkFactions", context);
    assert.equal(context.factionEditor, false);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
  }
});
