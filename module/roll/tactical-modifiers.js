import { clampPercentileRollTarget } from "../active-effect/runtime/derived.js";
import DGUtils from "../utils/utility-functions.js";

const RANGED_WEAPON_SKILLS = new Set([
  "firearms",
  "heavy_weapons",
  "artillery",
]);

const MELEE_WEAPON_SKILLS = new Set(["melee_weapons", "unarmed_combat"]);

/**
 * @typedef {object} TacticalChipDefinition
 * @property {string} id
 * @property {string} labelKey
 * @property {string} tooltipKey
 * @property {number} mod
 * @property {string|null} [exclusiveGroup]
 * @property {boolean} [ignoreArmor]
 * @property {boolean} [detectAimingEffect]
 */

/** @type {Record<string, TacticalChipDefinition[]>} */
const TACTICAL_CHIPS_BY_SCOPE = {
  ranged: [
    {
      id: "aiming",
      labelKey: "DG.Tactical.Aiming",
      tooltipKey: "DG.Tactical.AimingTooltip",
      mod: 20,
      detectAimingEffect: true,
    },
    {
      id: "point_blank",
      labelKey: "DG.Tactical.PointBlank",
      tooltipKey: "DG.Tactical.PointBlankTooltip",
      mod: 20,
    },
    {
      id: "laser_optic",
      labelKey: "DG.Tactical.LaserOptic",
      tooltipKey: "DG.Tactical.LaserOpticTooltip",
      mod: 20,
    },
    {
      id: "selective_fire",
      labelKey: "DG.Tactical.SelectiveFire",
      tooltipKey: "DG.Tactical.SelectiveFireTooltip",
      mod: 20,
    },
    {
      id: "large_target",
      labelKey: "DG.Tactical.LargeTarget",
      tooltipKey: "DG.Tactical.LargeTargetTooltip",
      mod: 20,
    },
    {
      id: "long_range",
      labelKey: "DG.Tactical.LongRange",
      tooltipKey: "DG.Tactical.LongRangeTooltip",
      mod: -20,
      exclusiveGroup: "range",
    },
    {
      id: "extreme_range",
      labelKey: "DG.Tactical.ExtremeRange",
      tooltipKey: "DG.Tactical.ExtremeRangeTooltip",
      mod: -40,
      exclusiveGroup: "range",
    },
    {
      id: "partial_cover",
      labelKey: "DG.Tactical.PartialCover",
      tooltipKey: "DG.Tactical.PartialCoverTooltip",
      mod: -20,
      exclusiveGroup: "cover",
    },
    {
      id: "heavy_cover",
      labelKey: "DG.Tactical.HeavyCover",
      tooltipKey: "DG.Tactical.HeavyCoverTooltip",
      mod: -40,
      exclusiveGroup: "cover",
    },
    {
      id: "called_shot_partial",
      labelKey: "DG.Tactical.CalledShotPartial",
      tooltipKey: "DG.Tactical.CalledShotPartialTooltip",
      mod: -20,
      exclusiveGroup: "calledShot",
      ignoreArmor: true,
    },
    {
      id: "called_shot_heavy",
      labelKey: "DG.Tactical.CalledShotHeavy",
      tooltipKey: "DG.Tactical.CalledShotHeavyTooltip",
      mod: -40,
      exclusiveGroup: "calledShot",
      ignoreArmor: true,
    },
  ],
  melee: [
    {
      id: "aiming",
      labelKey: "DG.Tactical.Aiming",
      tooltipKey: "DG.Tactical.AimingTooltip",
      mod: 20,
      detectAimingEffect: true,
    },
    {
      id: "outnumbering",
      labelKey: "DG.Tactical.Outnumbering",
      tooltipKey: "DG.Tactical.OutnumberingTooltip",
      mod: 20,
    },
    {
      id: "pinned_target",
      labelKey: "DG.Tactical.PinnedTarget",
      tooltipKey: "DG.Tactical.PinnedTargetTooltip",
      mod: 20,
    },
    {
      id: "awkward_position",
      labelKey: "DG.Tactical.AwkwardPosition",
      tooltipKey: "DG.Tactical.AwkwardPositionTooltip",
      mod: -20,
    },
    {
      id: "called_shot_partial",
      labelKey: "DG.Tactical.CalledShotPartial",
      tooltipKey: "DG.Tactical.CalledShotPartialTooltip",
      mod: -20,
      exclusiveGroup: "calledShot",
      ignoreArmor: true,
    },
    {
      id: "called_shot_heavy",
      labelKey: "DG.Tactical.CalledShotHeavy",
      tooltipKey: "DG.Tactical.CalledShotHeavyTooltip",
      mod: -40,
      exclusiveGroup: "calledShot",
      ignoreArmor: true,
    },
  ],
  sanity: [
    {
      id: "forewarned",
      labelKey: "DG.Tactical.Forewarned",
      tooltipKey: "DG.Tactical.ForewarnedTooltip",
      mod: 20,
    },
    {
      id: "isolated_shock",
      labelKey: "DG.Tactical.IsolatedShock",
      tooltipKey: "DG.Tactical.IsolatedShockTooltip",
      mod: -20,
      exclusiveGroup: "sanityStrain",
    },
    {
      id: "overwhelming_horror",
      labelKey: "DG.Tactical.OverwhelmingHorror",
      tooltipKey: "DG.Tactical.OverwhelmingHorrorTooltip",
      mod: -40,
      exclusiveGroup: "sanityStrain",
    },
  ],
  lethality: [
    {
      id: "concentrated_burst",
      labelKey: "DG.Tactical.ConcentratedBurst",
      tooltipKey: "DG.Tactical.ConcentratedBurstTooltip",
      mod: 20,
    },
    {
      id: "edge_of_blast",
      labelKey: "DG.Tactical.EdgeOfBlast",
      tooltipKey: "DG.Tactical.EdgeOfBlastTooltip",
      mod: -20,
    },
  ],
  general: [
    {
      id: "favorable_conditions",
      labelKey: "DG.Tactical.FavorableConditions",
      tooltipKey: "DG.Tactical.FavorableConditionsTooltip",
      mod: 20,
      exclusiveGroup: "conditions",
    },
    {
      id: "ideal_conditions",
      labelKey: "DG.Tactical.IdealConditions",
      tooltipKey: "DG.Tactical.IdealConditionsTooltip",
      mod: 40,
      exclusiveGroup: "conditions",
    },
    {
      id: "adverse_conditions",
      labelKey: "DG.Tactical.AdverseConditions",
      tooltipKey: "DG.Tactical.AdverseConditionsTooltip",
      mod: -20,
      exclusiveGroup: "conditions",
    },
    {
      id: "dire_conditions",
      labelKey: "DG.Tactical.DireConditions",
      tooltipKey: "DG.Tactical.DireConditionsTooltip",
      mod: -40,
      exclusiveGroup: "conditions",
    },
  ],
};

/**
 * Determine which tactical modifier chip preset set applies to a roll.
 *
 * @param {object} [params]
 * @param {string} [params.rollType]
 * @param {string} [params.key]
 * @param {Item|null} [params.item]
 * @returns {"ranged"|"melee"|"sanity"|"lethality"|"general"}
 */
export function resolveTacticalRollScope({
  rollType = "skill",
  key = "",
  item = null,
} = {}) {
  if (rollType === "lethality") return "lethality";
  if (rollType === "sanity") return "sanity";

  const resolvedKey = String(key || item?.system?.skill || "")
    .trim()
    .toLowerCase();

  if (rollType === "weapon") {
    if (MELEE_WEAPON_SKILLS.has(resolvedKey)) return "melee";
    return "ranged";
  }

  if (rollType === "skill") {
    if (RANGED_WEAPON_SKILLS.has(resolvedKey)) return "ranged";
    if (MELEE_WEAPON_SKILLS.has(resolvedKey)) return "melee";
  }

  return "general";
}

/**
 * Check whether an Agent already has the active `dg-aiming` condition effect applied
 * (preventing accidental +40% double-counting in the Tactical Calculator).
 *
 * @param {Actor|null} actor
 * @returns {boolean}
 */
export function hasActiveAimingEffect(actor) {
  if (!actor || actor.type !== "agent") return false;

  for (const effect of actor.appliedEffects ?? []) {
    if (
      !effect.disabled &&
      !effect.duration?.expired &&
      !effect.isSuppressed &&
      (effect.id === "dg-aiming" || effect.statuses?.has?.("dg-aiming"))
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Build localized tactical modifier chips for the Percentile Roll Modify Dialog.
 *
 * @param {object} [params]
 * @param {string} [params.rollType]
 * @param {string} [params.key]
 * @param {Item|null} [params.item]
 * @param {Actor|null} [params.actor]
 * @returns {Array<{
 *   id: string,
 *   label: string,
 *   tooltip: string,
 *   mod: number,
 *   formattedMod: string,
 *   exclusiveGroup: string|null,
 *   ignoreArmor: boolean,
 *   isBonus: boolean,
 *   isPenalty: boolean,
 *   lockedByEffect: boolean
 * }>}
 */
export function getTacticalChipsForRoll({
  rollType = "skill",
  key = "",
  item = null,
  actor = null,
} = {}) {
  const scope = resolveTacticalRollScope({ rollType, key, item });
  const rawChips =
    TACTICAL_CHIPS_BY_SCOPE[scope] ?? TACTICAL_CHIPS_BY_SCOPE.general;
  const aimingActive = hasActiveAimingEffect(actor);

  return rawChips.map((chip) => {
    const lockedByEffect = Boolean(chip.detectAimingEffect && aimingActive);
    const label = DGUtils.localizeWithFallback(chip.labelKey, chip.id);
    const baseTooltip = DGUtils.localizeWithFallback(chip.tooltipKey, label);
    const tooltip = lockedByEffect
      ? `${baseTooltip} (${DGUtils.localizeWithFallback(
          "DG.Tactical.AlreadyActiveByEffect",
          "Already active via status effect",
        )})`
      : baseTooltip;
    const sign = chip.mod > 0 ? "+" : "−";
    const formattedMod = `${sign}${Math.abs(chip.mod)}%`;

    return {
      id: chip.id,
      label,
      tooltip,
      mod: chip.mod,
      formattedMod,
      exclusiveGroup: chip.exclusiveGroup ?? null,
      ignoreArmor: Boolean(chip.ignoreArmor),
      isBonus: chip.mod > 0,
      isPenalty: chip.mod < 0,
      lockedByEffect,
    };
  });
}

/**
 * Pure toggle reducer for tactical chips, enforcing mutual exclusion within `exclusiveGroup`.
 *
 * @param {Iterable<string>} selectedIds
 * @param {string} chipId
 * @param {Array<{ id: string, exclusiveGroup?: string|null, lockedByEffect?: boolean }>} chips
 * @returns {Set<string>}
 */
export function toggleTacticalChipSelection(selectedIds, chipId, chips) {
  const next = new Set(selectedIds);
  const targetChip = chips.find((chip) => chip.id === chipId);
  if (!targetChip || targetChip.lockedByEffect) return next;

  if (next.has(chipId)) {
    next.delete(chipId);
    return next;
  }

  if (targetChip.exclusiveGroup) {
    for (const other of chips) {
      if (
        other.id !== chipId &&
        other.exclusiveGroup === targetChip.exclusiveGroup
      ) {
        next.delete(other.id);
      }
    }
  }

  next.add(chipId);
  return next;
}

/**
 * Summarize currently selected tactical chips into total modifier, factor list, and `ignoreArmor`.
 *
 * @param {Iterable<string>} selectedIds
 * @param {Array<{ id: string, label: string, mod: number, ignoreArmor?: boolean, lockedByEffect?: boolean }>} chips
 * @returns {{
 *   chipModifierTotal: number,
 *   selectedFactors: Array<{ id: string, label: string, mod: number, ignoreArmor: boolean }>,
 *   ignoreArmor: boolean
 * }}
 */
export function summarizeTacticalSelection(selectedIds, chips) {
  const activeSet = new Set(selectedIds);
  const selectedFactors = [];
  let chipModifierTotal = 0;
  let ignoreArmor = false;

  for (const chip of chips) {
    if (activeSet.has(chip.id) && !chip.lockedByEffect) {
      chipModifierTotal += Number(chip.mod) || 0;
      const chipIgnoreArmor = Boolean(chip.ignoreArmor);
      if (chipIgnoreArmor) ignoreArmor = true;
      selectedFactors.push({
        id: chip.id,
        label: chip.label,
        mod: Number(chip.mod) || 0,
        ignoreArmor: chipIgnoreArmor,
      });
    }
  }

  return {
    chipModifierTotal,
    selectedFactors,
    ignoreArmor,
  };
}

/**
 * Compute the live preview effective target shown in the Modify Roll dialog.
 *
 * @param {object} params
 * @param {number} params.baseTarget
 * @param {number} [params.preDialogModifier]
 * @param {number} [params.dialogModifier]
 * @param {boolean} [params.allowOver99]
 * @param {boolean} [params.isLethality]
 * @returns {number}
 */
export function computePreviewEffectiveTarget({
  baseTarget,
  preDialogModifier = 0,
  dialogModifier = 0,
  allowOver99 = false,
  isLethality = false,
}) {
  const base = Number(baseTarget) || 0;
  const totalMod =
    (Number(preDialogModifier) || 0) + (Number(dialogModifier) || 0);

  if (isLethality) {
    return Math.max(0, Math.round(base + totalMod));
  }

  if (!totalMod) return Math.round(base);

  return clampPercentileRollTarget(base, totalMod, { allowOver99 });
}
