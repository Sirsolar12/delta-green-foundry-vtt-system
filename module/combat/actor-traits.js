import DG from "../config/index.js";

/**
 * Canonical mechanical capabilities, resistances, and immunities for Unnatural entities,
 * NPCs, Vehicles, and special Gear/Armor items.
 */
export const DG_TRAIT_CATALOG = /** @type {const} */ ([
  {
    key: "gasImmunity",
    labelKey: "DG.Traits.GasImmunity.Label",
    hintKey: "DG.Traits.GasImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "gear", "armor"],
  },
  {
    key: "poisonImmunity",
    labelKey: "DG.Traits.PoisonImmunity.Label",
    hintKey: "DG.Traits.PoisonImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "gear", "armor"],
  },
  {
    key: "fireImmunity",
    labelKey: "DG.Traits.FireImmunity.Label",
    hintKey: "DG.Traits.FireImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "gear", "armor"],
  },
  {
    key: "bulletImmunity",
    labelKey: "DG.Traits.BulletImmunity.Label",
    hintKey: "DG.Traits.BulletImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "armor"],
  },
  {
    key: "bulletResistanceMin1",
    labelKey: "DG.Traits.BulletResistanceMin1.Label",
    hintKey: "DG.Traits.BulletResistanceMin1.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "armor"],
  },
  {
    key: "mundaneHalfDamage",
    labelKey: "DG.Traits.MundaneHalfDamage.Label",
    hintKey: "DG.Traits.MundaneHalfDamage.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "armor"],
  },
  {
    key: "lethalityImmunity",
    labelKey: "DG.Traits.LethalityImmunity.Label",
    hintKey: "DG.Traits.LethalityImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "armor"],
  },
  {
    key: "hugeTarget",
    labelKey: "DG.Traits.HugeTarget.Label",
    hintKey: "DG.Traits.HugeTarget.Hint",
    appliesTo: ["unnatural", "npc", "vehicle"],
  },
  {
    key: "stunFearImmunity",
    labelKey: "DG.Traits.StunFearImmunity.Label",
    hintKey: "DG.Traits.StunFearImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "gear", "armor"],
  },
  {
    key: "blindImmunity",
    labelKey: "DG.Traits.BlindImmunity.Label",
    hintKey: "DG.Traits.BlindImmunity.Hint",
    appliesTo: ["unnatural", "npc", "vehicle", "gear", "armor"],
  },
]);

/**
 * Resolve all active mechanical traits on an Actor (combining innate actor flags
 * and `grantedTraits` from currently equipped items).
 *
 * @param {Actor|object|null} actor
 * @returns {Record<string, boolean|number>}
 */
export function getActorTraits(actor) {
  const merged = {};
  if (!actor) return merged;

  const innate =
    actor.getFlag?.(DG.ID, "traits") ?? actor.flags?.[DG.ID]?.traits ?? {};
  if (actor.type === "vehicle" && innate.hugeTarget === undefined) {
    merged.hugeTarget = true;
  }
  for (const [k, v] of Object.entries(innate)) {
    if (v) merged[k] = v;
  }

  const items = Array.isArray(actor.items)
    ? actor.items
    : Array.from(actor.items?.contents ?? actor.items?.values?.() ?? []);
  for (const item of items) {
    if (item && item.system?.equipped !== false) {
      const granted =
        item.getFlag?.(DG.ID, "grantedTraits") ??
        item.flags?.[DG.ID]?.grantedTraits ??
        {};
      for (const [k, v] of Object.entries(granted)) {
        if (typeof v === "number" && v > 0) {
          merged[k] = Math.max(Number(merged[k]) || 0, v);
        } else if (v) {
          merged[k] = true;
        }
      }
    }
  }

  return merged;
}

/**
 * Check whether an Actor currently possesses a specific boolean trait/immunity.
 *
 * @param {Actor|object|null} actor
 * @param {string} traitKey
 * @returns {boolean}
 */
export function hasActorTrait(actor, traitKey) {
  return Boolean(getActorTraits(actor)[traitKey]);
}

/**
 * Return the Actor's per-turn HP regeneration value (`0` if none).
 *
 * @param {Actor|object|null} actor
 * @returns {number}
 */
export function getActorRegeneration(actor) {
  const val = Number(getActorTraits(actor).regeneration) || 0;
  return Math.max(0, Math.trunc(val));
}

/**
 * Check whether an Actor is mechanically immune to a given Delta Green status/condition ID.
 *
 * @param {Actor|object|null} actor
 * @param {string} statusId
 * @returns {boolean}
 */
export function isActorImmuneToCondition(actor, statusId) {
  if (!actor || !statusId) return false;
  const traits = getActorTraits(actor);
  if (statusId === "dg-suffocating") return Boolean(traits.gasImmunity);
  if (statusId === "dg-poisoned") return Boolean(traits.poisonImmunity);
  if (statusId === "dg-burning") return Boolean(traits.fireImmunity);
  if (statusId === "dg-blinded") return Boolean(traits.blindImmunity);
  if (
    statusId === "dg-stunned" ||
    statusId === "dg-pinned" ||
    statusId === "dg-insanity-flee" ||
    statusId === "dg-insanity-struggle" ||
    statusId === "dg-insanity-submit"
  ) {
    return Boolean(traits.stunFearImmunity);
  }
  return false;
}

/**
 * Check whether an Actor is innately or via equipped item traits immune to a Hazard Scene Region.
 *
 * @param {Actor|object|null} actor
 * @param {object} hazardConfig
 * @returns {boolean}
 */
export function isActorImmuneToHazard(actor, hazardConfig) {
  if (!actor || !hazardConfig) return false;
  const traits = getActorTraits(actor);
  const presetId = String(hazardConfig.presetId || "").trim();
  const statusId = String(hazardConfig.statusId || "").trim();

  if (presetId === "smoke" || presetId === "chemical") {
    if (traits.gasImmunity) return true;
  }
  if (presetId === "radiation") {
    if (traits.poisonImmunity) return true;
  }
  if (presetId === "fire" || presetId === "acid") {
    if (traits.fireImmunity) return true;
  }
  if (statusId && isActorImmuneToCondition(actor, statusId)) {
    return true;
  }
  return false;
}

/**
 * Apply target Actor defensive traits (`bulletImmunity`, `bulletResistanceMin1`,
 * `lethalityImmunity`, `mundaneHalfDamage`) to incoming weapon damage or Lethality.
 *
 * @param {Actor|object|null} actor
 * @param {object} params
 * @param {number} params.dealtDamage
 * @param {boolean} [params.isLethalSuccess=false]
 * @param {number} [params.nonLethalFallbackDamage=0]
 * @param {string} [params.weaponSkill=""]
 * @param {boolean} [params.isHypergeometric=false]
 * @param {boolean} [params.isExplosiveOrFire=false]
 * @returns {{ finalDamage: number, finalLethalSuccess: boolean, traitAppliedKey: string|null }}
 */
export function applyTraitDamageModification(
  actor,
  {
    dealtDamage = 0,
    isLethalSuccess = false,
    nonLethalFallbackDamage = 0,
    weaponSkill = "",
    isHypergeometric = false,
    isExplosiveOrFire = false,
  } = {},
) {
  let finalDamage = Math.max(0, Math.trunc(Number(dealtDamage) || 0));
  let finalLethalSuccess = Boolean(isLethalSuccess);
  let traitAppliedKey = null;

  if (!actor || isHypergeometric) {
    return { finalDamage, finalLethalSuccess, traitAppliedKey };
  }

  const traits = getActorTraits(actor);
  const skill = String(weaponSkill || "").trim();
  const isBallistic =
    !isExplosiveOrFire &&
    (skill === "firearms" || skill === "" || skill === "heavy_weapons");

  if (isBallistic && traits.bulletImmunity) {
    return {
      finalDamage: 0,
      finalLethalSuccess: false,
      traitAppliedKey: "bulletImmunity",
    };
  }

  if (isBallistic && traits.bulletResistanceMin1) {
    const capped = finalLethalSuccess || finalDamage > 0 ? 1 : 0;
    return {
      finalDamage: capped,
      finalLethalSuccess: false,
      traitAppliedKey: "bulletResistanceMin1",
    };
  }

  if (finalLethalSuccess && traits.lethalityImmunity) {
    finalLethalSuccess = false;
    finalDamage = Math.max(0, Math.trunc(Number(nonLethalFallbackDamage) || 0));
    traitAppliedKey = "lethalityImmunity";
  }

  if (!isExplosiveOrFire && traits.mundaneHalfDamage && finalDamage > 0) {
    finalDamage = Math.floor(finalDamage / 2);
    traitAppliedKey = traitAppliedKey || "mundaneHalfDamage";
  }

  return { finalDamage, finalLethalSuccess, traitAppliedKey };
}

/**
 * Format human-readable summary labels for all active traits on an Actor or Item.
 *
 * @param {Record<string, boolean|number>} traitsObj
 * @returns {string[]}
 */
export function formatTraitLabels(traitsObj = {}) {
  const localize = (k) => game?.i18n?.localize?.(k) ?? k;
  const labels = [];
  for (const def of DG_TRAIT_CATALOG) {
    if (traitsObj[def.key]) {
      labels.push(localize(def.labelKey));
    }
  }
  const regen = Number(traitsObj.regeneration) || 0;
  if (regen > 0) {
    labels.push(
      game?.i18n?.format
        ? game.i18n.format("DG.Traits.Regeneration.ActiveBadge", {
            amount: regen,
          })
        : `Регенерация +${regen} ХП/ход`,
    );
  }
  return labels;
}

/**
 * Execute turn-start HP Regeneration for the active Combatant if it has `regeneration > 0`.
 *
 * @param {Combat} combat
 * @returns {Promise<boolean>}
 */
export async function processTurnStartRegeneration(combat) {
  if (!game?.user?.isGM) return false;
  const actor = combat?.combatant?.actor;
  if (!actor) return false;
  const regen = getActorRegeneration(actor);
  if (regen <= 0) return false;

  const curHp = Number(actor.system?.health?.value ?? 0) || 0;
  const maxHp = Number(actor.system?.health?.max ?? 0) || 0;
  if (maxHp <= 0 || curHp >= maxHp) return false;
  // Living NPCs/Agents don't regenerate from 0 HP, while Unnatural horrors do unless destroyed
  if (curHp <= 0 && actor.type !== "unnatural") return false;

  const nextHp = Math.min(maxHp, curHp + regen);
  const gained = nextHp - curHp;
  if (gained <= 0) return false;

  await actor.update({ "system.health.value": nextHp });
  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.Traits.Regeneration.ChatTitle",
    )}</b>`,
    content: `<p>${game.i18n.format("DG.Traits.Regeneration.ChatBody", {
      name: foundry.utils.escapeHTML(actor.name),
      amount: gained,
      hp: nextHp,
      maxHp,
    })}</p>`,
  });
  return true;
}
