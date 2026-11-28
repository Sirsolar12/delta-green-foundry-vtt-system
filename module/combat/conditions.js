/**
 * Build a Foundry v14 ActiveEffect V2 change entry (`DGActiveEffectTypeDataModel`).
 *
 * @param {string} key
 * @param {number} modifier
 * @returns {{ key: string, type: string, value: string, phase: string }}
 */
function buildAddRollTargetChange(key, modifier) {
  return {
    key,
    type: "add",
    value: String(modifier),
    phase: "final",
  };
}

/**
 * Canonical Delta Green combat & psychological status effects for Foundry v14 Token HUD.
 * Uses `system.changes` (`type: "add"`, `phase: "final"`) on `system.rollTarget.*`
 * so Agent sheets and tooltips reflect exact mechanical penalties and bonuses.
 *
 * @returns {object[]}
 */
export function buildDGStatusEffects() {
  return [
    {
      id: "dg-pinned",
      name: "DG.Conditions.Pinned",
      img: "systems/deltagreen/assets/icons/bullet-impacts.svg",
      hud: true,
      statuses: ["dg-pinned"],
      system: {
        changes: [
          buildAddRollTargetChange("system.rollTarget.allSkills", -20),
          buildAddRollTargetChange("system.rollTarget.statistics", -20),
        ],
      },
    },
    {
      id: "dg-aiming",
      name: "DG.Conditions.Aiming",
      img: "systems/deltagreen/assets/icons/crosshair.svg",
      hud: true,
      statuses: ["dg-aiming"],
      system: {
        changes: [buildAddRollTargetChange("system.rollTarget.allSkills", 20)],
      },
    },
    {
      id: "dg-stunned",
      name: "DG.Conditions.Stunned",
      img: "systems/deltagreen/assets/icons/electroshock.svg",
      hud: true,
      statuses: ["dg-stunned"],
      system: { changes: [] },
    },
    {
      id: "dg-acute-episode",
      name: "DG.Conditions.AcuteEpisode",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      hud: true,
      statuses: ["dg-acute-episode"],
      system: {
        changes: [buildAddRollTargetChange("system.rollTarget.allSkills", -20)],
      },
    },
    {
      id: "dg-sedatives",
      name: "DG.Conditions.Sedatives",
      img: "systems/deltagreen/assets/icons/ppe.svg",
      hud: true,
      statuses: ["dg-sedatives"],
      system: {
        changes: [
          buildAddRollTargetChange("system.rollTarget.sanity", 20),
          buildAddRollTargetChange("system.rollTarget.allSkills", -20),
          buildAddRollTargetChange("system.rollTarget.statistics", -20),
        ],
      },
    },
    {
      id: "dg-insanity-flee",
      name: "DG.Conditions.InsanityFlee",
      img: "systems/deltagreen/assets/icons/person-black-bg.svg",
      hud: true,
      statuses: ["dg-insanity-flee"],
      system: { changes: [] },
    },
    {
      id: "dg-insanity-struggle",
      name: "DG.Conditions.InsanityStruggle",
      img: "systems/deltagreen/assets/icons/punch.svg",
      hud: true,
      statuses: ["dg-insanity-struggle"],
      system: { changes: [] },
    },
    {
      id: "dg-insanity-submit",
      name: "DG.Conditions.InsanitySubmit",
      img: "systems/deltagreen/assets/icons/sly.svg",
      hud: true,
      statuses: ["dg-insanity-submit"],
      system: { changes: [] },
    },
  ];
}

/**
 * Register Delta Green status effects onto `CONFIG.statusEffects` without duplicating ids
 * or removing essential Foundry core states (`dead`, `unconscious`, `prone`, `blind`, `deaf`).
 */
export function registerDGStatusEffects() {
  if (typeof CONFIG === "undefined" || !CONFIG.statusEffects) {
    return;
  }

  const dgEffects = buildDGStatusEffects();

  if (Array.isArray(CONFIG.statusEffects)) {
    const existingIds = new Set(CONFIG.statusEffects.map((e) => e.id));
    for (const effect of dgEffects) {
      if (!existingIds.has(effect.id)) {
        CONFIG.statusEffects.push(effect);
      }
    }
    return;
  }

  if (typeof CONFIG.statusEffects === "object") {
    for (const effect of dgEffects) {
      if (!(effect.id in CONFIG.statusEffects)) {
        CONFIG.statusEffects[effect.id] = effect;
      }
    }
  }
}
