const MODULE = "greyhawk-shadows";
const equipment = item => item?.getFlag?.(MODULE, "equipment");
const pending = new Set();

const readyFocus = actor => actor.effects.find(effect => !effect.disabled && !effect.duration?.expired
  && effect.getFlag(MODULE, "timedGear") === "focus-tonic");
const hasGuidance = actor => actor.appliedEffects?.some(effect => !effect.disabled && /^guidance$/i.test(effect.name));
const mundaneArrow = actor => actor.items.find(item => item.type === "consumable" && item.system.type?.subtype === "arrow"
  && item.system.quantity > 0 && !equipment(item) && item.system.identifier === "arrows");

export function changeArrowDamage(process) {
  const first = process.rolls?.[0];
  const ammo = typeof process.ammunition === "string" ? process.subject?.actor?.items?.get(process.ammunition) : process.ammunition;
  const type = equipment(ammo)?.damageType;
  if (!first || !type) return;
  if (type === "none") {
    first.parts = ["0"];
    return;
  }
  first.options = { ...first.options, type, types: [type] };
  if (first.data?.roll?.damage) first.data.roll.damage.type = type;
}

function startCheck(activity, config) {
  const actor = activity.actor;
  const [, check, value, advantage, target] = equipment(activity.item).check;
  const rolls = advantage === null || advantage === undefined ? [] :
    [{ options: advantage ? { advantage: true } : { disadvantage: true } }];
  const contexts = {
    tool: ["rollToolCheck", { tool: value, ability: "dex" }],
    skill: ["rollSkill", { skill: value }],
    ability: ["rollAbilityCheck", { ability: value }]
  };
  const [method, fields] = contexts[check];
  return actor[method]({ ...fields, target, rolls, event: config.event });
}

async function timedEffect(actor, key, label, seconds, statuses = [], changes = []) {
  const existing = actor.effects.find(effect => effect.getFlag(MODULE, "timedGear") === key);
  if (existing) await existing.delete();
  await actor.createEmbeddedDocuments("ActiveEffect", [{
    name: label, type: "base", img: "icons/svg/aura.svg", statuses, system: { changes },
    duration: { value: seconds, units: "seconds", expiry: "turnStart" },
    flags: { [MODULE]: { timedGear: key } }
  }]);
}

async function coatArrow(actor) {
  const arrow = mundaneArrow(actor);
  if (!arrow) return ui.notifications.warn("A mundane arrow is required.");
  const stack = actor.items.find(item => equipment(item)?.key === "holy-water-coated-arrow");
  if (stack) {
    await actor.updateEmbeddedDocuments("Item", [
      { _id: arrow.id, "system.quantity": arrow.system.quantity - 1 },
      { _id: stack.id, "system.quantity": stack.system.quantity + 1 }
    ]);
    return;
  }
  const pack = game.packs.get(`${MODULE}.tools`);
  const index = await pack.getIndex();
  const record = index.find(item => item.name === "Holy Water-Coated Arrow");
  const item = record && await pack.getDocument(record._id);
  if (!item) throw new Error("Holy Water-Coated Arrow is missing from Tools of the Trade.");
  const [created] = await actor.createEmbeddedDocuments("Item", [item.toObject()], { keepId: false });
  try {
    await arrow.update({ "system.quantity": arrow.system.quantity - 1 });
  } catch (error) {
    await created.delete();
    throw error;
  }
}

function classEffect(actor, key) {
  return actor?.effects.find(effect => effect.getFlag(MODULE, "timedGear") === key);
}

async function clearVeil(actor) {
  const effect = classEffect(actor, "veil-draught");
  if (effect && actor.isOwner) await effect.delete();
}

function fail(error) {
  console.error("Greyhawk equipment", error);
  ui.notifications.error("Greyhawk could not finish applying the equipment effect.");
}

if (typeof Hooks !== "undefined") {
  Hooks.on("dnd5e.preUseActivity", activity => {
    const data = equipment(activity.item);
    const actor = activity.actor;
    if (!data || !actor) return;
    if (data.check && !activity.item.system.equipped) {
      ui.notifications.warn(`Equip ${activity.item.name} before using its check.`);
      return false;
    }
    if (activity.name === "Coat One Mundane Arrow" && !mundaneArrow(actor)) {
      ui.notifications.warn("Carry at least one ordinary arrow before applying Holy Water.");
      return false;
    }
    if (data.key === "focus-tonic" && (readyFocus(actor) || hasGuidance(actor))) {
      ui.notifications.warn("A Guidance effect is already available.");
      return false;
    }
    if (data.key === "quickstep-draught" && actor.appliedEffects?.some(effect => !effect.disabled && effect.name === "Quickstep")) {
      ui.notifications.warn("Quickstep is already active.");
      return false;
    }
  });
  Hooks.on("dnd5e.postUseActivity", (activity, config) => {
    const actor = activity.actor;
    if (!actor?.isOwner) return;
    if (activity.item.type === "spell") clearVeil(actor).catch(fail);
    const data = equipment(activity.item);
    if (!data) return;
    if (data.check) startCheck(activity, config).catch(fail);
    if (activity.name === "Coat One Mundane Arrow") coatArrow(actor).catch(fail);
    if (data.key === "focus-tonic") timedEffect(actor, data.key, "Focus Tonic · Guidance", 60).catch(fail);
    if (data.key === "veil-draught") timedEffect(actor, data.key, "Veil Draught", 60, ["invisible"]).catch(fail);
    if (data.key === "quickstep-draught") timedEffect(actor, data.key, "Quickstep", 60, [],
      [{ key: "system.attributes.movement.walk", type: "add", value: 10, phase: "initial" }]).catch(fail);
    if (data.key === "breath-draught") timedEffect(actor, data.key, "Water Breathing", 3600).catch(fail);
    if (data.key === "featherfall-draught") timedEffect(actor, data.key, "Featherfall Draught", 12).catch(fail);
    if (activity.name === "Use Special Ammunition" && activity.item.system.quantity > 0) {
      activity.item.update({ "system.quantity": activity.item.system.quantity - 1 }).catch(fail);
    }
  });
  Hooks.on("dnd5e.preRollAbilityCheckV2", process => {
    const actor = process.subject;
    const roll = process.rolls?.[0];
    const effect = actor?.isOwner && readyFocus(actor);
    if (!roll || !effect || pending.has(effect.uuid) || hasGuidance(actor)) return;
    if (roll.parts.some(part => /guidance/i.test(String(part)))) return;
    roll.parts.push("1d4");
    (roll.options ??= {}).greyhawkFocus = effect.id;
  });
  for (const hook of ["rollAbilityCheck", "rollSkill", "rollToolCheck"]) Hooks.on(`dnd5e.${hook}`, (rolls, { subject }) => {
    const id = rolls.find(roll => roll.options.greyhawkFocus)?.options.greyhawkFocus;
    const effect = id && subject.effects.get(id);
    if (!effect || !subject.isOwner || pending.has(effect.uuid)) return;
    pending.add(effect.uuid);
    effect.delete().catch(fail).finally(() => pending.delete(effect.uuid));
  });
  Hooks.on("dnd5e.preRollDamageV2", (process, _dialog, message) => {
    changeArrowDamage(process);
    if (equipment(process.subject?.item)?.key !== "blackjack") return;
    ((message.data ??= {}).flags ??= {})[MODULE] = { nonlethal: true };
  });
  Hooks.on("dnd5e.preApplyDamage", (actor, amount, updates, options) => {
    const origin = options.origin ?? options.originatingMessage;
    if (!origin?.getFlag(MODULE, "nonlethal") || amount <= 0) return;
    if (actor.system.attributes.hp.value <= 0) return false;
    if (updates["system.attributes.hp.value"] > 0) return;
    updates["system.attributes.hp.value"] = 1;
    options.greyhawkSubdued = true;
  });
  Hooks.on("dnd5e.applyDamage", (actor, _amount, options) => {
    if (options.greyhawkSubdued && actor.isOwner) timedEffect(actor, "blackjack-subdued", "Subdued", 3600, ["unconscious"]).catch(fail);
  });
  Hooks.on("updateActor", (actor, changes) => {
    const hp = changes.system?.attributes?.hp?.value ?? changes["system.attributes.hp.value"];
    const effect = classEffect(actor, "blackjack-subdued");
    if (effect && hp > 1 && actor.isOwner) effect.delete().catch(fail);
  });
  Hooks.on("dnd5e.postRollAttack", (_rolls, { subject }) => clearVeil(subject.actor).catch(fail));
  Hooks.on("dnd5e.rollDamageV2", (_rolls, { subject }) => clearVeil(subject.actor).catch(fail));
}
