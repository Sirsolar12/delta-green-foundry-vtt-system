import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import { DG_TRAIT_CATALOG, formatTraitLabels } from "../combat/actor-traits.js";

export const ENTITY_BUILDER_PRESETS = /** @type {const} */ ({
  unnatural: [
    {
      id: "predator",
      labelKey: "DG.Builder.Presets.predator",
      fallbackLabel: "Хищник извне / Гончая",
      name: "Гончая углов",
      shortDescription:
        "Сверхъестественный преследователь из неевклидовых пространств",
      stats: { str: 18, con: 18, dex: 16, int: 12, pow: 16, cha: 4 },
      hp: 22,
      wp: 16,
      armor: 4,
      sanSuccess: "1",
      sanFailure: "1D8",
      customSkills: [
        { label: "Охота и когти", group: "Бой", proficiency: 75 },
        { label: "Скрытность в углах", group: "Перемещение", proficiency: 80 },
        { label: "Выслеживание жертвы", group: "Восприятие", proficiency: 70 },
      ],
      attacks: [
        {
          name: "Рвущие когти",
          skill: "unarmed_combat",
          customSkillTarget: 75,
          damage: "2D6",
          armorPiercing: 3,
          lethality: 0,
          fireModes: "single",
          onHitCondition: "",
          onHitPenalty: 0,
        },
        {
          name: "Смертельный захват челюстями",
          skill: "custom",
          customSkillTarget: 65,
          damage: "",
          armorPiercing: 5,
          lethality: 15,
          fireModes: "single",
          onHitCondition: "dg-pinned",
          onHitPenalty: -20,
        },
      ],
      traits: {
        bulletResistanceMin1: true,
        gasImmunity: true,
        blindImmunity: true,
        regeneration: 2,
      },
    },
    {
      id: "deep_hybrid",
      labelKey: "DG.Builder.Presets.deep_hybrid",
      fallbackLabel: "Глубоководный / Гибрид",
      name: "Глубоководный охотник",
      shortDescription: "Древняя амфибия с чешуйчатой шкурой и жабрами",
      stats: { str: 15, con: 15, dex: 12, int: 11, pow: 12, cha: 6 },
      hp: 15,
      wp: 12,
      armor: 2,
      sanSuccess: "0",
      sanFailure: "1D6",
      customSkills: [
        { label: "Когти и гарпун", group: "Бой", proficiency: 55 },
        { label: "Плавание", group: "Атлетика", proficiency: 90 },
        { label: "Ночное чутье", group: "Восприятие", proficiency: 60 },
      ],
      attacks: [
        {
          name: "Когтистые лапы",
          skill: "custom",
          customSkillTarget: 55,
          damage: "1D8+2",
          armorPiercing: 0,
          lethality: 0,
          fireModes: "single",
          onHitCondition: "",
          onHitPenalty: 0,
        },
      ],
      traits: {
        gasImmunity: true,
        regeneration: 1,
      },
    },
    {
      id: "amorphous_horror",
      labelKey: "DG.Builder.Presets.amorphous_horror",
      fallbackLabel: "Бесформенный ужас (Шоггот)",
      name: "Протоплазменная масса",
      shortDescription:
        "Колоссальная текучая плоть со множеством временных глаз и пастей",
      stats: { str: 30, con: 30, dex: 10, int: 8, pow: 14, cha: 1 },
      hp: 45,
      wp: 14,
      armor: 0,
      sanSuccess: "1D4",
      sanFailure: "1D20",
      customSkills: [
        { label: "Сокрушающий натиск", group: "Бой", proficiency: 80 },
        { label: "Поглощение", group: "Бой", proficiency: 70 },
        { label: "Чутье вибраций", group: "Восприятие", proficiency: 65 },
      ],
      attacks: [
        {
          name: "Ложноножки сокрушения",
          skill: "custom",
          customSkillTarget: 80,
          damage: "",
          armorPiercing: 6,
          lethality: 25,
          killRadius: "2 м",
          fireModes: "single",
          onHitCondition: "dg-pinned",
          onHitPenalty: -20,
        },
      ],
      traits: {
        lethalityImmunity: true,
        mundaneHalfDamage: true,
        gasImmunity: true,
        poisonImmunity: true,
        stunFearImmunity: true,
        blindImmunity: true,
        regeneration: 4,
      },
    },
    {
      id: "incorporeal",
      labelKey: "DG.Builder.Presets.incorporeal",
      fallbackLabel: "Бестелесная / Космическая сущность",
      name: "Гость из-за грани",
      shortDescription: "Нематериальный разум, неуязвимый для обычного свинца",
      stats: { str: 10, con: 14, dex: 18, int: 18, pow: 22, cha: 10 },
      hp: 18,
      wp: 22,
      armor: 0,
      sanSuccess: "1",
      sanFailure: "1D10",
      customSkills: [
        { label: "Иссушающее касание", group: "Бой", proficiency: 75 },
        { label: "Вневременное зрение", group: "Восприятие", proficiency: 85 },
      ],
      attacks: [
        {
          name: "Нейронный разряд",
          skill: "custom",
          customSkillTarget: 75,
          damage: "1D10",
          armorPiercing: 10,
          lethality: 0,
          fireModes: "single",
          onHitCondition: "dg-stunned",
          onHitPenalty: -20,
        },
      ],
      traits: {
        bulletImmunity: true,
        gasImmunity: true,
        poisonImmunity: true,
        fireImmunity: true,
        lethalityImmunity: true,
        blindImmunity: true,
        regeneration: 0,
      },
    },
    {
      id: "custom_unnatural",
      labelKey: "DG.Builder.Presets.custom_unnatural",
      fallbackLabel: "Чистый шаблон сущности",
      name: "Неизвестный феномен",
      shortDescription: "",
      stats: { str: 14, con: 14, dex: 12, int: 10, pow: 14, cha: 6 },
      hp: 14,
      wp: 14,
      armor: 2,
      sanSuccess: "1",
      sanFailure: "1D6",
      customSkills: [{ label: "Атака", group: "Бой", proficiency: 60 }],
      attacks: [
        {
          name: "Естественная атака",
          skill: "custom",
          customSkillTarget: 60,
          damage: "1D8",
          armorPiercing: 0,
          lethality: 0,
          fireModes: "single",
          onHitCondition: "",
          onHitPenalty: 0,
        },
      ],
      traits: { regeneration: 0 },
    },
  ],
  npc: [
    {
      id: "specops",
      labelKey: "DG.Builder.Presets.specops",
      fallbackLabel: "Боец спецназа / ЧВК",
      name: "Оперативник штурмовой группы",
      profession: "Штурмовик спецподразделения",
      shortDescription: "Подготовленный боец в тактической экипировке",
      stats: { str: 13, con: 14, dex: 13, int: 11, pow: 12, cha: 10 },
      skills: {
        firearms: 65,
        alertness: 60,
        athletics: 55,
        dodge: 50,
        unarmed_combat: 55,
        melee_weapons: 50,
        stealth: 50,
        first_aid: 40,
      },
      loadout: {
        carbineAuto: true,
        pistol: true,
        shotgun: false,
        kevlar: true,
        gasMask: true,
        ifak: true,
      },
      traits: { regeneration: 0 },
    },
    {
      id: "cultist",
      labelKey: "DG.Builder.Presets.cultist",
      fallbackLabel: "Культист / Фанатик",
      name: "Адепт культа",
      profession: "Фанатик",
      shortDescription: "Одержимый служитель запретного знания",
      stats: { str: 11, con: 12, dex: 11, int: 12, pow: 13, cha: 11 },
      skills: {
        firearms: 40,
        melee_weapons: 55,
        occult: 65,
        stealth: 45,
        persuade: 45,
        unnatural: 10,
      },
      loadout: {
        carbineAuto: false,
        pistol: true,
        shotgun: false,
        ritualKnife: true,
        kevlar: false,
        gasMask: false,
        ifak: false,
      },
      traits: { stunFearImmunity: true, regeneration: 0 },
    },
    {
      id: "investigator",
      labelKey: "DG.Builder.Presets.investigator",
      fallbackLabel: "Агент разведки / Детектив",
      name: "Полевой агент",
      profession: "Следователь",
      shortDescription: "Опытный оперативник под прикрытием",
      stats: { str: 11, con: 11, dex: 12, int: 14, pow: 13, cha: 13 },
      skills: {
        firearms: 55,
        alertness: 65,
        search: 65,
        humint: 65,
        persuade: 60,
        criminology: 55,
        stealth: 45,
      },
      loadout: {
        carbineAuto: false,
        pistol: true,
        shotgun: false,
        kevlar: true,
        gasMask: false,
        ifak: false,
      },
      traits: { regeneration: 0 },
    },
    {
      id: "scientist",
      labelKey: "DG.Builder.Presets.scientist",
      fallbackLabel: "Учёный / ХБРЯ-специалист",
      name: "Специалист биозащиты",
      profession: "Эксперт ХБРЯ",
      shortDescription: "Полевой исследователь в герметичном костюме",
      stats: { str: 9, con: 11, dex: 11, int: 16, pow: 13, cha: 11 },
      skills: {
        first_aid: 60,
        medicine: 65,
        forensics: 65,
        pharmacy: 55,
        search: 55,
        computer_science: 50,
      },
      loadout: {
        carbineAuto: false,
        pistol: false,
        shotgun: false,
        kevlar: false,
        gasMask: true,
        ifak: true,
      },
      traits: { poisonImmunity: true, regeneration: 0 },
    },
    {
      id: "civilian",
      labelKey: "DG.Builder.Presets.civilian",
      fallbackLabel: "Гражданский свидетель",
      name: "Местный житель",
      profession: "Гражданский",
      shortDescription: "Случайный очевидец операции",
      stats: { str: 10, con: 10, dex: 10, int: 10, pow: 10, cha: 10 },
      skills: {
        alertness: 35,
        dodge: 30,
        drive: 40,
        search: 35,
      },
      loadout: {},
      traits: { regeneration: 0 },
    },
  ],
  vehicle: [
    {
      id: "suv",
      labelKey: "DG.Builder.Presets.suv",
      fallbackLabel: "Внедорожник / Седан агентов",
      name: "Полноприводный внедорожник",
      shortDescription: "Неприметный служебный автомобиль оперативной ячейки",
      hp: 25,
      armor: 3,
      speed: "Высокая (180 км/ч)",
      expense: "Major",
      vehicleLoadout: {
        ram: true,
        mountedMg: false,
        radio: true,
        medkit: true,
      },
      traits: { regeneration: 0 },
    },
    {
      id: "swat_apc",
      labelKey: "DG.Builder.Presets.swat_apc",
      fallbackLabel: "Броневик SWAT / MRAP",
      name: "Тактический бронеавтомобиль",
      shortDescription: "Герметичный бронекорпус с турелью и ФВУ",
      hp: 45,
      armor: 10,
      speed: "Средняя (110 км/ч)",
      expense: "Extreme",
      vehicleLoadout: { ram: true, mountedMg: true, radio: true, medkit: true },
      traits: { gasImmunity: true, poisonImmunity: true, regeneration: 0 },
    },
    {
      id: "helicopter",
      labelKey: "DG.Builder.Presets.helicopter",
      fallbackLabel: "Лёгкий тактический вертолёт",
      name: "Многоцелевой вертолёт",
      shortDescription: "Воздушная разведка и быстрая эвакуация",
      hp: 30,
      armor: 4,
      speed: "Очень высокая (260 км/ч)",
      expense: "Extreme",
      vehicleLoadout: {
        ram: false,
        mountedMg: true,
        radio: true,
        medkit: true,
      },
      traits: { regeneration: 0 },
    },
    {
      id: "boat",
      labelKey: "DG.Builder.Presets.boat",
      fallbackLabel: "Скоростной катер",
      name: "Моторный катер береговой охраны",
      shortDescription: "Патрульное судно с жёстким корпусом",
      hp: 20,
      armor: 2,
      speed: "Высокая (80 км/ч)",
      expense: "Major",
      vehicleLoadout: {
        ram: true,
        mountedMg: false,
        radio: true,
        medkit: true,
      },
      traits: { regeneration: 0 },
    },
  ],
  item: [
    {
      id: "assault_rifle",
      labelKey: "DG.Builder.Presets.assault_rifle",
      fallbackLabel: "Автоматическое / Стрелковое оружие",
      itemType: "weapon",
      name: "Штурмовой карабин (5,56 мм)",
      description:
        "Надёжное автоматическое оружие с режимами отсечки и непрерывного огня.",
      expense: "Unusual",
      weapon: {
        skill: "firearms",
        range: "100 м",
        damage: "1D12",
        armorPiercing: 3,
        lethality: 10,
        killRadius: "",
        ammo: "30/30",
        fireModes: "auto",
        activeFireMode: "single",
        onHitCondition: "",
        onHitPenalty: 0,
        onHitDuration: 3,
        onHitRespiratory: false,
      },
      traits: {},
    },
    {
      id: "tactical_grenade",
      labelKey: "DG.Builder.Presets.tactical_grenade",
      fallbackLabel: "Спецсредство / Граната с эффектом",
      itemType: "weapon",
      name: "Газовая граната спецсостава",
      description:
        "Создаёт облако раздражающего аэрозоля, накладывающее штраф без СИЗ.",
      expense: "Unusual",
      weapon: {
        skill: "athletics",
        range: "20 м",
        damage: "",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "10 м",
        ammo: "1/1",
        fireModes: "single",
        activeFireMode: "single",
        onHitCondition: "dg-blinded",
        onHitPenalty: -20,
        onHitDuration: 5,
        onHitRespiratory: true,
      },
      traits: {},
    },
    {
      id: "hazmat_armor",
      labelKey: "DG.Builder.Presets.hazmat_armor",
      fallbackLabel: "Броня / Костюм с иммунитетами",
      itemType: "armor",
      name: "Бронированный костюм ХБРЯ",
      description:
        "Герметичный защитный комплект с кевларовыми вставками и замкнутым дыханием.",
      expense: "Major",
      armorProtection: 4,
      gear: {
        usesMax: 0,
        skillBonusSkill: "",
        skillBonusMod: 0,
        consumeUseOnRoll: false,
        respiratoryProtection: true,
        protectionBonus: 0,
      },
      traits: {
        gasImmunity: true,
        poisonImmunity: true,
        fireImmunity: true,
      },
    },
    {
      id: "tactical_gear",
      labelKey: "DG.Builder.Presets.tactical_gear",
      fallbackLabel: "Тактическое снаряжение / Аптечка / СИЗ",
      itemType: "gear",
      name: "Полевой реанимационный комплект",
      description:
        "Даёт +20% к Первой помощи и тратит 1 заряд при использовании.",
      expense: "Standard",
      armorProtection: 0,
      gear: {
        usesMax: 3,
        skillBonusSkill: "first_aid",
        skillBonusMod: 20,
        consumeUseOnRoll: true,
        respiratoryProtection: false,
        protectionBonus: 0,
      },
      traits: {},
    },
    {
      id: "hyper_artifact",
      labelKey: "DG.Builder.Presets.hyper_artifact",
      fallbackLabel: "Артефакт / Оружие против сущностей",
      itemType: "weapon",
      name: "Клинок из тёмного сплава",
      description:
        "Аномальное лезвие, прошивающее неестественную плоть и обходящее броню.",
      expense: "Extreme",
      weapon: {
        skill: "melee_weapons",
        range: "Ближний бой",
        damage: "1D10+2",
        armorPiercing: 6,
        lethality: 0,
        killRadius: "",
        ammo: "",
        fireModes: "single",
        activeFireMode: "single",
        onHitCondition: "dg-burning",
        onHitPenalty: -20,
        onHitDuration: 3,
        onHitRespiratory: false,
      },
      traits: {},
    },
    {
      id: "occult_tome",
      labelKey: "DG.Builder.Presets.occult_tome",
      fallbackLabel: "Фолиант / Гримуар гипергеометрии",
      itemType: "tome",
      name: "Рукопись «О пересечении сфер»",
      description:
        "Переплетённый в телячью кожу трактат с неевклидовыми чертежами.",
      expense: "Major",
      tome: {
        language: "Латынь / Древнегреческий",
        studyTime: "4 недели",
        unnaturalSkillIncrease: 8,
        occultSkillIncrease: 5,
        sanSuccess: "1D4",
        sanFailure: "1D8",
        handlerNotes:
          "Содержит ритуал пространственного прокола и формулу расщепления.",
      },
      traits: {},
    },
    {
      id: "hyper_ritual",
      labelKey: "DG.Builder.Presets.hyper_ritual",
      fallbackLabel: "Ритуал гипергеометрии",
      itemType: "ritual",
      name: "Ритуал пространственного прокола",
      description:
        "Искривляет локальную топологию, открывая проход через смежный угол.",
      expense: "NA",
      ritual: {
        complexity: "Complex",
        activationTime: "1 час",
        activationCosts: "6 ПВ, 2 ОЗ",
        studyTime: "1 неделя",
        unnaturalSkillIncrease: 2,
        sanSuccess: "1",
        sanFailure: "1D8",
      },
      traits: {},
    },
  ],
});

/**
 * Create a clean initial wizard state for a chosen category (`unnatural`, `npc`, `vehicle`, `item`).
 *
 * @param {"unnatural"|"npc"|"vehicle"|"item"} [category="unnatural"]
 * @param {string} [presetId]
 * @returns {object}
 */
export function createInitialWizardState(
  category = "unnatural",
  presetId = undefined,
) {
  const validCategory = ENTITY_BUILDER_PRESETS[category]
    ? category
    : "unnatural";
  const presets = ENTITY_BUILDER_PRESETS[validCategory];
  const chosen = presets.find((p) => p.id === presetId) ?? presets[0];

  const base = {
    step: 1,
    category: validCategory,
    presetId: chosen.id,
    name: chosen.name || "Новый объект",
    profession: chosen.profession || "",
    shortDescription: chosen.shortDescription || "",
    description: chosen.description || "",
    expense: chosen.expense || "Standard",
    stats: {
      str: chosen.stats?.str ?? 12,
      con: chosen.stats?.con ?? 12,
      dex: chosen.stats?.dex ?? 12,
      int: chosen.stats?.int ?? 12,
      pow: chosen.stats?.pow ?? 12,
      cha: chosen.stats?.cha ?? 10,
    },
    hp: chosen.hp ?? 14,
    wp: chosen.wp ?? 12,
    armor: chosen.armor ?? 0,
    speed: chosen.speed ?? "Высокая",
    sanSuccess: chosen.sanSuccess ?? "1",
    sanFailure: chosen.sanFailure ?? "1D6",
    customSkills: (chosen.customSkills ?? []).map((s) => ({ ...s })),
    attacks: (chosen.attacks ?? []).map((a) => ({ ...a })),
    npcSkills: {
      firearms: 50,
      alertness: 50,
      athletics: 40,
      dodge: 40,
      unarmed_combat: 45,
      melee_weapons: 40,
      stealth: 40,
      search: 45,
      humint: 40,
      persuade: 40,
      first_aid: 30,
      occult: 10,
      unnatural: 0,
      ...(chosen.skills ?? {}),
    },
    loadout: {
      carbineAuto: false,
      pistol: false,
      shotgun: false,
      ritualKnife: false,
      kevlar: false,
      gasMask: false,
      ifak: false,
      ...(chosen.loadout ?? {}),
    },
    vehicleLoadout: {
      ram: true,
      mountedMg: false,
      radio: true,
      medkit: false,
      ...(chosen.vehicleLoadout ?? {}),
    },
    itemType: chosen.itemType || "weapon",
    armorProtection: chosen.armorProtection ?? 3,
    weapon: {
      skill: "firearms",
      range: "50 м",
      damage: "1D10",
      armorPiercing: 0,
      lethality: 0,
      killRadius: "",
      ammo: "15/15",
      fireModes: "single",
      activeFireMode: "single",
      onHitCondition: "",
      onHitPenalty: 0,
      onHitDuration: 3,
      onHitRespiratory: false,
      ...(chosen.weapon ?? {}),
    },
    gear: {
      usesMax: 0,
      skillBonusSkill: "",
      skillBonusMod: 20,
      consumeUseOnRoll: false,
      respiratoryProtection: false,
      protectionBonus: 0,
      ...(chosen.gear ?? {}),
    },
    tome: {
      language: "Английский / Латынь",
      studyTime: "2 недели",
      unnaturalSkillIncrease: 5,
      occultSkillIncrease: 5,
      sanSuccess: "1D4",
      sanFailure: "1D8",
      handlerNotes: "",
      revealed: false,
      ...(chosen.tome ?? {}),
    },
    ritual: {
      complexity: "Simple",
      activationTime: "10 минут",
      activationCosts: "4 ПВ",
      studyTime: "3 дня",
      unnaturalSkillIncrease: 1,
      sanSuccess: "1",
      sanFailure: "1D6",
      revealed: false,
      ...(chosen.ritual ?? {}),
    },
    traits: {
      hugeTarget: validCategory === "vehicle",
      gasImmunity: false,
      poisonImmunity: false,
      fireImmunity: false,
      bulletImmunity: false,
      bulletResistanceMin1: false,
      mundaneHalfDamage: false,
      lethalityImmunity: false,
      stunFearImmunity: false,
      blindImmunity: false,
      regeneration: 0,
      ...(chosen.traits ?? {}),
    },
  };

  return base;
}

/**
 * Build a non-transfer target ActiveEffect for a weapon attack with on-hit status/penalty.
 *
 * @param {object} spec
 * @param {string} weaponName
 * @returns {object|null}
 */
function buildOnHitWeaponEffect(spec, weaponName) {
  const cond = String(spec?.onHitCondition || "").trim();
  const penalty = Number(spec?.onHitPenalty) || 0;
  const isResp = Boolean(spec?.onHitRespiratory);
  if (!cond && !penalty && !isResp) return null;

  const changes = penalty
    ? [
        {
          key: "system.rollTarget.allSkills",
          type: "add",
          value: String(penalty),
          phase: "final",
        },
        {
          key: "system.rollTarget.statistics",
          type: "add",
          value: String(penalty),
          phase: "final",
        },
      ]
    : [];

  return {
    name: `${weaponName}: эффект попадания`,
    img: "systems/deltagreen/assets/icons/electroshock.svg",
    type: "base",
    transfer: false,
    disabled: false,
    duration: {
      value: Math.max(1, Number(spec?.onHitDuration) || 3),
      units: "rounds",
    },
    statuses: cond ? [cond] : [],
    system: { changes },
    flags: {
      [DG.ID]: {
        respiratoryHazard: isResp,
      },
    },
  };
}

/**
 * Convert a wizard state into a ready-to-create Foundry document payload
 * (`{ documentType: "Actor"|"Item", data: object }`).
 *
 * @param {object} state
 * @returns {{ documentType: "Actor"|"Item", data: object }}
 */
export function buildEntityPayloadFromWizardState(state) {
  const cleanTraits = {};
  for (const def of DG_TRAIT_CATALOG) {
    if (state.traits?.[def.key]) {
      cleanTraits[def.key] = true;
    }
  }
  const regen = Math.max(
    0,
    Math.trunc(Number(state.traits?.regeneration) || 0),
  );
  if (regen > 0 && state.category !== "item") {
    cleanTraits.regeneration = regen;
  }

  const traitSummaryLabels = formatTraitLabels(cleanTraits);
  const traitHtmlBlock = traitSummaryLabels.length
    ? `<p><strong>Особые свойства и иммунитеты:</strong> ${traitSummaryLabels.join(
        "; ",
      )}.</p>`
    : "";

  if (state.category === "item") {
    const itemType = ["weapon", "armor", "gear", "tome", "ritual"].includes(
      state.itemType,
    )
      ? state.itemType
      : "gear";

    if (itemType === "tome") {
      const t = state.tome ?? {};
      return {
        documentType: "Item",
        data: {
          name: String(state.name || "Оккультный фолиант").trim(),
          type: "tome",
          img: "systems/deltagreen/assets/icons/book-cover.svg",
          system: {
            description: `<p>${state.description || ""}</p>`,
            expense: state.expense || "Unusual",
            language: String(t.language || "").trim(),
            studyTime: String(t.studyTime || "").trim(),
            unnaturalSkillIncrease: Math.max(
              0,
              Math.trunc(Number(t.unnaturalSkillIncrease) || 0),
            ),
            occultSkillIncrease: Math.max(
              0,
              Math.trunc(Number(t.occultSkillIncrease) || 0),
            ),
            handlerNotes: t.handlerNotes ? `<p>${t.handlerNotes}</p>` : "",
            revealed: Boolean(t.revealed),
            sanity: {
              successLoss: String(t.sanSuccess || "1D4").trim() || "0",
              failedLoss: String(t.sanFailure || "1D8").trim() || "1D6",
            },
          },
        },
      };
    }

    if (itemType === "ritual") {
      const r = state.ritual ?? {};
      const sLoss = String(r.sanSuccess || "1").trim() || "0";
      const fLoss = String(r.sanFailure || "1D6").trim() || "1D6";
      return {
        documentType: "Item",
        data: {
          name: String(state.name || "Ритуал гипергеометрии").trim(),
          type: "ritual",
          img: "systems/deltagreen/assets/icons/magic-palm.svg",
          system: {
            description: `<p>${state.description || ""}</p>`,
            complexity: ["Simple", "Complex", "Elaborate"].includes(
              r.complexity,
            )
              ? r.complexity
              : "Simple",
            activationTime: String(r.activationTime || "").trim(),
            activationCosts: String(r.activationCosts || "4 ПВ").trim(),
            studyTime: String(r.studyTime || "").trim(),
            unnaturalSkillIncrease: Math.max(
              0,
              Math.trunc(Number(r.unnaturalSkillIncrease) || 0),
            ),
            revealed: Boolean(r.revealed),
            sanity: {
              successLoss: sLoss,
              failedLoss: fLoss,
            },
            learnedSanity: {
              successLoss: sLoss,
              failedLoss: fLoss,
            },
          },
        },
      };
    }

    if (itemType === "weapon") {
      const w = state.weapon ?? {};
      const onHitEff = buildOnHitWeaponEffect(w, state.name || "Оружие");
      return {
        documentType: "Item",
        data: {
          name: String(state.name || "Новое оружие").trim(),
          type: "weapon",
          img:
            w.fireModes && w.fireModes !== "single"
              ? "systems/deltagreen/assets/icons/ak47.svg"
              : w.killRadius
              ? "systems/deltagreen/assets/icons/grenade.svg"
              : "systems/deltagreen/assets/icons/pistol.svg",
          system: {
            description: `<p>${state.description || ""}</p>`,
            expense: state.expense || "Standard",
            equipped: true,
            skill: w.skill || "firearms",
            customSkillTarget: Number(w.customSkillTarget) || 50,
            skillModifier: 0,
            range: w.range || "50 м",
            damage: String(w.damage ?? "").trim(),
            armorPiercing: Number(w.armorPiercing) || 0,
            lethality: Number(w.lethality) || 0,
            killRadius: String(w.killRadius ?? "").trim(),
            ammo: String(w.ammo ?? "").trim(),
            fireModes: w.fireModes || "single",
            activeFireMode: w.activeFireMode || "single",
          },
          effects: onHitEff ? [onHitEff] : [],
        },
      };
    }

    if (itemType === "armor") {
      return {
        documentType: "Item",
        data: {
          name: String(state.name || "Бронезащита").trim(),
          type: "armor",
          img: cleanTraits.gasImmunity
            ? "systems/deltagreen/assets/icons/hazmat-suit.svg"
            : "systems/deltagreen/assets/icons/kevlar-vest.svg",
          system: {
            description: `<p>${state.description || ""}</p>${traitHtmlBlock}`,
            protection: Math.max(0, Number(state.armorProtection) || 0),
            expense: state.expense || "Standard",
            equipped: true,
          },
          flags: {
            [DG.ID]: {
              grantedTraits: cleanTraits,
            },
          },
        },
      };
    }

    // `gear`
    const g = state.gear ?? {};
    const usesMax = Math.max(0, Math.trunc(Number(g.usesMax) || 0));
    const bonusArmorEffects =
      Number(g.protectionBonus) > 0
        ? [
            {
              name: `${state.name || "Снаряжение"}: бонус брони`,
              img: "systems/deltagreen/assets/icons/kevlar.svg",
              type: "base",
              transfer: true,
              disabled: false,
              system: {
                changes: [
                  {
                    key: "system.health.protectionBonus",
                    type: "add",
                    value: String(Math.trunc(Number(g.protectionBonus))),
                    phase: "final",
                  },
                ],
              },
            },
          ]
        : [];

    return {
      documentType: "Item",
      data: {
        name: String(state.name || "Спецснаряжение").trim(),
        type: "gear",
        img:
          g.respiratoryProtection || cleanTraits.gasImmunity
            ? "systems/deltagreen/assets/icons/gas-mask.svg"
            : g.skillBonusSkill === "first_aid" ||
              g.skillBonusSkill === "medicine"
            ? "systems/deltagreen/assets/icons/first-aid-kit.svg"
            : "systems/deltagreen/assets/icons/swap-bag-black-bg.svg",
        system: {
          description: `<p>${state.description || ""}</p>${traitHtmlBlock}`,
          expense: state.expense || "Standard",
          equipped: true,
          uses: {
            value: usesMax,
            max: usesMax,
          },
          skillBonus: {
            skill: String(g.skillBonusSkill || "").trim(),
            modifier: g.skillBonusSkill ? Number(g.skillBonusMod) || 0 : 0,
            consumeUse: Boolean(g.consumeUseOnRoll),
          },
          respiratoryProtection: Boolean(
            g.respiratoryProtection || cleanTraits.gasImmunity,
          ),
        },
        effects: bonusArmorEffects,
        flags: {
          [DG.ID]: {
            grantedTraits: cleanTraits,
          },
        },
      },
    };
  }

  if (state.category === "vehicle") {
    const items = [];
    const armorVal = Math.max(0, Math.trunc(Number(state.armor) || 0));
    if (armorVal > 0) {
      items.push({
        name: "Корпусная броня",
        type: "armor",
        img: "systems/deltagreen/assets/icons/kevlar.svg",
        system: {
          protection: armorVal,
          equipped: true,
          expense: "NA",
        },
      });
    }
    if (state.vehicleLoadout?.ram) {
      items.push({
        name: "Таран корпусом",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/actor-vehicle.svg",
        system: {
          skill: "drive",
          range: "Вплотную",
          damage: "",
          armorPiercing: 3,
          lethality: armorVal >= 6 ? 25 : 15,
          killRadius: "",
          equipped: true,
        },
      });
    }
    if (state.vehicleLoadout?.mountedMg) {
      items.push({
        name: "Курсовой пулемёт (7,62 мм)",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/machine-gun.svg",
        system: {
          skill: "heavy_weapons",
          range: "300 м",
          damage: "1D12+2",
          armorPiercing: 3,
          lethality: 10,
          killRadius: "2 м",
          ammo: "100/100",
          fireModes: "heavy_auto",
          activeFireMode: "burst10",
          equipped: true,
        },
      });
    }
    if (state.vehicleLoadout?.radio) {
      items.push({
        name: "Бортовая зашифрованная радиостанция",
        type: "gear",
        img: "systems/deltagreen/assets/icons/walkie-talkie.svg",
        system: { equipped: true, expense: "Standard" },
      });
    }
    if (state.vehicleLoadout?.medkit) {
      items.push({
        name: "Бортовая травмоукладка",
        type: "gear",
        img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
        system: {
          equipped: true,
          expense: "Standard",
          uses: { value: 3, max: 3 },
          skillBonus: { skill: "first_aid", modifier: 20, consumeUse: true },
        },
      });
    }

    const hpVal = Math.max(1, Math.trunc(Number(state.hp) || 25));
    return {
      documentType: "Actor",
      data: {
        name: String(state.name || "Транспорт").trim(),
        type: "vehicle",
        img: "systems/deltagreen/assets/icons/actor-vehicle.svg",
        system: {
          shortDescription: state.shortDescription || "",
          description: `<p>${
            state.shortDescription || ""
          }</p>${traitHtmlBlock}`,
          health: { value: hpVal, max: hpVal, min: 0 },
          speed: state.speed || "Высокая",
          expense: state.expense || "Major",
        },
        items,
        flags: {
          [DG.ID]: {
            traits: cleanTraits,
          },
        },
      },
    };
  }

  // Shared statistics block for `npc` and `unnatural`
  const statistics = {};
  for (const k of ["str", "con", "dex", "int", "pow", "cha"]) {
    statistics[k] = {
      value: Math.max(1, Math.trunc(Number(state.stats?.[k]) || 10)),
      distinguishing_feature: "",
    };
  }

  if (state.category === "npc") {
    const skills = {};
    for (const [skKey, val] of Object.entries(state.npcSkills ?? {})) {
      const prof = Math.max(0, Math.min(99, Math.trunc(Number(val) || 0)));
      if (prof > 0) {
        skills[skKey] = { proficiency: prof };
      }
    }

    const items = [];
    if (state.loadout?.carbineAuto) {
      items.push({
        name: "Штурмовой карабин (5,56 мм)",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/ak47.svg",
        system: {
          skill: "firearms",
          range: "100 м",
          damage: "1D12",
          armorPiercing: 3,
          lethality: 10,
          ammo: "30/30",
          fireModes: "auto",
          activeFireMode: "single",
          equipped: true,
        },
      });
    }
    if (state.loadout?.pistol) {
      items.push({
        name: "Служебный пистолет (9 мм)",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/glock.svg",
        system: {
          skill: "firearms",
          range: "15 м",
          damage: "1D10",
          armorPiercing: 0,
          lethality: 0,
          ammo: "15/15",
          fireModes: "single",
          activeFireMode: "single",
          equipped: true,
        },
      });
    }
    if (state.loadout?.shotgun) {
      items.push({
        name: "Дробовик 12 калибра",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/shotgun.svg",
        system: {
          skill: "firearms",
          range: "50 м",
          damage: "2D8",
          armorPiercing: 0,
          lethality: 0,
          ammo: "6/6",
          fireModes: "single",
          equipped: true,
        },
      });
    }
    if (state.loadout?.ritualKnife) {
      items.push({
        name: "Жертвенный клинок",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/bowie-knife.svg",
        system: {
          skill: "melee_weapons",
          range: "Ближний бой",
          damage: "1D6+1",
          armorPiercing: 3,
          lethality: 0,
          equipped: true,
        },
      });
    }
    const manualArmor = Math.max(0, Math.trunc(Number(state.armor) || 0));
    const armorTotal = state.loadout?.kevlar
      ? Math.max(manualArmor, 4)
      : manualArmor;
    if (armorTotal > 0) {
      items.push({
        name: state.loadout?.kevlar
          ? "Тактический бронежилет"
          : "Защитная экипировка",
        type: "armor",
        img: "systems/deltagreen/assets/icons/tactical-body-armor.svg",
        system: {
          protection: armorTotal,
          equipped: true,
        },
      });
    }
    if (state.loadout?.gasMask) {
      items.push({
        name: "Противогаз (СИЗ)",
        type: "gear",
        img: "systems/deltagreen/assets/icons/gas-mask.svg",
        system: {
          equipped: true,
          respiratoryProtection: true,
        },
      });
    }
    if (state.loadout?.ifak) {
      items.push({
        name: "Индивидуальная аптечка IFAK",
        type: "gear",
        img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
        system: {
          equipped: true,
          uses: { value: 2, max: 2 },
          skillBonus: { skill: "first_aid", modifier: 20, consumeUse: true },
        },
      });
    }

    const calcHp = Math.ceil((statistics.str.value + statistics.con.value) / 2);
    const calcWp = statistics.pow.value;
    const calcSan = Math.min(
      99 - (skills.unnatural?.proficiency ?? 0),
      statistics.pow.value * 5,
    );

    return {
      documentType: "Actor",
      data: {
        name: String(state.name || "Персонаж Куратора").trim(),
        type: "npc",
        img: "systems/deltagreen/assets/icons/actor-npc.svg",
        system: {
          shortDescription: state.shortDescription || "",
          biography: { profession: state.profession || "" },
          notes: `<p>${state.shortDescription || ""}</p>${traitHtmlBlock}`,
          statistics,
          health: { value: calcHp, max: calcHp },
          wp: { value: calcWp, max: calcWp },
          sanity: {
            value: calcSan,
            max: 99 - (skills.unnatural?.proficiency ?? 0),
            currentBreakingPoint: Math.max(0, calcSan - statistics.pow.value),
          },
          skills,
          showUntrainedSkills: false,
        },
        items,
        flags: {
          [DG.ID]: {
            traits: cleanTraits,
          },
        },
      },
    };
  }

  // `unnatural`
  const typedSkills = {};
  (state.customSkills ?? []).forEach((sk, idx) => {
    const label = String(sk?.label ?? "").trim();
    const prof = Math.max(
      0,
      Math.min(99, Math.trunc(Number(sk?.proficiency) || 0)),
    );
    if (label && prof > 0) {
      typedSkills[`custom_${idx + 1}`] = {
        label,
        group: String(sk?.group || "Способность").trim(),
        proficiency: prof,
        failure: false,
      };
    }
  });

  const items = [];
  const naturalArmor = Math.max(0, Math.trunc(Number(state.armor) || 0));
  if (naturalArmor > 0) {
    items.push({
      name: "Естественная броня / Панцирь",
      type: "armor",
      img: "systems/deltagreen/assets/icons/magic-shield.svg",
      system: {
        protection: naturalArmor,
        equipped: true,
        expense: "NA",
      },
    });
  }

  for (const atk of state.attacks ?? []) {
    const atkName = String(atk?.name ?? "").trim();
    if (atkName) {
      const eff = buildOnHitWeaponEffect(atk, atkName);
      items.push({
        name: atkName,
        type: "weapon",
        img: atk.lethality
          ? "systems/deltagreen/assets/icons/fangs.svg"
          : "systems/deltagreen/assets/icons/claw-slashes.svg",
        system: {
          skill: atk.skill || "custom",
          customSkillTarget: Math.max(
            1,
            Math.min(100, Number(atk.customSkillTarget) || 60),
          ),
          range: atk.range || "Ближний бой",
          damage: String(atk.damage ?? "").trim(),
          armorPiercing: Number(atk.armorPiercing) || 0,
          lethality: Number(atk.lethality) || 0,
          killRadius: String(atk.killRadius ?? "").trim(),
          fireModes: atk.fireModes || "single",
          activeFireMode: "single",
          equipped: true,
        },
        effects: eff ? [eff] : [],
      });
    }
  }

  const hpVal = Math.max(1, Math.trunc(Number(state.hp) || 15));
  const wpVal = Math.max(
    1,
    Math.trunc(Number(state.wp) || statistics.pow.value),
  );

  return {
    documentType: "Actor",
    data: {
      name: String(state.name || "Сверхъестественная сущность").trim(),
      type: "unnatural",
      img: "systems/deltagreen/assets/icons/actor-unnatural.svg",
      system: {
        shortDescription: state.shortDescription || "",
        notes: `<p>${state.shortDescription || ""}</p>${traitHtmlBlock}`,
        statistics,
        health: {
          value: hpVal,
          max: hpVal,
          maxNeedsUpdate: false,
        },
        wp: {
          value: wpVal,
          max: wpVal,
          maxNeedsUpdate: false,
        },
        sanity: {
          successLoss: String(state.sanSuccess ?? "1").trim() || "0",
          failedLoss: String(state.sanFailure ?? "1D6").trim() || "1D6",
          notes: `${state.sanSuccess || "1"}/${state.sanFailure || "1D6"}`,
        },
        typedSkills,
        showUntrainedSkills: false,
      },
      items,
      flags: {
        [DG.ID]: {
          traits: cleanTraits,
        },
      },
    },
  };
}

/**
 * Create the configured Actor or Item document in the Foundry world and optionally open its sheet.
 *
 * @param {object} state
 * @param {object} [options]
 * @param {boolean} [options.renderSheet=true]
 * @returns {Promise<Actor|Item|null>}
 */
export async function createEntityFromWizardState(
  state,
  { renderSheet = true } = {},
) {
  const { documentType, data } = buildEntityPayloadFromWizardState(state);
  const DocCls =
    foundry?.utils?.getDocumentClass?.(documentType) ??
    globalThis[documentType];
  if (!DocCls?.create) return null;

  const created = await DocCls.create(data);
  if (created && renderSheet) {
    created.sheet?.render(true);
  }
  return created;
}

/**
 * Open a quick 2-click Traits & Immunities configurator dialog for any existing Actor
 * (`unnatural`, `npc`, `vehicle`, or `agent`).
 *
 * @param {Actor} actor
 * @returns {Promise<boolean>}
 */
export async function openActorTraitsDialog(actor) {
  if (!actor) return false;
  const { showDgDialog } = await import("./dg-dialog.js");
  const current =
    actor.getFlag?.(DG.ID, "traits") ?? actor.flags?.[DG.ID]?.traits ?? {};

  const rows = DG_TRAIT_CATALOG.map((t) => {
    const checked = current[t.key] ? "checked" : "";
    const label = game.i18n.localize(t.labelKey);
    const hint = game.i18n.localize(t.hintKey);
    return `<label class="dg-builder-trait-row" style="display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;">
      <input type="checkbox" name="trait_${t.key}" ${checked} />
      <span><strong>${foundry.utils.escapeHTML(
        label,
      )}</strong><br><small style="opacity:0.8;">${foundry.utils.escapeHTML(
        hint,
      )}</small></span>
    </label>`;
  }).join("");

  const regenVal = Math.max(0, Math.trunc(Number(current.regeneration) || 0));
  const content = `<div class="dg-traits-dialog">
    <p style="margin-top:0;">${game.i18n.localize(
      "DG.Builder.Step4Subtitle",
    )}</p>
    ${rows}
    <div class="form-group" style="margin-top:8px;">
      <label><strong>${game.i18n.localize(
        "DG.Traits.Regeneration.Label",
      )}</strong></label>
      <input type="number" name="regeneration" value="${regenVal}" min="0" max="50" step="1" />
    </div>
  </div>`;

  const result = await showDgDialog({
    title: `${game.i18n.localize("DG.Builder.TraitsDialogTitle")}: ${
      actor.name
    }`,
    content,
    buttons: [
      {
        action: "save",
        label: game.i18n.localize("DG.Generic.Save"),
        default: true,
        callback: (_ev, button) => {
          const { form } = button;
          const next = {};
          for (const t of DG_TRAIT_CATALOG) {
            next[t.key] = Boolean(form.elements[`trait_${t.key}`]?.checked);
          }
          next.regeneration = Math.max(
            0,
            Math.trunc(Number(form.elements.regeneration?.value) || 0),
          );
          return next;
        },
      },
      {
        action: "cancel",
        label: game.i18n.localize("DG.Generic.Cancel"),
      },
    ],
  });

  if (!result || typeof result !== "object") return false;
  await actor.update({ [`flags.${DG.ID}.traits`]: result });
  ui?.notifications?.info(
    game.i18n.format("DG.Builder.TraitsSavedNotification", {
      name: actor.name,
    }),
  );
  return true;
}

/**
 * Launch the interactive 4-step Delta Green Entity & Item Constructor ApplicationV2 window.
 *
 * @param {"unnatural"|"npc"|"vehicle"|"item"} [initialCategory="unnatural"]
 * @returns {Promise<ApplicationV2|null>}
 */
export async function openEntityBuilder(initialCategory = "unnatural") {
  if (!game?.user?.isGM) {
    ui?.notifications?.warn(game.i18n.localize("DG.Builder.GMOnlyWarning"));
    return null;
  }
  if (typeof foundry === "undefined" || !foundry.applications?.api) {
    return null;
  }

  const { applyDialogTheme } = await import("./dg-dialog.js");
  const { ApplicationV2, HandlebarsApplicationMixin } =
    foundry.applications.api;

  class DGEntityBuilderApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(category) {
      super();
      this.wizardState = createInitialWizardState(category);
    }

    static DEFAULT_OPTIONS = {
      id: "dg-entity-builder-app",
      tag: "form",
      classes: [DG.ID, "dg-entity-builder-app", "dg-dialog-app"],
      window: {
        title: "DG.Builder.WindowTitle",
        resizable: true,
        contentClasses: ["standard-form"],
      },
      position: { width: 680, height: 640 },
      actions: {
        selectCategory: DGEntityBuilderApp._onSelectCategory,
        selectPreset: DGEntityBuilderApp._onSelectPreset,
        goToStep: DGEntityBuilderApp._onGoToStep,
        prevStep: DGEntityBuilderApp._onPrevStep,
        nextStep: DGEntityBuilderApp._onNextStep,
        addAttack: DGEntityBuilderApp._onAddAttack,
        removeAttack: DGEntityBuilderApp._onRemoveAttack,
        addCustomSkill: DGEntityBuilderApp._onAddCustomSkill,
        removeCustomSkill: DGEntityBuilderApp._onRemoveCustomSkill,
        finishBuild: DGEntityBuilderApp._onFinishBuild,
      },
      form: {
        submitOnChange: false,
        closeOnSubmit: false,
      },
    };

    static PARTS = {
      builder: {
        template: `${BASE_TEMPLATE_PATH}/dialog/entity-builder.hbs`,
        scrollable: [".dg-builder__body"],
      },
    };

    async _onRender(context, options) {
      await super._onRender(context, options);
      applyDialogTheme(this);
      const itemTypeSel = this.element?.querySelector("[name='itemType']");
      if (itemTypeSel && !itemTypeSel.dataset.dgBound) {
        itemTypeSel.dataset.dgBound = "true";
        itemTypeSel.addEventListener("change", () => {
          this._captureDomInputs();
          this.render();
        });
      }
    }

    _captureDomInputs() {
      const form = this.element;
      if (!form) return;
      const st = this.wizardState;

      const val = (name) => form.querySelector(`[name='${name}']`)?.value;
      const chk = (name) =>
        Boolean(form.querySelector(`[name='${name}']`)?.checked);
      const has = (name) => Boolean(form.querySelector(`[name='${name}']`));

      if (has("name")) st.name = val("name") ?? st.name;
      if (has("profession")) st.profession = val("profession") ?? st.profession;
      if (has("shortDescription")) {
        st.shortDescription = val("shortDescription") ?? st.shortDescription;
      }
      if (has("description"))
        st.description = val("description") ?? st.description;
      if (has("expense")) st.expense = val("expense") ?? st.expense;
      if (has("hp")) st.hp = Number(val("hp")) || st.hp;
      if (has("wp")) st.wp = Number(val("wp")) || st.wp;
      if (has("armor")) st.armor = Math.max(0, Number(val("armor")) || 0);
      if (has("speed")) st.speed = val("speed") ?? st.speed;
      if (has("sanSuccess")) st.sanSuccess = val("sanSuccess") ?? st.sanSuccess;
      if (has("sanFailure")) st.sanFailure = val("sanFailure") ?? st.sanFailure;

      for (const statKey of ["str", "con", "dex", "int", "pow", "cha"]) {
        if (has(`stat_${statKey}`)) {
          st.stats[statKey] = Math.max(
            1,
            Number(val(`stat_${statKey}`)) || st.stats[statKey],
          );
        }
      }

      if (has("itemType")) st.itemType = val("itemType") || st.itemType;
      if (has("armorProtection")) {
        st.armorProtection = Math.max(0, Number(val("armorProtection")) || 0);
      }

      for (const wField of [
        "skill",
        "range",
        "damage",
        "armorPiercing",
        "lethality",
        "killRadius",
        "ammo",
        "fireModes",
        "activeFireMode",
        "onHitCondition",
        "onHitPenalty",
        "onHitDuration",
      ]) {
        const domName = `weapon_${wField}`;
        if (has(domName)) {
          st.weapon[wField] = val(domName);
        }
      }
      if (has("weapon_onHitRespiratory")) {
        st.weapon.onHitRespiratory = chk("weapon_onHitRespiratory");
      }

      if (has("gear_usesMax"))
        st.gear.usesMax = Number(val("gear_usesMax")) || 0;
      if (has("gear_skillBonusSkill")) {
        st.gear.skillBonusSkill = val("gear_skillBonusSkill") || "";
      }
      if (has("gear_skillBonusMod")) {
        st.gear.skillBonusMod = Number(val("gear_skillBonusMod")) || 0;
      }
      if (has("gear_consumeUseOnRoll")) {
        st.gear.consumeUseOnRoll = chk("gear_consumeUseOnRoll");
      }
      if (has("gear_respiratoryProtection")) {
        st.gear.respiratoryProtection = chk("gear_respiratoryProtection");
      }
      if (has("gear_protectionBonus")) {
        st.gear.protectionBonus = Number(val("gear_protectionBonus")) || 0;
      }

      for (const tField of [
        "language",
        "studyTime",
        "unnaturalSkillIncrease",
        "occultSkillIncrease",
        "sanSuccess",
        "sanFailure",
        "handlerNotes",
      ]) {
        const domName = `tome_${tField}`;
        if (has(domName)) {
          st.tome[tField] = val(domName);
        }
      }
      if (has("tome_revealed")) st.tome.revealed = chk("tome_revealed");

      for (const rField of [
        "complexity",
        "activationTime",
        "activationCosts",
        "studyTime",
        "unnaturalSkillIncrease",
        "sanSuccess",
        "sanFailure",
      ]) {
        const domName = `ritual_${rField}`;
        if (has(domName)) {
          st.ritual[rField] = val(domName);
        }
      }
      if (has("ritual_revealed")) st.ritual.revealed = chk("ritual_revealed");

      for (const skKey of Object.keys(st.npcSkills)) {
        if (has(`npcSkill_${skKey}`)) {
          st.npcSkills[skKey] = Math.max(
            0,
            Math.min(99, Number(val(`npcSkill_${skKey}`)) || 0),
          );
        }
      }

      for (const lKey of Object.keys(st.loadout)) {
        if (has(`loadout_${lKey}`)) {
          st.loadout[lKey] = chk(`loadout_${lKey}`);
        }
      }

      for (const vKey of Object.keys(st.vehicleLoadout)) {
        if (has(`vload_${vKey}`)) {
          st.vehicleLoadout[vKey] = chk(`vload_${vKey}`);
        }
      }

      st.customSkills.forEach((cs, idx) => {
        if (has(`cskill_label_${idx}`)) cs.label = val(`cskill_label_${idx}`);
        if (has(`cskill_group_${idx}`)) cs.group = val(`cskill_group_${idx}`);
        if (has(`cskill_prof_${idx}`)) {
          cs.proficiency = Number(val(`cskill_prof_${idx}`)) || 0;
        }
      });

      st.attacks.forEach((atk, idx) => {
        if (has(`atk_name_${idx}`)) atk.name = val(`atk_name_${idx}`);
        if (has(`atk_target_${idx}`)) {
          atk.customSkillTarget = Number(val(`atk_target_${idx}`)) || 50;
        }
        if (has(`atk_damage_${idx}`)) atk.damage = val(`atk_damage_${idx}`);
        if (has(`atk_ap_${idx}`))
          atk.armorPiercing = Number(val(`atk_ap_${idx}`)) || 0;
        if (has(`atk_leth_${idx}`))
          atk.lethality = Number(val(`atk_leth_${idx}`)) || 0;
        if (has(`atk_cond_${idx}`)) atk.onHitCondition = val(`atk_cond_${idx}`);
      });

      for (const def of DG_TRAIT_CATALOG) {
        if (has(`trait_${def.key}`)) {
          st.traits[def.key] = chk(`trait_${def.key}`);
        }
      }
      if (has("trait_regeneration")) {
        st.traits.regeneration = Math.max(
          0,
          Number(val("trait_regeneration")) || 0,
        );
      }
    }

    async _prepareContext(options) {
      const base = await super._prepareContext(options);
      const st = this.wizardState;
      const presets = (ENTITY_BUILDER_PRESETS[st.category] ?? []).map((p) => ({
        id: p.id,
        label:
          game.i18n.localize(p.labelKey) !== p.labelKey
            ? game.i18n.localize(p.labelKey)
            : p.fallbackLabel,
        selected: p.id === st.presetId,
      }));

      const applicableFilter =
        st.category === "item" ? st.itemType : st.category;
      const traitRows = DG_TRAIT_CATALOG.filter((t) =>
        t.appliesTo.includes(applicableFilter),
      ).map((t) => ({
        key: t.key,
        label: game.i18n.localize(t.labelKey),
        hint: game.i18n.localize(t.hintKey),
        checked: Boolean(st.traits[t.key]),
      }));

      const npcSkillRows = Object.entries(st.npcSkills).map(([k, v]) => ({
        key: k,
        label: game.i18n.localize(`DG.Skills.${k}`),
        value: v,
      }));

      const activeTraitsPreview = formatTraitLabels(st.traits);

      return {
        ...base,
        state: st,
        step: st.step,
        isStep1: st.step === 1,
        isStep2: st.step === 2,
        isStep3: st.step === 3,
        isStep4: st.step === 4,
        isUnnatural: st.category === "unnatural",
        isNpc: st.category === "npc",
        isVehicle: st.category === "vehicle",
        isItem: st.category === "item",
        isWeaponItem: st.category === "item" && st.itemType === "weapon",
        isArmorItem: st.category === "item" && st.itemType === "armor",
        isGearItem: st.category === "item" && st.itemType === "gear",
        isTomeItem: st.category === "item" && st.itemType === "tome",
        isRitualItem: st.category === "item" && st.itemType === "ritual",
        presets,
        traitRows,
        hasTraitRows: traitRows.length > 0,
        showRegenField: st.category === "unnatural" || st.category === "npc",
        npcSkillRows,
        activeTraitsPreview,
      };
    }

    static _onSelectCategory(event, target) {
      event.preventDefault();
      const cat = target.dataset.category;
      if (!cat || !ENTITY_BUILDER_PRESETS[cat]) return;
      this.wizardState = createInitialWizardState(cat);
      this.render();
    }

    static _onSelectPreset(event, target) {
      event.preventDefault();
      const { presetId } = target.dataset;
      if (!presetId) return;
      this.wizardState = createInitialWizardState(
        this.wizardState.category,
        presetId,
      );
      this.render();
    }

    static _onGoToStep(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const next = Number(target.dataset.step) || 1;
      this.wizardState.step = Math.max(1, Math.min(4, next));
      this.render();
    }

    static _onPrevStep(event) {
      event.preventDefault();
      this._captureDomInputs();
      this.wizardState.step = Math.max(1, this.wizardState.step - 1);
      this.render();
    }

    static _onNextStep(event) {
      event.preventDefault();
      this._captureDomInputs();
      this.wizardState.step = Math.min(4, this.wizardState.step + 1);
      this.render();
    }

    static _onAddAttack(event) {
      event.preventDefault();
      this._captureDomInputs();
      this.wizardState.attacks.push({
        name: "Новая атака",
        skill: "custom",
        customSkillTarget: 60,
        damage: "1D8",
        armorPiercing: 0,
        lethality: 0,
        fireModes: "single",
        onHitCondition: "",
        onHitPenalty: 0,
      });
      this.render();
    }

    static _onRemoveAttack(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const idx = Number(target.dataset.index);
      if (Number.isInteger(idx) && idx >= 0) {
        this.wizardState.attacks.splice(idx, 1);
        this.render();
      }
    }

    static _onAddCustomSkill(event) {
      event.preventDefault();
      this._captureDomInputs();
      this.wizardState.customSkills.push({
        label: "Особый навык",
        group: "Способность",
        proficiency: 60,
      });
      this.render();
    }

    static _onRemoveCustomSkill(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const idx = Number(target.dataset.index);
      if (Number.isInteger(idx) && idx >= 0) {
        this.wizardState.customSkills.splice(idx, 1);
        this.render();
      }
    }

    static async _onFinishBuild(event) {
      event.preventDefault();
      this._captureDomInputs();
      const created = await createEntityFromWizardState(this.wizardState, {
        renderSheet: true,
      });
      if (created) {
        ui?.notifications?.info(
          game.i18n.format("DG.Builder.CreatedNotification", {
            name: created.name,
          }),
        );
        await this.close();
      }
    }
  }

  const app = new DGEntityBuilderApp(initialCategory);
  app.render(true);
  return app;
}
