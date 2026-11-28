const MODULE = "greyhawk-shadows";
const TAB = "greyhawkFactions";
const CITY_WATCH = "city-watch";
const STANDINGS = Object.freeze({ "-1": "Hostile", 0: "Indifferent", 1: "Friendly" });

function validFactionKey(key) {
  return typeof key === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(key);
}

export function resultant(scores) {
  if (!scores.length) return { label: "No PCs", average: null };
  const sum = scores.reduce((total, score) => total + score, 0);
  return { label: STANDINGS[Math.sign(sum)], average: sum / scores.length };
}

function townBackground(actor) {
  return actor.items.find(item => item.type === "background" && item.getFlag(MODULE, "campaignBackground"));
}

function partyRows(party) {
  const tracked = party.getFlag(MODULE, "factions") ?? {};
  const active = { [CITY_WATCH]: { name: "City Watch" }, ...tracked };
  const pcs = [...new Map(party.system.playerCharacters.map(actor => [actor.id, actor])).values()];
  return Object.entries(active).filter(([key]) => validFactionKey(key)).map(([key, faction]) => {
    const members = pcs.map(actor => {
      const inherited = townBackground(actor)?.getFlag(MODULE, "campaignBackground")?.standings?.[key];
      const individual = faction.standings?.[actor.id] ?? inherited ?? 0;
      const score = [-1, 0, 1].includes(individual) ? individual : 0;
      return { actor: actor.id, name: actor.name, score, label: STANDINGS[score] };
    });
    const collective = resultant(members.map(member => member.score));
    return { key, name: faction.name, members, label: collective.label,
      average: collective.average?.toFixed(2), count: members.length };
  });
}

async function addFaction(party, item) {
  const key = item?.getFlag(MODULE, "factionKey");
  if (item?.documentName !== "Item" || !validFactionKey(key)) {
    ui.notifications.warn("Drop a Greyhawk faction card.");
    return false;
  }
  if (party.getFlag(MODULE, "factions")?.[key]) return false;
  await party.update({ [`flags.${MODULE}.factions.${key}.name`]: item.name });
  return true;
}

function bindFactionTab(sheet, html) {
  if (!game.user.isGM || !sheet.actor.isOwner) return;
  const pane = html.querySelector(`[data-tab="${TAB}"][data-group="primary"]`);
  if (!pane || pane.dataset.greyhawkBound) return;
  pane.dataset.greyhawkBound = "true";
  const run = operation => operation.then(changed => changed && sheet.render({ parts: [TAB] }))
    .catch(error => {
      console.error("Greyhawk faction tracker", error);
      ui.notifications.error("Could not save the faction change.");
    });

  pane.addEventListener("change", event => {
    const input = event.target;
    const { faction, actor } = input.dataset;
    if (!validFactionKey(faction) || !sheet.actor.system.playerCharacters.some(pc => pc.id === actor)
        || !Object.hasOwn(STANDINGS, input.value)) return;
    const party = sheet.actor;
    const row = partyRows(party).find(entry => entry.key === faction);
    if (!row) return;
    const field = `flags.${MODULE}.factions.${faction}`;
    run(party.update({ [`${field}.name`]: row.name, [`${field}.standings.${actor}`]: Number(input.value) }));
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
      system: { description: { value: "<p>Faction card for the Greyhawk Party tracker.</p>" } },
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

if (typeof Hooks !== "undefined") {
  Hooks.once("setup", () => {
    const Sheet = game.dnd5e?.applications?.actor?.GroupActorSheet;
    if (!Sheet || Sheet.TABS.some(tab => tab.tab === TAB)) return;
    Sheet.TABS = [...Sheet.TABS, { tab: TAB, label: "Factions" }];
    Sheet.PARTS = { ...Sheet.PARTS, [TAB]: {
      container: { classes: ["tab-body"], id: "tabs" },
      template: `modules/${MODULE}/templates/factions.hbs`,
      scrollable: [""]
    } };
    Hooks.on("dnd5e.prepareSheetContext", (sheet, partId, context) => {
      if (partId !== TAB || sheet.actor?.type !== "group") return;
      context.factions = partyRows(sheet.actor);
      context.factionEditor = game.user.isGM && sheet.actor.isOwner;
    });
    Hooks.on("renderGroupActorSheet", bindFactionTab);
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
