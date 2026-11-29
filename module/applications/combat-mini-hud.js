import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import { getDGRollToken } from "../chat/dg-chat-card.js";
import {
  parseKillRadiusMeters,
  placeBlastMeasuredTemplate,
} from "../combat/blast-template.js";
import { openHazardRegionBuilder } from "../combat/hazard-regions.js";
import {
  actorHasStatus,
  isWeaponJammed,
  setWeaponJammed,
} from "../combat/range-and-aim.js";
import {
  cycleWeaponFireMode,
  resolveWeaponDamageOutcomeMode,
  resolveWeaponFireModeState,
} from "../combat/selective-fire.js";
import {
  adjustWeaponAmmo,
  parseWeaponAmmoState,
  reloadWeaponAmmo,
} from "../combat/weapon-ammo.js";
import {
  applyWeaponEffectsFromItem,
  formatWeaponEffectsLabel,
  hasNonTransferWeaponEffects,
} from "../combat/weapon-effects.js";
import { showDamageOrLethalityChoiceDialog } from "../roll/roll-dialogs.js";
import { createDGRollFromDataset, processDGRoll } from "../roll/roll.js";
import { openHandlerSanityPromptDialog } from "../sanity/sanity-automation.js";

const SUPPORTED_HUD_ACTOR_TYPES = new Set(["agent", "npc", "unnatural"]);

/**
 * Return Called Shot modifier spec (`none`, `partial`, `heavy`) for the Combat Mini-HUD.
 *
 * @param {string} mode
 */
export function getCalledShotSpec(mode = "none") {
  if (mode === "partial") {
    return { id: "partial", mod: -20, ignoreArmor: true, badge: "−20%" };
  }
  if (mode === "heavy") {
    return { id: "heavy", mod: -40, ignoreArmor: true, badge: "−40%" };
  }
  return { id: "none", mod: 0, ignoreArmor: false, badge: "" };
}

/**
 * Check whether a weapon's `damage` string represents a rollable formula.
 *
 * @param {string} damage
 * @returns {boolean}
 */
function hasRollableDamage(damage) {
  const raw = String(damage ?? "").trim();
  if (!raw) return false;
  if (/^(н\/д|n\/a|-|—|0)$/i.test(raw)) return false;
  return /\d/.test(raw);
}

/**
 * Resolve the currently active character actor & token for the Combat Mini-HUD:
 * 1. First controlled character token (`canvas.tokens.controlled`)
 * 2. Assigned player character (`game.user.character`) when not controlling any token
 *
 * @returns {{ actor: Actor|null, token: Token|null }}
 */
export function resolveActiveHudSubject() {
  if (typeof canvas !== "undefined" && canvas?.ready) {
    const controlled = canvas.tokens?.controlled ?? [];
    const charToken = controlled.find((t) =>
      SUPPORTED_HUD_ACTOR_TYPES.has(t?.actor?.type),
    );
    if (charToken?.actor) {
      return { actor: charToken.actor, token: charToken };
    }
  }

  const assigned = game?.user?.character ?? null;
  if (assigned && SUPPORTED_HUD_ACTOR_TYPES.has(assigned.type)) {
    const sceneToken =
      typeof canvas !== "undefined" && canvas?.ready
        ? canvas.tokens?.placeables?.find((t) => t.actor?.id === assigned.id) ??
          null
        : null;
    return { actor: assigned, token: sceneToken };
  }

  return { actor: null, token: null };
}

/**
 * Build template render context for the Compact Combat Mini-HUD.
 * Pure helper — safe to call directly in Node unit tests.
 *
 * @param {Actor|object} actor
 * @param {object} [options]
 * @param {Token|object|null} [options.token=null]
 * @param {boolean} [options.collapsed=false]
 * @param {boolean} [options.isGM=false]
 * @returns {object|null}
 */
export function buildCombatMiniHudContext(
  actor,
  {
    token = null,
    collapsed = false,
    skillsExpanded = false,
    calledShotMode = "none",
    isGM = false,
  } = {},
) {
  if (!actor || !SUPPORTED_HUD_ACTOR_TYPES.has(actor.type)) return null;

  const sys = actor.system ?? {};
  const hpVal = Number(sys.health?.value) || 0;
  const hpMax = Number(sys.health?.max) || 0;
  const wpVal = Number(sys.wp?.value) || 0;
  const wpMax = Number(sys.wp?.max) || 0;
  const armorRating = Number(sys.health?.protection) || 0;

  const hasSanity =
    actor.type === "agent" && Number.isFinite(Number(sys.sanity?.value));
  const sanVal = hasSanity ? Number(sys.sanity.value) : 0;
  const breakingPointHit = Boolean(
    hasSanity &&
      Number.isFinite(Number(sys.sanity?.currentBreakingPoint)) &&
      sanVal <= Number(sys.sanity.currentBreakingPoint),
  );

  const dodgeSkill = sys.skills?.dodge;
  const hasDodge = Boolean(dodgeSkill);
  const dodgeTarget =
    dodgeSkill?.targetProficiency ?? dodgeSkill?.proficiency ?? 0;

  const unarmedSkill = sys.skills?.unarmed_combat;
  const hasUnarmed = Boolean(unarmedSkill);
  const unarmedTarget =
    unarmedSkill?.targetProficiency ?? unarmedSkill?.proficiency ?? 0;

  const rawItems = Array.isArray(actor.items)
    ? actor.items
    : Array.from(actor.items?.contents ?? actor.items?.values?.() ?? []);

  const equippedWeapons = rawItems
    .filter((i) => i?.type === "weapon" && i.system?.equipped !== false)
    .map((w) => {
      const fireMode = resolveWeaponFireModeState(w);
      let damageRollType = "";
      let damageDisplay = "";

      if (fireMode.hasSelectiveFire) {
        const outcome = resolveWeaponDamageOutcomeMode(w);
        damageRollType = outcome.rollType;
        damageDisplay = outcome.display;
      } else {
        const hasDmg = hasRollableDamage(w.system?.damage);
        const lethVal = Number(w.system?.lethality) || 0;
        const hasLeth = lethVal > 0;
        if (hasDmg && hasLeth) {
          damageRollType = "damage-or-lethality";
          damageDisplay = `${String(
            w.system.damage,
          ).toUpperCase()}/${lethVal}%`;
        } else if (hasDmg) {
          damageRollType = "damage";
          damageDisplay = String(w.system.damage).toUpperCase();
        } else if (hasLeth) {
          damageRollType = "lethality";
          damageDisplay = `${lethVal}%`;
        }
      }

      const ammoState = parseWeaponAmmoState(w);
      const blastRadius = parseKillRadiusMeters(
        fireMode.effectiveKillRadius || w.system?.killRadius,
      );
      const hasEffects = hasNonTransferWeaponEffects(w);

      return {
        id: w.id ?? w._id,
        name: w.name,
        img: w.img || "icons/svg/sword.svg",
        skillKey: w.system?.skill || "firearms",
        damageRollType,
        damageDisplay,
        hasSelectiveFire: fireMode.hasSelectiveFire,
        isBurstMode: fireMode.isBurst,
        fireModeBadge: fireMode.shortBadge,
        fireModeLabel: fireMode.fullLabel,
        hasAmmo: ammoState.hasAmmo,
        ammoDisplay: ammoState.display,
        ammoEmpty: ammoState.hasAmmo && ammoState.current <= 0,
        isJammed: isWeaponJammed(w),
        blastRadius,
        hasWeaponEffects: hasEffects,
        weaponEffectLabel: hasEffects ? formatWeaponEffectsLabel(w) : "",
      };
    });

  const localizeKey = (k, fallback) => {
    const res = globalThis.game?.i18n?.localize?.(k);
    return res && res !== k ? res : fallback;
  };

  const quickStats = ["str", "con", "dex", "int", "pow", "cha"]
    .filter((statKey) => Boolean(sys.statistics?.[statKey]))
    .map((statKey) => {
      const st = sys.statistics[statKey];
      const x5 = Number(st?.x5 ?? (Number(st?.value) || 0) * 5) || 0;
      return {
        key: statKey,
        label: localizeKey(`DG.Attributes.${statKey}`, statKey.toUpperCase()),
        target: x5,
      };
    });

  const quickSkills = [];
  for (const [skillKey, sk] of Object.entries(sys.skills ?? {})) {
    const target = Number(sk?.targetProficiency ?? sk?.proficiency ?? 0) || 0;
    if (target > 0) {
      const label = localizeKey(`DG.Skills.${skillKey}`, sk?.label || skillKey);
      quickSkills.push({
        rollType: "skill",
        key: skillKey,
        specialTrainingName: "",
        label,
        filterText: label.toLowerCase(),
        target,
      });
    }
  }
  for (const [typedKey, tsk] of Object.entries(sys.typedSkills ?? {})) {
    const target = Number(tsk?.targetProficiency ?? tsk?.proficiency ?? 0) || 0;
    if (target > 0) {
      const groupLabel = tsk?.group
        ? localizeKey(`DG.TypeSkills.${tsk.group}`, tsk.group)
        : "";
      const subLabel = tsk?.label || typedKey;
      const label = groupLabel ? `${groupLabel} (${subLabel})` : subLabel;
      quickSkills.push({
        rollType: "skill",
        key: typedKey,
        specialTrainingName: "",
        label,
        filterText: label.toLowerCase(),
        target,
      });
    }
  }
  for (const stEntry of sys.specialTraining ?? []) {
    const target = Number(stEntry?.targetNumber ?? 0) || 0;
    if (stEntry?.name && target > 0) {
      quickSkills.push({
        rollType: "special-training",
        key: stEntry.attribute || "",
        specialTrainingName: stEntry.name,
        label: stEntry.name,
        filterText: String(stEntry.name).toLowerCase(),
        target,
      });
    }
  }
  quickSkills.sort((a, b) => a.label.localeCompare(b.label, "ru"));

  const normalizedCalledShot =
    calledShotMode === "partial" || calledShotMode === "heavy"
      ? calledShotMode
      : "none";
  let calledShotBadge = "";
  if (normalizedCalledShot === "partial") calledShotBadge = "−20%";
  else if (normalizedCalledShot === "heavy") calledShotBadge = "−40%";

  return {
    actorUuid: actor.uuid ?? "",
    actorName: token?.name || actor.name,
    actorImg:
      token?.document?.texture?.src || actor.img || "icons/svg/mystery-man.svg",
    hp: { value: hpVal, max: hpMax },
    hpCritical: hpVal <= 2,
    wp: { value: wpVal, max: wpMax },
    hasSanity,
    san: { value: sanVal },
    breakingPointHit,
    armorRating,
    isAiming: actorHasStatus(actor, "dg-aiming"),
    isPinned: actorHasStatus(actor, "dg-pinned"),
    calledShotMode: normalizedCalledShot,
    hasCalledShot: normalizedCalledShot !== "none",
    calledShotBadge,
    hasDodge,
    dodgeTarget,
    hasUnarmed,
    unarmedTarget,
    weapons: equippedWeapons,
    hasWeapons: equippedWeapons.length > 0,
    quickStats,
    quickSkills,
    hasQuickSkills: quickSkills.length > 0 || quickStats.length > 0,
    skillsExpanded: Boolean(skillsExpanded),
    collapsed: Boolean(collapsed),
    isGM: Boolean(isGM),
  };
}

let miniHudInstance = null;

/**
 * Create (or return the singleton) Foundry v14 ApplicationV2 Combat Mini-HUD.
 *
 * @returns {ApplicationV2|null}
 */
export function getCombatMiniHud() {
  if (miniHudInstance) return miniHudInstance;
  if (typeof foundry === "undefined" || !foundry.applications?.api) {
    return null;
  }

  const { ApplicationV2, HandlebarsApplicationMixin } =
    foundry.applications.api;

  class DGCombatMiniHud extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(options = {}) {
      super(options);
      this._collapsed = false;
      this._skillsExpanded = false;
      this._calledShotMode = "none";
      this._skillFilter = "";
      this._customPos = null;
    }

    static DEFAULT_OPTIONS = {
      id: "dg-combat-mini-hud",
      classes: [DG.ID, "dg-combat-mini-hud-app"],
      tag: "aside",
      window: {
        frame: false,
        positioned: false,
      },
      actions: {
        openSheet: DGCombatMiniHud._onOpenSheet,
        toggleCollapse: DGCombatMiniHud._onToggleCollapse,
        toggleSkillsDrawer: DGCombatMiniHud._onToggleSkillsDrawer,
        toggleStatus: DGCombatMiniHud._onToggleStatus,
        hudCycleCalledShot: DGCombatMiniHud._onHudCycleCalledShot,
        hudRoll: DGCombatMiniHud._onHudRoll,
        hudRollLuck: DGCombatMiniHud._onHudRollLuck,
        hudOpenCalc: DGCombatMiniHud._onHudOpenCalc,
        hudCycleFireMode: DGCombatMiniHud._onHudCycleFireMode,
        hudReloadAmmo: DGCombatMiniHud._onHudReloadAmmo,
        hudClearJam: DGCombatMiniHud._onHudClearJam,
        hudBlastTemplate: DGCombatMiniHud._onHudBlastTemplate,
        hudWeaponEffects: DGCombatMiniHud._onHudWeaponEffects,
        openHazardBuilder: DGCombatMiniHud._onOpenHazardBuilder,
      },
    };

    static PARTS = {
      hud: {
        template: `${BASE_TEMPLATE_PATH}/hud/combat-mini-hud.hbs`,
      },
    };

    get subject() {
      return resolveActiveHudSubject();
    }

    async _prepareContext() {
      const { actor, token } = this.subject;
      return (
        buildCombatMiniHudContext(actor, {
          token,
          collapsed: this._collapsed,
          skillsExpanded: this._skillsExpanded,
          calledShotMode: this._calledShotMode,
          isGM: Boolean(game?.user?.isGM),
        }) ?? {}
      );
    }

    async _onFirstRender(context, options) {
      await super._onFirstRender?.(context, options);
      this._bindDelegatedHudEvents();
    }

    _bindDelegatedHudEvents() {
      const { element } = this;
      if (!element || element.dataset.dgHudEventsBound === "true") return;
      element.dataset.dgHudEventsBound = "true";

      // Modifier-click (`Shift`, `Ctrl`, `Alt`) & Right-click support on HUD roll buttons
      // Bound ONCE on persistent ApplicationV2 `this.element` so right-clicks never stack!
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
            "[data-action='hudRoll'],[data-action='hudRollLuck']",
          );
          if (!target) return;
          event.preventDefault();
          event.stopPropagation();
          if (target.dataset.action === "hudRollLuck") {
            DGCombatMiniHud._onHudRollLuck.call(this, event, target);
          } else {
            DGCombatMiniHud._onHudRoll.call(this, event, target);
          }
        },
        true,
      );

      element.addEventListener("contextmenu", (event) => {
        const target = event.target.closest(
          "[data-action='hudRoll'],[data-action='hudRollLuck']",
        );
        if (!target) return;
        event.preventDefault();
        event.stopPropagation();
        if (target.dataset.action === "hudRollLuck") {
          DGCombatMiniHud._onHudRollLuck.call(this, event, target);
        } else {
          DGCombatMiniHud._onHudRoll.call(this, event, target);
        }
      });

      element.addEventListener("input", (event) => {
        const filterInput = event.target.closest(".dg-mini-hud__skill-search");
        if (!filterInput) return;
        this._skillFilter = String(filterInput.value ?? "");
        this._applySkillFilterDom(element);
      });

      element.addEventListener("dragstart", (event) => {
        const rollBtn = event.target.closest("[data-hud-draggable='true']");
        if (!rollBtn) return;
        const { actor } = this.subject;
        if (!actor) return;
        const dragData = {
          type: "DGSkillRoll",
          actorUuid: actor.uuid,
          actorId: actor.id,
          rollType: rollBtn.dataset.rolltype || "skill",
          key: rollBtn.dataset.key || "",
          specialTrainingName: rollBtn.dataset.name || "",
          label: rollBtn.dataset.label || rollBtn.dataset.key || "",
        };
        event.dataTransfer?.setData("text/plain", JSON.stringify(dragData));
      });
    }

    _applySkillFilterDom(element) {
      const needle = String(this._skillFilter ?? "")
        .trim()
        .toLowerCase();
      element
        .querySelectorAll(".dg-mini-hud__skill-pill[data-filter-text]")
        .forEach((pill) => {
          const text = pill.dataset.filterText || "";
          pill.hidden = Boolean(needle && !text.includes(needle));
        });
    }

    _onRender(context, options) {
      super._onRender?.(context, options);
      const { element } = this;
      if (!element) return;

      this._bindDelegatedHudEvents();

      if (this._customPos) {
        element.style.left = `${this._customPos.left}px`;
        element.style.top = `${this._customPos.top}px`;
        element.style.bottom = "auto";
      }

      const searchInput = element.querySelector(".dg-mini-hud__skill-search");
      if (searchInput && this._skillFilter) {
        searchInput.value = this._skillFilter;
        this._applySkillFilterDom(element);
      }

      this._bindHeaderDrag(element);
    }

    _bindHeaderDrag(element) {
      const handle = element.querySelector(".dg-mini-hud__drag-handle");
      if (!handle || handle.dataset.dgDragBound === "true") return;
      handle.dataset.dgDragBound = "true";
      handle.addEventListener("pointerdown", (ev) => {
        if (ev.button !== 0) return;
        if (ev.target.closest("button, a, input")) return;
        const rect = element.getBoundingClientRect();
        const startX = ev.clientX;
        const startY = ev.clientY;
        const origLeft = rect.left;
        const origTop = rect.top;

        const onMove = (moveEv) => {
          const nextLeft = Math.max(
            8,
            Math.min(
              window.innerWidth - 120,
              origLeft + (moveEv.clientX - startX),
            ),
          );
          const nextTop = Math.max(
            8,
            Math.min(
              window.innerHeight - 48,
              origTop + (moveEv.clientY - startY),
            ),
          );
          this._customPos = { left: nextLeft, top: nextTop };
          element.style.left = `${nextLeft}px`;
          element.style.top = `${nextTop}px`;
          element.style.bottom = "auto";
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });
    }

    static _onOpenSheet(event) {
      event.preventDefault();
      const { actor } = this.subject;
      actor?.sheet?.render(true);
    }

    static _onToggleCollapse(event) {
      event.preventDefault();
      this._collapsed = !this._collapsed;
      this.render();
    }

    static _onToggleSkillsDrawer(event) {
      event.preventDefault();
      this._skillsExpanded = !this._skillsExpanded;
      this.render();
    }

    static async _onHudCycleFireMode(event, target) {
      event.preventDefault();
      const { actor } = this.subject;
      const itemId =
        target.dataset.itemId ||
        target.closest("[data-item-id]")?.dataset?.itemId;
      const item = actor?.items?.get?.(itemId);
      if (item?.type !== "weapon") return;
      await cycleWeaponFireMode(item, 1);
      if (this.rendered) this.render();
    }

    static async _onHudCycleCalledShot(event) {
      event.preventDefault();
      if (this._calledShotMode === "none") {
        this._calledShotMode = "partial";
      } else if (this._calledShotMode === "heavy") {
        this._calledShotMode = "none";
      } else {
        this._calledShotMode = "heavy";
      }
      if (this.rendered) this.render();
    }

    static async _onToggleStatus(event, target) {
      event.preventDefault();
      const { actor } = this.subject;
      const { statusId } = target.dataset;
      if (
        !actor ||
        !statusId ||
        typeof actor.toggleStatusEffect !== "function"
      ) {
        return;
      }
      await actor.toggleStatusEffect(statusId);
      this.render();
    }

    static async _onHudOpenCalc(event, target) {
      const syntheticTarget = {
        dataset: {
          rolltype: "weapon",
          iid: target.dataset.iid,
          key: target.dataset.key,
          openCalculator: "true",
        },
        hasAttribute: () => false,
      };
      await DGCombatMiniHud._onHudRoll.call(this, event, syntheticTarget);
    }

    static async _onHudRoll(event, target) {
      if (event?.which === 2 || event?.button === 1) return;
      const { actor, token } = this.subject;
      if (!actor) return;

      const item = target.dataset.iid
        ? actor.items?.get?.(target.dataset.iid)
        : null;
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
        if (game.settings?.get?.(DG.ID, "trackWeaponAmmo")) {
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
        rollDataset.openCalculator === "true"
          ? {
              shiftKey: true,
              openCalculator: true,
              ctrlKey: Boolean(event?.ctrlKey),
              metaKey: Boolean(event?.metaKey),
              altKey: Boolean(event?.altKey),
            }
          : event;

      const roll = createDGRollFromDataset(rollDataset, {
        actor,
        item,
        element: target instanceof HTMLElement ? target : null,
        sanityDamageSource: "actor",
        token: getDGRollToken(actor, token?.document ?? token),
      });

      const activeCalledShot =
        rollDataset.rolltype === "weapon" ? this._calledShotMode : "none";
      if (activeCalledShot === "partial" || activeCalledShot === "heavy") {
        const csMod = activeCalledShot === "heavy" ? -40 : -20;
        const csLabelKey =
          activeCalledShot === "heavy"
            ? "DG.Tactical.CalledShotHeavy"
            : "DG.Tactical.CalledShotPartial";
        roll.modifier = (Number(roll.modifier) || 0) + csMod;
        roll.ignoreArmor = true;
        roll.tacticalFactors = [
          ...(roll.tacticalFactors ?? []),
          {
            id: `hud_called_shot_${activeCalledShot}`,
            label: game.i18n.localize(csLabelKey),
            mod: csMod,
            ignoreArmor: true,
          },
        ];
      }

      const rolled = await processDGRoll(effectiveEvent, roll);
      if (rolled && weaponAmmoCost > 0) {
        await adjustWeaponAmmo(item, -weaponAmmoCost);
      }
      if (rolled && activeCalledShot !== "none") {
        this._calledShotMode = "none";
      }
      if (this.rendered) this.render();
    }

    static async _onHudRollLuck(event) {
      if (event?.which === 2 || event?.button === 1) return;
      const { actor, token } = this.subject;
      if (!actor) return;
      const roll = createDGRollFromDataset(
        { rolltype: "luck", key: "luck" },
        { actor, token: getDGRollToken(actor, token?.document ?? token) },
      );
      await processDGRoll(event, roll);
    }

    static async _onHudReloadAmmo(event, target) {
      event.preventDefault();
      const { actor } = this.subject;
      const itemId =
        target.dataset.itemId ||
        target.closest("[data-item-id]")?.dataset?.itemId;
      const item = actor?.items?.get?.(itemId);
      if (item?.type !== "weapon") return;
      const reloaded = await reloadWeaponAmmo(item);
      if (reloaded) {
        ui.notifications.info(
          game.i18n.format("DG.Combat.WeaponReloadedNotification", {
            name: item.name,
            ammo: `${reloaded.current}/${reloaded.max}`,
          }),
        );
        if (this.rendered) this.render();
      }
    }

    static async _onHudClearJam(event, target) {
      event.preventDefault();
      const { actor } = this.subject;
      const itemId =
        target.dataset.itemId ||
        target.closest("[data-item-id]")?.dataset?.itemId;
      const item = actor?.items?.get?.(itemId);
      if (item?.type !== "weapon") return;
      await setWeaponJammed(item, false);
      ui.notifications.info(
        game.i18n.format("DG.Combat.WeaponJamClearedNotification", {
          name: item.name,
        }),
      );
      if (this.rendered) this.render();
    }

    static async _onHudBlastTemplate(event, target) {
      event.preventDefault();
      const { actor } = this.subject;
      const itemId =
        target.dataset.itemId ||
        target.closest("[data-item-id]")?.dataset?.itemId;
      const item = actor?.items?.get?.(itemId);
      const radiusMeters =
        Number(target.dataset.radius) ||
        parseKillRadiusMeters(item?.system?.killRadius);
      if (!radiusMeters) return;
      await placeBlastMeasuredTemplate({
        radiusMeters,
        weaponName: item?.name ?? "",
        sourceItemUuid: item?.uuid ?? item?.id ?? null,
      });
    }

    static async _onHudWeaponEffects(event, target) {
      event.preventDefault();
      const { actor } = this.subject;
      const itemId =
        target.dataset.itemId ||
        target.closest("[data-item-id]")?.dataset?.itemId;
      const item = actor?.items?.get?.(itemId);
      if (item?.type !== "weapon") return;
      await applyWeaponEffectsFromItem(item, { useBlastRegionTokens: true });
    }

    static async _onOpenHazardBuilder(event) {
      event.preventDefault();
      await openHazardRegionBuilder();
    }
  }

  miniHudInstance = new DGCombatMiniHud();
  return miniHudInstance;
}

/**
 * Refresh (render or close) the Compact Combat Mini-HUD according to the client setting
 * and whether a valid character token/actor is currently active.
 */
export async function refreshCombatMiniHud() {
  const hud = getCombatMiniHud();
  if (!hud) return;

  const enabled = Boolean(
    game?.settings?.get?.(DG.ID, "enableCombatMiniHud") ?? true,
  );
  if (!enabled) {
    if (hud.rendered) await hud.close({ animate: false });
    return;
  }

  const { actor } = resolveActiveHudSubject();
  if (!actor) {
    if (hud.rendered) await hud.close({ animate: false });
    return;
  }

  await hud.render({ force: true });
}

/**
 * Register Foundry hooks for keeping the Combat Mini-HUD synchronized and exposing
 * Scene Control buttons for toggling the Mini-HUD and opening the Hazard Region Builder.
 */
export function registerCombatMiniHudHooks() {
  if (typeof Hooks === "undefined") return;

  const triggerRefresh = () => {
    refreshCombatMiniHud();
  };

  Hooks.on("canvasReady", triggerRefresh);
  Hooks.on("controlToken", triggerRefresh);
  Hooks.on("updateActor", (actor) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && actor?.id === active.id) triggerRefresh();
  });
  Hooks.on("createItem", (item) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && item?.parent?.id === active.id) triggerRefresh();
  });
  Hooks.on("updateItem", (item) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && item?.parent?.id === active.id) triggerRefresh();
  });
  Hooks.on("deleteItem", (item) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && item?.parent?.id === active.id) triggerRefresh();
  });
  Hooks.on("createActiveEffect", (effect) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && effect?.parent?.id === active.id) triggerRefresh();
  });
  Hooks.on("updateActiveEffect", (effect) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && effect?.parent?.id === active.id) triggerRefresh();
  });
  Hooks.on("deleteActiveEffect", (effect) => {
    const { actor: active } = resolveActiveHudSubject();
    if (active && effect?.parent?.id === active.id) triggerRefresh();
  });

  Hooks.on("getSceneControlButtons", (controls) => {
    if (!controls) return;

    const addTool = (groupName, toolDef) => {
      const group = Array.isArray(controls)
        ? controls.find((c) => c.name === groupName)
        : controls[groupName];
      if (!group?.tools) return;
      if (Array.isArray(group.tools)) {
        group.tools.push(toolDef);
      } else {
        group.tools[toolDef.name] = toolDef;
      }
    };

    addTool("tokens", {
      name: "dgCombatMiniHud",
      title: "DG.MiniHud.SceneControlToggle",
      icon: "fa-solid fa-gamepad",
      order: 98,
      button: true,
      visible: true,
      onChange: async () => {
        const cur = Boolean(game.settings.get(DG.ID, "enableCombatMiniHud"));
        await game.settings.set(DG.ID, "enableCombatMiniHud", !cur);
        await refreshCombatMiniHud();
      },
    });

    addTool("tokens", {
      name: "dgHazardRegionBuilder",
      title: "DG.HazardRegion.SceneControlButton",
      icon: "fa-solid fa-biohazard",
      order: 99,
      button: true,
      visible: Boolean(game?.user?.isGM),
      onChange: () => {
        openHazardRegionBuilder();
      },
    });

    addTool("tokens", {
      name: "dgSanityCheckPrompt",
      title: "DG.SanityPrompt.SceneControlTitle",
      icon: "fa-solid fa-brain",
      order: 100,
      button: true,
      visible: Boolean(game?.user?.isGM),
      onChange: () => {
        openHandlerSanityPromptDialog();
      },
    });

    addTool("regions", {
      name: "dgHazardRegionBuilder",
      title: "DG.HazardRegion.SceneControlButton",
      icon: "fa-solid fa-biohazard",
      order: 99,
      button: true,
      visible: Boolean(game?.user?.isGM),
      onChange: () => {
        openHazardRegionBuilder();
      },
    });
  });
}
