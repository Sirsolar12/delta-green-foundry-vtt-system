import {
  getDisorderLabel,
  resolveDisorderId,
} from "../profession/disorders.js";

/**
 * Canonical mechanical penalties and situational triggers for all Delta Green Mental Disorders
 * per Agent's Handbook pp. 71–73.
 *
 * Every disorder item in `deltagreen.disorders` (and any crossed-out motivation item on an Agent)
 * uses a `transfer: true` ActiveEffect (`statuses: ["dg-acute-episode"]`) whose suppression state
 * is controlled automatically by `DGActiveEffect.getTransferSuppressionState(item)` via
 * `item.system.acuteEpisode` (and `item.system.disorderCured`).
 */
export const DISORDER_MECHANICS = /** @type {const} */ ({
  // 1. Violence Disorders
  addiction: {
    badge: "−20% к проверкам",
    triggerSources: ["violence", "helplessness", "unnatural"],
    triggerTags: ["deprivation", "temptation", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  depression: {
    badge: "−20% к проверкам",
    triggerSources: ["violence", "helplessness"],
    triggerTags: ["isolation", "failure", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  intermittentExplosiveDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["violence"],
    triggerTags: ["gore", "threat", "authority", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  ligyrophobia: {
    badge: "−20% к проверкам",
    triggerSources: ["violence"],
    triggerTags: ["loud_noise", "firefight", "explosion"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  paranoia: {
    badge: "−20% к проверкам",
    triggerSources: ["violence", "unnatural"],
    triggerTags: ["betrayal", "authority", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  ptsd: {
    badge: "−20% к проверкам",
    triggerSources: ["violence"],
    triggerTags: ["gore", "loud_noise", "firefight", "trauma"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  sleepDisorder: {
    badge: "Сон: тест ОР",
    triggerSources: ["violence", "unnatural"],
    triggerTags: ["sleep", "rest", "nightmare"],
    changes: [],
  },
  totemicCompulsion: {
    badge: "−10% ко всему (без фетиша)",
    triggerSources: ["violence", "helplessness"],
    triggerTags: ["deprivation", "totem_lost"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-10",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-10",
        priority: null,
      },
      {
        key: "system.rollTarget.sanity",
        mode: "add",
        value: "-10",
        priority: null,
      },
    ],
  },

  // 2. Helplessness Disorders
  anxietyDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness", "violence", "unnatural"],
    triggerTags: ["stress", "panic"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  conversionDisorder: {
    badge: "−20% ЛОВ/ВЫН/СИЛ",
    triggerSources: ["helplessness"],
    triggerTags: ["stress", "shock"],
    changes: [
      {
        key: "system.statistics.dex.rollTargetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.statistics.con.rollTargetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.statistics.str.rollTargetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  dissociativeIdentityDisorder: {
    badge: "−20% дезориентация",
    triggerSources: ["helplessness", "unnatural"],
    triggerTags: ["stress", "trauma"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  enclosureOrOpenSpacePhobia: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["confinement", "open_space"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  obsession: {
    badge: "−20% вне фиксации",
    triggerSources: ["helplessness", "unnatural"],
    triggerTags: ["temptation", "obsession", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  obsessiveCompulsiveDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["stress", "contamination", "deprivation"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },

  // 3. Unnatural Disorders
  amnesia: {
    badge: "−20% ИНТ / знания",
    triggerSources: ["unnatural"],
    triggerTags: ["unnatural", "trauma"],
    changes: [
      {
        key: "system.statistics.int.rollTargetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.bureaucracy.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.history.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.occult.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  depersonalizationDisorder: {
    badge: "−20% к проверкам",
    triggerSources: ["unnatural", "helplessness"],
    triggerTags: ["unnatural", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  fugues: {
    badge: "−20% прострация",
    triggerSources: ["unnatural", "helplessness"],
    triggerTags: ["unnatural", "stress"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  megalomania: {
    badge: "−20% ХАР / общение",
    triggerSources: ["unnatural"],
    triggerTags: ["authority", "unnatural"],
    changes: [
      {
        key: "system.statistics.cha.rollTargetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.humint.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.persuade.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },

  // 4. Permanent / Legacy Disorders
  psychopathy: {
    badge: "−20% ХАР / эмпатия",
    triggerSources: ["violence", "helplessness", "unnatural"],
    triggerTags: ["authority", "stress"],
    changes: [
      {
        key: "system.statistics.cha.rollTargetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.humint.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.skills.persuade.targetBonus",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  agoraphobia: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["open_space", "confinement"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
  claustrophobia: {
    badge: "−20% к проверкам",
    triggerSources: ["helplessness"],
    triggerTags: ["confinement"],
    changes: [
      {
        key: "system.rollTarget.allSkills",
        mode: "add",
        value: "-20",
        priority: null,
      },
      {
        key: "system.rollTarget.statistics",
        mode: "add",
        value: "-20",
        priority: null,
      },
    ],
  },
});

const DEFAULT_DISORDER_MECHANIC = /** @type {const} */ ({
  badge: "−20% к проверкам",
  triggerSources: ["violence", "helplessness", "unnatural"],
  triggerTags: ["stress"],
  changes: [
    {
      key: "system.rollTarget.allSkills",
      mode: "add",
      value: "-20",
      priority: null,
    },
    {
      key: "system.rollTarget.statistics",
      mode: "add",
      value: "-20",
      priority: null,
    },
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
    statuses: ["dg-acute-episode"],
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
