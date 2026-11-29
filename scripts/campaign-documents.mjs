import assert from "node:assert/strict";
import { district, encounters } from "../source-data/artisans.mjs";
import { heist } from "../source-data/gentlemans-misfortune.mjs";
import { districtLights, districtOrigins } from "../source-data/artisans-scenes.mjs";
import { estateTransitions, valeFloors } from "../source-data/vale-floors.mjs";
import { abilities, skills, feats, gear, factions, backgrounds } from "../source-data/campaign-backgrounds.mjs";
import { artisanActors } from "./artisans-actors.mjs";
import { districtDescriptions, districtSourcePages, valeDescriptions } from "../source-data/city-descriptions.mjs";
import { boxedSetLinks, cityReferenceJournals, shareableText } from "./city-journals.mjs";

const MODULE = "greyhawk-shadows";
const ASSET = `modules/${MODULE}/assets`;
const WATCH = "city-watch";
const label = { "-1": "Hostile", 0: "Indifferent", 1: "Friendly" };
const districtKey = "journal/artisans-district";
const heistKey = "journal/gentlemans-misfortune";
const mapKey = "journal/vale-scouting-map";
const rosterKey = "journal/artisans-people";
const equipment = id => `Compendium.dnd5e.equipment24.Item.${id}`;

function equipmentList(stableId, key, kit) {
  const remainder = 500 - kit.reduce((cost, item) => cost + gear[item][2], 0);
  assert(remainder >= 0, `${key} exceeds 50 gp`);
  const root = stableId(`background/${key}/equip`);
  const contents = kit.map(item => ["linked", equipment(gear[item][1]), 1]);
  if (Math.floor(remainder / 10)) contents.push(["currency", "gp", Math.floor(remainder / 10)]);
  if (remainder % 10) contents.push(["currency", "sp", remainder % 10]);
  return [{ type: "AND", _id: root, group: "", sort: 100000, requiresProficiency: false }, ...contents.map(
    ([type, entry, count], i) => ({ type, key: entry, count, _id: stableId(`background/${key}/equip/${i}`),
      group: root, sort: (i + 2) * 100000, requiresProficiency: false })
  )];
}

function backgroundsPack(stableId, html) {
  return backgrounds.map(record => {
    const { key, name } = record;
    assert(new Set(record.abilities).size === 3 && record.abilities.every(ability => abilities[ability]), name);
    assert(new Set(record.skills).size === 2 && record.skills.every(skill => skills[skill]), name);
    assert(gear[record.tool][3] && feats[record.feat], name);
    assert(Object.entries(record.standings).every(([faction, score]) => factions[faction] && [-1, 0, 1].includes(score)));
    const affiliation = record.affiliation ? { key: record.affiliation, name: factions[record.affiliation][0] } : null;
    const [feat, featId] = feats[record.feat];
    const featUuid = `Compendium.dnd5e.feats24.Item.${featId}`;
    const increases = record.abilities.map(ability => abilities[ability]).join(", ");
    const skillNames = record.skills.map(skill => skills[skill]).join(" and ");
    const startingEquipment = equipmentList(stableId, key, record.kit);
    const cash = startingEquipment.filter(entry => entry.type === "currency").map(entry => `${entry.count} ${entry.key}`);
    const kit = record.kit.map(item => `@UUID[${equipment(gear[item][1])}]{${gear[item][0]}}`);
    const origin = (title, description) => `<p><strong>${html(title)}</strong> ${html(description)}</p>`;
    const standings = Object.entries(record.standings).map(([faction, score]) => `${factions[faction][0]} ${label[score]}`);
    const advance = (type, suffix, title, configuration, value = {}) =>
      ({ type, _id: stableId(`background/${key}/${suffix}`), title, configuration, value, level: 0 });
    const prose = [
      `<p>${html(record.origin)}</p>`,
      origin("Ability scores", `${increases}. Add +2 to one and +1 to another, or +1 to all three. Maximum 20.`),
      origin("Skill proficiencies", skillNames), origin("Tool proficiency", gear[record.tool][0]),
      `<p><strong>Origin feat</strong> @UUID[${featUuid}]{${feat}}</p>`,
      `<p><strong>Starting equipment</strong> Choose ${[...kit, ...cash].join(", ")}, or 50 gp.</p>`,
      origin("Professional contact", record.contact), origin("Personal tie", record.tie), origin("At the table", record.play),
      origin("Initial standings", `${standings.join(", ")}. Other tracked factions start Indifferent. Contacts and attitudes grant narrative access through play.`)
    ];
    return {
      _id: stableId(`background/${key}`), name, type: "background", img: `${ASSET}/cards/backgrounds/${key}.webp`,
      system: {
        description: { value: prose.join("") }, identifier: key, source: { rules: "2024", custom: "Greyhawk-Shadows" },
        wealth: "50", startingEquipment,
        advancement: [
          advance("AbilityScoreImprovement", "abilities", "Background Ability Score Improvement", {
            cap: 2, points: 3, fixed: Object.fromEntries(Object.keys(abilities).map(ability => [ability, 0])),
            locked: Object.keys(abilities).filter(ability => !record.abilities.includes(ability))
          }),
          advance("ItemGrant", "feat", "Background Origin Feat", {
            items: [{ optional: false, uuid: featUuid }], optional: false, spell: null
          }),
          advance("Trait", "proficiencies", "Background Proficiencies", {
            mode: "default", allowReplacements: false,
            grants: [gear[record.tool][3], ...record.skills.map(skill => `skills:${skill}`)], choices: []
          }, { chosen: [] }),
          advance("Trait", "languages", "Standard Character Languages", {
            mode: "default", allowReplacements: false, grants: ["languages:standard:common"],
            choices: [{ count: 2, pool: ["languages:standard:*"] }]
          }, { chosen: [] })
        ]
      },
      ownership: { default: 2 },
      flags: { [MODULE]: { campaignBackground: { key, standings: record.standings, ...(affiliation && { affiliation }) } } }
    };
  });
}

function encountersPack(stableId, html) {
  return Object.entries(encounters).map(([time, rows]) => ({
    _id: stableId(`table/artisans/${time}`), name: `Artisans’ District · ${time === "day" ? "Day" : "Night"} Encounters`,
    formula: `1d${rows.length}`, replacement: true, displayRoll: true, img: "icons/svg/d20.svg",
    description: `<p>Artisans’ District street incidents in the ${time === "day" ? "daytime" : "evening or night"}. Draw during exploration when the district’s activity can offer a lead, social encounter, or decision.</p>`,
    results: rows.map(([name, description], index) => ({
      _id: stableId(`table/artisans/${time}/${index + 1}`), type: "text", name, description: `<p>${html(description)}</p>`,
      range: [index + 1, index + 1], weight: 1, drawn: false, img: "icons/svg/d20.svg"
    })),
    ownership: { default: 0 }
  }));
}

function campaignScene(stableId, id, name, [width, height], [gridSize, gridFeet], levels, globalLight = false) {
  const _id = stableId(`scene/${id}`);
  return {
    _id, name, width, height, padding: 0, active: false, navigation: false, tokenVision: true,
    environment: { darknessLevel: 0.62, globalLight: { enabled: globalLight } },
    grid: { type: 1, size: gridSize, distance: gridFeet, units: "ft", alpha: 0.12 },
    levels: levels.map(([key, label, bottom, top, path], index) => ({
      _id: stableId(`scene/${id}/level/${key}`), name: label, sort: index * 100000,
      elevation: { bottom, top }, background: { src: `${ASSET}/${path}` }
    })),
    initialLevel: stableId(`scene/${id}/level/streets`),
    notes: [], lights: [], walls: [], regions: [],
    flags: { [MODULE]: { sourceKey: id, sceneRevision: 3 } }
  };
}

function mapPosition(at, units, scene) {
  return at.map((value, axis) => Math.round(value * (axis === 0 ? scene.width : scene.height) / units[axis]));
}

function note(stableId, key, level, [x, y], text, entry, page) {
  return {
    _id: stableId(`note/${key}`), x, y, text, levels: [level._id], elevation: level.elevation.bottom,
    iconSize: 40, author: null, global: Boolean(entry), texture: { src: entry ? "icons/svg/book.svg" : "icons/svg/ladder.svg" },
    ...(entry && { entryId: stableId(entry), pageId: stableId(`${entry}/${page}`) })
  };
}

function light(stableId, key, level, [x,y], preset, city) {
  const gas = preset.startsWith("gas");
  const torch = preset === "torch";
  const range = city ? 1.9 : 1;
  const [bright, dim] = (gas ? [16,35] : torch ? [20,40] : [12,27]).map(value => Math.round(value * range));
  return {
    _id: stableId(`light/${key}`), x, y, levels: [level._id], elevation: level.elevation.bottom + 1,
    config: { color: gas ? "#87c0ff" : "#f6ae61", alpha: 0.22, bright, dim, attenuation: 0.65,
      ...(city && { darkness: { min: 0.48, max: 1 } }),
      ...((!gas || preset === "gas-flicker") && {
        animation: { type: torch ? "torch" : "flame", speed: gas ? 1 : 2, intensity: gas ? 1 : 2 }
      })
    }
  };
}

function campaignMaps(stableId) {
  const city = campaignScene(stableId, "artisans", "Artisans’ District", [district.width, district.height], [59, 30], [
    ["streets", "City Streets", 0, 20, "artisans/streets-night.webp"],
    ["rooftops", "Rooftops", 20, 50, "artisans/rooftops-night.webp"]
  ], true);
  const street = city.levels[0];
  const districtPoint = at => mapPosition(at, [1322,1190], city);
  city.flags[MODULE].cityBounds = district.bounds;
  city.lights = Object.entries(districtLights).flatMap(([key, lights], index) =>
    lights.map(([x,y,preset], i) => light(stableId, `artisans/${key}/${i}`, city.levels[index],
      districtPoint([x,y]), preset, true)));
  for (const [key, name, at] of [
    ["guildhall-stairs", "Guildhall visitor stair", [524, 455]],
    ["carpenters-stairs", "Carpenters’ joining gallery stair", [808, 741]]
  ]) {
    const [x,y] = districtPoint(at);
    city.regions.push({
      _id: stableId(`region/artisans/${key}`), name, levels: city.levels.map(level => level._id), color: "#89bcdd",
      shapes: [{ type: "rectangle", x: x - 45, y: y - 45, width: 90, height: 90 }],
      behaviors: [{ _id: stableId(`region-behavior/artisans/${key}`), type: "changeLevel", name, system: { movementActions: [] } }]
    });
    for (const level of city.levels) city.notes.push(note(stableId, `artisans/${key}/${level._id}`, level, [x,y], `${name} · move here to change level`));
  }
  const cityWorld = { ...city, journal: stableId(districtKey), notes: [...city.notes,
    ...district.sites.map(([key, name]) => note(stableId, `artisans/${key}`, street, districtPoint(districtOrigins[key]), name, districtKey, key))
  ] };

  const levelSpecs = [
    ["basement", "Basement", -15, 0, "vale/basement-revised-night.webp"],
    ["streets", "First Floor", 0, 20, "vale/estate-revised-night.webp"],
    ["second", "Second Floor", 20, 40, "vale/upper-revised-night.webp"]
  ];
  const estate = campaignScene(stableId, "vale-estate", "Vale House · A Gentleman’s Misfortune", [3000, 2000], [100, 5], levelSpecs);
  estate.flags[MODULE].sceneRevision = 5;
  const levels = new Map(levelSpecs.map(([key], index) => [key, estate.levels[index]]));
  const estatePoint = at => mapPosition(at, [1536, 1024], estate);
  const gridPoint = ([column, row]) => [column * estate.grid.size, row * estate.grid.size];
  const notes = [];
  for (const [levelName, level] of levels) {
    const { lights, walls, notes: keys } = valeFloors[levelName];
    const prefix = levelName === "streets" ? "vale" : `vale/${levelName}`;
    estate.walls.push(...walls.flatMap(([key, points, door]) => points.slice(1).map((end, index) => ({
      _id: stableId(`wall/${prefix}/${key}/${index}`), levels: [level._id],
      c: [...gridPoint(points[index]), ...gridPoint(end)], light: 20, move: 20, sight: 20, sound: 20,
      ...(door && { door: door === "secret" ? 2 : 1, ds: door === "open" ? 1 : door === "locked" ? 2 : 0 })
    }))));
    estate.lights.push(...lights.map(([x,y,preset], index) =>
      light(stableId, `${prefix}/${index}`, level, estatePoint([x,y]), preset, false)));
    for (const [key, at] of keys) {
      const [, title] = heist.rooms.find(([room]) => key === room);
      notes.push(note(stableId, `vale/${key}`, level, estatePoint(at), title, heistKey, key));
    }
  }
  for (const {key,name,square,levels: floorKeys} of estateTransitions) {
    const [x,y] = gridPoint(square);
    const size = estate.grid.size;
    const floors = floorKeys.map(key => levels.get(key));
    estate.regions.push({
      _id: stableId(`region/vale/${key}`), name, levels: floors.map(level => level._id), color: "#deb485",
      shapes: [{ type: "rectangle", x, y, width: size, height: size }],
      behaviors: [{ _id: stableId(`region-behavior/vale/${key}`), name, type: "changeLevel", system: { movementActions: [] } }]
    });
    for (const floor of floors) estate.notes.push(note(stableId, `vale/${key}/${floor._id}`, floor,
      [x + size / 2, y + size / 2], `${name} · move here to change level`));
  }
  const estateWorld = { ...estate, journal: stableId(heistKey), notes: [...notes, ...estate.notes] };
  return { packed: [city, estate], imported: [cityWorld, estateWorld] };
}

export function campaignDocuments({ stableId, html, page, journal }) {
  const builder = { stableId, html, page, journal };
  const tables = encountersPack(stableId, html);
  const { folders: actorFolders, actors } = artisanActors(stableId, html);
  const section = rows => rows.map(([title, description]) => `<h2>${html(title)}</h2><p>${html(description)}</p>`).join("");
  const journalPackReference = (key, title, world) =>
    `@UUID[${world ? "JournalEntry" : `Compendium.${MODULE}.journals.JournalEntry`}.${stableId(key)}]{${title}}`;
  const tableReferences = world => tables.map(table =>
    `<li>@UUID[${world ? "RollTable" : `Compendium.${MODULE}.encounters.RollTable`}.${table._id}]{${table.name}}</li>`).join("");
  const shareablePage = (...args) => ({ ...page(...args), ownership: { default: -1 } });
  const districtHandout = key => `handout/district/${key}`;
  const roomHandout = key => `handout/vale/${key}`;
  const playerJournals = [
    ...district.sites.map(([key, title]) => shareableText(builder, districtHandout(key), title, districtDescriptions[key])),
    ...heist.rooms.map(([key, title]) => shareableText(builder, roomHandout(key),
      title.replace("Concealed servants’ gallery", "Service passage"), valeDescriptions[key]))
  ];
  const playerLink = (key, world) => `<p>${journalPackReference(key, "Open player handout", world)}</p>`;
  const makeJournals = world => [
    journal(districtKey, "Artisans’ District · GM Gazetteer", [
      page(districtKey, "overview", "The quarter at work", section(district.overview) + `<ul>${tableReferences(world)}</ul><p>${journalPackReference(rosterKey, "Artisans’ District NPC directory", world)}</p>`),
      ...district.sites.map(([key, title, , description, play], index) =>
        page(districtKey, key, title, `<p>${html(districtDescriptions[key])}</p>${playerLink(districtHandout(key), world)}<h3>GM notes</h3><p>${html(description)}</p><p>${html(play)}</p>${boxedSetLinks(districtSourcePages[key] ?? [])}`, (index + 1) * 100000))
    ]),
    journal(heistKey, heist.title, [
      page(heistKey, "overview", "The offer", `<p>${html(heist.overview)}</p><h2>Read or paraphrase</h2><p>${html(heist.briefing)}</p><p>${journalPackReference(mapKey, "Vale House player scouting map", world)}</p><h2>What is happening</h2><p>${html(heist.background)}</p><p>${journalPackReference(districtKey, "Artisans’ District GM Gazetteer", world)}</p>`),
      ...[
        ["setup", "GM preparation", heist.prep], ["cast", "People and motives", heist.cast],
        ["legwork", "Legwork", heist.legwork], ["plans", "Entrances and cover", heist.plans],
        ["clock", "Patrols and alert", heist.clock], ["procedure", "Running the heist", heist.rules],
        ["evidence", "Evidence and alternatives", heist.evidence], ["outcomes", "Exit and debrief", heist.outcomes]
      ].map(([key, title, rows], index) => page(heistKey, key, title, section(rows), (index + 1) * 100000)),
      ...heist.rooms.map(([key, title, body], index) =>
        page(heistKey, key, title, `<p>${html(valeDescriptions[key])}</p>${playerLink(roomHandout(key), world)}<h3>GM notes</h3><p>${html(body)}</p>`, (index + 10) * 100000))
    ]),
    journal("journal/vale-ledger-handout", "Vale House · Ledger excerpt", [
      shareablePage("journal/vale-ledger-handout", "text", "Copy for the players", `<p>${html(heist.handout)}</p>`)
    ]),
    journal(mapKey, "Vale House · Player scouting map", [
      { _id: stableId(`${mapKey}/drawing`), name: "Vale House survey", type: "image",
        src: `${ASSET}/vale/scouting-map.webp`, image: { caption: "The estate as a careful scout knows it." },
        title: { show: false, level: 1 }, ownership: { default: -1 } },
      shareablePage(mapKey, "notes", "From the surveyor", "<p>The main gate is south, with deliveries arriving from the west. The west service stair has basement and upper flights. The east main stair rises to the second floor. Dotted lines mark features reported secondhand. North stays at the top.</p>", 100000)
    ]),
    journal(rosterKey, "Artisans’ District · NPC directory", [
      page(rosterKey, "people", "Residents, associated figures and district roles",
        `<p>Named people, a historical figure, and reusable unnamed roles are separated in the Actors directory. The historical record and the current campaign cast have separate folders.</p><ul>${actors.map(actor => {
          const { site, archetype, classification } = actor.flags[MODULE];
          const uuid = world ? `Actor.${actor._id}` : `Compendium.${MODULE}.actors.Actor.${actor._id}`;
          return `<li>@UUID[${uuid}]{${actor.name}} · ${html(site)} · ${html(archetype)} (${html(classification)})</li>`;
        }).join("")}</ul>`)
    ]),
    ...cityReferenceJournals(builder),
    ...playerJournals
  ];
  const maps = campaignMaps(stableId);
  const cards = Object.entries(factions).map(([key, [name, prose]]) => ({
    _id: stableId(`faction/${key}`), name, type: "loot", img: `${ASSET}/cards/factions/${key}.webp`,
    system: { description: { value: `<p>${html(prose)}</p><p>Drop this card onto a Party sheet to track it on the party’s Factions tab and the members’ Renown tabs.</p>` }, identifier: key },
    flags: { [MODULE]: { factionKey: key } }, ownership: { default: 0 }
  }));
  return {
    adventures: [{
      _id: stableId("adventure/gentlemans-misfortune"), name: heist.title,
      caption: "Opening heist · Level 1", img: maps.packed[1].levels[1].background.src,
      description: `<p>${html(heist.overview)}</p><p>Import the district, three-level estate, Artisans’ District actors, GM journals, two handouts and two encounter tables.</p>`,
      scenes: maps.imported, journal: makeJournals(true), tables, actors, folders: actorFolders
    }],
    scenes: maps.packed, journals: makeJournals(false), actors, actorFolders, encounters: tables, backgrounds: backgroundsPack(stableId, html),
    factions: cards.map(card => card.flags[MODULE].factionKey === WATCH ? { ...card, sort: -100000 } : card)
  };
}
