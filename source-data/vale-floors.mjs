import { estateLights } from "./artisans-scenes.mjs";

// Walls are authored on 5-foot grid intersections, west/east then north/south.
// Stair squares use the same grid and have matching landings on both levels.
export const estateTransitions = [
  { key: "service-stair", name: "West service stair · basement", levels: ["streets", "basement"], square: [9, 10] },
  { key: "service-stair-upper", name: "West service stair · second floor", levels: ["streets", "second"], square: [9, 9] },
  { key: "main-stair", name: "East main stair", levels: ["streets", "second"], square: [17, 9] }
];

export const valeFloors = {
  basement: {
    notes: [
      ["basement-landing", [514, 451]], ["furnace", [287, 280]], ["casks", [255, 559]],
      ["storage", [749, 550]], ["archive", [1246, 599]], ["sump", [153, 774]]
    ],
    walls: [
      ["shell", [[1,15],[1,3],[2,2],[9,2],[9,3],[19,3],[19,2],[28,2],[28,13],[25,17],[16,17],[16,18],[11,18],[11,17],[3,17],[1,15]]],
      ["furnace-shell", [[3,3],[2,4],[2,6],[8,6]]],
      ["furnace-side", [[9,3],[9,6]]],
      ["furnace-door", [[8,6],[9,6]], "open"],
      ["north-dry-wall", [[10,3],[10,6],[18,6]]],
      ["north-dry-side", [[19,3],[19,6]]],
      ["north-dry-door", [[18,6],[19,6]], "open"],
      ["north-east-store", [[21,3],[27,3],[27,6],[22,6]]],
      ["north-east-side", [[21,3],[21,6]]],
      ["north-east-door", [[21,6],[22,6]], "open"],
      ["cask-shell", [[5,8],[2,8],[2,14],[3,14]]],
      ["cask-east", [[6,8],[8,8],[8,14],[4,14]]],
      ["cask-door", [[5,8],[6,8]], "open"],
      ["sump-shell", [[2,14],[2,16],[4,16],[4,14]]],
      ["sump-panel", [[3,14],[4,14]], "secret"],
      ["service-stair-west", [[9,8],[9,13],[11,13],[11,8]]],
      ["stores-shell", [[12,8],[12,14],[19,14],[19,8],[16,8]]],
      ["stores-door", [[15,8],[16,8]], "open"],
      ["stores-north", [[12,8],[15,8]]],
      ["south-hall", [[19,15],[21,15],[21,8]]],
      ["archive-shell", [[23,8],[22,8],[22,14],[27,14],[27,8],[24,8]]],
      ["archive-door", [[23,8],[24,8]], "locked"]
    ],
    lights: [[177,184,"oil"],[282,219,"hearth"],[299,351,"oil"],[271,464,"oil"],[466,678,"oil"],
      [563,678,"oil"],[599,187,"oil"],[661,352,"oil"],[797,187,"oil"],[889,352,"oil"],
      [800,480,"oil"],[1219,350,"oil"],[1256,465,"oil"],[1249,529,"oil"],[1283,166,"oil"]]
  },
  streets: {
    notes: [
      ["south-gate", [702, 736]], ["west-service", [225, 631]], ["kitchen", [284, 265]], ["gallery", [705, 367]],
      ["goods", [1081, 254]], ["office", [1080, 479]], ["east-garden", [1300, 404]], ["north-landing", [917, 134]]
    ],
    walls: [
      ["north-wall", [[1,3],[3,2],[17,2]]],
      ["northeast-wall", [[18,2],[28,2],[28,11]]],
      ["southeast-wall", [[28,12],[27,14],[25,16],[15,16]]],
      ["southwest-wall", [[12,16],[3,16],[1,15],[1,12]]],
      ["west-wall", [[1,10],[1,3]]],
      ["south-gate", [[12,16],[15,16]], "open"],
      ["west-gate", [[1,10],[1,12]], "open"],
      ["east-gate", [[28,11],[28,12]], "closed"],
      ["rear-gate", [[17,2],[18,2]], "open"],
      ["kitchen-north", [[2,7],[2,4],[3,3],[9,3],[9,5]]],
      ["kitchen-east", [[9,6],[9,7],[8,7]]],
      ["kitchen-east-door", [[9,5],[9,6]], "open"],
      ["kitchen-south", [[5,7],[2,7],[2,9]]],
      ["kitchen-yard-door", [[5,7],[6,7]], "open"],
      ["service-rooms", [[6,7],[7,7],[7,9]]],
      ["yard-line", [[2,14],[7,14],[7,10]]],
      ["yard-house-door", [[7,9],[7,10]], "open"],
      ["west-manor", [[8,7],[8,10]]],
      ["stair-wall", [[8,10],[8,11],[9,11]]],
      ["stair-door", [[9,11],[10,11]], "open"],
      ["gallery-north", [[10,6],[10,3],[12,3]]],
      ["gallery-north-inner", [[13,3],[17,3],[17,7]]],
      ["gallery-rear-door", [[12,3],[13,3]], "open"],
      ["gallery-west-door", [[10,6],[10,7]], "open"],
      ["gallery-east-door", [[17,7],[17,8]], "open"],
      ["gallery-west", [[10,7],[10,10],[13,10]]],
      ["gallery-south-east", [[15,10],[17,10],[17,8]]],
      ["gallery-south", [[13,10],[15,10]], "open"],
      ["dining-shell", [[18,5],[18,4],[20,4],[20,3],[23,3],[23,7],[18,7],[18,6]]],
      ["dining-door", [[18,5],[18,6]], "open"],
      ["office-shell", [[18,8],[18,7],[23,7],[23,11],[18,11],[18,9]]],
      ["office-door", [[18,8],[18,9]], "open"],
      ["garden-wall", [[24,3],[24,10]]],
      ["garden-wall-lower", [[24,11],[24,14],[27,14]]],
      ["garden-door", [[24,10],[24,11]], "open"]
    ],
    lights: estateLights
  },
  second: {
    notes: [
      ["upper-landing", [894, 570]], ["guest-room", [285, 336]], ["drawing-room", [657, 381]],
      ["trophy-room", [1066, 285]], ["bedchamber", [1086, 503]], ["balcony", [660, 630]],
      ["service-gallery", [619, 227]]
    ],
    walls: [
      ["guest-shell", [[8,5],[8,4],[4,4],[3,5],[3,9],[8,9],[8,8]]],
      ["guest-wall", [[8,6],[8,7]]],
      ["guest-panel", [[8,5],[8,6]], "secret"],
      ["guest-hall-door", [[8,7],[8,8]], "open"],
      ["north-hall", [[8,4],[8,3],[17,3],[17,5]]],
      ["north-hall-panel", [[17,5],[18,5]], "secret"],
      ["east-north-wall", [[18,5],[18,4],[19,4]]],
      ["west-hall", [[8,9],[8,12],[10,12],[10,10]]],
      ["drawing-north", [[10,5],[11,5]]],
      ["drawing-panel", [[11,5],[12,5]], "secret"],
      ["drawing-north-east", [[12,5],[16,5],[16,7]]],
      ["drawing-east-door", [[16,7],[16,8]], "open"],
      ["drawing-east", [[16,8],[16,11],[15,11]]],
      ["drawing-west", [[10,5],[10,7]]],
      ["drawing-west-door", [[10,7],[10,8]], "closed"],
      ["drawing-west-south", [[10,8],[10,11],[12,11]]],
      ["balcony-door", [[12,11],[15,11]], "open"],
      ["balcony-rail", [[12,11],[12,13],[15,13],[15,11]]],
      ["east-hall", [[16,11],[16,12],[19,12],[19,11]]],
      ["trophy-shell", [[19,6],[19,4],[23,4],[23,7],[19,7]]],
      ["trophy-door", [[19,6],[19,7]], "locked"],
      ["bedchamber-shell", [[19,9],[19,7],[23,7],[23,12],[19,12],[19,10]]],
      ["bedchamber-door", [[19,9],[19,10]], "open"]
    ],
    lights: [[277,217,"oil"],[207,311,"oil"],[383,294,"oil"],[295,429,"oil"],
      [593,306,"oil"],[726,304,"oil"],[521,428,"oil"],[787,430,"oil"],
      [554,560,"oil"],[768,558,"oil"],[660,531,"oil"],[846,343,"oil"],[928,212,"oil"],
      [847,541,"oil"],[928,548,"oil"],[979,498,"oil"],[1044,462,"oil"],[1144,465,"oil"]]
  }
};
