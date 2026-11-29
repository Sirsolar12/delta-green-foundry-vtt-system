import { showDgDialog } from "../applications/dg-dialog.js";
import { getRollTargetDisplayClassFromModifier } from "../active-effect/runtime/derived.js";
import DGUtils from "../utils/utility-functions.js";
import {
  computePreviewEffectiveTarget,
  getTacticalChipsForRoll,
  summarizeTacticalSelection,
  toggleTacticalChipSelection,
} from "./tactical-modifiers.js";

const { renderTemplate } = foundry.applications.handlebars;

const PERCENTILE_ROLL_DIALOG_TEMPLATE =
  "systems/deltagreen/templates/dialog/modify-percentile-roll.html";
const DAMAGE_ROLL_DIALOG_TEMPLATE =
  "systems/deltagreen/templates/dialog/modify-damage-roll.html";
const DAMAGE_OR_LETHALITY_ROLL_DIALOG_TEMPLATE =
  "systems/deltagreen/templates/dialog/damage-or-lethality-roll.html";

const QUICK_MODIFIER_PRESETS = [
  {
    action: "modMinus40",
    mod: -40,
    label: "−40",
    explanationKey: "DG.ModifySkillRollDialogue.ModifierMuchHarder",
  },
  {
    action: "modMinus20",
    mod: -20,
    label: "−20",
    explanationKey: "DG.ModifySkillRollDialogue.ModifierHarder",
  },
  {
    action: "modZero",
    mod: 0,
    label: "0",
    explanationKey: "DG.Tactical.ModifierUnmodified",
  },
  {
    action: "modPlus20",
    mod: 20,
    label: "+20",
    explanationKey: "DG.ModifySkillRollDialogue.ModifierEasier",
  },
  {
    action: "modPlus40",
    mod: 40,
    label: "+40",
    explanationKey: "DG.ModifySkillRollDialogue.ModifierMuchEasier",
  },
];

/**
 * @param {DialogV2} dialog
 * @returns {string|undefined}
 */
function readMessageMode(dialog) {
  return dialog.element.querySelector("[name='messageMode']")?.value;
}

/**
 * @param {object} options
 * @param {string} options.label
 * @param {number} options.target
 * @param {string} [options.targetDisplayClass]
 * @param {boolean} [options.hideTarget]
 * @param {number} [options.defaultModifier]
 * @param {Actor|null} [options.actor]
 * @param {string} [options.rollType]
 * @param {string} [options.key]
 * @param {Item|null} [options.item]
 * @param {number} [options.preDialogModifier]
 * @param {boolean} [options.allowOver99]
 * @returns {Promise<{
 *   targetModifier: number,
 *   messageMode?: string,
 *   tacticalFactors?: Array<{ id: string, label: string, mod: number, ignoreArmor: boolean }>,
 *   ignoreArmor?: boolean
 * }|void>}
 */
export async function showPercentileRollModifyDialog({
  label,
  target,
  targetDisplayClass = "",
  hideTarget = false,
  defaultModifier = 0,
  actor = null,
  rollType = "skill",
  key = "",
  item = null,
  preDialogModifier = 0,
  allowOver99 = false,
  autoRangeInfo = null,
  matchedGearBonus = null,
}) {
  const isLethality = rollType === "lethality";
  const baseTacticalChips = getTacticalChipsForRoll({
    rollType,
    key,
    item,
    actor,
  });

  /** @type {Set<string>} */
  let selectedChipIds = new Set();
  if (matchedGearBonus?.bonus) {
    const gearChipId = `gear_bonus_${matchedGearBonus.itemId || "kit"}`;
    const sign = matchedGearBonus.bonus > 0 ? "+" : "−";
    const chipLabel = matchedGearBonus.usesState?.hasUses
      ? `${matchedGearBonus.itemName} (${matchedGearBonus.usesState.display})`
      : matchedGearBonus.itemName;
    baseTacticalChips.unshift({
      id: gearChipId,
      group: "equipped_gear",
      label: chipLabel,
      mod: matchedGearBonus.bonus,
      formattedMod: `${sign}${Math.abs(matchedGearBonus.bonus)}%`,
      isBonus: matchedGearBonus.bonus > 0,
      isPenalty: matchedGearBonus.bonus < 0,
      ignoreArmor: false,
      lockedByEffect: false,
      tooltip: chipLabel,
    });
    selectedChipIds.add(gearChipId);
  }
  if (
    autoRangeInfo?.chipId &&
    baseTacticalChips.some(
      (c) => c.id === autoRangeInfo.chipId && !c.lockedByEffect,
    )
  ) {
    selectedChipIds.add(autoRangeInfo.chipId);
  }
  const tacticalChips = baseTacticalChips.map((chip) => ({
    ...chip,
    selected: selectedChipIds.has(chip.id),
  }));

  const initialSummary = summarizeTacticalSelection(
    selectedChipIds,
    tacticalChips,
  );
  const startingModifier =
    selectedChipIds.size > 0
      ? initialSummary.chipModifierTotal
      : defaultModifier;

  const quickModifiers = QUICK_MODIFIER_PRESETS.map((preset) => ({
    ...preset,
    explanation: DGUtils.localizeWithFallback(
      preset.explanationKey,
      preset.label,
    ),
  }));

  const initialEffectiveTarget = computePreviewEffectiveTarget({
    baseTarget: target,
    preDialogModifier,
    dialogModifier: startingModifier,
    allowOver99,
    isLethality,
  });

  const content = await renderTemplate(PERCENTILE_ROLL_DIALOG_TEMPLATE, {
    data: {
      label,
      originalTarget: target,
      initialEffectiveTarget,
      showLivePreview: !hideTarget,
      targetDisplayClass,
      targetModifier: startingModifier,
      hideTarget,
      rangeBanner: autoRangeInfo?.summaryLabel ?? "",
      rangeOutOfMax: Boolean(autoRangeInfo?.outOfMaxRange),
    },
    tacticalChips,
    quickModifiers,
  });

  let hasTouchedManualInput = false;
  let manualOffset =
    selectedChipIds.size > 0 ? 0 : Number(defaultModifier) || 0;

  /**
   * @type {{
   *   targetModifier: number,
   *   messageMode?: string,
   *   tacticalFactors?: Array<{ id: string, label: string, mod: number, ignoreArmor: boolean }>,
   *   ignoreArmor?: boolean
   * } | null}
   */
  let dialogResult = null;

  /**
   * @param {DialogV2} dialog
   * @param {object} result
   */
  const resolveAndClose = async (dialog, result) => {
    dialogResult = result;
    await dialog.close();
    return result;
  };

  // Footer buttons are callback-only; visible controls live in modify-percentile-roll.html.
  const hiddenFooterButton = { class: "hidden" };

  const presetButtons = QUICK_MODIFIER_PRESETS.map(({ action, mod }) => ({
    action,
    label: "",
    ...hiddenFooterButton,
    callback: async (_event, _button, dialog) =>
      resolveAndClose(dialog, {
        targetModifier: mod,
        messageMode: readMessageMode(dialog),
        tacticalFactors: [],
        ignoreArmor: false,
      }),
  }));

  return showDgDialog({
    modifier: "modify-roll",
    content,
    form: { closeOnSubmit: false },
    position: { width: 460 },
    window: {
      title: DGUtils.localizeWithFallback(
        "DG.ModifySkillRollDialogue.Title",
        "Modify Roll",
      ),
    },
    onRender: (dialog) => {
      const root = dialog.element;
      if (!root) return;

      const modifierInput = root.querySelector("[name='targetModifier']");
      const liveEffectiveEl = root.querySelector(
        "[data-live-effective-target]",
      );
      const bypassArmorEl = root.querySelector("[data-live-bypass-armor]");
      const resetBtn = root.querySelector("[data-reset-modifier='true']");
      const chipButtons = root.querySelectorAll(".dg-tactical-chip");

      const syncPreviewState = () => {
        const { chipModifierTotal, ignoreArmor } = summarizeTacticalSelection(
          selectedChipIds,
          tacticalChips,
        );

        chipButtons.forEach((btn) => {
          const isActive = selectedChipIds.has(btn.dataset.chipId);
          btn.classList.toggle("is-active", isActive);
          btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        });

        bypassArmorEl?.classList.toggle("hidden", !ignoreArmor);

        const currentDialogMod =
          Number(modifierInput?.value ?? chipModifierTotal + manualOffset) || 0;

        if (liveEffectiveEl) {
          const preview = computePreviewEffectiveTarget({
            baseTarget: target,
            preDialogModifier,
            dialogModifier: currentDialogMod,
            allowOver99,
            isLethality,
          });
          liveEffectiveEl.textContent = `${preview}%`;
          const totalDelta =
            (Number(preDialogModifier) || 0) + currentDialogMod;
          liveEffectiveEl.classList.remove(
            "ae-mod-increase",
            "ae-mod-decrease",
          );
          const modClass = getRollTargetDisplayClassFromModifier(totalDelta);
          if (modClass) liveEffectiveEl.classList.add(modClass);
        }
      };

      chipButtons.forEach((btn) => {
        btn.addEventListener("click", (event) => {
          event.preventDefault();
          const { chipId } = btn.dataset;
          if (!chipId) return;

          if (!hasTouchedManualInput && selectedChipIds.size === 0) {
            manualOffset = 0;
          }

          selectedChipIds = toggleTacticalChipSelection(
            selectedChipIds,
            chipId,
            tacticalChips,
          );

          const { chipModifierTotal } = summarizeTacticalSelection(
            selectedChipIds,
            tacticalChips,
          );
          if (modifierInput) {
            modifierInput.value = String(chipModifierTotal + manualOffset);
          }
          syncPreviewState();
        });
      });

      modifierInput?.addEventListener("input", () => {
        hasTouchedManualInput = true;
        const { chipModifierTotal } = summarizeTacticalSelection(
          selectedChipIds,
          tacticalChips,
        );
        const typed = Number(modifierInput.value);
        if (!Number.isNaN(typed)) {
          manualOffset = typed - chipModifierTotal;
        }
        syncPreviewState();
      });

      resetBtn?.addEventListener("click", (event) => {
        event.preventDefault();
        selectedChipIds = new Set();
        hasTouchedManualInput = true;
        manualOffset = 0;
        if (modifierInput) modifierInput.value = "0";
        syncPreviewState();
      });

      syncPreviewState();
    },
    close: () => dialogResult,
    buttons: [
      {
        default: true,
        action: "roll",
        label: "",
        ...hiddenFooterButton,
        callback: async (_event, _button, dialog) => {
          const raw =
            dialog.element
              .querySelector("[name='targetModifier']")
              ?.value?.trim() ?? "";
          const targetModifier = Number(raw);

          if (raw === "" || Number.isNaN(targetModifier)) {
            ui.notifications.warn(
              DGUtils.localizeWithFallback(
                "DG.ModifySkillRollDialogue.InvalidModifier",
                "Enter a valid modifier to roll.",
              ),
            );
            return false;
          }

          const { selectedFactors, ignoreArmor } = summarizeTacticalSelection(
            selectedChipIds,
            tacticalChips,
          );

          if (actor != null && selectedFactors.length === 0) {
            await actor.update({
              "system.settings.rolling.defaultPercentileModifier":
                targetModifier,
            });
          }

          return resolveAndClose(dialog, {
            targetModifier,
            messageMode: readMessageMode(dialog),
            tacticalFactors: selectedFactors,
            ignoreArmor,
          });
        },
      },
      ...presetButtons,
    ],
  });
}

/**
 * @param {object} options
 * @param {string} [options.itemName]
 * @param {string} options.formula
 * @returns {Promise<{ newFormula: string, messageMode?: string }|void>}
 */
export async function showDamageRollModifyDialog({ itemName, formula }) {
  const content = await renderTemplate(DAMAGE_ROLL_DIALOG_TEMPLATE, {
    data: {
      label: itemName,
      originalFormula: formula,
      outerModifier: "2 * ",
      innerModifier: "+ 0",
    },
  });

  return showDgDialog({
    modifier: "modify-damage-roll",
    content,
    window: {
      title: game.i18n.localize("DG.ModifySkillRollDialogue.Title"),
    },
    close: () => null,
    buttons: [
      {
        default: true,
        label: game.i18n.translations.DG.Roll.Roll,
        action: "roll",
        callback: (_event, _button, dialog) => {
          const outerModifier = dialog.element.querySelector(
            "[name='outerModifier']",
          )?.value;
          let innerModifier = dialog.element.querySelector(
            "[name='innerModifier']",
          )?.value;
          const modifiedBaseRoll = dialog.element.querySelector(
            "[name='originalFormula']",
          )?.value;
          const messageMode = dialog.element.querySelector(
            "[name='targetRollMode']",
          )?.value;

          if (innerModifier.replace(" ", "") === "+0") {
            innerModifier = "";
          }

          let newFormula = "";
          if (outerModifier.trim() !== "") {
            newFormula += `${outerModifier}(${modifiedBaseRoll}${innerModifier.trim()})`;
          } else {
            newFormula += modifiedBaseRoll + innerModifier.trim();
          }

          return { newFormula, messageMode };
        },
      },
    ],
  });
}

/**
 * @param {object} options
 * @param {string} options.itemName
 * @returns {Promise<"damage"|"lethality"|void>}
 */
export async function showDamageOrLethalityChoiceDialog({ itemName }) {
  const content = await renderTemplate(
    DAMAGE_OR_LETHALITY_ROLL_DIALOG_TEMPLATE,
    {
      itemName,
    },
  );

  return showDgDialog({
    modifier: "damage-or-lethality",
    content,
    window: {
      title: game.i18n.localize("DG.DamageOrLethalityRoll.Title"),
    },
    close: () => null,
    buttons: [
      {
        default: true,
        label: game.i18n.localize("DG.DamageOrLethalityRoll.RollDamage"),
        action: "damage",
        icon: "fas fa-dice",
        callback: () => "damage",
      },
      {
        label: game.i18n.localize("DG.DamageOrLethalityRoll.RollLethality"),
        action: "lethality",
        icon: "fas fa-skull-crossbones",
        callback: () => "lethality",
      },
    ],
  });
}
