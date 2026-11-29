import { DGRoll } from "./classes/dg-roll.js";
import { DGPercentileRoll } from "./classes/dg-percentile-roll.js";
import { DGLethalityRoll } from "./classes/dg-lethality-roll.js";
import { DGDamageRoll } from "./classes/dg-damage-roll.js";
import { DGSanityDamageRoll } from "./classes/dg-sanity-damage-roll.js";
import appendMeleeDamageBonus from "./melee-damage.js";
import { consumeAimingAfterAttack } from "../combat/range-and-aim.js";
import { captureCurrentTargets } from "../combat/targeting.js";
import { consumeGearUseAfterRoll } from "../gear/gear-automation.js";
import DGUtils from "../utils/utility-functions.js";

export {
  DGRoll,
  DGPercentileRoll,
  DGLethalityRoll,
  DGDamageRoll,
  DGSanityDamageRoll,
};

/**
 * Build a Delta Green roll from a click target's dataset.
 *
 * @param {DOMStringMap} dataset
 * @param {object} params
 * @param {Actor|null} [params.actor]
 * @param {Item|null} [params.item]
 * @param {HTMLElement} [params.element]
 * @param {"actor"|"item"} [params.sanityDamageSource]
 * @returns {Roll}
 */
export function createDGRollFromDataset(
  dataset,
  {
    actor = null,
    item = null,
    element = null,
    sanityDamageSource = "actor",
    token = null,
  } = {},
) {
  const isCombatRoll = ["weapon", "damage", "lethality"].includes(
    dataset.rolltype,
  );
  const rollOptions = {
    rollType: dataset.rolltype,
    key: dataset.key,
    actor,
    specialTrainingName: dataset?.name || null,
    item,
    token,
    targets: isCombatRoll ? captureCurrentTargets() : [],
  };

  let roll = new Roll("1d100", {});
  switch (dataset.rolltype) {
    case "stat":
    case "skill":
    case "sanity":
    case "special-training":
    case "weapon":
    case "luck":
      roll = new DGPercentileRoll("1D100", {}, rollOptions);
      break;
    case "lethality":
      roll = new DGLethalityRoll("1D100", {}, rollOptions);
      break;
    case "damage": {
      const diceFormula = appendMeleeDamageBonus(
        item.system.damage,
        actor,
        item.system.skill,
      );
      roll = new DGDamageRoll(diceFormula, {}, rollOptions);
      break;
    }
    case "sanity-damage": {
      let successLoss;
      let failedLoss;
      if (sanityDamageSource === "item" && item) {
        const isLearntDamage = element?.hasAttribute("data-san-on-learn");
        const sanityData = isLearntDamage
          ? item.system.learnedSanity
          : item.system.sanity;
        ({ successLoss, failedLoss } = sanityData);
      } else if (actor) {
        ({ successLoss, failedLoss } = actor.system.sanity);
      } else {
        break;
      }
      const combinedFormula = `{${successLoss}, ${failedLoss}}`;
      roll = new DGSanityDamageRoll(combinedFormula, {}, rollOptions);
      break;
    }
    default:
      break;
  }
  return roll;
}

/**
 * Show an optional modifier dialog (or apply fast hotkey ±20%), evaluate, and send a roll to chat.
 *
 * Hotkeys:
 * - `Shift + Click` or `Right-Click`: open Tactical Roll Calculator / Modify Dialog
 * - `Ctrl/Cmd + Click`: instant `+20%` roll without dialog
 * - `Alt + Click`: instant `−20%` roll without dialog
 * - `Left-Click`: unmodified `0%` roll
 *
 * @param {Event|object} event
 * @param {Roll} roll
 * @returns {Promise<boolean>} `true` if the roll was evaluated and posted, `false` if blocked or canceled.
 */
export async function processDGRoll(event, roll) {
  const shiftKey = Boolean(event?.shiftKey);
  const ctrlOrMeta = Boolean(event?.ctrlKey || event?.metaKey);
  const altKey = Boolean(event?.altKey);
  const isRightClick =
    !ctrlOrMeta &&
    (event?.which === 3 ||
      event?.button === 2 ||
      event?.type === "contextmenu");
  const openCalculatorExplicit = Boolean(event?.openCalculator);
  const alwaysShowDialog =
    !ctrlOrMeta &&
    !altKey &&
    Boolean(game.settings?.get?.("deltagreen", "alwaysShowRollDialog"));

  if (roll instanceof DGPercentileRoll && roll.blockedRollMessage) {
    ui.notifications.warn(roll.blockedRollMessage, { localize: true });
    return false;
  }

  if (shiftKey || isRightClick || openCalculatorExplicit || alwaysShowDialog) {
    if (!(roll instanceof DGSanityDamageRoll)) {
      const dialogData = await roll.showDialog();
      if (!dialogData) return false;
      if (dialogData.newFormula) {
        roll = new DGDamageRoll(dialogData.newFormula, {}, roll.options);
      }
      if (Number.isFinite(dialogData.targetModifier)) {
        roll.modifier += dialogData.targetModifier;
      }
      if (Array.isArray(dialogData.tacticalFactors)) {
        roll.tacticalFactors = dialogData.tacticalFactors;
      }
      if (dialogData.ignoreArmor) {
        roll.ignoreArmor = true;
      }
      if (dialogData.messageMode) {
        roll.options.messageMode = dialogData.messageMode;
      }
    }
  } else if (roll instanceof DGPercentileRoll) {
    if (roll.matchedGearBonus?.bonus) {
      const gearChipId = `gear_bonus_${roll.matchedGearBonus.itemId || "kit"}`;
      const gearLabel = roll.matchedGearBonus.usesState?.hasUses
        ? `${roll.matchedGearBonus.itemName} (${roll.matchedGearBonus.usesState.display})`
        : roll.matchedGearBonus.itemName;
      roll.modifier += roll.matchedGearBonus.bonus;
      roll.tacticalFactors = [
        ...(roll.tacticalFactors ?? []),
        {
          id: gearChipId,
          label: gearLabel,
          mod: roll.matchedGearBonus.bonus,
          ignoreArmor: false,
        },
      ];
    }

    if (roll.autoRangeInfo) {
      if (roll.autoRangeInfo.outOfMaxRange) {
        ui.notifications.warn(
          game.i18n.format("DG.Combat.OutOfMaxRangeWarning", {
            distance: roll.autoRangeInfo.distanceMeters,
            maxRange: roll.autoRangeInfo.baseRangeMeters * 5,
          }),
        );
      }
      if (roll.autoRangeInfo.mod !== 0 || roll.autoRangeInfo.tier === "base") {
        roll.modifier += roll.autoRangeInfo.mod;
        roll.tacticalFactors = [
          ...(roll.tacticalFactors ?? []),
          {
            id: roll.autoRangeInfo.chipId ?? "auto_range_base",
            label: roll.autoRangeInfo.summaryLabel,
            mod: roll.autoRangeInfo.mod,
            ignoreArmor: false,
          },
        ];
      }
    }

    if (ctrlOrMeta && !altKey) {
      roll.modifier += 20;
      roll.tacticalFactors = [
        ...(roll.tacticalFactors ?? []),
        {
          id: "hotkey_plus_20",
          label: DGUtils.localizeWithFallback(
            "DG.Tactical.QuickBonus20",
            "Quick Bonus",
          ),
          mod: 20,
          ignoreArmor: false,
        },
      ];
    } else if (altKey && !ctrlOrMeta) {
      roll.modifier -= 20;
      roll.tacticalFactors = [
        ...(roll.tacticalFactors ?? []),
        {
          id: "hotkey_minus_20",
          label: DGUtils.localizeWithFallback(
            "DG.Tactical.QuickPenalty20",
            "Quick Penalty",
          ),
          mod: -20,
          ignoreArmor: false,
        },
      ];
    }
  }

  await roll.evaluate();
  if (roll instanceof DGPercentileRoll && roll.type === "weapon") {
    roll.consumedAiming = await consumeAimingAfterAttack(roll.actor);
  }
  if (roll instanceof DGPercentileRoll && roll.matchedGearBonus?.consumeUse) {
    const gearChipId = `gear_bonus_${roll.matchedGearBonus.itemId || "kit"}`;
    const usedGearChip = (roll.tacticalFactors ?? []).some(
      (f) => f.id === gearChipId,
    );
    if (usedGearChip) {
      await consumeGearUseAfterRoll(roll.matchedGearBonus);
    }
  }
  await roll.toChat();
  return true;
}
