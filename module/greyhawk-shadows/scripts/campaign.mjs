const MODULE = "greyhawk-shadows";
const PARTY_TAB = "greyhawkFactions";
const RENOWN_TAB = "renown";
const FACTION_ROWS = `modules/${MODULE}/templates/faction-rows.hbs`;
const CITY_WATCH = "city-watch";
const STANDINGS = Object.freeze({ "-1": "Hostile", 0: "Indifferent", 1: "Friendly" });
const openFactionSheets = new Set();

function validFactionKey(key) {
  return typeof key === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(key);
}

export function resultant(scores) {
  if (!scores.length) return { label: "No PCs", average: null };
  const sum = scores.reduce((total, score) => total + score, 0);
  return { label: STANDINGS[Math.sign(sum)], average: sum / scores.length };
}

function townBackground(actor) {
  return actor.items.find(item => item.type === "background" && item.getFlag(MODULE, "campaignBackground"))
    ?.getFlag(MODULE, "campaignBackground");
}

const trackedBy = actor => actor.getFlag(MODULE, "factions") ?? {};
const membersOf = party => [...new Map(party.system.playerCharacters.map(actor => [actor.id, actor])).values()];
const isActiveGM = () => game.user.isGM && (!game.users?.activeGM || game.users.activeGM.id === game.user.id);
const tabOf = sheet => sheet.actor.type === "group" ? PARTY_TAB : RENOWN_TAB;

export function factionRows(actor, worldActors = []) {
  const isParty = actor.type === "group";
  const pcs = isParty ? membersOf(actor) : [actor];
  const parties = isParty ? [actor] : Array.from(worldActors)
    .filter(party => party.type === "group" && membersOf(party).some(member => member.id === actor.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  const active = new Map([[CITY_WATCH, "City Watch"]]);
  const backgrounds = new Map(pcs.map(pc => [pc.id, townBackground(pc)]));
  for (const origin of backgrounds.values()) {
    const affiliation = origin?.affiliation;
    if (validFactionKey(affiliation?.key) && affiliation.name) active.set(affiliation.key, affiliation.name);
  }
  for (const owner of [...parties, ...pcs]) {
    for (const [key, faction] of Object.entries(trackedBy(owner))) {
      if (validFactionKey(key) && faction?.name) active.set(key, faction.name);
    }
  }
  return [...active.entries()].map(([key, name]) => {
    const members = pcs.map(actor => {
      const inherited = backgrounds.get(actor.id)?.standings?.[key];
      const personal = trackedBy(actor)[key];
      const legacy = parties.map(party => trackedBy(party)[key]?.standings?.[actor.id])
        .find(score => [-1, 0, 1].includes(score));
      const enrolled = personal?.enrolled || parties.some(party => trackedBy(party)[key]?.name);
      const individual = personal?.standing ?? legacy ?? personal?.previousStanding ?? (enrolled ? 0 : inherited) ?? 0;
      const score = [-1, 0, 1].includes(individual) ? individual : 0;
      return { actor: actor.id, name: actor.name, score, label: STANDINGS[score] };
    });
    const collective = resultant(members.map(member => member.score));
    return { key, name, members, label: collective.label,
      average: collective.average?.toFixed(2), count: members.length };
  });
}

async function syncPartyFactions(party) {
  const edits = [];
  const roster = Object.entries(trackedBy(party)).filter(([key, row]) => validFactionKey(key) && row?.name);
  for (const pc of membersOf(party)) {
    if (!pc.isOwner) continue;
    const update = { _id: pc.id };
    for (const [key, row] of roster) {
      const current = trackedBy(pc)[key];
      const field = `flags.${MODULE}.factions.${key}`;
      if (!current?.name) update[`${field}.name`] = row.name;
      if (!current?.enrolled) update[`${field}.enrolled`] = true;
      const legacy = row.standings?.[pc.id];
      if (current?.previousStanding === undefined && [-1, 0, 1].includes(legacy)) {
        update[`${field}.previousStanding`] = legacy;
      }
    }
    if (Object.keys(update).length > 1) edits.push(update);
  }
  if (edits.length) await Actor.updateDocuments(edits);
}

export async function addPartyFaction(party, item) {
  if (party.type !== "group" || !party.isOwner || !game.user.isGM) return false;
  const key = item?.getFlag(MODULE, "factionKey");
  if (item?.documentName !== "Item" || !validFactionKey(key)) return false;
  if (!trackedBy(party)[key]?.name) await party.update({ [`flags.${MODULE}.factions.${key}.name`]: item.name });
  await syncPartyFactions(party);
  return true;
}

function runFactionUpdate(operation) {
  return operation.catch(error => {
    console.error("Greyhawk faction tracker", error);
    ui.notifications.error("Could not save the faction change.");
  });
}

const boundPartySheets = new WeakSet();

function bindPartyDrop(sheet, html) {
  if (boundPartySheets.has(html)) return;
  boundPartySheets.add(html);
  html.addEventListener("dragover", event => {
    if (event.dataTransfer?.types.includes("text/plain")) event.preventDefault();
  }, { capture: true });
  html.addEventListener("drop", event => {
    let data;
    try {
      data = JSON.parse(event.dataTransfer.getData("text/plain"));
    } catch {
      return;
    }
    if (data?.type !== "Item" || typeof data.uuid !== "string") return;
    const worldId = /^Item\.(\w+)$/.exec(data.uuid)?.[1];
    const flag = worldId ? game.items?.get(worldId)?.getFlag(MODULE, "factionKey") : null;
    const isCard = validFactionKey(flag) || data.uuid.startsWith(`Compendium.${MODULE}.factions.`);
    if (!isCard) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    return runFactionUpdate((async () => {
      if (await addPartyFaction(sheet.actor, await fromUuid(data.uuid))) sheet.changeTab(PARTY_TAB, "primary");
    })());
  }, { capture: true });
}

function bindFactionTab(sheet, html) {
  const pane = html.querySelector(`[data-tab="${tabOf(sheet)}"][data-group="primary"]`);
  if (pane) openFactionSheets.add(sheet);
  if (!game.user.isGM || !sheet.actor.isOwner) return;
  if (sheet.actor.type === "group") bindPartyDrop(sheet, html);
  if (!pane || pane.dataset.greyhawkBound) return;
  pane.dataset.greyhawkBound = "true";

  pane.addEventListener("change", event => {
    const input = event.target;
    const { faction, actor } = input.dataset;
    if (!validFactionKey(faction) || !Object.hasOwn(STANDINGS, input.value)) return;
    const sheetActor = sheet.actor;
    const character = (sheetActor.type === "group" ? membersOf(sheetActor) : [sheetActor]).find(pc => pc.id === actor);
    const row = factionRows(sheetActor, game.actors).find(entry => entry.key === faction);
    if (!row || !character?.isOwner) return;
    const field = `flags.${MODULE}.factions.${faction}`;
    runFactionUpdate(character.update({ [`${field}.name`]: row.name, [`${field}.standing`]: Number(input.value) }));
  });
  pane.querySelector("[data-greyhawk-create]")?.addEventListener("click", () => {
    const input = pane.querySelector("[data-greyhawk-name]");
    const name = input.value.trim();
    if (!name) return input.reportValidity();
    runFactionUpdate(Item.create({
      name, type: "loot", img: "icons/svg/shield.svg",
      system: { description: { value: "<p>Drop this card on a Party sheet to register the faction.</p>" } },
      flags: { [MODULE]: { factionKey: `faction-${foundry.utils.randomID(16).toLowerCase()}` } }
    }, { renderSheet: false }).then(item => addPartyFaction(sheet.actor, item)));
  });
}

export function checkBackgrounds(items) {
  const origins = items.filter(item => item.type === "background");
  if (origins.length > 1) return "Choose exactly one Greyhawk campaign background.";
  if (origins.length && !origins[0].flags?.[MODULE]?.campaignBackground?.key) {
    return "Choose a background from the Greyhawk Campaign Backgrounds compendium.";
  }
  return null;
}

function rejectInvalidBackgrounds(items) {
  const reason = checkBackgrounds(items);
  if (!reason) return;
  ui.notifications.warn(reason);
  return false;
}

async function organizeUnfiledJournals() {
  const response = await fetch(new URL("./journal-folders.json", import.meta.url), { cache: "no-cache" });
  if (!response.ok) throw new Error(`Journal folders returned HTTP ${response.status}`);
  const { folders, placement } = await response.json();
  const unfiled = placement.filter(([id]) => {
    const journal = game.journal.get(id);
    return journal && !journal.folder;
  });
  if (!unfiled.length) return;

  const folderIds = new Map();
  for (const template of folders) {
    const parent = folderIds.get(template.folder) ?? null;
    let target = game.folders.get(template._id) ?? game.folders.find(folder =>
      folder.type === "JournalEntry" && folder.name === template.name && (folder.folder?.id ?? null) === parent);
    if (!target) target = await Folder.create({ ...template, folder: parent }, { keepId: true });
    folderIds.set(template._id, target.id);
  }
  await JournalEntry.updateDocuments(unfiled.map(([_id, folder]) => ({ _id, folder: folderIds.get(folder) })));
}

if (typeof Hooks !== "undefined") {
  Hooks.once("ready", () => {
    if (!isActiveGM()) return;
    organizeUnfiledJournals().catch(error => console.error("Greyhawk journal filing", error));
    runFactionUpdate(Promise.all(Array.from(game.actors).filter(actor => actor.type === "group").map(syncPartyFactions)));
  });
  Hooks.once("setup", () => {
    const sheets = game.dnd5e?.applications?.actor;
    const Party = sheets?.GroupActorSheet;
    if (Party && !Party.TABS.some(tab => tab.tab === PARTY_TAB)) {
      Party.TABS = [...Party.TABS, { tab: PARTY_TAB, label: "Factions", icon: "fa-solid fa-flag" }];
      Party.PARTS = { ...Party.PARTS, [PARTY_TAB]: {
        container: { classes: ["tab-body"], id: "tabs" },
        template: `modules/${MODULE}/templates/factions.hbs`,
        templates: [FACTION_ROWS],
        scrollable: [""]
      } };
    }
    const Character = sheets?.CharacterActorSheet;
    if (Character) {
      const condition = actor => !actor.inCompendium;
      const renown = Character.PARTS.renown;
      const existingTab = Character.TABS.find(tab => tab.tab === RENOWN_TAB);
      Character.TABS = existingTab
        ? Character.TABS.map(tab => tab === existingTab ? { ...tab, condition } : tab)
        : [...Character.TABS, { tab: RENOWN_TAB, label: "Renown", icon: "fa-solid fa-wreath-laurel", condition }];
      Character.PARTS = { ...Character.PARTS, renown: {
        container: { classes: ["tab-body"], id: "tabs" },
        scrollable: [""],
        ...renown,
        template: `modules/${MODULE}/templates/renown.hbs`,
        templates: [...(renown?.templates ?? []), FACTION_ROWS]
      } };
    }
    for (const name of ["GroupActorSheet", "CharacterActorSheet"]) {
      Hooks.on(`render${name}`, bindFactionTab);
      Hooks.on(`close${name}`, sheet => openFactionSheets.delete(sheet));
    }
    Hooks.on("dnd5e.prepareSheetContext", (sheet, partId, context) => {
      if (!["group", "character"].includes(sheet.actor?.type) || partId !== tabOf(sheet)) return;
      context.factions = factionRows(sheet.actor, game.actors);
      context.factionEditor = game.user.isGM && sheet.actor.isOwner;
      context.factionParty = sheet.actor.type === "group";
      context.nativeRenown = Boolean(game.dnd5e.settings?.renownScore && sheet.actor.type === "character");
    });
    Hooks.on("updateActor", (actor, changes) => {
      const changedFactions = changes.flags?.[MODULE]?.factions || Object.keys(changes).some(key =>
        key.startsWith(`flags.${MODULE}.factions`));
      const changedMembers = actor.type === "group" && (Object.hasOwn(changes.system ?? {}, "members")
        || Object.keys(changes).some(key => key === "system.members" || key.startsWith("system.members.")));
      if (!changedFactions && !changedMembers) return;
      if (changedMembers && isActiveGM()) runFactionUpdate(syncPartyFactions(actor));
      for (const sheet of openFactionSheets) {
        const tab = tabOf(sheet);
        if (!sheet.rendered || sheet.tabGroups?.primary !== tab) continue;
        if (sheet.actor.id === actor.id || (sheet.actor.type === "group" && actor.type === "character"
            && membersOf(sheet.actor).some(pc => pc.id === actor.id)) || (sheet.actor.type === "character"
            && actor.type === "group" && (changedMembers || membersOf(actor).some(pc => pc.id === sheet.actor.id)))) {
          sheet.render({ parts: [tab] });
        }
      }
    });
  });

  Hooks.on("preCreateActor", (actor, data) => {
    if (actor.type === "character") return rejectInvalidBackgrounds(data.items ?? []);
  });
  Hooks.on("preCreateItem", (item, data) => {
    if (item.type !== "background" || item.parent?.type !== "character") return;
    return rejectInvalidBackgrounds([
      ...Array.from(item.parent.items, existing => existing.toObject()),
      { type: item.type, flags: data.flags ?? item.flags }
    ]);
  });
}
