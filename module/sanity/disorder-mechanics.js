import {
  getDisorderLabel,
  resolveDisorderId,
} from "../profession/disorders.js";

/**
 * Helper to create a Foundry v14 `DGActiveEffectTypeDataModel` additive change.
 *
 * @param {string} key
 * @param {number} value
 * @returns {{ key: string, type: string, value: string, phase: string }}
 */
function aeAdd(key, value) {
  return {
    key,
    type: "add",
    value: String(value),
    phase: "final",
  };
}

/**
 * Canonical mechanical penalties and situational triggers for all Delta Green Mental Disorders
 * per Agent's Handbook pp. 71–73.
 *
 * Note on Sleep Disorder (`sleepDisorder`):
 * Per Agent's Handbook p. 72, Sleep Disorder does NOT apply `-20%` to checks; instead,
 * whenever the Agent attempts to rest/sleep (`_restAgent`), they must pass a SAN check
 * or fail to rest (recovering 0 WP and not clearing Exhaustion).
 */
export const DISORDER_MECHANICS = /** @type {const} */ ({
  // 1. Violence Disorders
  addiction: {
    badge: "−20% к проверкам",
    triggerSources: ["violence", "helplessness", "unnatural"],
    triggerTags: ["deprivation", "temptation", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  depression: {
    badge: "−20% к проверкам",
    triggerSources: ["violence", "helplessness"],
    triggerTags: ["isolation", "failure", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  intermittentExplosiveDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["violence"],
    triggerTags: ["gore", "threat", "authority", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  ligyrophobia: {
    badge: "−20% к проверкам",
    triggerSources: ["violence"],
    triggerTags: ["loud_noise", "firefight", "explosion"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  paranoia: {
    badge: "−20% к проверкам",
    triggerSources: ["violence", "unnatural"],
    triggerTags: ["betrayal", "authority", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  ptsd: {
    badge: "−20% к проверкам",
    triggerSources: ["violence"],
    triggerTags: ["gore", "loud_noise", "firefight", "trauma"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  sleepDisorder: {
    badge: "Отдых: тест ОР",
    triggerSources: ["violence", "unnatural"],
    triggerTags: ["sleep", "rest", "nightmare"],
    changes: [],
  },
  totemicCompulsion: {
    badge: "−10% ко всему (без фетиша)",
    triggerSources: ["violence", "helplessness"],
    triggerTags: ["deprivation", "totem_lost"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -10),
      aeAdd("system.rollTarget.statistics", -10),
      aeAdd("system.rollTarget.sanity", -10),
    ],
  },

  // 2. Helplessness Disorders
  anxietyDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness", "violence", "unnatural"],
    triggerTags: ["stress", "panic"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  conversionDisorder: {
    badge: "−20% ЛОВ/ВЫН/СИЛ",
    triggerSources: ["helplessness"],
    triggerTags: ["stress", "shock"],
    changes: [
      aeAdd("system.statistics.dex.modifier", -4),
      aeAdd("system.statistics.con.modifier", -4),
      aeAdd("system.statistics.str.modifier", -4),
    ],
  },
  dissociativeIdentityDisorder: {
    badge: "−20% дезориентация",
    triggerSources: ["helplessness", "unnatural"],
    triggerTags: ["stress", "trauma"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  enclosureOrOpenSpacePhobia: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["confinement", "open_space"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  obsession: {
    badge: "−20% вне фиксации",
    triggerSources: ["helplessness", "unnatural"],
    triggerTags: ["temptation", "obsession", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  obsessiveCompulsiveDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["stress", "contamination", "deprivation"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },

  // 3. Unnatural Disorders
  amnesia: {
    badge: "−20% ИНТ / знания",
    triggerSources: ["unnatural"],
    triggerTags: ["unnatural", "trauma"],
    changes: [
      aeAdd("system.statistics.int.modifier", -4),
      aeAdd("system.skills.bureaucracy.proficiency", -20),
      aeAdd("system.skills.history.proficiency", -20),
      aeAdd("system.skills.occult.proficiency", -20),
    ],
  },
  depersonalizationDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["unnatural", "helplessness"],
    triggerTags: ["unnatural", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  fugues: {
    badge: "−20% прострация",
    triggerSources: ["unnatural", "helplessness"],
    triggerTags: ["unnatural", "stress"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  megalomania: {
    badge: "−20% ХАР / общение",
    triggerSources: ["unnatural"],
    triggerTags: ["authority", "unnatural"],
    changes: [
      aeAdd("system.statistics.cha.modifier", -4),
      aeAdd("system.skills.humint.proficiency", -20),
      aeAdd("system.skills.persuade.proficiency", -20),
    ],
  },

  // 4. Permanent / Legacy Disorders
  psychopathy: {
    badge: "−20% ХАР / эмпатия",
    triggerSources: ["violence", "helplessness", "unnatural"],
    triggerTags: ["authority", "stress"],
    changes: [
      aeAdd("system.statistics.cha.modifier", -4),
      aeAdd("system.skills.humint.proficiency", -20),
      aeAdd("system.skills.persuade.proficiency", -20),
    ],
  },
  agoraphobia: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["open_space", "confinement"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
  claustrophobia: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["confinement"],
    changes: [
      aeAdd("system.rollTarget.allSkills", -20),
      aeAdd("system.rollTarget.statistics", -20),
    ],
  },
});

const DEFAULT_DISORDER_MECHANIC = /** @type {const} */ ({
  badge: "−20% к проверкам",
  triggerSources: ["violence", "helplessness", "unnatural"],
  triggerTags: ["stress"],
  changes: [
    aeAdd("system.rollTarget.allSkills", -20),
    aeAdd("system.rollTarget.statistics", -20),
  ],
});

/**
 * Look up the canonical mechanical profile for a disorder ID or localized label.
 *
 * @param {string} rawDisorder
 * @returns {{ id: string, badge: string, triggerSources: string[], triggerTags: string[], changes: object[] } | null}
 */
export function getDisorderMechanic(rawDisorder) {
  const trimmed = String(rawDisorder ?? "").trim();
  if (!trimmed) return null;
  const resolvedId = resolveDisorderId(trimmed) || trimmed;
  const spec = DISORDER_MECHANICS[resolvedId] ?? DEFAULT_DISORDER_MECHANIC;
  return {
    id: resolvedId,
    badge: spec.badge,
    triggerSources: [...spec.triggerSources],
    triggerTags: [...spec.triggerTags],
    changes: spec.changes.map((c) => ({ ...c })),
  };
}

/**
 * Build a ready-to-embed `transfer: true` ActiveEffect payload for a disorder `motivation` item.
 *
 * @param {string} rawDisorder
 * @param {object} [options]
 * @param {string} [options.labelOverride]
 * @param {string} [options.img]
 * @returns {object}
 */
export function buildDisorderTransferEffectData(
  rawDisorder,
  {
    labelOverride = "",
    img = "systems/deltagreen/assets/icons/cowled.svg",
  } = {},
) {
  const mech = getDisorderMechanic(rawDisorder) ?? {
    id: String(rawDisorder || "custom"),
    badge: DEFAULT_DISORDER_MECHANIC.badge,
    changes: DEFAULT_DISORDER_MECHANIC.changes.map((c) => ({ ...c })),
  };
  const disorderLabel =
    labelOverride ||
    (typeof game !== "undefined" && game.i18n
      ? getDisorderLabel(mech.id)
      : mech.id);
  const acutePrefix =
    typeof game !== "undefined" && game.i18n?.localize
      ? game.i18n.localize("DG.DisorderTrigger.AcutePrefix")
      : "Обострение";

  return {
    name: `${acutePrefix}: ${disorderLabel}`,
    img,
    type: "base",
    transfer: true,
    disabled: false,
    statuses: mech.id === "sleepDisorder" ? [] : ["dg-acute-episode"],
    system: {
      changes: mech.changes,
    },
    flags: {
      deltagreen: {
        disorderEffect: true,
        disorderId: mech.id,
      },
    },
  };
}
