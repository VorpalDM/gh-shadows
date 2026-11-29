import assert from "node:assert/strict";
import { toolGroups, toolSources } from "../source-data/tools-of-the-trade.mjs";

export function toolDrafts({ stableId, html }) {
  const names = new Set();
  return Object.entries(toolGroups).flatMap(([group, rows]) => rows.map(([name, price, kind, sources, use]) => {
    const key = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
    assert(!names.has(key) && sources.every(source => toolSources[source]), name);
    names.add(key);
    const source = sources.map(id => {
      const [title, link] = toolSources[id];
      return `<a href="${html(link)}">${html(title)}</a>`;
    }).join(", ");
    const itemType = kind === "equipment" ? "equipment" : "consumable";
    const type = kind === "ammo" ? "ammo" : itemType === "consumable" && /(?:Draught|Tonic)$/.test(name) ? "potion" : "trinket";
    return {
      _id: stableId(`draft-tool/${key}`), name, type: itemType, img: "icons/svg/item-bag.svg",
      system: {
        identifier: key, type: { value: type, ...(kind === "ammo" && { subtype: "arrow" }) },
        quantity: 1, price: { value: price, denomination: "gp" },
        source: { rules: "2024", custom: "Greyhawk-Shadows · DM review" },
        description: { value: `<p><strong>Draft for DM review.</strong> ${html(use)}</p><p>Inspiration: ${source}.</p>` }
      },
      ownership: { default: 0 },
      flags: { "greyhawk-shadows": { draftTool: { key, group } } }
    };
  }));
}
