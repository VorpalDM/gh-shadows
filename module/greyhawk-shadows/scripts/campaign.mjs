const MODULE = "greyhawk-shadows";
const TAB = "greyhawkFactions";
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
      const saved = trackedBy(actor)[key]?.standing;
      const legacy = parties.map(party => trackedBy(party)[key]?.standings?.[actor.id])
        .find(score => [-1, 0, 1].includes(score));
      const individual = saved ?? legacy ?? inherited ?? 0;
      const score = [-1, 0, 1].includes(individual) ? individual : 0;
      return { actor: actor.id, name: actor.name, score, label: STANDINGS[score] };
    });
    const collective = resultant(members.map(member => member.score));
    return { key, name, members, label: collective.label,
      average: collective.average?.toFixed(2), count: members.length };
  });
}

async function addFaction(actor, item) {
  const key = item?.getFlag(MODULE, "factionKey");
  if (item?.documentName !== "Item" || !validFactionKey(key)) {
    ui.notifications.warn("Drop a Greyhawk faction card.");
    return false;
  }
  if (trackedBy(actor)[key]) return false;
  await actor.update({ [`flags.${MODULE}.factions.${key}.name`]: item.name });
  return true;
}

function bindFactionTab(sheet, html) {
  const pane = html.querySelector(`[data-tab="${TAB}"][data-group="primary"]`);
  if (pane) openFactionSheets.add(sheet);
  if (!game.user.isGM || !sheet.actor.isOwner) return;
  if (!pane || pane.dataset.greyhawkBound) return;
  pane.dataset.greyhawkBound = "true";
  const run = operation => operation.catch(error => {
      console.error("Greyhawk faction tracker", error);
      ui.notifications.error("Could not save the faction change.");
    });

  pane.addEventListener("change", event => {
    const input = event.target;
    const { faction, actor } = input.dataset;
    if (!validFactionKey(faction) || !Object.hasOwn(STANDINGS, input.value)) return;
    const sheetActor = sheet.actor;
    const character = (sheetActor.type === "group" ? membersOf(sheetActor) : [sheetActor]).find(pc => pc.id === actor);
    const row = factionRows(sheetActor, game.actors).find(entry => entry.key === faction);
    if (!row || !character?.isOwner) return;
    const field = `flags.${MODULE}.factions.${faction}`;
    run(character.update({ [`${field}.name`]: row.name, [`${field}.standing`]: Number(input.value) }));
  });
  pane.addEventListener("dragover", event => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });
  pane.addEventListener("drop", event => {
    event.preventDefault();
    event.stopPropagation();
    let data;
    try {
      data = JSON.parse(event.dataTransfer.getData("text/plain"));
    } catch {
      return;
    }
    if (data?.type !== "Item" || typeof data.uuid !== "string") return;
    run(fromUuid(data.uuid).then(item => addFaction(sheet.actor, item)));
  });
  pane.querySelector("[data-greyhawk-create]")?.addEventListener("click", () => {
    const input = pane.querySelector("[data-greyhawk-name]");
    const name = input.value.trim();
    if (!name) return input.reportValidity();
    run(Item.create({
      name, type: "loot", img: "icons/svg/shield.svg",
      system: { description: { value: "<p>Drag this card into the Factions tab of a Party or PC sheet.</p>" } },
      flags: { [MODULE]: { factionKey: `faction-${foundry.utils.randomID(16).toLowerCase()}` } }
    }, { renderSheet: false }).then(item => addFaction(sheet.actor, item)));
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
    if (!game.user.isGM || (game.users.activeGM && game.users.activeGM.id !== game.user.id)) return;
    organizeUnfiledJournals().catch(error => console.error("Greyhawk journal filing", error));
  });
  Hooks.once("setup", () => {
    const sheets = game.dnd5e?.applications?.actor;
    for (const name of ["GroupActorSheet", "CharacterActorSheet"]) {
      const Sheet = sheets?.[name];
      if (!Sheet || Sheet.TABS.some(tab => tab.tab === TAB)) continue;
      Sheet.TABS = [...Sheet.TABS, { tab: TAB, label: "Factions", icon: "fa-solid fa-flag" }];
      Sheet.PARTS = { ...Sheet.PARTS, [TAB]: {
        container: { classes: ["tab-body"], id: "tabs" },
        template: `modules/${MODULE}/templates/factions.hbs`,
        scrollable: [""]
      } };
      Hooks.on(`render${name}`, bindFactionTab);
      Hooks.on(`close${name}`, sheet => openFactionSheets.delete(sheet));
    }
    Hooks.on("dnd5e.prepareSheetContext", (sheet, partId, context) => {
      if (partId !== TAB || !["group","character"].includes(sheet.actor?.type)) return;
      context.factions = factionRows(sheet.actor, game.actors);
      context.factionEditor = game.user.isGM && sheet.actor.isOwner;
      context.factionParty = sheet.actor.type === "group";
    });
    Hooks.on("updateActor", (actor, changes) => {
      const changedFactions = changes.flags?.[MODULE]?.factions || Object.keys(changes).some(key =>
        key.startsWith(`flags.${MODULE}.factions`));
      const changedMembers = actor.type === "group" && (Object.hasOwn(changes.system ?? {}, "members")
        || Object.keys(changes).some(key => key === "system.members" || key.startsWith("system.members.")));
      if (!changedFactions && !changedMembers) return;
      for (const sheet of openFactionSheets) {
        if (!sheet.rendered || sheet.tabGroups?.primary !== TAB) continue;
        if (sheet.actor.id === actor.id || (sheet.actor.type === "group" && actor.type === "character"
            && membersOf(sheet.actor).some(pc => pc.id === actor.id)) || (sheet.actor.type === "character"
            && actor.type === "group" && (changedMembers || membersOf(actor).some(pc => pc.id === sheet.actor.id)))) {
          sheet.render({ parts: [TAB] });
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
