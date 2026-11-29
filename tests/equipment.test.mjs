import assert from "node:assert/strict";
import test from "node:test";
import { assemble, loadSources } from "../scripts/documents.mjs";
import { changeArrowDamage } from "../module/greyhawk-shadows/scripts/equipment.mjs";

const MODULE = "greyhawk-shadows";
const { tools } = assemble(await loadSources());
const byKey = key => tools.find(item => item.flags[MODULE].equipment.key === key);

test("approved blackjack, picks and draughts retain their adjusted mechanics", () => {
  const club = byKey("blackjack");
  assert.equal(club.type, "weapon");
  assert.deepEqual(club.system.properties, ["fin", "lgt"]);
  assert.equal(club.system.damage.base.denomination, 4);
  assert.equal(byKey("master-s-picks").system.price.value, 150);
  assert.deepEqual(byKey("master-s-picks").flags[MODULE].equipment.check, ["Pick a Lock", "tool", "thief", true]);
  assert.equal(byKey("breath-draught").effects[0].duration.value, 3600);
  assert.equal(byKey("focus-tonic").effects[0].duration.value, 60);
});

test("coated arrows and ember arrows keep bow dice and convert only the primary damage", () => {
  for (const [key, damage] of [["holy-water-coated-arrow", "radiant"], ["ember-arrow", "fire"]]) {
    const ammunition = { getFlag: (module, flag) => byKey(key).flags[module][flag] };
    const first = { parts: ["1d8 + 3"], options: { type: "piercing", types: ["piercing"] },
      data: { roll: { damage: { type: "piercing" } } } };
    const second = { parts: ["1d6"], options: { type: "cold" } };
    changeArrowDamage({ rolls: [first, second], ammunition });
    assert.equal(first.options.type, damage);
    assert.deepEqual(first.parts, ["1d8 + 3"]);
    assert.equal(second.options.type, "cold");
  }
});
