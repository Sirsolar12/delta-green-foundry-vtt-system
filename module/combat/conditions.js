/**
 * Canonical Delta Green combat & psychological status effects for Token HUD.
 * Uses `system.rollTarget.*` ADD ActiveEffect changes so Agent/NPC sheets automatically
 * reflect mechanical penalties and bonuses from the Agent's Handbook!
 *
 * @param {number} [addMode=2] - `CONST.ACTIVE_EFFECT_MODES.ADD`
 * @returns {object[]}
 */
export function buildDGStatusEffects(addMode = 2) {
  return [
    {
      id: "dg-pinned",
      name: "DG.Conditions.Pinned",
      img: "systems/deltagreen/assets/icons/bullet-impacts.svg",
      changes: [
        { key: "system.rollTarget.allSkills", mode: addMode, value: -20 },
        { key: "system.rollTarget.statistics", mode: addMode, value: -20 },
      ],
    },
    {
      id: "dg-aiming",
      name: "DG.Conditions.Aiming",
      img: "systems/deltagreen/assets/icons/crosshair.svg",
      changes: [
        { key: "system.rollTarget.allSkills", mode: addMode, value: 20 },
      ],
    },
    {
      id: "dg-stunned",
      name: "DG.Conditions.Stunned",
      img: "systems/deltagreen/assets/icons/electroshock.svg",
      changes: [],
    },
    {
      id: "dg-acute-episode",
      name: "DG.Conditions.AcuteEpisode",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      changes: [
        { key: "system.rollTarget.allSkills", mode: addMode, value: -20 },
      ],
    },
    {
      id: "dg-sedatives",
      name: "DG.Conditions.Sedatives",
      img: "systems/deltagreen/assets/icons/ppe.svg",
      changes: [
        { key: "system.rollTarget.sanity", mode: addMode, value: 20 },
        { key: "system.rollTarget.allSkills", mode: addMode, value: -20 },
        { key: "system.rollTarget.statistics", mode: addMode, value: -20 },
      ],
    },
    {
      id: "dg-insanity-flee",
      name: "DG.Conditions.InsanityFlee",
      img: "systems/deltagreen/assets/icons/person-black-bg.svg",
      changes: [],
    },
    {
      id: "dg-insanity-struggle",
      name: "DG.Conditions.InsanityStruggle",
      img: "systems/deltagreen/assets/icons/punch.svg",
      changes: [],
    },
    {
      id: "dg-insanity-submit",
      name: "DG.Conditions.InsanitySubmit",
      img: "systems/deltagreen/assets/icons/sly.svg",
      changes: [],
    },
  ];
}

/**
 * Register Delta Green status effects onto `CONFIG.statusEffects` without duplicating ids
 * or removing essential Foundry core states (`dead`, `unconscious`, `prone`, `blind`, `deaf`).
 */
export function registerDGStatusEffects() {
  if (typeof CONFIG === "undefined" || !Array.isArray(CONFIG.statusEffects)) {
    return;
  }
  const addMode =
    typeof CONST !== "undefined" && CONST.ACTIVE_EFFECT_MODES?.ADD !== undefined
      ? CONST.ACTIVE_EFFECT_MODES.ADD
      : 2;

  const dgEffects = buildDGStatusEffects(addMode);
  const existingIds = new Set(CONFIG.statusEffects.map((e) => e.id));
  for (const effect of dgEffects) {
    if (!existingIds.has(effect.id)) {
      CONFIG.statusEffects.push(effect);
    }
  }
}
