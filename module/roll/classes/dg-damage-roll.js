/** @internal Import roll subclasses only from ../roll.js. */
/* eslint-disable import/prefer-default-export */
import { parseKillRadiusMeters } from "../../combat/blast-template.js";
import {
  captureCurrentTargets,
  computeNetRegularDamage,
} from "../../combat/targeting.js";
import { showDamageRollModifyDialog } from "../roll-dialogs.js";
import { DGRoll } from "./dg-roll.js";

const { renderTemplate } = foundry.applications.handlebars;

export class DGDamageRoll extends DGRoll {
  constructor(formula, data = {}, options = {}) {
    super(formula, data, options);
    this.isCriticalAttack = Boolean(options?.critical);
    this.ignoreArmor = Boolean(options?.ignoreArmor);
    this.targets = options?.targets?.length
      ? options.targets
      : captureCurrentTargets();
  }

  /**
   * @returns {{ rollLabel: string }}
   */
  createChatHeader() {
    try {
      const armorPiercingTooltip = game.i18n.localize("DG.Gear.ArmorPiercing");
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
      const subtitle = `<span class="dg-chat-card__armor-piercing" data-tooltip-text="${foundry.utils.escapeHTML(
        armorPiercingTooltip,
      )}">(<b>${
        this.item.system.armorPiercing
      }</b><img class="armor-piercing-chat-card-img" src="systems/deltagreen/assets/icons/supersonic-bullet.svg" alt=""/>)</span>${critTag}${bypassTag}`;

      const title = `${game.i18n.localize("DG.Roll.Rolling")} <b>${game.i18n
        .localize("DG.Roll.Damage")
        .toUpperCase()}</b> ${game.i18n.localize("DG.Roll.For")} <b>${
        this.item.name
      }</b>`;

      return {
        rollLabel: `${title}: ${subtitle}`,
      };
    } catch {
      return {
        rollLabel: `${game.i18n.localize(
          "DG.Roll.RollingDamageFor",
        )} <b>${this.formula.toUpperCase()}</b>`,
      };
    }
  }

  /**
   * Prepares data for a chat message and then passes that data
   * to a method that actually creates a ChatMessage.
   *
   * @returns {Promise<ChatMessage>} - the created chat message.
   * @override
   */
  async toChat() {
    const { rollLabel } = this.createChatHeader();
    const armorPiercing = Number(this.item?.system?.armorPiercing) || 0;
    const targets = this.targets ?? [];
    const targetPreviews = targets.map((t) => {
      const { effectiveArmor, netDamage } = computeNetRegularDamage({
        rawDamage: this.total,
        targetArmor: t.armor,
        armorPiercing,
        ignoreArmor: this.ignoreArmor,
      });
      return {
        ...t,
        effectiveArmor,
        netDamage,
      };
    });

    const html = await renderTemplate(
      "systems/deltagreen/templates/roll/damage-roll.hbs",
      {
        formula: this.formula,
        total: this.total,
        isCriticalAttack: this.isCriticalAttack,
        ignoreArmor: this.ignoreArmor,
        targetPreviews,
        hasTargets: targetPreviews.length > 0,
      },
    );

    return this.toMessage({
      flags: {
        deltagreen: {
          damagePayload: {
            mode: "damage",
            rawDamage: this.total,
            armorPiercing,
            isCritical: this.isCriticalAttack,
            ignoreArmor: this.ignoreArmor,
            weaponName: this.item?.name ?? "",
            weaponSkill: this.item?.system?.skill ?? "",
            isExplosiveOrFire: Boolean(
              parseKillRadiusMeters(this.item?.system?.killRadius) > 0,
            ),
            targets,
          },
        },
      },
      content: html,
      rollLabel,
    });
  }

  async showDialog() {
    return showDamageRollModifyDialog({
      itemName: this.item?.name,
      formula: this.formula,
    });
  }
}
