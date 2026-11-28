export const abilities = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };
export const skills = { acr: "Acrobatics", arc: "Arcana", ath: "Athletics", dec: "Deception", his: "History",
  ins: "Insight", itm: "Intimidation", inv: "Investigation", med: "Medicine", nat: "Nature", per: "Persuasion",
  prc: "Perception", rel: "Religion", slt: "Sleight of Hand", ste: "Stealth", sur: "Survival" };

export const feats = {
  alert: ["Alert", "phbftAlert000000"],
  skilled: ["Skilled", "phbftSkilled0000"],
  savage: ["Savage Attacker", "phbftSavageAttac"],
  magic: ["Magic Initiate", "phbftMagicInitia"]
};

// Starting-kit values are expressed in silver pieces.
export const gear = {
  thief: ["Thieves’ Tools", "phbtulThievesToo", 250, "tool:thief"],
  forg: ["Forgery Kit", "phbtulForgeryKit", 150, "tool:forg"],
  tinker: ["Tinker’s Tools", "phbtulTinkersToo", 500, "tool:art:tinker"],
  dice: ["Dice Set", "phbgstDice000000", 1, "tool:game:dice"],
  navg: ["Navigator’s Tools", "phbtulNavigators", 250, "tool:navg"],
  smith: ["Smith’s Tools", "phbtulSmithsTool", 200, "tool:art:smith"],
  cartographer: ["Cartographer’s Tools", "phbtulCartograph", 150, "tool:art:cartographer"],
  pois: ["Poisoner’s Kit", "phbtulPoisonersK", 500, "tool:pois"],
  disg: ["Disguise Kit", "phbtulDisguiseKi", 250, "tool:disg"],
  carpenter: ["Carpenter’s Tools", "phbtulCarpenters", 80, "tool:art:carpenter"],
  calligrapher: ["Calligrapher’s Supplies", "phbtulCalligraph", 100, "tool:art:calligrapher"],
  herbalism: ["Herbalism Kit", "phbtulHerbalismK", 50, "tool:herb"],
  clothes: ["Traveler’s Clothes", "phbagClothesTrav", 20],
  rope: ["Rope", "phbagRope0000000", 10],
  crowbar: ["Crowbar", "phbagCrowbar0000", 20]
};

export const factions = {
  "city-watch": ["City Watch", "The civic watch patrols public streets, takes statements, and responds to reported trouble. Its standing reflects what the Watch knows about a particular PC. A local alert or an assumed name is a separate matter."],
  "artisans-guilds": ["Artisans’ Guilds", "The district's craft guilds control apprenticeships, trade access, and introductions. Track their shared public attitude here, and use a separate card if one craft takes an independent position."],
  "thieves-guild": ["Thieves’ Guild", "The guild cares about reputation, discretion, and territory. A good standing earns a hearing. It does not authorize every job in the city."],
  "nightwatchmen": ["Guild of Nightwatchmen", "Private watchers and escorts know who pays for security, when shifts end, and which clients are unlikely to ask for help twice."],
  "iron-synod": ["Iron Synod", "Inventors and technicians sell dependable civic machinery and new fittings. Their public workshops can be cordial even when an internal patron is dangerous."],
  "cuthbertines": ["Cuthbertines", "The Church of St. Cuthbert includes patient protectors, zealous investigators and practitioners with very different ideas of service. Track a particular order separately if it matters."],
  "keepers-of-the-veil": ["Keepers of the Veil", "An old society of diviners, historians and glyph scholars watches changes beneath the city. A contact may be willing to verify a mark or arrange a private reading."],
  "children-of-the-root": ["Children of the Root", "The Children are a radical urban offshoot of the Old Faith devoted to Beory, Obad-Hai, and the living ground under Greyhawk. Root-tenders keep seed and aid stores. Culvert listeners watch runoff, roots and the laborers who maintain the old drains. They defend shared wells, groves and springheads through mutual aid, testimony, and direct intervention when threatened. Friendly PCs can ask for an introduction or compare reports at a seed exchange. Indifferent PCs need a trusted witness or a concrete offer of help. Hostile PCs find contacts protective of names and meeting places."],
  "assassins-guild": ["Assassins’ Guild", "The guild treats contracts and reputation as tightly guarded business. A good standing buys a discreet hearing and a clear statement of terms."],
  "guild-of-wizardry": ["Guild of Wizardry", "The city’s professional magical guild provides introductions, expert appraisal and access to some magical services. Senior members pay attention to reputation."],
  "merchant-guilds": ["Merchant Guilds", "Track a collective standing among traders and contractors. Use a distinct card for a particular guild or house when an individual interest diverges."],
  "directing-oligarchy": ["Directing Oligarchy", "Greyhawk’s governing directors control warrants, municipal arrangements and official patronage. Individual directors pursue different interests."],
  "gilded-circle": ["Gilded Circle", "Track whether this circle’s social and patronage network recognizes, supports or freezes out a particular character."],
  "circle-of-eight": ["Circle of Eight", "A group of senior mages with interests in balance and affairs beyond the city. A member’s personal favor may remain separate from the Circle’s standing."],
  "peoples-constables": ["People’s Constables", "Local constables take lesser complaints and enforce street order. The City Watch has its own jurisdiction and faction card."],
  "architects-and-stonemasons": ["Guild of Architects and Stonemasons", "A1’s artisans hold plans, surveys and advice on stone construction. Track access to their professional trust here."],
  "carpenters-guild": ["Guild of the Carpenters", "A4’s masters and apprentices control joining work, scaffolds, timber access and introductions to trusted crews."],
  "performing-artistes": ["Guild of the Performing Artistes", "The guild maintains the former Ren keep at A5 and looks after performers, rehearsals and patron relationships."],
  "leatherworkers-weavers-tailors": ["Guild of Leatherworkers, Weavers, and Tailors", "The clothing trades gather at A6. Their masters can identify uniforms, job marks and the people who make them."],
  "cuthbertine-chapeaux": ["Cuthbertines · Chapeaux", "Use this card for the Chapeaux’s own relationship with the characters when it matters independently of the church."],
  "cuthbertine-billets": ["Cuthbertines · Billets", "Use this card for the Billets’ own relationship with the characters when local church service or patronage matters."],
  "cuthbertine-stars": ["Cuthbertines · Stars", "The Stars’ relationship with a PC can carry its own history, particularly around the events that produced the Iron Synod."]
};

export const backgrounds = [
  {
    key: "cat-burglar", name: "Cat Burglar", abilities: ["dex","int","wis"], skills: ["slt","ste"],
    tool: "thief", feat: "alert", kit: ["thief","clothes","rope","crowbar"],
    origin: "Upper windows taught you more about the city than streets did. You worked alone on quiet entries until a job ended with someone home who should have been away.",
    contact: "Rill Slate, a roof-tile porter, will tell you which ladders belong to the night repair crew.",
    tie: "Choose a window you always leave untouched and tell the GM why. Rill wants a borrowed safety harness returned before the next shift.",
    play: "Look for the quiet way in, then volunteer to plan an exit for companions who cannot climb.",
    standings: { "city-watch": -1, "thieves-guild": 1 }
  },
  {
    key: "fence", name: "Fence", abilities: ["int","wis","cha"], skills: ["ins","per"],
    tool: "forg", feat: "skilled", kit: ["forg","clothes"],
    origin: "You priced goods behind a legitimate counter. Your useful skill is knowing the right provenance story, the honest buyer, and when a thing is too recognizable to touch.",
    contact: "Pella Spool, a secondhand trade broker beside the market, introduces small buyers for ordinary goods and refuses anything advertised as stolen.",
    tie: "Decide which honest trader you once inadvertently harmed. Pella asks you to put that person right before handling a dangerous piece.",
    play: "Identify conflicting receipts and negotiate for information instead of immediately moving the evidence.",
    standings: { "city-watch": 0, "thieves-guild": 1 }
  },
  {
    key: "locksmith", name: "Locksmith", abilities: ["dex","int","wis"], skills: ["inv","slt"],
    tool: "tinker", feat: "skilled", kit: ["tinker"],
    origin: "Your master insisted that a lock work equally well on a dry bench and on a swollen night door. You learned to diagnose the occupant and the wear marks as carefully as the pins.",
    contact: "Hew Brasspin, a contract locksmith off Smith Road, will compare a maker’s mark or tell you whose invoice to ask for.",
    tie: "Choose the customer whose trust you once lost. Hew asks you to return a borrowed pattern book before it harms his apprenticeship records.",
    play: "Study looms, latches and alarms. Tinker’s Tools repair a mechanism. Use the proper proficiency when the job is picking a lock.",
    standings: { "city-watch": 0, "artisans-guilds": 1 }
  },
  {
    key: "guild-enforcer", name: "Guild Enforcer", abilities: ["str","con","cha"], skills: ["ath","itm"],
    tool: "dice", feat: "savage", kit: ["dice","clothes","rope"],
    origin: "When a master withheld wages or a debtor broke a promise, you were the person sent to make the next meeting happen. You know the difference between an agreed demonstration and starting a real fight.",
    contact: "Jori Ashdown can tell you which work crews are owed pay and who might speak for a borrower.",
    tie: "Name a foreperson whose promise you enforced too harshly. Jori wants a witness there if the two of you meet again.",
    play: "Hold an exit, lift a jammed obstacle, or draw someone into a game or conversation so others can pass.",
    standings: { "city-watch": 0, "artisans-guilds": 1 }
  },
  {
    key: "smuggler", name: "Smuggler", abilities: ["dex","con","wis"], skills: ["ste","sur"],
    tool: "navg", feat: "alert", kit: ["navg","clothes","rope"],
    origin: "You moved cargo between legitimate hands while the wrong people were looking elsewhere. The quiet return trip, not the clever hiding place, kept your crew alive.",
    contact: "Mo Kedge at the river cart exchange knows which drivers will take work after supper and which gate receipts carry names.",
    tie: "Choose the cargo you will never move again. Mo needs the party to find a missing handcart rather than seek payback.",
    play: "Plan where and when large objects can be moved. During a chase call the safe fork before anyone rolls.",
    standings: { "city-watch": -1, "thieves-guild": 0 }
  },
  {
    key: "disgraced-watchman", name: "Disgraced Watchman", abilities: ["str","wis","cha"], skills: ["ins","prc"],
    tool: "smith", feat: "alert", kit: ["smith","clothes","crowbar"],
    origin: "You worked a regular Watch circuit and lost the badge over a public incident. Choose whether the official record is accurate, and which part of the job you still respect.",
    contact: "Sergeant Mara Venn knows your old post and will hear one factual message in her office, even if she refuses to sign for you.",
    tie: "Choose a former partner who still thinks you can put one thing right. Decide what you will tell them about your last watch.",
    play: "Read a patrol's priorities and write down a fair account before anyone needs to give testimony.",
    standings: { "city-watch": -1, "nightwatchmen": 0 }
  },
  {
    key: "relic-hunter", name: "Relic Hunter", abilities: ["dex","int","wis"], skills: ["his","inv"],
    tool: "cartographer", feat: "magic", kit: ["cartographer","clothes","rope"],
    origin: "You learned to read wear and repairs beneath a building. You once found a piece that mattered because of where it was found, and watched a collector erase that history by buying it.",
    contact: "Densa Quill, a part-time guide in A1's model gallery, can match an architectural feature to an older district survey.",
    tie: "Name a find you returned to its community. Densa would rather borrow your notes than buy the object.",
    play: "Record the position and sequence of clues. Choose the Origin feat's legal spell list to fit the training you describe.",
    standings: { "city-watch": 0, "artisans-guilds": 0 }
  },
  {
    key: "street-alchemist", name: "Street Alchemist", abilities: ["con","int","wis"], skills: ["nat","med"],
    tool: "pois", feat: "skilled", kit: ["pois"],
    origin: "You mixed modest treatments, pigments, and workbench reagents for people who paid in coins or favors. You trained in identifying hazardous residues and know the cost of being blamed for every bad batch in a lane.",
    contact: "Tamsin Brick sells clean glass at dusk. She will identify the original buyer of an unusual bottle through its shop mark.",
    tie: "Choose the patient or workshop you still check on after shift. Tamsin asks you to keep a warning about contaminated stock public.",
    play: "Examine oil, dye or powder as evidence. Tool proficiency supplies methods under the normal rules, and grants no free poison or formula.",
    standings: { "city-watch": 0, "artisans-guilds": 0 }
  },
  {
    key: "confidence-artist", name: "Confidence Artist", abilities: ["dex","wis","cha"], skills: ["dec","ins"],
    tool: "disg", feat: "skilled", kit: ["disg","clothes"],
    origin: "You learned to sell a plausible identity one ordinary detail at a time. A cover works better when you can talk about somebody else's job and price a small mistake honestly.",
    contact: "Bera Flint repairs stage clothes and knows what real trade uniforms look like. Borrowing clothes creates an obligation to return them.",
    tie: "Choose the name you stopped using because someone believed in it. Tell the GM who might still remember it.",
    play: "Set the cover in character. Treat a guard's follow-up question as information rather than an automatic exposure.",
    standings: { "city-watch": 0, "thieves-guild": 0 }
  },
  {
    key: "rooftop-runner", name: "Rooftop Runner", abilities: ["str","dex","con"], skills: ["acr","prc"],
    tool: "carpenter", feat: "alert", kit: ["carpenter","clothes","rope"],
    origin: "You carried time-sensitive messages along work terraces and repaired the timber runners' folk use to cross. An alley below may be safer than a fast route above it.",
    contact: "Jori Ashdown has a key to a training stair and respects a runner who reports a broken board instead of selling the fact.",
    tie: "Choose a crossing named after someone who fell. Agree with the party who stays on the ground when the way is precarious.",
    play: "Find stable landings and maintain an exit that works for a slower ally. Carpenter’s Tools can assess or brace ordinary timber.",
    standings: { "city-watch": 0, "artisans-guilds": 1 }
  },
  {
    key: "synod-apprentice", name: "Synod Apprentice", abilities: ["dex","int","cha"], skills: ["arc","inv"],
    tool: "tinker", feat: "magic", kit: ["tinker"],
    origin: "The Iron Synod paid for your training on fittings and civic equipment. You know useful workshop habits, enough to recognize an irregular order and too little to know why it was sent.",
    contact: "Iven Coil, a fitter on the Artisans circuit, will confirm where a publicly commissioned lamp should have gone.",
    tie: "Decide whether you are still on the roster. Iven asks you to keep an apprentice's name out of any accusation until you have proof.",
    play: "Recognize official equipment and its normal service procedure. Choose the Origin feat's legal spell list to fit a genuine teacher or tradition.",
    standings: { "city-watch": 0, "iron-synod": 1, "cuthbertines": 0 }
  },
  {
    key: "cuthbertine-apostate", name: "Cuthbertine Apostate", abilities: ["con","wis","cha"], skills: ["rel","ins"],
    tool: "calligrapher", feat: "magic", kit: ["calligrapher","clothes"],
    origin: "You left a Cuthbertine house after a choice that divided its officers. Your understanding of petitions, sworn testimony, and records survived your place in the order.",
    contact: "Sister Anwen, a records assistant, still hears sincere concerns in daylight. She will explain a public procedure and won’t counterfeit a seal.",
    tie: "Choose the promise you still keep from your old life. Anwen asks for the truth in writing if your claims will affect people without power.",
    play: "Read formal documents for consequences and weak language. Choose the Origin feat's legal spell list to reflect the training you kept.",
    standings: { "city-watch": 0, "cuthbertines": -1 }
  },
  {
    key: "root-tender", name: "Root-Tender", abilities: ["con","wis","cha"], skills: ["med","nat"],
    tool: "herbalism", feat: "magic", kit: ["herbalism","clothes"],
    affiliation: "children-of-the-root",
    origin: "You tended the Children of the Root’s planters, seed stores and neighborhood aid tables. You learned which plants take in a soot-black yard and which households can spare clean linen after a bad shift. A teacher of the Old Faith showed you how to ask the living city for help.",
    contact: "Letha Fen trades seedlings under the eaves of the Low Marketplace on clear mornings. She can tell you who tends a public well or ask a nearby gardener to pass a message.",
    tie: "Name a courtyard garden someone trusted you to keep alive. Letha asks you to choose who will look after it while you are away.",
    play: "Read the health of wells and gardens, set up aid after a disturbance and ask who relies on an apparently empty lot. Druid is the suggested list when you select your Magic Initiate spells.",
    standings: { "children-of-the-root": 1, "city-watch": 0 }
  },
  {
    key: "culvert-listener", name: "Culvert Listener", abilities: ["dex","int","wis"], skills: ["inv","sur"],
    tool: "cartographer", feat: "alert", kit: ["cartographer","clothes","rope","crowbar"],
    affiliation: "children-of-the-root",
    origin: "You surveyed the city’s old drains and the roots breaking their mortar. The Children used your sketches to mark blocked runoff, risky repairs and diversions that left residents without clean water. Much of the work meant keeping attention on a single quiet junction.",
    contact: "Brann Sedge, a maintenance worker at Cistern Court, can compare recent watermarks with your sketches. He asks that people’s names stay off any copy you hand to the Watch.",
    tie: "Choose a wrong mark on a public survey you have never managed to correct. Name the person who acted on your warning anyway.",
    play: "Mark the route and its nearest dry exits before going underground. Ask who controls the water level, and record observations that a second person can check.",
    standings: { "children-of-the-root": 1, "city-watch": 0 }
  }
];
