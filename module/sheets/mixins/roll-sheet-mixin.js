import { getDGRollToken } from "../../chat/dg-chat-card.js";
import { isWeaponJammed } from "../../combat/range-and-aim.js";
import { resolveWeaponFireModeState } from "../../combat/selective-fire.js";
import {
  adjustWeaponAmmo,
  parseWeaponAmmoState,
} from "../../combat/weapon-ammo.js";
import DG from "../../config/index.js";
import { showDamageOrLethalityChoiceDialog } from "../../roll/roll-dialogs.js";
import { createDGRollFromDataset, processDGRoll } from "../../roll/roll.js";

/** @param {typeof foundry.applications.api.ApplicationV2} Base */
export default function RollSheetMixin(Base) {
  return class extends Base {
    /**
     * Bind right-click and modifier-click (`Shift`, `Ctrl/Cmd`, `Alt`) listeners in capture phase
     * so Foundry v14 `ApplicationV2` / canvas `Alt` highlight never swallows fast roll hotkeys.
     *
     * @returns {void}
     */
    _setRightClickListeners() {
      const { element } = this;
      if (!element || element.dataset.dgRightClickBound === "true") return;
      element.dataset.dgRightClickBound = "true";

      element.addEventListener(
        "click",
        (event) => {
          if (event.button !== 0) return;
          if (
            !event.shiftKey &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            return;
          }
          const target = event.target.closest(
            "[data-action='roll'],[data-action='rollLuck']",
          );
          if (!target) return;

          event.preventDefault();
          event.stopPropagation();

          if (target.dataset.action === "rollLuck") {
            this.constructor._onRollLuck.call(this, event, target);
            return;
          }
          this.constructor._onRoll.call(this, event, target);
        },
        true,
      );

      element.addEventListener("contextmenu", (event) => {
        const target = event.target.closest(
          "[data-action='roll'],[data-action='rollLuck']",
        );
        if (!target) return;
        event.preventDefault();
        event.stopPropagation();

        if (target.dataset.action === "rollLuck") {
          this.constructor._onRollLuck.call(this, event, target);
          return;
        }

        this.constructor._onRoll.call(this, event, target);
      });
    }

    /**
     * Handle clickable rolls.
     *
     * @param {Event} event   The originating click event
     * @param {HTMLElement} target
     * @async
     * @private
     */
    static async _onRoll(event, target) {
      if (event?.which === 2 || event?.button === 1) return;

      if (target.classList.contains("not-rollable")) {
        if (target.dataset.rolltype === "stat") {
          ui.notifications.warn("DG.Roll.CannotRollStat", { localize: true });
        }
        return;
      }

      const item = this.actor.items.get(target.dataset.iid);
      const rollDataset = { ...target.dataset };
      let weaponAmmoCost = 0;

      if (rollDataset.rolltype === "weapon" && item?.type === "weapon") {
        if (isWeaponJammed(item)) {
          ui.notifications.warn(
            game.i18n.format("DG.Combat.WeaponIsJammedWarning", {
              name: item.name,
            }),
          );
          return;
        }

        const fireState = resolveWeaponFireModeState(item);
        if (game.settings?.get(DG.ID, "trackWeaponAmmo")) {
          const ammoState = parseWeaponAmmoState(item);
          if (ammoState.hasAmmo) {
            if (ammoState.current <= 0) {
              ui.notifications.warn(
                game.i18n.format("DG.Combat.OutOfAmmoWarning", {
                  name: item.name,
                }),
              );
              return;
            }
            if (ammoState.current < fireState.ammoCost) {
              ui.notifications.warn(
                game.i18n.format("DG.Combat.InsufficientBurstAmmoWarning", {
                  name: item.name,
                  mode: fireState.fullLabel,
                  needed: fireState.ammoCost,
                  current: ammoState.current,
                }),
              );
              return;
            }
            weaponAmmoCost = fireState.ammoCost;
          }
        }
      }

      if (rollDataset.rolltype === "damage-or-lethality") {
        const fireState = resolveWeaponFireModeState(item);
        if (fireState.hasSelectiveFire) {
          rollDataset.rolltype = fireState.isBurst ? "lethality" : "damage";
        } else {
          const choice = await showDamageOrLethalityChoiceDialog({
            itemName: item?.name ?? "",
          });
          if (!choice) return;
          rollDataset.rolltype = choice;
        }
      }

      const effectiveEvent =
        target.dataset.openCalculator === "true"
          ? {
              shiftKey: true,
              openCalculator: true,
              ctrlKey: Boolean(event?.ctrlKey),
              metaKey: Boolean(event?.metaKey),
              altKey: Boolean(event?.altKey),
            }
          : event;

      const roll = createDGRollFromDataset(rollDataset, {
        actor: this.actor,
        item,
        element: target,
        sanityDamageSource: "actor",
        token: getDGRollToken(this.actor, this.token),
      });
      const rolled = await this.processRoll(effectiveEvent, roll);
      if (rolled && weaponAmmoCost > 0) {
        await adjustWeaponAmmo(item, -weaponAmmoCost);
      }
    }

    static async _onRollLuck(event, target) {
      if (event?.which === 2 || event?.button === 1) return;

      const effectiveEvent =
        target?.dataset?.openCalculator === "true"
          ? { shiftKey: true, openCalculator: true }
          : event;

      const roll = createDGRollFromDataset(
        { rolltype: "luck", key: "luck" },
        {
          actor: this.actor,
          token: getDGRollToken(this.actor, this.token),
        },
      );
      await this.processRoll(effectiveEvent, roll);
    }

    /**
     * Show a dialog for the roll and then send to chat.
     *
     * @param {Event} event   The originating click event
     * @param {Roll} roll     The roll to show a dialog for and then send to chat.
     * @async
     */
    async processRoll(event, roll) {
      return processDGRoll(event, roll);
    }
  };
}
