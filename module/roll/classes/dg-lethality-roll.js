/** @internal Import roll subclasses only from ../roll.js. */
/* eslint-disable import/prefer-default-export */
import { parseKillRadiusMeters } from "../../combat/blast-template.js";
import { resolveWeaponFireModeState } from "../../combat/selective-fire.js";
import {
  captureCurrentTargets,
  computeLethalityOutcome,
} from "../../combat/targeting.js";
import { buildRollTargetDisplayHtml } from "../../utils/roll-target-tooltip.js";
import { DGPercentileRoll } from "./dg-percentile-roll.js";

const { renderTemplate } = foundry.applications.handlebars;

export class DGLethalityRoll extends DGPercentileRoll {
  /**
   * @param {String} formula
   * @param {Object} data
   * @param {Object} options
   */
  constructor(formula, data, options) {
    super(formula, data, options);
    this.isCriticalAttack = Boolean(options?.critical);
    this.ignoreArmor = Boolean(options?.ignoreArmor);
    const fireState = resolveWeaponFireModeState(options?.item);
    this.fireModeBurst = Boolean(fireState.isBurst);
    this.killRadiusOverride =
      options?.killRadiusOverride ||
      (fireState.isBurst ? fireState.effectiveKillRadius : "");
    this.baseLethality =
      Number(options?.lethalityOverride) ||
      (fireState.isBurst
        ? fireState.effectiveLethality
        : Number(options?.item?.system?.lethality) || 0);
    this.target = this.isCriticalAttack
      ? Math.min(100, this.baseLethality * 2)
      : this.baseLethality;
    this.targets = options?.targets?.length
      ? options.targets
      : captureCurrentTargets();
    this.localizedKey = game.i18n.localize("DG.ItemWindow.Weapons.Lethality");
  }

  /**
   * Effective Lethality rating after Critical doubling and manual dialog modifiers.
   * @returns {number}
   */
  get effectiveLethalityTarget() {
    const base = Number(this.target) || 0;
    const manualModifier = Number(this.modifier) || 0;
    return Math.max(0, base + manualModifier);
  }

  /**
   * Overrides `DGPercentileRoll.toChat()`
   *
   * @returns {Promise<ChatMessage>} - the created chat message.
   * @override
   */
  async toChat() {
    let resultString = "";
    let styleOverride = "";
    if (this.total !== 100 && this.total <= this.effectiveLethalityTarget) {
      resultString = `${game.i18n.localize("DG.Roll.Lethal").toUpperCase()}`;
      styleOverride = "color: red";
    } else {
      resultString = `${game.i18n.localize("DG.Roll.Failure")}`;
    }

    const { nonLethalDamage } = this;
    const { rollLabel } = this.createChatHeader();
    const armorPiercing = Number(this.item?.system?.armorPiercing) || 0;
    const targets = this.targets ?? [];

    const targetPreviews = targets.map((t) => {
      const outcome = computeLethalityOutcome({
        rollTotal: this.total,
        baseLethality: this.baseLethality,
        modifier: this.modifier,
        isCritical: this.isCriticalAttack,
        targetType: t.actorType,
        targetArmor: t.armor,
        armorPiercing,
        ignoreArmor: this.ignoreArmor,
      });
      return {
        ...t,
        effectiveArmor: outcome.effectiveArmor,
        isLethalSuccess: outcome.isLethalSuccess,
        isHugeTarget: outcome.isHugeTarget,
        netDamage: outcome.netDamage,
      };
    });

    const blastRadiusMeters = parseKillRadiusMeters(
      this.killRadiusOverride || this.item?.system?.killRadius,
    );

    const html = await renderTemplate(
      "systems/deltagreen/templates/roll/lethality-roll.hbs",
      {
        styleOverride,
        resultString,
        total: this.total,
        die1: nonLethalDamage.die1,
        die2: nonLethalDamage.die2,
        nonLethalTotal: nonLethalDamage.total,
        isCriticalAttack: this.isCriticalAttack,
        ignoreArmor: this.ignoreArmor,
        damageLabel: game.i18n.localize("DG.Roll.Damage"),
        weaponName: this.item?.name ?? "",
        weaponUuid: this.item?.uuid ?? "",
        blastRadiusMeters,
        targetPreviews,
        hasTargets: targetPreviews.length > 0,
      },
    );

    return this.toMessage({
      flags: {
        deltagreen: {
          damagePayload: {
            mode: "lethality",
            rollTotal: this.total,
            baseLethality: this.baseLethality,
            modifier: Number(this.modifier) || 0,
            isCritical: this.isCriticalAttack,
            ignoreArmor: this.ignoreArmor,
            armorPiercing,
            weaponName: this.item?.name ?? "",
            weaponSkill: this.item?.system?.skill ?? "",
            isExplosiveOrFire: Boolean(
              blastRadiusMeters > 0 && !this.fireModeBurst,
            ),
            targets,
          },
        },
      },
      content: html,
      rollLabel,
    });
  }

  /**
   * @returns {{ rollLabel: string }}
   */
  createChatHeader() {
    const base = Number(this.target) || 0;
    const manualModifier = Number(this.modifier) || 0;
    const effectiveTarget = this.effectiveLethalityTarget;
    const targetLine = buildRollTargetDisplayHtml({
      targetValue: `${effectiveTarget}%`,
      base,
      manualModifier,
      tacticalFactors: this.tacticalFactors,
      finalTarget: effectiveTarget,
    });
    const critTag = this.isCriticalAttack
      ? ` <span class="dg-crit-tag">[${game.i18n.localize(
          "DG.Combat.CritMultiplierTag",
        )}]</span>`
      : "";
    const bypassTag = this.ignoreArmor
      ? ` <span class="dg-bypass-armor-tag">[${game.i18n.localize(
          "DG.Combat.BypassArmorTag",
        )}]</span>`
      : "";

    const title = `${game.i18n.localize("DG.Roll.Rolling")} <b>${game.i18n
      .localize("DG.Roll.Lethality")
      .toUpperCase()}</b> ${game.i18n.localize(
      "DG.Roll.For",
    )} <b>${this.item.name.toUpperCase()}</b>`;

    return {
      rollLabel: `${title}: ${targetLine}${critTag}${bypassTag}`,
    };
  }

  /**
   * Calculates the damage for when a lethality roll fails (doubled on critical attack, p. 57).
   *
   * @returns {null|Object}
   */
  get nonLethalDamage() {
    if (!this.total) {
      return null;
    }

    const outcome = computeLethalityOutcome({
      rollTotal: this.total,
      baseLethality: this.baseLethality,
      modifier: this.modifier,
      isCritical: this.isCriticalAttack,
    });

    return {
      die1: outcome.die1,
      die2: outcome.die2,
      rawTotal: outcome.rawSum,
      total: outcome.nonLethalTotal,
      isDoubled: this.isCriticalAttack,
    };
  }
}
