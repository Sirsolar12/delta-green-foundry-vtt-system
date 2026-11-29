import DG from "../config/index.js";
import { SUPPORTED_ACTOR_TYPES } from "../active-effect/effect-fields.js";
import { syncExhaustionEffect } from "../active-effect/runtime/exhaustion-effect.js";
import {
  applyStimulantEffect,
  clearStimulantEffects,
  hasActiveStimulantEffect,
} from "../active-effect/runtime/stimulant-effect.js";
import { isActorImmuneToCondition } from "./actor-traits.js";

/**
 * Build a Foundry v14 ActiveEffect V2 change entry (`DGActiveEffectTypeDataModel`).
 *
 * @param {string} key
 * @param {number} modifier
 * @returns {{ key: string, type: string, value: string, phase: string }}
 */
function buildAddRollTargetChange(key, modifier) {
  return {
    key,
    type: "add",
    value: String(modifier),
    phase: "final",
  };
}

export const INSANITY_CONDITION_IDS = [
  "dg-insanity-flee",
  "dg-insanity-struggle",
  "dg-insanity-submit",
];

/**
 * Authoritative Delta Green Tactical, Physical & Psychological Condition Catalog.
 * Powers `CONFIG.statusEffects`, the 1-click Actor Effects tab toggles, and `deltagreen.conditions`.
 */
export const DG_CONDITION_CATALOG = [
  // 1. Combat & Tactical Conditions
  {
    id: "dg-aiming",
    group: "combat",
    nameKey: "DG.Conditions.Aiming",
    shortKey: "DG.Conditions.Short.Aiming",
    hintKey: "DG.Conditions.Hint.Aiming",
    badge: "+20%",
    img: "systems/deltagreen/assets/icons/crosshair.svg",
    changes: [buildAddRollTargetChange("system.rollTarget.allSkills", 20)],
  },
  {
    id: "dg-pinned",
    group: "combat",
    nameKey: "DG.Conditions.Pinned",
    shortKey: "DG.Conditions.Short.Pinned",
    hintKey: "DG.Conditions.Hint.Pinned",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/bullet-impacts.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "dg-prone",
    group: "combat",
    nameKey: "DG.Conditions.Prone",
    shortKey: "DG.Conditions.Short.Prone",
    hintKey: "DG.Conditions.Hint.Prone",
    badge: "",
    img: "systems/deltagreen/assets/icons/camping-gear.svg",
    changes: [],
  },
  {
    id: "dg-grappled",
    group: "combat",
    nameKey: "DG.Conditions.Grappled",
    shortKey: "DG.Conditions.Short.Grappled",
    hintKey: "DG.Conditions.Hint.Grappled",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/handcuffs.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "dg-stunned",
    group: "combat",
    nameKey: "DG.Conditions.Stunned",
    shortKey: "DG.Conditions.Short.Stunned",
    hintKey: "DG.Conditions.Hint.Stunned",
    badge: "",
    img: "systems/deltagreen/assets/icons/electroshock.svg",
    changes: [],
  },
  {
    id: "dg-blinded",
    group: "combat",
    nameKey: "DG.Conditions.Blinded",
    shortKey: "DG.Conditions.Short.Blinded",
    hintKey: "DG.Conditions.Hint.Blinded",
    badge: "−40%",
    img: "systems/deltagreen/assets/icons/goggles.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -40),
      buildAddRollTargetChange("system.rollTarget.statistics", -40),
    ],
  },

  // 2. Wounds, Physiology & Environmental Hazards
  {
    id: "dg-bleeding",
    group: "physical",
    nameKey: "DG.Conditions.Bleeding",
    shortKey: "DG.Conditions.Short.Bleeding",
    hintKey: "DG.Conditions.Hint.Bleeding",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/claw-slashes.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "dg-exhausted",
    group: "physical",
    nameKey: "DG.Conditions.Exhausted",
    shortKey: "DG.Conditions.Short.Exhausted",
    hintKey: "DG.Conditions.Hint.Exhausted",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/magic-shield.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
      buildAddRollTargetChange("system.rollTarget.sanity", -20),
    ],
  },
  {
    id: "dg-stimulants",
    group: "physical",
    nameKey: "DG.Conditions.Stimulants",
    shortKey: "DG.Conditions.Short.Stimulants",
    hintKey: "DG.Conditions.Hint.Stimulants",
    badge: "",
    img: "systems/deltagreen/assets/icons/tablet.svg",
    changes: [],
  },
  {
    id: "dg-burning",
    group: "physical",
    nameKey: "DG.Conditions.Burning",
    shortKey: "DG.Conditions.Short.Burning",
    hintKey: "DG.Conditions.Hint.Burning",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/flamethrower.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "dg-poisoned",
    group: "physical",
    nameKey: "DG.Conditions.Poisoned",
    shortKey: "DG.Conditions.Short.Poisoned",
    hintKey: "DG.Conditions.Hint.Poisoned",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/acid.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "dg-suffocating",
    group: "physical",
    nameKey: "DG.Conditions.Suffocating",
    shortKey: "DG.Conditions.Short.Suffocating",
    hintKey: "DG.Conditions.Hint.Suffocating",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/gas-mask.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "unconscious",
    group: "physical",
    isCoreStatus: true,
    nameKey: "DG.Conditions.Unconscious",
    shortKey: "DG.Conditions.Short.Unconscious",
    hintKey: "DG.Conditions.Hint.Unconscious",
    badge: "",
    img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
    changes: [],
  },

  // 3. Sanity, Trauma & Pharmaceuticals
  {
    id: "dg-acute-episode",
    group: "mental",
    nameKey: "DG.Conditions.AcuteEpisode",
    shortKey: "DG.Conditions.Short.AcuteEpisode",
    hintKey: "DG.Conditions.Hint.AcuteEpisode",
    badge: "−20%",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    changes: [buildAddRollTargetChange("system.rollTarget.allSkills", -20)],
  },
  {
    id: "dg-sedatives",
    group: "mental",
    nameKey: "DG.Conditions.Sedatives",
    shortKey: "DG.Conditions.Short.Sedatives",
    hintKey: "DG.Conditions.Hint.Sedatives",
    badge: "+20% ОР / −20%",
    img: "systems/deltagreen/assets/icons/ppe.svg",
    changes: [
      buildAddRollTargetChange("system.rollTarget.sanity", 20),
      buildAddRollTargetChange("system.rollTarget.allSkills", -20),
      buildAddRollTargetChange("system.rollTarget.statistics", -20),
    ],
  },
  {
    id: "dg-insanity-flee",
    group: "mental",
    nameKey: "DG.Conditions.InsanityFlee",
    shortKey: "DG.Conditions.Short.InsanityFlee",
    hintKey: "DG.Conditions.Hint.InsanityFlee",
    badge: "",
    img: "systems/deltagreen/assets/icons/person-black-bg.svg",
    changes: [],
  },
  {
    id: "dg-insanity-struggle",
    group: "mental",
    nameKey: "DG.Conditions.InsanityStruggle",
    shortKey: "DG.Conditions.Short.InsanityStruggle",
    hintKey: "DG.Conditions.Hint.InsanityStruggle",
    badge: "",
    img: "systems/deltagreen/assets/icons/punch.svg",
    changes: [],
  },
  {
    id: "dg-insanity-submit",
    group: "mental",
    nameKey: "DG.Conditions.InsanitySubmit",
    shortKey: "DG.Conditions.Short.InsanitySubmit",
    hintKey: "DG.Conditions.Hint.InsanitySubmit",
    badge: "",
    img: "systems/deltagreen/assets/icons/sly.svg",
    changes: [],
  },
];

const CONDITION_GROUP_LABELS = {
  combat: "DG.Conditions.Group.Combat",
  physical: "DG.Conditions.Group.Physical",
  mental: "DG.Conditions.Group.Mental",
};

/**
 * Look up a canonical condition definition by ID.
 *
 * @param {string} conditionId
 * @returns {object|undefined}
 */
export function getDGConditionDefinition(conditionId) {
  return DG_CONDITION_CATALOG.find((entry) => entry.id === conditionId);
}

/**
 * Canonical Delta Green combat, physical & psychological status effects for Foundry v14 Token HUD.
 * Uses `system.changes` (`type: "add"`, `phase: "final"`) on `system.rollTarget.*`
 * so character sheets and tooltips reflect exact mechanical penalties and bonuses.
 *
 * @returns {object[]}
 */
export function buildDGStatusEffects() {
  return DG_CONDITION_CATALOG.filter((entry) => !entry.isCoreStatus).map(
    (entry) => ({
      id: entry.id,
      name: entry.nameKey,
      img: entry.img,
      hud: true,
      statuses: [entry.id],
      system: {
        changes: entry.changes.map((change) => ({ ...change })),
      },
    }),
  );
}

/**
 * Register Delta Green status effects onto `CONFIG.statusEffects` without duplicating ids
 * or removing essential Foundry core states (`dead`, `unconscious`, `prone`, `blind`, `deaf`).
 */
export function registerDGStatusEffects() {
  if (typeof CONFIG === "undefined" || !CONFIG.statusEffects) {
    return;
  }

  const dgEffects = buildDGStatusEffects();

  if (Array.isArray(CONFIG.statusEffects)) {
    const existingIds = new Set(CONFIG.statusEffects.map((e) => e.id));
    for (const effect of dgEffects) {
      if (!existingIds.has(effect.id)) {
        CONFIG.statusEffects.push(effect);
      }
    }
    return;
  }

  if (typeof CONFIG.statusEffects === "object") {
    for (const effect of dgEffects) {
      if (!(effect.id in CONFIG.statusEffects)) {
        CONFIG.statusEffects[effect.id] = effect;
      }
    }
  }
}

/**
 * Check whether an embedded ActiveEffect represents a specific condition ID.
 *
 * @param {ActiveEffect|object} effect
 * @param {string} conditionId
 * @returns {boolean}
 */
function effectMatchesCondition(effect, conditionId) {
  if (!effect || effect.disabled) return false;
  if (effect.statuses instanceof Set && effect.statuses.has(conditionId)) {
    return true;
  }
  if (Array.isArray(effect.statuses) && effect.statuses.includes(conditionId)) {
    return true;
  }
  const flagId =
    effect.flags?.[DG.ID]?.conditionId ??
    effect.getFlag?.(DG.ID, "conditionId") ??
    "";
  return flagId === conditionId;
}

/**
 * Determine whether a condition is currently active on an Actor.
 * Synchronizes seamlessly with Agent exhaustion & stimulant flags as well as status effects.
 *
 * @param {Actor|null|undefined} actor
 * @param {string} conditionId
 * @returns {boolean}
 */
export function isActorConditionActive(actor, conditionId) {
  if (!actor || !conditionId) return false;

  if (actor.type === "agent") {
    if (conditionId === "dg-exhausted") {
      const persistedExhausted = Boolean(
        actor._source?.system?.physical?.exhausted ??
          actor.system?.physical?.exhausted,
      );
      if (persistedExhausted) return true;
    }
    if (conditionId === "dg-stimulants" && hasActiveStimulantEffect(actor)) {
      return true;
    }
  }

  if (actor.statuses instanceof Set && actor.statuses.has(conditionId)) {
    return true;
  }

  const effects = Array.from(actor.effects ?? []);
  return effects.some((eff) => effectMatchesCondition(eff, conditionId));
}

/**
 * Build grouped quick-toggle view models for the Actor Effects tab (`agent`, `npc`, `unnatural`).
 *
 * @param {Actor} actor
 * @returns {Array<{ id: string, label: string, conditions: Array<object> }>}
 */
export function buildQuickConditionGroups(actor) {
  const localize = (key) => game?.i18n?.localize?.(key) ?? key;

  return ["combat", "physical", "mental"].map((groupId) => ({
    id: groupId,
    label: localize(CONDITION_GROUP_LABELS[groupId]),
    conditions: DG_CONDITION_CATALOG.filter(
      (entry) => entry.group === groupId,
    ).map((entry) => {
      const fullLabel = localize(entry.nameKey);
      const hint = localize(entry.hintKey);
      return {
        id: entry.id,
        label: fullLabel,
        shortLabel: localize(entry.shortKey),
        badge: entry.badge,
        img: entry.img,
        active: isActorConditionActive(actor, entry.id),
        tooltip:
          hint && hint !== entry.hintKey ? `${fullLabel} — ${hint}` : fullLabel,
      };
    }),
  }));
}

/**
 * Apply or remove a status/condition via `actor.toggleStatusEffect` when available,
 * or fallback to embedded `ActiveEffect` creation/deletion for custom/headless actors.
 *
 * @param {Actor} actor
 * @param {string} conditionId
 * @param {boolean} nextActive
 * @returns {Promise<void>}
 */
async function setActorStatusOrEmbeddedEffect(actor, conditionId, nextActive) {
  if (typeof actor.toggleStatusEffect === "function") {
    await actor.toggleStatusEffect(conditionId, { active: nextActive });
    return;
  }

  const existing = Array.from(actor.effects ?? []).filter((eff) =>
    effectMatchesCondition(eff, conditionId),
  );

  if (!nextActive) {
    if (
      existing.length &&
      typeof actor.deleteEmbeddedDocuments === "function"
    ) {
      await actor.deleteEmbeddedDocuments(
        "ActiveEffect",
        existing.map((e) => e.id).filter(Boolean),
      );
    }
    return;
  }

  if (existing.length) return;

  const def = getDGConditionDefinition(conditionId);
  if (!def || typeof actor.createEmbeddedDocuments !== "function") return;

  const localize = (key) => game?.i18n?.localize?.(key) ?? key;
  await actor.createEmbeddedDocuments("ActiveEffect", [
    {
      name: localize(def.nameKey),
      img: def.img,
      transfer: false,
      disabled: false,
      statuses: [conditionId],
      system: {
        changes: def.changes.map((change) => ({ ...change })),
      },
      flags: {
        [DG.ID]: {
          conditionId,
        },
      },
    },
  ]);
}

/**
 * Toggle (or explicitly activate/deactivate) a canonical Delta Green condition on an Actor.
 * Enforces mutual exclusion across Temporary Insanity modes (`Flee` / `Struggle` / `Submit`)
 * and synchronizes `dg-exhausted` & `dg-stimulants` with Agent sheet physiology.
 *
 * @param {Actor|null|undefined} actor
 * @param {string} conditionId
 * @param {object} [options]
 * @param {boolean} [options.active]
 * @returns {Promise<boolean>} Resulting active state.
 */
export async function toggleActorCondition(
  actor,
  conditionId,
  { active } = {},
) {
  if (!actor || !SUPPORTED_ACTOR_TYPES.has(actor.type)) return false;
  const def = getDGConditionDefinition(conditionId);
  if (!def) return false;

  const currentlyActive = isActorConditionActive(actor, conditionId);
  const nextActive = typeof active === "boolean" ? active : !currentlyActive;

  if (nextActive && isActorImmuneToCondition(actor, conditionId)) {
    if (typeof ui !== "undefined" && ui?.notifications?.info) {
      ui.notifications.info(
        game?.i18n?.format
          ? game.i18n.format("DG.Traits.ConditionImmuneNotification", {
              target: actor.name,
              effect: game.i18n.localize(def.nameKey),
            })
          : `${actor.name}: иммунитет`,
      );
    }
    return false;
  }

  // Mutual exclusion for Temporary Insanity (Flee / Struggle / Submit)
  if (nextActive && INSANITY_CONDITION_IDS.includes(conditionId)) {
    for (const otherId of INSANITY_CONDITION_IDS) {
      if (otherId !== conditionId && isActorConditionActive(actor, otherId)) {
        // eslint-disable-next-line no-await-in-loop
        await setActorStatusOrEmbeddedEffect(actor, otherId, false);
      }
    }
  }

  // Bi-directional sync with Agent Exhaustion & Stimulant mechanics
  if (actor.type === "agent") {
    if (conditionId === "dg-exhausted") {
      if (typeof actor.update === "function") {
        await actor.update({ "system.physical.exhausted": nextActive });
      }
      if (actor.effects && typeof foundry !== "undefined") {
        await syncExhaustionEffect(actor);
      }
      return nextActive;
    }

    if (conditionId === "dg-stimulants") {
      if (nextActive) {
        await applyStimulantEffect(actor, 4);
      } else {
        await clearStimulantEffects(actor);
      }
      if (actor.effects && typeof foundry !== "undefined") {
        await syncExhaustionEffect(actor);
      }
      return nextActive;
    }
  }

  await setActorStatusOrEmbeddedEffect(actor, conditionId, nextActive);
  return nextActive;
}

/**
 * Determine whether an Item document is a Condition Preset from `deltagreen.conditions` (or custom).
 *
 * @param {Item|object|null|undefined} item
 * @returns {boolean}
 */
export function isConditionPresetItem(item) {
  if (!item) return false;
  return Boolean(
    item.flags?.[DG.ID]?.isConditionPreset ??
      item.getFlag?.(DG.ID, "isConditionPreset"),
  );
}

/**
 * Apply a dropped Condition Preset Item onto an Actor (`agent`, `npc`, `unnatural`)
 * as an active status/condition rather than adding a physical inventory item.
 *
 * @param {Actor} actor
 * @param {Item|object} item
 * @returns {Promise<boolean>}
 */
export async function applyConditionPresetItemToActor(actor, item) {
  if (
    !actor ||
    !SUPPORTED_ACTOR_TYPES.has(actor.type) ||
    !isConditionPresetItem(item)
  ) {
    return false;
  }

  const conditionId = String(
    item.flags?.[DG.ID]?.conditionId ??
      item.getFlag?.(DG.ID, "conditionId") ??
      "",
  ).trim();

  const knownDef = conditionId ? getDGConditionDefinition(conditionId) : null;
  if (knownDef) {
    await toggleActorCondition(actor, conditionId, { active: true });
  } else {
    const rawEffects = Array.from(item.effects ?? []);
    if (
      !rawEffects.length ||
      typeof actor.createEmbeddedDocuments !== "function"
    ) {
      return false;
    }
    const payloads = rawEffects.map((eff) => {
      const data =
        typeof eff.toObject === "function" ? eff.toObject() : { ...eff };
      delete data._id;
      delete data._key;
      data.transfer = false;
      data.disabled = false;
      return data;
    });
    await actor.createEmbeddedDocuments("ActiveEffect", payloads);
  }

  if (typeof ui !== "undefined" && ui.notifications?.info) {
    const conditionName = item.name || conditionId;
    const msg =
      game?.i18n?.format?.("DG.Conditions.AppliedNotification", {
        actor: actor.name,
        condition: conditionName,
      }) ?? `${actor.name}: ${conditionName}`;
    ui.notifications.info(msg);
  }

  return true;
}

/**
 * Handle dropping a Condition Preset Item from `deltagreen.conditions` onto a Canvas Token.
 *
 * @param {Canvas|object} canvasInstance
 * @param {object} data
 * @returns {Promise<boolean>} `true` if handled as a condition drop.
 */
export async function handleConditionCanvasDrop(canvasInstance, data) {
  if (!data || data.type !== "Item" || !data.uuid) return false;
  if (typeof globalThis.fromUuid !== "function") return false;

  const item = await globalThis.fromUuid(data.uuid);
  if (!isConditionPresetItem(item)) return false;

  const dropX = Number(data.x);
  const dropY = Number(data.y);
  if (!Number.isFinite(dropX) || !Number.isFinite(dropY)) return false;

  const placeables = Array.from(canvasInstance?.tokens?.placeables ?? []);
  const hitToken = placeables.find((tok) => {
    const tx = Number(tok.x ?? tok.document?.x ?? 0);
    const ty = Number(tok.y ?? tok.document?.y ?? 0);
    const tw = Number(tok.w ?? tok.hitArea?.width ?? 100);
    const th = Number(tok.h ?? tok.hitArea?.height ?? 100);
    return dropX >= tx && dropX <= tx + tw && dropY >= ty && dropY <= ty + th;
  });

  if (!hitToken?.actor) return false;
  return applyConditionPresetItemToActor(hitToken.actor, item);
}
