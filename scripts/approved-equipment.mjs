import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toolGroups, toolSources } from "../source-data/tools-of-the-trade.mjs";

const selected = JSON.parse(readFileSync(new URL("../source-data/approved-tools.json", import.meta.url), "utf8"));
const groups = ["Field Gear", "Locks, Climbing & Concealment", "Disguises & Concealment"];
const access = {
  "master-s-picks": ["Pick a Lock", "tool", "thief", true],
  "improvised-pick-set": ["Pick a Basic Lock", "tool", "thief", false],
  "listening-cone": ["Listen at a Partition", "skill", "prc", true],
  "climbing-gloves-and-shoes": ["Climb a Textured Surface", "skill", "ath", true],
  "camouflage-wrap-and-dyes": ["Hide in Matching Cover", "skill", "ste", true],
  crowbar: ["Use Leverage", "ability", "str", true],
  "marked-deck-and-weighted-dice": ["Use Marked Deck", "tool", "card", true],
  "grapnel-and-anchor-line": ["Throw to a Difficult Anchor", "ability", "dex", null, 13],
  "water-skates": ["Cross Calm Water", "skill", "acr", null, 13],
  "key-impression-kit": ["Copy an Impression", "tool", "thief", null, 15]
};
const drinks = {
  "breath-draught": ["Water Breathing", 3600], "focus-tonic": ["Focus Tonic · Guidance", 60],
  "quickstep-draught": ["Quickstep", 60], "veil-draught": ["Veil Draught", 60],
  "featherfall-draught": ["Featherfall Draught", 12]
};
const saves = {
  "flash-capsule": ["con",12,"blinded"], "sleep-mist-capsule": ["con",12,"poisoned"],
  "dazzling-dust": ["con",12], "slick-flask": ["dex",11,"prone"], "drowse-arrow": ["con",12]
};
const conversion = {
  "ember-arrow": "Choose this ammunition for a normal bow attack to change its primary damage to Fire. Igniting a small exposed wick uses the special activity and expends one arrow without dealing weapon damage.",
  "holy-water": "Coat one mundane arrow with this dose. Choose Holy Water-Coated Arrow as the ammunition on a later bow attack to deal Radiant damage in place of the bow’s ordinary primary damage type. Use the standard Holy Water rules when splashing a creature.",
  "breath-draught": "Drink as a Bonus Action. You can breathe underwater for 1 hour. This grants neither a Swim Speed nor the ability to ignore currents.",
  "focus-tonic": "Drink as a Bonus Action. Gain Guidance on the next ability check you make within 1 minute, including a skill or tool check. Add 1d4 once. The bonus does not stack with Guidance or another dose.",
  blackjack: "A simple melee club that deals 1d4 Bludgeoning damage. It has the Light and Finesse properties and qualifies for Sneak Attack when its other requirements are met. A blow that would drop a creature leaves it at 1 HP and Unconscious. It always strikes to subdue.",
  "master-s-picks": "Use the equipped Pick a Lock activity to make a Dexterity check with Thieves’ Tools at Advantage. Use ordinary proficiency and the lock’s normal DC. These picks grant no special benefit for disarming traps."
};

export function approvedEquipment({ stableId, html }) {
  const folders = groups.map(name => ({ _id: stableId(`tool-folder/${name}`), name, type: "Item", sorting: "a" }));
  const wanted = new Set(selected);
  const tools = Object.values(toolGroups).flatMap((rows, group) => rows.filter(([name]) => wanted.has(name)).map(([name, price, kind, sources, use]) => {
    wanted.delete(name);
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    const weapon = key === "blackjack";
    const type = weapon ? "weapon" : key === "holy-water" || kind !== "equipment" || drinks[key] || key === "potion-of-healing"
      ? "consumable" : "equipment";
    const isAmmo = kind === "ammo";
    const action = (name, properties = {}) => {
      const _id = stableId(`tool/${key}/activity/${name}`);
      return [_id, { _id, name, type: "utility", activation: { type: "action", value: 1 }, ...properties }];
    };
    const spend = { targets: [{ type: "itemUses", target: "", value: "1" }] };
    const activations = [];
    const effects = [];
    const effect = (name, seconds, statuses = [], changes = []) => {
      const _id = stableId(`tool/${key}/effect/${name}`);
      effects.push({ _id, name, type: "base", img: "icons/svg/aura.svg", transfer: false, disabled: false,
        duration: { value: seconds, units: "seconds", expiry: "turnStart" }, statuses, system: { changes } });
      return { _id };
    };
    const printed = conversion[key] ?? use;
    if (weapon) activations.push(action("Strike", { type: "attack", attack: { type: { value: "melee", classification: "weapon" } },
      damage: { includeBase: true, parts: [] } }));
    else if (key === "holy-water") activations.push(
      action("Coat One Mundane Arrow", { consumption: spend }),
      action("Throw Holy Water", { type: "save", consumption: spend, range: { units: "ft", value: "20" },
        save: { ability: ["dex"], dc: { calculation: "dex" } },
        damage: { onSave: "none", parts: [{ number: 2, denomination: 8, types: ["radiant"] }] } })
    );
    else if (key === "potion-of-healing") activations.push(action("Drink", {
      type: "heal", activation: { type: "bonus", value: 1 }, consumption: spend, range: { units: "self" },
      healing: { number: 2, denomination: 4, bonus: "2", types: ["healing"] }
    }));
    else if (drinks[key]) {
      const [title, seconds] = drinks[key];
      effect(title, seconds);
      activations.push(action("Drink", { activation: { type: "bonus", value: 1 },
        consumption: spend, range: { units: "self" } }));
    } else if (saves[key]) {
      const [ability, dc, status] = saves[key];
      activations.push(action("Resolve Saving Throw", { type: "save", ...(isAmmo ? {} : { consumption: spend }),
        save: { ability: [ability], dc: { calculation: "", formula: String(dc) } },
        ...(status && { effects: [effect(status === "blinded" ? "Blinded" : status === "prone" ? "Prone" : "Poisoned",
          status === "prone" ? null : 6, [status])] }) }));
    } else if (access[key]) activations.push(action(access[key][0]));
    else activations.push(action(isAmmo ? "Use Special Ammunition" : "Use Gear",
      type === "consumable" && !isAmmo ? { consumption: spend } : {}));
    for (const [, activity] of activations) activity.description = { chatFlavor: printed };
    const splash = activations.find(([, activity]) => activity.name === "Throw Holy Water");
    if (splash) splash[1].description.chatFlavor = "Apply the Radiant damage after a failed save when the target is a Fiend or Undead.";
    const damageType = { "ember-arrow": "fire", "blunt-arrow": "bludgeoning", "drowse-arrow": "none" }[key];
    const img = weapon ? "icons/svg/sword.svg" : isAmmo ? "icons/svg/target.svg" : "icons/svg/item-bag.svg";
    const source = sources.map(id => {
      const [title, url] = toolSources[id];
      return `<a href="${html(url)}">${html(title)}</a>`;
    }).join(", ");
    return {
      _id: stableId(`draft-tool/${key}`), name, type, img,
      folder: folders[drinks[key] || weapon || ["holy-water","potion-of-healing"].includes(key) ? 0 : group]._id,
      system: {
        identifier: key, quantity: 1, price: { value: key === "master-s-picks" ? 150 : price, denomination: "gp" },
        source: { rules: "2024", custom: "Greyhawk-Shadows" },
        description: { value: `<p>${html(printed)}</p><p>Inspiration ${source}.</p>` },
        activities: Object.fromEntries(activations),
        ...(type === "consumable" && { type: { value: isAmmo ? "ammo" : drinks[key] || key === "potion-of-healing" ? "potion" : "trinket",
          ...(isAmmo && { subtype: "arrow" }) }, uses: { max: "1", spent: 0, recovery: [], autoDestroy: !isAmmo } }),
        ...(type === "equipment" && { type: { value: "trinket" }, equipped: false }),
        ...(weapon && { type: { value: "simpleM", baseItem: "club" }, equipped: false, properties: ["fin","lgt"],
          damage: { base: { number: 1, denomination: 4, types: ["bludgeoning"] } } })
      },
      ...(effects.length && { effects }),
      ownership: { default: 2 },
      flags: { "greyhawk-shadows": { equipment: { key, ...(access[key] && { check: access[key] }), ...(damageType && { damageType }) } } }
    };
  }));
  assert.deepEqual([...wanted], []);
  const coated = { _id: stableId("tool/holy-water-coated-arrow"), name: "Holy Water-Coated Arrow", type: "consumable",
    folder: folders[0]._id, img: "icons/svg/target.svg", ownership: { default: 2 },
    system: { identifier: "holy-water-coated-arrow", type: { value: "ammo", subtype: "arrow" }, quantity: 1,
      uses: { autoDestroy: false }, description: { value: "<p>Produced by Holy Water. A bow hit converts its primary damage to Radiant.</p>" } },
    flags: { "greyhawk-shadows": { equipment: { key: "holy-water-coated-arrow", damageType: "radiant" } } } };
  return { tools: [...tools, coated], toolFolders: folders };
}
