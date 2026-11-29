import assert from "node:assert/strict";
import { people, portraitSheets, archetypeReferences } from "../source-data/artisans-people.mjs";
import { artisanBiographies } from "../source-data/people-biographies.mjs";
import { quarters018 } from "../source-data/quarter-expansion.mjs";
import { cityPeople018, contacts018 } from "../source-data/quarter-people.mjs";
import { boxedSetLinks } from "./city-journals.mjs";
import { readFileSync } from "node:fs";

const archetypes = JSON.parse(readFileSync(new URL("../source-data/srd52-archetypes.json", import.meta.url), "utf8"));
const MODULE = "greyhawk-shadows";
const rosterGroups = {
  named: "Quarter residents", related: "Associated figures", historical: "Historical figures", campaign: "Campaign cast",
  trade: "Guilds and households", watch: "City Watch and security", market: "Marketplace"
};

function actorType(record) {
  if (record[5] !== "role") return record[5];
  if (record[3] === "Low Marketplace") return "market";
  if (record[3] === "A3" || record[2] === "warrior-veteran" || record[2] === "guard") return "watch";
  return "trade";
}

/** A close modern Performer conversion uses the open-rules Spy weapon data. */
function performer() {
  const actor = structuredClone(archetypes.spy);
  const { system } = actor;
  for (const [ability, value] of Object.entries({ str:12, dex:16, con:12, int:13, wis:14, cha:16 })) {
    system.abilities[ability].value = value;
    system.abilities[ability].proficient = ["dex","cha"].includes(ability) ? 1 : 0;
  }
  for (const [skill, data] of Object.entries(system.skills)) {
    data.value = skill === "prf" ? 2 : ["acr","ath"].includes(skill) ? 1 : 0;
  }
  Object.assign(system.attributes.hp, { value: 27, max: 27, formula: "5d8 + 5" });
  Object.assign(system.attributes.ac, { calc: "flat", flat: 13 });
  system.attributes.movement.climb = 0;
  system.details.cr = 0.5;
  actor.items = actor.items.filter(item => item.name === "Shortsword");
  return actor;
}

export function artisanActors(stableId, html) {
  const id = key => stableId(`actor-folder/artisans/${key}`);
  const parent = id("roster");
  const folders = [
    { _id: parent, name: "Artisans’ District", type: "Actor", color: "#967048", sorting: "a" },
    ...Object.entries(rosterGroups).map(([key, name]) =>
      ({ _id: id(key), name, type: "Actor", folder: parent, sorting: "a" }))
  ];
  const ids = new Set(people.map(([key]) => key));
  assert.equal(ids.size, people.length);
  assert.deepEqual([...portraitSheets.flat()].sort(), [...ids].sort());
  const actors = people.map(record => {
    const [key,name,source,site,reference,classification,origin,roleplay,skill] = record;
    const [publicBio, gmBio] = artisanBiographies[key];
    const base = source === "performer" ? performer() : structuredClone(archetypes[source]);
    const [profile, page] = archetypeReferences[source];
    const img = `modules/${MODULE}/assets/people/${key}-portrait.webp`;
    const token = `modules/${MODULE}/assets/people/${key}-token.webp`;
    base.system.identifier = key;
    if (skill && base.system.skills[skill]) base.system.skills[skill].value = 1;
    if (key === "watch-junior-sergeant") {
      Object.assign(base.system.attributes.hp, { value: 22, max: 22, formula: "4d8 + 4" });
      base.system.details.cr = 0.5;
      base.system.skills.ins.value = 1;
    }
    const edition = classification === "campaign" ? "Original campaign character." :
      classification === "role" ? "Reusable actor for an unnamed role." : "Named figure in the boxed set.";
    const note = source === "performer" ? "<p><strong>Reaction</strong> When hit, the performer can use their reaction to halve the attack’s damage. Apply this in the tracker when needed.</p>" : "";
    base.system.details.biography = {
      value: `<section class="secret" id="${stableId(`actor/${key}/gm-biography`)}"><p><strong>GM · Attitude, affiliations and secrets</strong> ${html(gmBio)}</p><p><strong>${html(site)}</strong> ${html(origin)}</p><p><strong>At the table</strong> ${html(roleplay)}</p>${note}<p><strong>Conversion</strong> ${html(edition)} ${html(profile)}, 5.5e Monster Manual printed p. ${html(page)}. City of Greyhawk PDF ${html(reference)}.</p></section>`,
      public: `<p>${html(publicBio)}</p>`
    };
    return {
      ...base, _id: stableId(`actor/artisans/${key}`), name, type: "npc", img, folder: id(actorType(record)),
      ownership: { default: 0 }, prototypeToken: {
        name, texture: { src: token }, width: 1, height: 1, actorLink: false, disposition: 0
      },
      flags: { [MODULE]: { sourceKey: `actor/artisans/${key}`, archetype: profile, key, classification, site, pdf: reference } }
    };
  });
  return { folders, actors };
}

export function expandedActors(stableId, html) {
  const id = key => stableId(`actor-folder/city/${key}`);
  const folders = [
    ...quarters018.map(({id: key, name}) => ({ _id: id(key), name, type: "Actor", sorting: "a" })),
    { _id: id("contacts"), name: "Contacts", type: "Actor", sorting: "a" }
  ];
  const actors = [...cityPeople018, ...contacts018.map(([name, profile, publicBio, gm]) =>
    [name, "contacts", profile, 0, publicBio, gm])].map(([name, quarter, profile, page, publicBio, gm]) => {
    const key = name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const base = structuredClone(archetypes[profile]);
    base.system.identifier = key;
    base.system.details.biography = {
      public: `<p>${html(publicBio)}</p>`,
      value: `<section class="secret" id="${stableId(`actor/city/${key}/secret`)}"><p><strong>GM · Attitude, affiliations and secrets</strong> ${html(gm)}</p>${boxedSetLinks([page])}</section>`
    };
    const img = "icons/svg/mystery-man.svg";
    return { ...base, _id: stableId(`actor/city/${key}`), name, type: "npc", img, folder: id(quarter),
      ownership: { default: 0 }, prototypeToken: { name, texture: { src: img }, actorLink: false, width: 1, height: 1 },
      flags: { [MODULE]: { sourceKey: `actor/city/${key}`, quarter, pdf: page || null } } };
  });
  return { actors, folders };
}
