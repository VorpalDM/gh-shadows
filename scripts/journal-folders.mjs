const quarters = {
  "slum-quarter": "Slum Quarter",
  "south-quarter": "South Quarter",
  "thieves-quarter": "Thieves’ Quarter",
  "artisans-quarter": "Artisans’ District",
  clerkburg: "Clerkburg",
  university: "University District",
  "high-quarter": "High Quarter",
  "garden-quarter": "Garden District",
  palace: "Palace District",
  citadel: "The Citadel",
  "north-end": "North End",
  "river-quarter": "Riverside District",
  docks: "The Docks",
  "south-end": "South End",
  "foreign-quarter": "Foreign Quarter",
  citywide: "Citywide"
};

export function journalOrganization(stableId, locations) {
  const id = key => stableId(`journal-folder/${key}`);
  const folder = (key, name, parent = null, sorting = "a") => ({
    _id: id(key), name, type: "JournalEntry", folder: parent ? id(parent) : null, sorting, sort: 0
  });
  const folders = [
    folder("city", "Greyhawk City"),
    ...Object.entries(quarters).map(([key, name]) => folder(key, name, "city")),
    folder("city-handouts", "Player Descriptions", "city"),
    folder("contacts", "Contacts", "city"),
    folder("adventures", "GC: Adventures"),
    folder("misfortune", "01 · A Gentleman’s Misfortune", "adventures"),
    folder("misfortune-gm", "GM Notes", "misfortune"),
    folder("misfortune-handouts", "Player Handouts", "misfortune")
  ];
  const locationsByKey = new Map(locations.map(location => [location.journalKey, location]));
  const distribute = journal => {
    const key = journal.flags["greyhawk-shadows"].sourceKey;
    const explicit = {
      "journal/artisans-district": "artisans-quarter",
      "journal/artisans-people": "artisans-quarter",
      "journal/gentlemans-misfortune": "misfortune-gm",
      "journal/vale-ledger-handout": "misfortune-handouts",
      "journal/vale-scouting-map": "misfortune-handouts",
      "location/grand-citadel": "citadel",
      "location/citadel-cellar": "citadel"
    };
    const quarter = key.startsWith("handout/vale/") ? "misfortune-handouts"
      : key.startsWith("handout/") ? "city-handouts"
      : key === "journal/quarter/contacts" ? "contacts"
      : journal.flags["greyhawk-shadows"].quarter ?? explicit[key] ?? locationsByKey.get(key)?.quarter ?? "citywide";
    if (!folders.some(folder => folder._id === id(quarter))) throw new Error(`Missing folder for ${key}: ${quarter}`);
    return { ...journal, folder: id(quarter) };
  };
  return { folders, distribute };
}
