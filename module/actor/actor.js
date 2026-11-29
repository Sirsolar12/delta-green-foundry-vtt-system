import { refreshDerivedAfterActiveEffects } from "../active-effect/runtime/derived.js";
import { prepareAgentStatSanityTooltips } from "../utils/roll-target-tooltip.js";
import {
  syncExhaustionEffect,
  updateTouchesExhaustionPhysical,
} from "../active-effect/runtime/exhaustion-effect.js";
import { pruneExpiredStimulantEffects } from "../active-effect/runtime/stimulant-effect.js";
import sanitizeActiveEffectBackedUpdateData from "../active-effect/runtime/submit.js";
import {
  resolveDefaultActorIcon,
  syncActorHealthStatuses,
} from "../medical/health-status-sync.js";

/**
 * Extend the base Actor entity by defining a custom roll data structure which is ideal for the Simple system.
 * @extends {Actor}
 */
export default class DeltaGreenActor extends Actor {
  /** @override */
  prepareData() {
    super.prepareData();
    refreshDerivedAfterActiveEffects(this);
    if (this.type === "agent") prepareAgentStatSanityTooltips(this);
  }

  /** @override */
  async update(data, options = {}) {
    const sanitized = sanitizeActiveEffectBackedUpdateData(
      this,
      foundry.utils.deepClone(data),
    );
    const shouldSyncExhaustion =
      this.type === "agent" && updateTouchesExhaustionPhysical(sanitized);
    const expandedUpdate = foundry.utils.expandObject(sanitized);
    // Detect a CHA change in both nested and flat (dotted-key) payloads.
    const chaChanged =
      this.type === "agent" &&
      foundry.utils.hasProperty(expandedUpdate, "system.statistics.cha");
    const hpChanged = foundry.utils.hasProperty(
      expandedUpdate,
      "system.health.value",
    );
    const previousHp = hpChanged
      ? Number(this.system?.health?.value ?? 0)
      : null;
    // Capture the pre-update CHA cap so we can shift Bonds by the change.
    const oldMaxBondScore = chaChanged ? this._getMaxBondScore() : null;
    const result = await super.update(sanitized, options);
    if (shouldSyncExhaustion) await syncExhaustionEffect(this);
    if (hpChanged) await syncActorHealthStatuses(this, previousHp);
    // A Bond's score tracks the agent's CHA: each Bond keeps its gap below the
    // cap (its accumulated Bond damage), so a CHA change shifts every Bond score
    // by the same amount, floored at 0. E.g. 12/14 -> CHA 16 becomes 14/16, and
    // -> CHA 12 becomes 10/12.
    if (chaChanged) await this.shiftBondScoresByChaDelta(oldMaxBondScore);
    return result;
  }

  /**
   * The current maximum Bond score (the agent's effective CHA).
   * @returns {number|null}
   */
  _getMaxBondScore() {
    const cha =
      this.system.statistics?.cha?.effectiveValue ??
      this.system.statistics?.cha?.value;
    return typeof cha === "number" ? cha : null;
  }

  /**
   * Shift every Bond's score by the change in the CHA cap, floored at 0, so each
   * Bond preserves its gap below the maximum.
   * @param {number|null} oldMax  the CHA cap before the update
   */
  async shiftBondScoresByChaDelta(oldMax) {
    const newMax = this._getMaxBondScore();
    if (typeof oldMax !== "number" || typeof newMax !== "number") return;
    const delta = newMax - oldMax;
    if (delta === 0) return;
    const updates = this.itemTypes.bond
      .map((bond) => {
        const shifted = Math.max(0, bond.system.score + delta);
        return shifted === bond.system.score
          ? null
          : { _id: bond.id, "system.score": shifted };
      })
      .filter(Boolean);
    if (updates.length) await this.updateEmbeddedDocuments("Item", updates);
  }

  /** @override */
  static async create(data, options = {}) {
    const resolvedIcon = resolveDefaultActorIcon(data.type, data.img);
    if (resolvedIcon) {
      data.img = resolvedIcon;
    }

    data.prototypeToken = data.prototypeToken || {};
    if (
      resolvedIcon &&
      (!data.prototypeToken.texture?.src ||
        data.prototypeToken.texture.src === "icons/svg/mystery-man.svg")
    ) {
      data.prototypeToken.texture = {
        ...(data.prototypeToken.texture ?? {}),
        src: resolvedIcon,
      };
    }

    if (data.type === "agent") {
      foundry.utils.mergeObject(
        data.prototypeToken,
        {
          actorLink: true, // this will make the 'Link Actor Data' option for a token is checked by default. So changes to the token sheet will reflect to the actor sheet.
          sight: { enabled: true },
          disposition: 1, // friendly, this is a dangerous assumption to make in the agency
        },
        { overwrite: false },
      );
    }
    return super.create(data, options);
  }

  async AddUnarmedAttackItemIfMissing() {
    try {
      let alreadyAdded = false;
      const localizedUnarmedName = game.i18n.localize("DG.Gear.UnarmedAttack");

      for (const item of this.items) {
        const flag = await item.getFlag("deltagreen", "SystemName");

        if (
          flag === "unarmed-attack" ||
          item.name === "Unarmed Attack" ||
          item.name === localizedUnarmedName
        ) {
          alreadyAdded = true;
          break;
        }
      }

      if (alreadyAdded === true) {
        return;
      }

      const handToHandPack = await game.packs.get(
        "deltagreen.hand-to-hand-weapons",
      );
      const itemIndex = await handToHandPack.getIndex();
      const toAdd = []; // createEmbeddedDocument expects an array

      for (const idx of itemIndex) {
        const _temp = await handToHandPack.getDocument(idx._id);

        if (
          _temp._id === "JQEMyFfCHx38gupS" ||
          _temp.name === "Unarmed Attack" ||
          _temp.name === localizedUnarmedName
        ) {
          toAdd.push(_temp.toObject ? _temp.toObject() : _temp);
        }
      }

      const newItems = await this.createEmbeddedDocuments("Item", toAdd);

      for (const item of newItems) {
        await item.setFlag("deltagreen", "AutoAdded", true);
        await item.setFlag("deltagreen", "SystemName", "unarmed-attack");
      }
    } catch (ex) {
      console.log("Error adding unarmed strike item to Actor.");
      console.log(ex);
    }
  }

  async AddBaseVehicleItemsIfMissing() {
    try {
      const flag = await this.getFlag("deltagreen", "DefaultVehicleArmorAdded");
      const hasArmor = this.items?.some((item) => item.type === "armor");
      if (flag === true || hasArmor) {
        return;
      }

      await this.setFlag("deltagreen", "DefaultVehicleArmorAdded", true);

      const newItems = await this.createEmbeddedDocuments("Item", [
        {
          type: "armor",
          name: game.i18n.localize("DG.VehicleSheet.DefaultArmorName"),
          system: {
            protection: 3,
            equipped: true,
          },
        },
      ]);

      for (const item of newItems) {
        await item.setFlag("deltagreen", "AutoAdded", true);
      }
    } catch (ex) {
      console.log(ex);
    }
  }

  async AddArmorItemToSheet(
    name,
    description,
    protection,
    isEquipped,
    expense = "NA",
  ) {
    const armorData = {
      type: "armor",
      name,
      system: {
        description,
        protection,
        equipped: isEquipped,
        expense,
      },
    };

    await this.createEmbeddedDocuments("Item", [armorData]);
  }

  async AddWeaponItemToSheet(
    name,
    description,
    damage,
    skill = "custom",
    skillModifier = 0,
    customSkillTarget = 50,
    armorPiercing = 0,
    lethality = 0,
    isLethal = false,
    range = "10M",
    killRadius = "N/A",
    ammo = "",
    expense = "NA",
    equipped = true,
  ) {
    const weaponData = {
      type: "weapon",
      name,
      system: {
        description,
        skill, // custom
        skillModifier,
        customSkillTarget,
        range,
        damage,
        armorPiercing,
        lethality,
        isLethal,
        killRadius,
        ammo,
        expense,
        equipped,
      },
    };

    await this.createEmbeddedDocuments("Item", [weaponData]);
  }

  /** @override */
  async onUpdateEffectDurations(effects, event, context) {
    await super.onUpdateEffectDurations(effects, event, context);
    if (!game.user.isActiveGM || this.type !== "agent") return;
    if (!effects.some((effect) => effect.parent === this)) return;
    await pruneExpiredStimulantEffects(this);
    await syncExhaustionEffect(this);
  }
}
