import DG from "../config/index.js";
import { parseKillRadiusMeters } from "../combat/blast-template.js";
import { isWeaponJammed } from "../combat/range-and-aim.js";
import {
  resolveWeaponDamageOutcomeMode,
  resolveWeaponFireModeState,
} from "../combat/selective-fire.js";
import { parseWeaponAmmoState } from "../combat/weapon-ammo.js";
import {
  formatWeaponEffectsLabel,
  hasNonTransferWeaponEffects,
} from "../combat/weapon-effects.js";
import {
  formatGearSkillBonusBadge,
  parseGearUsesState,
} from "../gear/gear-automation.js";
import { getDisorderLabel } from "../profession/disorders.js";
import { getDisorderMechanic } from "../sanity/disorder-mechanics.js";
import DGUtils from "./utility-functions.js";

/**
 * Localize a weapon's `system.skill` key safely across stats, skills, custom, and empty values.
 *
 * @param {string} skill
 * @returns {string}
 */
export function resolveWeaponSkillLabel(skill) {
  const normalized = String(skill ?? "").trim();
  if (
    !normalized ||
    normalized === "custom" ||
    normalized === "DG.Skills.custom"
  ) {
    return game.i18n.localize("DG.ItemWindow.Custom");
  }
  if (DG.statistics.includes(normalized)) {
    return `${game.i18n.localize(`DG.Attributes.${normalized}`)}×5`;
  }
  return game.i18n.localize(`DG.Skills.${normalized}`);
}

/**
 * Check whether a weapon's `damage` string is a non-zero rollable dice/numeric formula.
 *
 * @param {string|number|null|undefined} damage
 * @returns {boolean}
 */
export function isRollableWeaponDamage(damage) {
  const trimmed = String(damage ?? "").trim();
  if (!trimmed || trimmed === "0") return false;
  if (typeof Roll !== "undefined" && typeof Roll.validate === "function") {
    return Roll.validate(trimmed);
  }
  return /^[0-9dD+\-*/()\s]+$/.test(trimmed);
}

export default function registerHandlebarsHelpers() {
  // Add Handlebars helpers
  Handlebars.registerHelper("localizeWithFallback", (value, fallbackValue) => {
    return DGUtils.localizeWithFallback(value, fallbackValue);
  });

  Handlebars.registerHelper("concat", (...args) => {
    let outStr = "";
    for (const arg in args) {
      if (typeof args[arg] !== "object") {
        outStr += args[arg];
      }
    }
    return outStr;
  });

  Handlebars.registerHelper("toUpperCase", (str) => {
    try {
      return str.toUpperCase();
    } catch (error) {
      return "";
    }
  });

  Handlebars.registerHelper("if_eq", (a, b, opts) => {
    if (a === b) {
      return opts.fn(this);
    }
    return opts.inverse(this);
  });

  Handlebars.registerHelper("if_gt", (a, b, trueVal, falseVal) => {
    if (a > b) {
      return trueVal;
    }
    return falseVal;
  });

  /** Roll visibility modes for dialog selects (v14+ CONFIG.ChatMessage.modes keys). */
  const ROLL_MESSAGE_MODE_KEYS = ["public", "gm", "blind", "self"];

  Handlebars.registerHelper("getAvailableRollModes", () => {
    try {
      return Object.fromEntries(
        ROLL_MESSAGE_MODE_KEYS.filter(
          (key) => key in CONFIG.ChatMessage.modes,
        ).map((key) => [key, CONFIG.ChatMessage.modes[key]]),
      );
    } catch (error) {
      return console.log(error);
    }
  });

  Handlebars.registerHelper("getDefaultRollMode", () => {
    try {
      return game.settings.get("core", "messageMode");
    } catch (error) {
      return console.log(error);
    }
  });

  Handlebars.registerHelper("localizeWeaponSkill", (skill) => {
    try {
      return resolveWeaponSkillLabel(skill);
    } catch (error) {
      console.log(error);
      return skill ?? "";
    }
  });

  Handlebars.registerHelper("keepSanityPrivate", () => {
    let setting = false;

    try {
      setting = game.settings.get("deltagreen", "keepSanityPrivate");

      if (game.user.isGM) {
        setting = false;
      }
    } catch (ex) {
      setting = false;
    }

    return setting;
  });

  Handlebars.registerHelper("playerHasGamemasterPrivileges", () => {
    return game.user.isGM;
  });

  Handlebars.registerHelper("dgDisorderLabel", (value) => {
    try {
      return getDisorderLabel(value);
    } catch {
      return value ?? "";
    }
  });

  Handlebars.registerHelper("dgWeaponAmmoState", (item) => {
    try {
      return parseWeaponAmmoState(item);
    } catch {
      return { hasAmmo: false, current: 0, max: 0, display: "" };
    }
  });

  Handlebars.registerHelper("dgBlastRadiusMeters", (killRadius) => {
    try {
      return parseKillRadiusMeters(killRadius);
    } catch {
      return null;
    }
  });

  Handlebars.registerHelper("showImpossibleLandscapesContent", () => {
    let result = false;
    const setting = game.settings.get(
      "deltagreen",
      "showImpossibleLandscapesContent",
    );

    if (game.user.isGM === true && setting === true) {
      result = true;
    }

    return result;
  });

  Handlebars.registerHelper("hasWeaponDamage", (damage) => {
    return isRollableWeaponDamage(damage);
  });

  Handlebars.registerHelper("hasWeaponLethality", (lethality) => {
    const value = Number(lethality);
    return Number.isFinite(value) && value > 0;
  });

  Handlebars.registerHelper("hasWeaponDamageAndLethality", (item) => {
    const damage = item?.system?.damage;
    const lethality = item?.system?.lethality;
    const hasDamage = isRollableWeaponDamage(damage);
    const hasLethality =
      Number.isFinite(Number(lethality)) && Number(lethality) > 0;
    return hasDamage && hasLethality;
  });

  Handlebars.registerHelper("dgIsWeaponJammed", (item) => {
    return isWeaponJammed(item);
  });

  Handlebars.registerHelper("dgHasWeaponEffects", (item) => {
    return hasNonTransferWeaponEffects(item);
  });

  Handlebars.registerHelper("dgWeaponEffectsLabel", (item) => {
    return formatWeaponEffectsLabel(item);
  });

  Handlebars.registerHelper("dgGearUsesState", (item) => {
    return parseGearUsesState(item);
  });

  Handlebars.registerHelper("dgGearSkillBonusBadge", (item) => {
    return formatGearSkillBonusBadge(item);
  });

  Handlebars.registerHelper("dgDisorderBadge", (rawDisorder) => {
    return getDisorderMechanic(rawDisorder)?.badge ?? "";
  });

  Handlebars.registerHelper("dgWeaponFireMode", (item) => {
    return resolveWeaponFireModeState(item);
  });

  Handlebars.registerHelper("dgWeaponDamageOutcome", (item) => {
    return resolveWeaponDamageOutcomeMode(item);
  });
}
