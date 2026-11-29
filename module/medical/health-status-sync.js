const FOUNDRY_MYSTERY_MAN = "icons/svg/mystery-man.svg";

/** @type {Readonly<Record<string, string>>} */
export const DEFAULT_ACTOR_ICONS = Object.freeze({
  agent: "systems/deltagreen/assets/icons/actor-agent.svg",
  npc: "systems/deltagreen/assets/icons/actor-npc.svg",
  unnatural: "systems/deltagreen/assets/icons/actor-unnatural.svg",
  vehicle: "systems/deltagreen/assets/icons/actor-vehicle.svg",
});

/**
 * Resolve the default portrait / prototype token icon for a newly created actor.
 *
 * @param {string} actorType
 * @param {string|null|undefined} currentImg
 * @returns {string|undefined}
 */
export function resolveDefaultActorIcon(actorType, currentImg) {
  if (currentImg && currentImg !== FOUNDRY_MYSTERY_MAN) {
    return currentImg;
  }
  return DEFAULT_ACTOR_ICONS[actorType] ?? DEFAULT_ACTOR_ICONS.npc;
}

/**
 * Automatically synchronize `dead` (at <= 0 HP) and `unconscious` (at 1..2 HP for Agents/NPCs)
 * status effects on an Actor whenever `system.health.value` changes.
 *
 * @param {Actor|any} actor
 * @param {number|null} [previousHp]
 * @returns {Promise<void>}
 */
export async function syncActorHealthStatuses(actor, previousHp = null) {
  if (!actor || typeof actor.toggleStatusEffect !== "function") return;

  const newHp = Number(actor.system?.health?.value);
  if (!Number.isFinite(newHp)) return;

  const isDeadNow = newHp <= 0;
  const wasDeadBefore =
    (typeof previousHp === "number" && previousHp <= 0) ||
    Boolean(actor.statuses?.has?.("dead"));

  if (isDeadNow) {
    if (!actor.statuses?.has?.("dead")) {
      await actor.toggleStatusEffect("dead", { active: true, overlay: true });
    }
    if (actor.statuses?.has?.("unconscious")) {
      await actor.toggleStatusEffect("unconscious", { active: false });
    }
    return;
  }

  if (wasDeadBefore && actor.statuses?.has?.("dead")) {
    await actor.toggleStatusEffect("dead", { active: false });
  }

  if (actor.type === "agent" || actor.type === "npc") {
    const shouldBeUnconscious = newHp > 0 && newHp <= 2;
    const isUnconscious = Boolean(actor.statuses?.has?.("unconscious"));
    if (shouldBeUnconscious && !isUnconscious) {
      await actor.toggleStatusEffect("unconscious", { active: true });
    } else if (!shouldBeUnconscious && isUnconscious) {
      await actor.toggleStatusEffect("unconscious", { active: false });
    }
  }
}
