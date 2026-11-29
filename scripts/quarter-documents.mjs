import { quarters018 } from "../source-data/quarter-expansion.mjs";
import { boxedSetLinks, shareableText } from "./city-journals.mjs";
import { expandedActors } from "./artisans-actors.mjs";

const MODULE = "greyhawk-shadows";

export function quarterDocuments(builder, world) {
  const { stableId, page, journal, html } = builder;
  const people = expandedActors(stableId, html);
  const link = (category, type, id, label) =>
    `@UUID[${world ? type : `Compendium.${MODULE}.${category}.${type}`}.${id}]{${html(label)}}`;
  const journals = [];
  const tables = [];
  const tableFolders = [];
  for (const quarter of quarters018) {
    const { id, name, pages, places } = quarter;
    const key = `journal/quarter/${id}`;
    const tableFolder = stableId(`table-folder/${id}`);
    tableFolders.push({ _id: tableFolder, name, type: "RollTable", sorting: "a" });
    const markQuarter = entry => {
      entry.flags[MODULE].quarter = id;
      return entry;
    };
    const tableRows = [["day","Streets · Day",quarter.day],["night","Streets · Night",quarter.night]];
    if (quarter.rooftops) tableRows.push(["rooftops","Rooftops",quarter.rooftops],["undercity","Undercity",quarter.undercity]);
    const wardTables = tableRows.map(([label, title, beats]) => ({
      _id: stableId(`table/quarter/${id}/${label}`), name: `${name} · ${title}`, folder: tableFolder, img: "icons/svg/d20.svg",
      formula: `1d${beats.length}`, replacement: true, displayRoll: true, ownership: { default: 0 },
      results: beats.map((beat, index) => ({ _id: stableId(`table/quarter/${id}/${label}/${index}`), type: "text",
        name: beat, description: `<p>${html(beat)}</p>`, range: [index + 1, index + 1], weight: 1, drawn: false }))
    }));
    tables.push(...wardTables);
    const list = rows => `<ul>${rows.map(row => `<li>${row}</li>`).join("")}</ul>`;
    const byPlace = places.map(([place, title]) => link("journals", "JournalEntry", stableId(`location/quarter/${id}/${place}`), title));
    const byActor = people.actors.filter(actor => actor.flags[MODULE].quarter === id).map(actor => link("actors", "Actor", actor._id, actor.name));
    const byTable = wardTables.map(table => link("encounters", "RollTable", table._id, table.name));
    const overview = [
      page(key, "overview", "Overview and sources", `<p>${html(quarter.overview)}</p><p>The source links identify the boxed-set chapter or related parent area. Campaign additions are labeled in their own entries.</p>${boxedSetLinks(pages)}`),
      page(key, "people-places", "Locations and people", `<h3>Locations</h3>${list(byPlace)}<h3>People</h3>${list(byActor)}`, 100000),
      page(key, "encounters", "Encounter tables", list(byTable), 200000)
    ];
    if (id === "clerkburg") overview.push(
      page(key, "streets", "Streets · Processional and Millstream",
        "<p>Use Grey College, the Great Library and the bridge as three anchor points. The Processional carries deliveries and patrols, the stream bank carries students and service crews, and verandas are good places to ask about public events. The mint apron has more security than ordinary school entrances.</p><p>At dusk follow lit paths toward an occupied school or inn. Note whether a late arrival has a plausible reason to be there. Use the Watch's 2d6-round response when an actual summons gets through.</p>", 300000),
      page(key, "rooftops", "Rooftops · College maintenance route",
        "<p>Campaign route. Ask the college porter to reach the roof via a service stair. A maintained roof walk links workrooms to the next occupied building. Slate ridges and gutters are risky alternatives. A lit window can give away movement, and a rehearsal may cover ordinary steps. Decide where an attendant can reach a stranded PC before calling for a roll.</p><p>Use the roof table at the maintenance walk or when a crew has to change plans.</p>", 400000),
      page(key, "undercity", "Undercity · Mill inspections",
        "<p>Campaign route. A worker can open the sill gate at New Mill during a scheduled inspection. The inspection landing splits toward a dry service passage and a lower culvert. The dry passage leads to a ladder back to the bank. The culvert is sensitive to runoff, and the grate may be closed from above. Ask who controls the water before entering.</p><p>The scholarship and street sites are boxed-set landmarks. These service connections are campaign additions for play.</p>", 500000)
    );
    journals.push(markQuarter(journal(key, `${name} · District Guide`, overview)));
    for (const [place, title, ref, publicText, gm] of places) {
      const placeKey = `location/quarter/${id}/${place}`;
      const handout = `handout/${placeKey}`;
      journals.push(markQuarter(shareableText(builder, handout, title, publicText)));
      journals.push(markQuarter(journal(placeKey, title, [
        page(placeKey, "description", "Player description", `<p>${html(publicText)}</p><p>${link("journals", "JournalEntry", stableId(handout), "Open player handout")}</p>`),
        page(placeKey, "gm", "GM reference", `<p>${html(gm)}</p>${ref ? boxedSetLinks([ref]) : "<p>Original campaign location.</p>"}`, 100000)
      ])));
    }
  }
  const contactKey = "journal/quarter/contacts";
  const roster = people.actors.filter(actor => actor.flags[MODULE].quarter === "contacts");
  journals.push(journal(contactKey, "Contacts · Greyhawk Underworld", [page(contactKey, "roster", "Contacts",
    `<p>Independent Greyhawk fixers, rivals and specialists. The contacts’ Actor sheets hold their public biographies and their GM details.</p><ul>${roster.map(actor =>
      `<li>${link("actors", "Actor", actor._id, actor.name)}</li>`).join("")}</ul>`)]));
  return { journals, tables, tableFolders, ...people };
}
