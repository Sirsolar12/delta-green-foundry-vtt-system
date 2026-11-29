import {
  findActiveBlastRegionForWeapon,
  getTokensInBlastRegion,
} from "./blast-template.js";
import { hasActorTrait, isActorImmuneToCondition } from "./actor-traits.js";
import { findActiveRespiratoryProtectionGear } from "../gear/gear-automation.js";

const CHARACTER_ACTOR_TYPES = new Set(["agent", "npc", "unnatural"]);

/**
 * Extract all active non-transfer (`transfer === false`) Active Effects on a weapon item.
 * Non-transfer effects represent on-hit or AoE effects applied to targets rather than the wielder.
 *
 * @param {Item|object|null} item
 * @returns {Array<ActiveEffect|object>}
 */
export function getNonTransferWeaponEffects(item) {
  if (!item?.effects) return [];
  const rawList = Array.isArray(item.effects)
    ? item.effects
    : Array.from(
        item.effects.contents ?? item.effects.values?.() ?? item.effects,
      );
  return rawList.filter(
    (effect) => effect && effect.transfer === false && !effect.disabled,
  );
}

/**
 * Return true if the weapon item carries at least one active non-transfer effect for targets.
 *
 * @param {Item|object|null} item
 * @returns {boolean}
 */
export function hasNonTransferWeaponEffects(item) {
  return getNonTransferWeaponEffects(item).length > 0;
}

/**
 * Summarize a weapon's non-transfer effect names for UI/chat buttons.
 *
 * @param {Item|object|null} item
 * @returns {string}
 */
export function formatWeaponEffectsLabel(item) {
  return getNonTransferWeaponEffects(item)
    .map((e) => e.name)
    .filter(Boolean)
    .join(", ");
}

/**
 * Serialize a weapon's non-transfer ActiveEffect into clean embedded creation data for a target Actor.
 *
 * @param {ActiveEffect|object} effect
 * @param {Item|object} item
 * @returns {object}
 */
export function buildTargetEffectDataFromWeapon(effect, item) {
  const src =
    typeof effect.toObject === "function"
      ? effect.toObject()
      : foundry?.utils?.deepClone
      ? foundry.utils.deepClone(effect)
      : JSON.parse(JSON.stringify(effect));

  delete src._id;
  delete src._key;
  delete src.sort;
  delete src.folder;

  const origin = item?.uuid ?? item?.id ?? src.origin ?? null;
  const statuses = Array.isArray(src.statuses)
    ? [...src.statuses]
    : Array.from(effect.statuses ?? []);

  return {
    name: src.name || item?.name || "Effect",
    img: src.img || item?.img || "icons/svg/aura.svg",
    description: src.description ?? "",
    transfer: false,
    disabled: false,
    origin,
    start: { time: game?.time?.worldTime ?? 0 },
    duration: src.duration ?? {},
    statuses,
    system: src.system ?? { changes: [] },
    flags: {
      ...(src.flags ?? {}),
      deltagreen: {
        ...(src.flags?.deltagreen ?? {}),
        fromWeaponEffect: true,
        sourceWeaponName: item?.name ?? "",
      },
    },
  };
}

/**
 * Resolve unique character actors to receive a weapon's on-hit / AoE effects.
 * Priority:
 * 1. Currently targeted tokens (`game.user.targets`)
 * 2. Tokens inside the weapon's active Scene blast Region (if `useBlastRegionTokens`)
 * 3. Explicit `fallbackActors` (e.g. targets captured when the roll was made)
 * 4. Selected/controlled tokens (`canvas.tokens.controlled`) when invoked by the GM
 *
 * @param {object} [params]
 * @param {Item|object|null} [params.item]
 * @param {boolean} [params.useBlastRegionTokens=true]
 * @param {Array<Actor|object>} [params.fallbackActors=[]]
 * @returns {Array<Actor|object>}
 */
export function resolveWeaponEffectTargetActors({
  item = null,
  useBlastRegionTokens = true,
  fallbackActors = [],
} = {}) {
  const candidates = [];

  if (game?.user?.targets?.size) {
    for (const token of game.user.targets) {
      if (token?.actor) candidates.push(token.actor);
    }
  }

  if (
    candidates.length === 0 &&
    useBlastRegionTokens &&
    typeof canvas !== "undefined" &&
    canvas?.ready &&
    canvas?.scene
  ) {
    const blastRegion = findActiveBlastRegionForWeapon(canvas.scene, {
      sourceItemUuid: item?.uuid ?? null,
      weaponName: item?.name ?? "",
      userId: game?.user?.id ?? null,
    });
    if (blastRegion) {
      const blastTokens = getTokensInBlastRegion(
        blastRegion,
        canvas.tokens?.placeables,
        canvas.dimensions?.size ?? 100,
      );
      for (const token of blastTokens) {
        if (token?.actor) candidates.push(token.actor);
      }
    }
  }

  if (candidates.length === 0 && fallbackActors?.length) {
    candidates.push(...fallbackActors.filter(Boolean));
  }

  if (
    candidates.length === 0 &&
    game?.user?.isGM &&
    typeof canvas !== "undefined" &&
    canvas?.tokens?.controlled?.length
  ) {
    for (const token of canvas.tokens.controlled) {
      if (token?.actor) candidates.push(token.actor);
    }
  }

  const seen = new Set();
  return candidates.filter((actor) => {
    if (!actor || !CHARACTER_ACTOR_TYPES.has(actor.type)) return false;
    const key = actor.uuid ?? actor.id ?? actor.name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Apply or refresh all non-transfer Active Effects from `item` onto `targetActors`.
 *
 * @param {Item|object} item
 * @param {Array<Actor|object>} targetActors
 * @returns {Promise<{ appliedCount: number, effectNames: string[], actorNames: string[] }>}
 */
export async function applyWeaponEffectsToActors(item, targetActors) {
  const weaponEffects = getNonTransferWeaponEffects(item);
  if (!weaponEffects.length || !targetActors?.length) {
    return { appliedCount: 0, effectNames: [], actorNames: [] };
  }

  const effectPayloads = weaponEffects.map((eff) =>
    buildTargetEffectDataFromWeapon(eff, item),
  );
  const affectedActors = [];

  const validActors = targetActors.filter(
    (actor) => actor && CHARACTER_ACTOR_TYPES.has(actor.type),
  );
  for (const actor of validActors) {
    const ppeItem = findActiveRespiratoryProtectionGear(actor);
    const gasImmune = hasActorTrait(actor, "gasImmunity");
    const applicablePayloads = effectPayloads.filter((payload) => {
      if (
        payload.flags?.deltagreen?.respiratoryHazard &&
        (ppeItem || gasImmune)
      ) {
        ui?.notifications?.info(
          game.i18n.format("DG.Gear.RespiratoryProtectedNotification", {
            target: actor.name,
            gear: ppeItem?.name ?? game.i18n.localize("DG.Traits.InnateBadge"),
            effect: payload.name,
          }),
        );
        return false;
      }
      if (
        payload.statuses?.length > 0 &&
        payload.statuses.every((st) => isActorImmuneToCondition(actor, st))
      ) {
        ui?.notifications?.info(
          game.i18n.format("DG.Traits.ConditionImmuneNotification", {
            target: actor.name,
            effect: payload.name,
          }),
        );
        return false;
      }
      return true;
    });

    if (applicablePayloads.length > 0) {
      const existingList = Array.isArray(actor.effects)
        ? actor.effects
        : Array.from(
            actor.effects?.contents ?? actor.effects?.values?.() ?? [],
          );

      const toCreate = [];
      for (const payload of applicablePayloads) {
        const existing = existingList.find(
          (e) =>
            e.name === payload.name &&
            (!payload.origin || !e.origin || e.origin === payload.origin),
        );
        if (existing && typeof existing.update === "function") {
          await existing.update({
            disabled: false,
            start: payload.start,
            duration: payload.duration,
            statuses: payload.statuses,
            "system.changes": payload.system?.changes ?? [],
          });
        } else {
          toCreate.push(payload);
        }
      }

      if (
        toCreate.length > 0 &&
        typeof actor.createEmbeddedDocuments === "function"
      ) {
        await actor.createEmbeddedDocuments("ActiveEffect", toCreate);
      }
      affectedActors.push(actor.name);
    }
  }

  return {
    appliedCount: affectedActors.length,
    effectNames: effectPayloads.map((p) => p.name),
    actorNames: affectedActors,
  };
}

/**
 * Resolve targets and apply a weapon's non-transfer Active Effects with user feedback.
 *
 * @param {Item|object} item
 * @param {object} [options]
 * @param {boolean} [options.useBlastRegionTokens=true]
 * @param {Array<Actor|object>} [options.fallbackActors=[]]
 * @returns {Promise<{ appliedCount: number, effectNames: string[], actorNames: string[] }>}
 */
export async function applyWeaponEffectsFromItem(item, options = {}) {
  const weaponEffects = getNonTransferWeaponEffects(item);
  if (!weaponEffects.length) {
    return { appliedCount: 0, effectNames: [], actorNames: [] };
  }

  const targetActors = resolveWeaponEffectTargetActors({
    item,
    useBlastRegionTokens: options.useBlastRegionTokens ?? true,
    fallbackActors: options.fallbackActors ?? [],
  });

  if (!targetActors.length) {
    ui?.notifications?.warn(
      game.i18n.localize("DG.Combat.NoWeaponEffectTargetsWarning"),
    );
    return { appliedCount: 0, effectNames: [], actorNames: [] };
  }

  const result = await applyWeaponEffectsToActors(item, targetActors);
  if (result.appliedCount > 0) {
    ui?.notifications?.info(
      game.i18n.format("DG.Combat.WeaponEffectsAppliedNotification", {
        effects: result.effectNames.join(", "),
        targets: result.actorNames.join(", "),
      }),
    );
  }
  return result;
}
