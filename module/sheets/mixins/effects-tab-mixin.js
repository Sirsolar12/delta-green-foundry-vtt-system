import {
  SUPPORTED_ACTOR_TYPES,
  SUPPORTED_ITEM_TYPES,
} from "../../active-effect/effect-fields.js";
import { getTransferSuppressionReasonKey } from "../../active-effect/documents/dg-active-effect.js";
import { openActorTraitsDialog } from "../../applications/entity-builder.js";
import {
  formatTraitLabels,
  getActorTraits,
} from "../../combat/actor-traits.js";
import {
  buildQuickConditionGroups,
  toggleActorCondition,
} from "../../combat/conditions.js";

/** @param {typeof foundry.applications.api.ApplicationV2} Base */
export default function EffectsTabMixin(Base) {
  return class EffectsTabHost extends Base {
    /** @returns {Actor|Item} */
    get _effectsParent() {
      return this.document;
    }

    /**
     * @param {HTMLElement} target
     * @returns {ActiveEffect|undefined}
     */
    _getEffectDocument(target) {
      const effectId = target.closest("[data-effect-id]")?.dataset?.effectId;
      if (!effectId) return undefined;

      const parent = this._effectsParent;
      if (parent.documentName === "Actor") {
        if (target.closest("[data-parent-id]")?.dataset?.parentId) {
          const itemId = target.closest("[data-parent-id]").dataset.parentId;
          return parent.items.get(itemId)?.effects.get(effectId);
        }
        return parent.effects.get(effectId);
      }

      return parent.effects.get(effectId);
    }

    /** @returns {Promise<{ temporary: object[], permanent: object[] }>} */
    async _prepareSheetEffects() {
      const temporary = [];
      const permanent = [];
      const parent = this._effectsParent;

      const effects =
        parent.documentName === "Actor"
          ? parent.allApplicableEffects()
          : parent.effects;

      for (const effect of effects) {
        const entry = {
          id: effect.id,
          name: effect.name,
          img: effect.img,
          disabled: effect.disabled,
          active: effect.active,
          transfer: effect.transfer,
          suppressionReasonKey: getTransferSuppressionReasonKey(effect),
          duration: null,
          source: null,
        };

        if (effect.parent !== parent && parent.documentName === "Actor") {
          entry.source = {
            id: effect.parent.id,
            name: effect.parent.name,
          };
        }

        if (effect.isTemporary) {
          entry.duration = {
            label: effect.duration?.label ?? "",
          };
          temporary.push(entry);
        } else {
          permanent.push(entry);
        }
      }

      return { temporary, permanent };
    }

    /** @override */
    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      if (this._shouldPrepareSheetEffects()) {
        context.sheetEffects = await this._prepareSheetEffects();
        context.canManageEffects = this.isEditable;
        if (this._effectsParent?.documentName === "Actor") {
          context.quickConditionGroups = buildQuickConditionGroups(
            this._effectsParent,
          );
          context.actorTraitBadges = formatTraitLabels(
            getActorTraits(this._effectsParent),
          );
        }
      }
      return context;
    }

    /** @returns {boolean} */
    _shouldPrepareSheetEffects() {
      const parent = this._effectsParent;
      if (parent.documentName === "Actor") {
        return SUPPORTED_ACTOR_TYPES.has(parent.type);
      }
      return SUPPORTED_ITEM_TYPES.has(parent.type);
    }

    /**
     * @param {PointerEvent} _event
     * @param {HTMLElement} target
     */
    static async createEffect() {
      const sheet = /** @type {EffectsTabHost} */ (this);
      const parent = sheet._effectsParent;
      const documentClass = foundry.utils.getDocumentClass("ActiveEffect");

      const docData = {
        name: game.i18n.localize("DG.ActiveEffects.DefaultName"),
        img: "systems/deltagreen/assets/icons/magic-shield.svg",
        transfer: SUPPORTED_ITEM_TYPES.has(parent.type),
      };

      await documentClass.create(docData, {
        parent,
        renderSheet: true,
      });
    }

    /**
     * @param {PointerEvent} _event
     * @param {HTMLElement} target
     */
    static openEffect(_event, target) {
      const sheet = /** @type {EffectsTabHost} */ (this);
      sheet._getEffectDocument(target)?.sheet?.render({ force: true });
    }

    /**
     * @param {PointerEvent} _event
     * @param {HTMLElement} target
     */
    static async deleteEffect(_event, target) {
      const sheet = /** @type {EffectsTabHost} */ (this);
      await sheet._getEffectDocument(target)?.deleteDialog();
    }

    /**
     * @param {PointerEvent} _event
     * @param {HTMLElement} target
     */
    static async toggleEffect(_event, target) {
      const sheet = /** @type {EffectsTabHost} */ (this);
      const effect = sheet._getEffectDocument(target);
      if (!effect) return;
      await effect.update({ disabled: !effect.disabled });
    }

    /**
     * @param {PointerEvent} _event
     * @param {HTMLElement} target
     */
    static openEffectOrigin(_event, target) {
      const sheet = /** @type {EffectsTabHost} */ (this);
      const itemId = target.closest("[data-parent-id]")?.dataset?.parentId;
      if (!itemId || sheet._effectsParent.documentName !== "Actor") return;
      const item = sheet._effectsParent.items.get(itemId);
      item?.sheet?.render({ force: true });
    }

    /**
     * Toggle a 1-click Delta Green condition directly from the Actor Effects tab.
     *
     * @param {PointerEvent} event
     * @param {HTMLElement} target
     */
    static async toggleQuickCondition(event, target) {
      event?.preventDefault?.();
      const sheet = /** @type {EffectsTabHost} */ (this);
      if (!sheet.isEditable || sheet._effectsParent?.documentName !== "Actor") {
        return;
      }
      const conditionId =
        target?.dataset?.conditionId ??
        target?.closest?.("[data-condition-id]")?.dataset?.conditionId;
      if (!conditionId) return;
      await toggleActorCondition(sheet._effectsParent, conditionId);
      if (sheet.rendered) sheet.render();
    }

    static async openActorTraits(event) {
      event?.preventDefault?.();
      const sheet = /** @type {EffectsTabHost} */ (this);
      if (!sheet.isEditable || sheet._effectsParent?.documentName !== "Actor") {
        return;
      }
      const saved = await openActorTraitsDialog(sheet._effectsParent);
      if (saved && sheet.rendered) sheet.render();
    }
  };
}
