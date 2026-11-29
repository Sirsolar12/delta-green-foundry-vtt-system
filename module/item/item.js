import { getDGRollToken } from "../chat/dg-chat-card.js";
import { captureCurrentTargets } from "../combat/targeting.js";
import appendMeleeDamageBonus from "../roll/melee-damage.js";
import { DGDamageRoll, DGLethalityRoll, processDGRoll } from "../roll/roll.js";

/**
 * Extend the basic Item with some very simple modifications.
 * @extends {Item}
 */
export default class DeltaGreenItem extends Item {
  /**
   * Handle clickable damage or lethality rolls (including from attack chat cards).
   *
   * @param {object} [params]
   * @param {boolean} [params.critical=false]
   * @param {boolean} [params.lethal=false]
   * @param {import("../combat/targeting.js").DGTargetSnapshot[]|null} [params.targets=null]
   * @param {Event|object} [params.event={}]
   * @returns {Promise<void>}
   */
  async roll({
    critical = false,
    lethal = false,
    ignoreArmor = false,
    lethalityOverride = null,
    killRadiusOverride = null,
    targets = null,
    event = {},
  } = {}) {
    const item = this;
    const { actor } = this;
    const resolvedTargets = targets?.length ? targets : captureCurrentTargets();
    const token = actor ? getDGRollToken(actor, actor.sheet?.token) : null;

    let roll;
    if (lethal) {
      roll = new DGLethalityRoll(
        "1D100",
        {},
        {
          rollType: "lethality",
          actor,
          item,
          token,
          critical: Boolean(critical),
          ignoreArmor: Boolean(ignoreArmor),
          lethalityOverride,
          killRadiusOverride,
          targets: resolvedTargets,
        },
      );
    } else {
      let diceFormula = appendMeleeDamageBonus(
        item.system.damage,
        actor,
        item.system.skill,
      );

      if (critical) {
        diceFormula = `2*(${diceFormula})`;
      }

      roll = new DGDamageRoll(
        diceFormula,
        {},
        {
          rollType: "damage",
          actor,
          item,
          token,
          critical: Boolean(critical),
          ignoreArmor: Boolean(ignoreArmor),
          targets: resolvedTargets,
        },
      );
    }

    if (actor?.sheet?.processRoll) {
      return actor.sheet.processRoll(event, roll);
    }
    return processDGRoll(event, roll);
  }
}
