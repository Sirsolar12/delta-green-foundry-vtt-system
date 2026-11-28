import DG from "../config/index.js";

/**
 * Compute deterministic Delta Green combat initiative from an actor's DEX score.
 * Per Agent's Handbook p. 50, combatants act in descending DEX order without rolling dice.
 *
 * @param {Actor|object|null} actor
 * @returns {number}
 */
export function computeActorDexInitiative(actor) {
  if (!actor || actor.type === "vehicle") {
    return 0;
  }
  const dex = actor.system?.statistics?.dex;
  const raw = dex?.effectiveValue ?? dex?.value ?? 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Formula string for Foundry's Combatant initiative fallback.
 *
 * @param {Actor|object|null} actor
 * @returns {string}
 */
export function getInitiativeFormulaForActor(actor) {
  if (!actor || actor.type === "vehicle") {
    return "0";
  }
  if (typeof actor.system?.statistics?.dex?.effectiveValue === "number") {
    return "@statistics.dex.effectiveValue";
  }
  return "@statistics.dex.value";
}

/**
 * Populate missing initiative on a newly created Combatant when auto-DEX is enabled.
 *
 * @param {Combatant} combatant
 * @param {object} data
 */
export function applyCombatantAutoDexInitiative(combatant, data = {}) {
  try {
    if (!game?.settings?.get(DG.ID, "autoDexInitiative")) return;
    if (data?.initiative !== null && data?.initiative !== undefined) return;
    if (combatant.initiative !== null && combatant.initiative !== undefined) {
      return;
    }
    const dexInit = computeActorDexInitiative(combatant.actor);
    combatant.updateSource({ initiative: dexInit });
  } catch {
    // Ignore if setting is not yet initialized in headless context.
  }
}

/**
 * Build a Delta Green Combat document subclass around Foundry's runtime Combat class.
 *
 * @param {typeof Combat} BaseCombat
 * @returns {typeof Combat}
 */
export function createDGCombatClass(BaseCombat) {
  return class DGCombat extends BaseCombat {
    /** @override */
    _getInitiativeFormula(combatant) {
      return getInitiativeFormulaForActor(combatant?.actor);
    }

    /** @override */
    async startCombat() {
      if (game?.settings?.get(DG.ID, "autoDexInitiative")) {
        const updates = this.combatants
          .filter((c) => c.initiative === null || c.initiative === undefined)
          .map((c) => ({
            _id: c.id,
            initiative: computeActorDexInitiative(c.actor),
          }));
        if (updates.length > 0) {
          await this.updateEmbeddedDocuments("Combatant", updates);
        }
      }
      return super.startCombat();
    }
  };
}
