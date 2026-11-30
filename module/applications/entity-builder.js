import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import { DG_TRAIT_CATALOG, formatTraitLabels } from "../combat/actor-traits.js";
import {
  NPC_ARCHETYPE_PROFILES,
  NPC_THREAT_TIERS,
  NPC_NAME_POOLS,
  NPC_STAT_ARRAYS,
  getNpcArchetypeProfile,
  generateNpcStats,
  shuffleStatsObject,
  computeNpcDerivedPreview,
  generateDistinguishingFeatures,
  generateNpcDossier,
  generateNpcSkillsForArchetype,
  rollRandomLoadoutUuids,
  createVariedSquadMemberState,
} from "./npc-generator-tables.js";
import {
  BUILDER_CATALOG_CATEGORIES,
  loadUnifiedBuilderItemCatalog,
  getBuilderCatalogSnapshotSync,
  filterBuilderCatalog,
  createInventoryCartRow,
  resolveLoadoutPicksToInventory,
  normalizeDocumentToCatalogEntry,
  summarizeItemPayload,
} from "./builder-item-catalog.js";

export const ALL_HUMAN_SKILL_KEYS = /** @type {const} */ ([
  "accounting",
  "alertness",
  "anthropology",
  "archeology",
  "artillery",
  "athletics",
  "bureaucracy",
  "computer_science",
  "criminology",
  "demolitions",
  "disguise",
  "dodge",
  "drive",
  "firearms",
  "first_aid",
  "forensics",
  "heavy_machiner",
  "heavy_weapons",
  "history",
  "humint",
  "law",
  "medicine",
  "melee_weapons",
  "navigate",
  "occult",
  "persuade",
  "pharmacy",
  "psychotherapy",
  "ride",
  "search",
  "sigint",
  "stealth",
  "surgery",
  "survival",
  "swim",
  "unarmed_combat",
  "unnatural",
]);

export const TYPED_SKILL_GROUPS = /** @type {const} */ ([
  "ForeignLanguage",
  "Science",
  "Pilot",
  "MilitaryScience",
  "Craft",
  "Art",
  "Other",
]);

const NPC_PRESET_LIST = NPC_ARCHETYPE_PROFILES.map((arch) => {
  const defaultTier = arch.id === "civilian" ? "civilian" : "regular";
  const defaultStats = generateNpcStats({
    mode: "array",
    arrayId: "balanced",
    archetypeId: arch.id,
    tierId: defaultTier,
    rng: () => 0.99,
  });
  const defaultSkills = {};
  for (const sk of arch.coreSkills ?? []) {
    defaultSkills[sk] =
      sk === "unnatural"
        ? arch.id === "cult_priest"
          ? 20
          : 10
        : arch.id === "civilian"
        ? 40
        : 60;
  }
  for (const sk of (arch.secondaryPool ?? []).slice(0, 3)) {
    defaultSkills[sk] =
      sk === "unnatural" ? 10 : arch.id === "civilian" ? 30 : 45;
  }
  return {
    id: arch.id,
    labelKey: arch.labelKey,
    fallbackLabel: arch.fallbackLabel,
    name: arch.defaultName || arch.fallbackLabel,
    profession: arch.occupations?.[0] || "",
    shortDescription: arch.concepts?.[0] || "",
    stats: defaultStats,
    skills: defaultSkills,
    typedSkills: (arch.typedPool ?? []).slice(0, 1).map((t) => ({
      group: t.group,
      label: t.label,
      proficiency: 50,
    })),
    loadout: {
      carbineAuto: arch.id === "specops",
      pistol: [
        "specops",
        "patrol_guard",
        "criminal",
        "investigator",
        "cultist",
      ].includes(arch.id),
      shotgun: false,
      ritualKnife: ["cultist", "cult_priest"].includes(arch.id),
      kevlar: ["specops", "patrol_guard", "investigator"].includes(arch.id),
      gasMask: ["specops", "scientist"].includes(arch.id),
      ifak: ["specops", "scientist", "driver_pilot"].includes(arch.id),
    },
    traits: { regeneration: 0, ...(arch.traits ?? {}) },
  };
});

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
  npc: NPC_PRESET_LIST,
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

  const stats = {
    str: chosen.stats?.str ?? 12,
    con: chosen.stats?.con ?? 12,
    dex: chosen.stats?.dex ?? 12,
    int: chosen.stats?.int ?? 12,
    pow: chosen.stats?.pow ?? 12,
    cha: chosen.stats?.cha ?? 10,
  };

  let npcDossier = null;
  let inventoryItems = [];
  if (validCategory === "npc") {
    npcDossier = generateNpcDossier({
      archetypeId: chosen.id,
      namePool: "ru",
      withCallsign: chosen.id === "specops",
    });
    const syncCatalog = getBuilderCatalogSnapshotSync();
    const arch = getNpcArchetypeProfile(chosen.id);
    const lp = arch.loadoutPool ?? {};
    const deterministicPicks = [];
    if (lp.primary?.[0]) {
      deterministicPicks.push({
        uid: lp.primary[0],
        quantity: 1,
        equipped: true,
      });
    }
    if (lp.sidearm?.[0]) {
      deterministicPicks.push({
        uid: lp.sidearm[0],
        quantity: 1,
        equipped: true,
      });
    }
    if (!lp.primary?.[0] && lp.melee?.[0]) {
      deterministicPicks.push({
        uid: lp.melee[0],
        quantity: 1,
        equipped: true,
      });
    }
    if (lp.armor?.[0] && chosen.id !== "civilian") {
      deterministicPicks.push({
        uid: lp.armor[0],
        quantity: 1,
        equipped: true,
      });
    }
    for (const eqUid of (lp.gear ?? []).slice(0, 2)) {
      deterministicPicks.push({ uid: eqUid, quantity: 1, equipped: true });
    }
    if (chosen.id === "cult_priest" && lp.hyper?.[0]) {
      deterministicPicks.push({
        uid: lp.hyper[0],
        quantity: 1,
        equipped: true,
      });
    }
    inventoryItems = resolveLoadoutPicksToInventory(
      deterministicPicks,
      syncCatalog,
    );
  }

  return {
    step: 1,
    category: validCategory,
    presetId: chosen.id,
    threatTier: chosen.id === "civilian" ? "civilian" : "regular",
    nameCulture: "ru",
    includeCallsign: chosen.id === "specops",
    name: npcDossier ? npcDossier.name : chosen.name || "Новый объект",
    profession: npcDossier ? npcDossier.profession : chosen.profession || "",
    shortDescription: npcDossier
      ? npcDossier.shortDescription
      : chosen.shortDescription || "",
    npcHook: npcDossier ? npcDossier.secretHook : "",
    description: chosen.description || "",
    expense: chosen.expense || "Standard",
    stats,
    npcStatFeatures:
      validCategory === "npc"
        ? generateDistinguishingFeatures(stats)
        : { str: "", con: "", dex: "", int: "", pow: "", cha: "" },
    hp: chosen.hp ?? 14,
    wp: chosen.wp ?? 12,
    armor: chosen.armor ?? 0,
    speed: chosen.speed ?? "Высокая",
    sanSuccess: chosen.sanSuccess ?? "1",
    sanFailure: chosen.sanFailure ?? "1D6",
    customSkills: (chosen.customSkills ?? []).map((s) => ({ ...s })),
    attacks: (chosen.attacks ?? []).map((a) => ({ ...a })),
    npcSkills:
      validCategory === "npc"
        ? { ...(chosen.skills ?? {}) }
        : {
            firearms: 50,
            alertness: 50,
            athletics: 40,
            dodge: 40,
          },
    npcTypedSkills: (chosen.typedSkills ?? []).map((t) => ({ ...t })),
    addNpcSkillKey: "athletics",
    inventoryItems,
    catalogQuery: "",
    catalogCategory: "all",
    catalogExpense: "all",
    includeRandomDisorder:
      chosen.id === "cultist" || chosen.id === "cult_priest",
    includeRandomHypergeometry: chosen.id === "cult_priest",
    quickCustomGearName: "",
    quickCustomGearNotes: "",
    locks: {
      dossier: false,
      stats: false,
      skills: false,
      loadout: false,
    },
    spawnCount: 1,
    varySquadMembers: true,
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
 * Serialize cart rows from `state.inventoryItems` into embedded Item data objects.
 */
function serializeNpcInventoryCart(inventoryItems = []) {
  const items = [];
  for (const row of inventoryItems.filter((r) => Boolean(r?.itemPayload))) {
    const qty = Math.max(
      1,
      Math.min(20, Math.trunc(Number(row.quantity) || 1)),
    );
    const baseDoc = JSON.parse(JSON.stringify(row.itemPayload));
    baseDoc.system = baseDoc.system || {};

    if (["weapon", "armor", "gear"].includes(baseDoc.type)) {
      baseDoc.system.equipped = Boolean(row.equipped);
    }

    if (baseDoc.type === "motivation" && baseDoc.system.disorder) {
      baseDoc.system.crossedOut = true;
      baseDoc.system.disorderCured = false;
    }

    if (qty > 1) {
      const ammoStr = String(baseDoc.system.ammo || "").trim();
      if (baseDoc.type === "weapon" && (ammoStr === "1" || ammoStr === "1/1")) {
        baseDoc.name = `${baseDoc.name} (×${qty})`;
        baseDoc.system.ammo = `${qty}/${qty}`;
        items.push(baseDoc);
      } else if (baseDoc.type === "gear") {
        baseDoc.name = `${baseDoc.name} (×${qty})`;
        if (Number(baseDoc.system.uses?.max) > 0) {
          const scaledMax = Math.trunc(Number(baseDoc.system.uses.max)) * qty;
          baseDoc.system.uses = { value: scaledMax, max: scaledMax };
        }
        items.push(baseDoc);
      } else if (baseDoc.type === "weapon") {
        for (let c = 0; c < Math.min(qty, 5); c += 1) {
          items.push(JSON.parse(JSON.stringify(baseDoc)));
        }
      } else {
        baseDoc.name = `${baseDoc.name} (×${qty})`;
        items.push(baseDoc);
      }
    } else {
      items.push(baseDoc);
    }
  }
  return items;
}

/**
 * Legacy fallback builder when `state.inventoryItems` is not provided/empty and `state.loadout` booleans are used.
 */
function serializeLegacyNpcLoadout(state) {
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
  if (state.loadout?.kevlar) {
    items.push({
      name: "Тактический бронежилет",
      type: "armor",
      img: "systems/deltagreen/assets/icons/tactical-body-armor.svg",
      system: {
        protection: Math.max(4, Math.trunc(Number(state.armor) || 0)),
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
        skillBonus: {
          skill: "first_aid",
          bonus: 20,
          modifier: 20,
          consumeUse: true,
        },
      },
    });
  }
  return items;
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
    const modVal = g.skillBonusSkill ? Number(g.skillBonusMod) || 0 : 0;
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
            bonus: modVal,
            modifier: modVal,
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
          skillBonus: {
            skill: "first_aid",
            bonus: 20,
            modifier: 20,
            consumeUse: true,
          },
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
      distinguishing_feature:
        state.category === "npc"
          ? String(state.npcStatFeatures?.[k] || "").trim()
          : "",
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

    const typedSkills = {};
    (state.npcTypedSkills ?? []).forEach((ts, idx) => {
      const label = String(ts?.label ?? "").trim();
      const prof = Math.max(
        0,
        Math.min(99, Math.trunc(Number(ts?.proficiency) || 0)),
      );
      if (label && prof > 0) {
        typedSkills[`tskill_${idx + 1}`] = {
          label,
          group: String(ts?.group || "Other").trim(),
          proficiency: prof,
          failureImprove: false,
        };
      }
    });

    const hasCartItems =
      Array.isArray(state.inventoryItems) && state.inventoryItems.length > 0;
    const items = hasCartItems
      ? serializeNpcInventoryCart(state.inventoryItems)
      : serializeLegacyNpcLoadout(state);

    const manualArmor = Math.max(0, Math.trunc(Number(state.armor) || 0));
    const hasArmorItem = items.some((it) => it.type === "armor");
    if (manualArmor > 0 && !hasArmorItem) {
      items.push({
        name: "Защитная экипировка",
        type: "armor",
        img: "systems/deltagreen/assets/icons/tactical-body-armor.svg",
        system: {
          protection: manualArmor,
          equipped: true,
        },
      });
    }

    const derived = computeNpcDerivedPreview(
      {
        str: statistics.str.value,
        con: statistics.con.value,
        dex: statistics.dex.value,
        int: statistics.int.value,
        pow: statistics.pow.value,
        cha: statistics.cha.value,
      },
      skills.unnatural?.proficiency ?? 0,
    );

    const noteParts = [];
    if (state.shortDescription) {
      noteParts.push(`<p>${state.shortDescription}</p>`);
    }
    if (state.npcHook) {
      noteParts.push(
        `<p><strong>Зацепка / Секрет Куратора:</strong> ${state.npcHook}</p>`,
      );
    }
    if (traitHtmlBlock) {
      noteParts.push(traitHtmlBlock);
    }

    return {
      documentType: "Actor",
      data: {
        name: String(state.name || "Персонаж Куратора").trim(),
        type: "npc",
        img: "systems/deltagreen/assets/icons/actor-npc.svg",
        system: {
          shortDescription: state.shortDescription || "",
          biography: { profession: state.profession || "" },
          notes: noteParts.join(""),
          statistics,
          health: { value: derived.hp, max: derived.hp },
          wp: { value: derived.wp, max: derived.wp },
          sanity: {
            value: derived.san,
            max: derived.sanMax,
            currentBreakingPoint: derived.bp,
          },
          skills,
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
 * Build an array of 1..5 payloads from wizard state (supporting batch NPC squad spawning with individual variation).
 *
 * @param {object} state
 * @param {object} [options]
 * @param {() => number} [options.rng=Math.random]
 * @returns {Array<{ documentType: "Actor"|"Item", data: object }>}
 */
export function buildEntityPayloadsFromWizardState(
  state,
  { rng = Math.random } = {},
) {
  const count =
    state.category === "npc"
      ? Math.max(1, Math.min(5, Math.trunc(Number(state.spawnCount) || 1)))
      : 1;

  if (count === 1) {
    return [buildEntityPayloadFromWizardState(state)];
  }

  const payloads = [];
  const usedNames = new Set();
  for (let i = 0; i < count; i += 1) {
    if (state.varySquadMembers !== false) {
      if (i === 0) {
        usedNames.add(state.name);
        payloads.push(buildEntityPayloadFromWizardState(state));
      } else {
        const varied = createVariedSquadMemberState(state, i, {
          rng,
          usedNames,
        });
        payloads.push(buildEntityPayloadFromWizardState(varied));
      }
    } else {
      const clonePayload = buildEntityPayloadFromWizardState(state);
      clonePayload.data.name = `${clonePayload.data.name} #${i + 1}`;
      payloads.push(clonePayload);
    }
  }
  return payloads;
}

/**
 * Create 1..5 Actor or Item documents in the Foundry world (supports batch squad spawning).
 *
 * @param {object} state
 * @param {object} [options]
 * @param {boolean} [options.renderSheet=true]
 * @param {() => number} [options.rng=Math.random]
 * @returns {Promise<Array<Actor|Item>>}
 */
export async function createEntitiesFromWizardState(
  state,
  { renderSheet = true, rng = Math.random } = {},
) {
  const payloads = buildEntityPayloadsFromWizardState(state, { rng });
  if (!payloads.length) return [];

  const { documentType } = payloads[0];
  const DocCls =
    foundry?.utils?.getDocumentClass?.(documentType) ??
    globalThis[documentType];
  if (!DocCls) return [];

  let createdDocs = [];
  if (payloads.length > 1 && typeof DocCls.createDocuments === "function") {
    createdDocs = await DocCls.createDocuments(payloads.map((p) => p.data));
  } else if (typeof DocCls.create === "function") {
    for (const p of payloads) {
      // eslint-disable-next-line no-await-in-loop
      const doc = await DocCls.create(p.data);
      if (doc) createdDocs.push(doc);
    }
  }

  if (createdDocs[0] && renderSheet) {
    createdDocs[0].sheet?.render(true);
  }
  return createdDocs;
}

/**
 * Create a single configured Actor or Item document in the Foundry world and optionally open its sheet.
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
  const docs = await createEntitiesFromWizardState(
    { ...state, spawnCount: 1 },
    { renderSheet },
  );
  return docs[0] ?? null;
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
      this._catalogCache = [];
      this._catalogHydrated = false;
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
      position: { width: 820, height: 700 },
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
        // NPC Randomizer & Constructor Actions
        rollFullRandomNpc: DGEntityBuilderApp._onRollFullRandomNpc,
        toggleSectionLock: DGEntityBuilderApp._onToggleSectionLock,
        rollRandomDossier: DGEntityBuilderApp._onRollRandomDossier,
        rollStatsSmart4d6: DGEntityBuilderApp._onRollStatsSmart4d6,
        rollStatsStrict4d6: DGEntityBuilderApp._onRollStatsStrict4d6,
        applyStandardStatArray: DGEntityBuilderApp._onApplyStandardStatArray,
        shuffleNpcStats: DGEntityBuilderApp._onShuffleNpcStats,
        rollStatFeatures: DGEntityBuilderApp._onRollStatFeatures,
        rollArchetypeSkills: DGEntityBuilderApp._onRollArchetypeSkills,
        addNpcSkill: DGEntityBuilderApp._onAddNpcSkill,
        removeNpcSkill: DGEntityBuilderApp._onRemoveNpcSkill,
        addNpcTypedSkill: DGEntityBuilderApp._onAddNpcTypedSkill,
        removeNpcTypedSkill: DGEntityBuilderApp._onRemoveNpcTypedSkill,
        selectCatalogCategory: DGEntityBuilderApp._onSelectCatalogCategory,
        rollRandomNpcLoadout: DGEntityBuilderApp._onRollRandomNpcLoadout,
        clearNpcInventory: DGEntityBuilderApp._onClearNpcInventory,
        addCatalogItem: DGEntityBuilderApp._onAddCatalogItem,
        removeInventoryItem: DGEntityBuilderApp._onRemoveInventoryItem,
        adjustInventoryQty: DGEntityBuilderApp._onAdjustInventoryQty,
        toggleInventoryEquipped: DGEntityBuilderApp._onToggleInventoryEquipped,
        addQuickCustomGear: DGEntityBuilderApp._onAddQuickCustomGear,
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
        scrollable: [
          ".dg-builder__body",
          ".dg-builder-catalog__list",
          ".dg-builder-cart__list",
        ],
      },
    };

    async _ensureCatalogLoaded() {
      this._catalogCache = await loadUnifiedBuilderItemCatalog();
      if (!this._catalogHydrated && this.wizardState.category === "npc") {
        this._catalogHydrated = true;
        // Refresh initial fallback rows with full live compendium metadata if available
        const byUid = new Map(this._catalogCache.map((c) => [c.uid, c]));
        this.wizardState.inventoryItems = (
          this.wizardState.inventoryItems ?? []
        ).map((row) => {
          const live = byUid.get(row.uid);
          if (!live) return row;
          return {
            ...row,
            name: live.name,
            img: live.img,
            summary: live.summary,
            itemPayload: JSON.parse(JSON.stringify(live.itemPayload)),
          };
        });
      }
      return this._catalogCache;
    }

    async _onRender(context, options) {
      await super._onRender(context, options);
      applyDialogTheme(this);
      const root = this.element;
      if (!root) return;

      const bindChangeRender = (selector) => {
        const el = root.querySelector(selector);
        if (el && !el.dataset.dgBound) {
          el.dataset.dgBound = "true";
          el.addEventListener("change", () => {
            this._captureDomInputs();
            this.render();
          });
        }
      };

      bindChangeRender("[name='itemType']");
      bindChangeRender("[name='threatTier']");
      bindChangeRender("[name='nameCulture']");
      bindChangeRender("[name='catalogExpense']");
      bindChangeRender("[name='spawnCount']");

      // Live search input without losing cursor position
      const searchInput = root.querySelector("[name='catalogQuery']");
      if (searchInput && !searchInput.dataset.dgBound) {
        searchInput.dataset.dgBound = "true";
        if (this._refocusCatalogSearch) {
          this._refocusCatalogSearch = false;
          searchInput.focus();
          const len = searchInput.value.length;
          searchInput.setSelectionRange(len, len);
        }
        searchInput.addEventListener("input", () => {
          this._captureDomInputs();
          this._refocusCatalogSearch = true;
          this.render();
        });
      }

      // Live stat inputs -> refresh derived HP/WP/SAN/BP preview on change
      for (const statKey of ["str", "con", "dex", "int", "pow", "cha"]) {
        bindChangeRender(`[name='stat_${statKey}']`);
      }

      // Drag & Drop Foundry Items straight into the Step 3 NPC cart
      const dropZone = root.querySelector(".dg-builder-loadout-split");
      if (dropZone && !dropZone.dataset.dgDropBound) {
        dropZone.dataset.dgDropBound = "true";
        dropZone.addEventListener("dragover", (ev) => {
          ev.preventDefault();
          dropZone.classList.add("is-dragover");
        });
        dropZone.addEventListener("dragleave", () => {
          dropZone.classList.remove("is-dragover");
        });
        dropZone.addEventListener("drop", async (ev) => {
          ev.preventDefault();
          dropZone.classList.remove("is-dragover");
          await this._handleItemDrop(ev);
        });
      }
    }

    async _handleItemDrop(event) {
      let data = null;
      try {
        const raw = event.dataTransfer?.getData("text/plain");
        if (raw) data = JSON.parse(raw);
      } catch (_err) {
        return;
      }
      if (!data || data.type !== "Item") return;

      let itemDoc = null;
      try {
        if (globalThis.Item?.implementation?.fromDropData) {
          itemDoc = await Item.implementation.fromDropData(data);
        } else if (data.uuid && typeof globalThis.fromUuid === "function") {
          itemDoc = await globalThis.fromUuid(data.uuid);
        }
      } catch (_err) {
        itemDoc = null;
      }
      if (!itemDoc) return;

      this._captureDomInputs();
      const entry = normalizeDocumentToCatalogEntry(itemDoc, {
        category: "world",
        isWorldItem: true,
      });
      const existing = this.wizardState.inventoryItems.find(
        (r) => r.uid === entry.uid,
      );
      if (existing) {
        existing.quantity = Math.min(20, existing.quantity + 1);
      } else {
        this.wizardState.inventoryItems.push(createInventoryCartRow(entry));
      }
      this.render();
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
      if (has("npcHook")) st.npcHook = val("npcHook") ?? st.npcHook;
      if (has("threatTier")) st.threatTier = val("threatTier") || st.threatTier;
      if (has("nameCulture"))
        st.nameCulture = val("nameCulture") || st.nameCulture;
      if (has("includeCallsign")) st.includeCallsign = chk("includeCallsign");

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
        if (has(`statFeature_${statKey}`)) {
          st.npcStatFeatures[statKey] = val(`statFeature_${statKey}`) ?? "";
        }
      }

      if (has("addNpcSkillKey")) {
        st.addNpcSkillKey = val("addNpcSkillKey") || st.addNpcSkillKey;
      }
      if (has("catalogQuery")) st.catalogQuery = val("catalogQuery") ?? "";
      if (has("catalogExpense")) {
        st.catalogExpense = val("catalogExpense") || "all";
      }
      if (has("includeRandomDisorder")) {
        st.includeRandomDisorder = chk("includeRandomDisorder");
      }
      if (has("includeRandomHypergeometry")) {
        st.includeRandomHypergeometry = chk("includeRandomHypergeometry");
      }
      if (has("quickCustomGearName")) {
        st.quickCustomGearName = val("quickCustomGearName") ?? "";
      }
      if (has("quickCustomGearNotes")) {
        st.quickCustomGearNotes = val("quickCustomGearNotes") ?? "";
      }
      if (has("spawnCount")) {
        st.spawnCount = Math.max(
          1,
          Math.min(5, Math.trunc(Number(val("spawnCount")) || 1)),
        );
      }
      if (has("varySquadMembers")) {
        st.varySquadMembers = chk("varySquadMembers");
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

      (st.npcTypedSkills ?? []).forEach((ts, idx) => {
        if (has(`ntskill_group_${idx}`)) {
          ts.group = val(`ntskill_group_${idx}`) || "Other";
        }
        if (has(`ntskill_label_${idx}`)) {
          ts.label = val(`ntskill_label_${idx}`) ?? "";
        }
        if (has(`ntskill_prof_${idx}`)) {
          ts.proficiency = Math.max(
            0,
            Math.min(99, Number(val(`ntskill_prof_${idx}`)) || 0),
          );
        }
      });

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

      let catalog = [];
      if (st.category === "npc") {
        catalog = await this._ensureCatalogLoaded();
      }

      const locOrFallback = (key, fallback) =>
        game.i18n.localize(key) !== key ? game.i18n.localize(key) : fallback;

      const presets = (ENTITY_BUILDER_PRESETS[st.category] ?? []).map((p) => ({
        id: p.id,
        label: locOrFallback(p.labelKey, p.fallbackLabel),
        selected: p.id === st.presetId,
      }));

      const threatTiers = Object.values(NPC_THREAT_TIERS).map((t) => ({
        id: t.id,
        label: locOrFallback(`DG.Builder.ThreatTier.${t.id}`, t.id),
        selected: t.id === st.threatTier,
      }));

      const cultureOptions = Object.keys(NPC_NAME_POOLS).map((id) => ({
        id,
        label: locOrFallback(`DG.Builder.NameCulture.${id}`, id),
        selected: id === st.nameCulture,
      }));

      const standardArrays = Object.values(NPC_STAT_ARRAYS).map((arr) => ({
        id: arr.id,
        label: locOrFallback(
          `DG.Builder.StatArrays.${arr.id}`,
          arr.values.join("/"),
        ),
        valuesText: arr.values.join("/"),
      }));

      const npcDerived = computeNpcDerivedPreview(
        st.stats,
        st.npcSkills?.unnatural ?? 0,
      );

      const npcStatRows = ["str", "con", "dex", "int", "pow", "cha"].map(
        (key) => {
          const v = Number(st.stats?.[key]) || 10;
          return {
            key,
            label: game.i18n.localize(`DG.Attributes.${key}`),
            value: v,
            x5: v * 5,
            feature: st.npcStatFeatures?.[key] || "",
            isNotable: v <= 8 || v >= 13,
          };
        },
      );

      const npcSkillRows = Object.entries(st.npcSkills)
        .map(([k, v]) => ({
          key: k,
          label: game.i18n.localize(`DG.Skills.${k}`),
          value: v,
        }))
        .sort((a, b) => a.label.localeCompare(b.label, "ru"));

      const availableNpcSkills = ALL_HUMAN_SKILL_KEYS.filter(
        (k) => !(k in st.npcSkills),
      )
        .map((k) => ({
          key: k,
          label: game.i18n.localize(`DG.Skills.${k}`),
          selected: k === st.addNpcSkillKey,
        }))
        .sort((a, b) => a.label.localeCompare(b.label, "ru"));

      const npcTypedSkillRows = (st.npcTypedSkills ?? []).map((ts, idx) => ({
        index: idx,
        group: ts.group || "Other",
        label: ts.label || "",
        proficiency: Number(ts.proficiency) || 40,
        groupOptions: TYPED_SKILL_GROUPS.map((g) => ({
          id: g,
          label: game.i18n.localize(`DG.TypeSkills.${g}`),
          selected: g === (ts.group || "Other"),
        })),
      }));

      const catalogCategories = BUILDER_CATALOG_CATEGORIES.map((cat) => ({
        id: cat,
        label: locOrFallback(`DG.Builder.CatalogCats.${cat}`, cat),
        active: cat === st.catalogCategory,
      }));

      const expenseOptions = [
        {
          id: "all",
          label: locOrFallback("DG.Builder.ExpenseAll", "Любая стоимость"),
        },
        {
          id: "Incidental",
          label: game.i18n.localize("DG.Gear.Expense.Incidental"),
        },
        {
          id: "Standard",
          label: game.i18n.localize("DG.Gear.Expense.Standard"),
        },
        { id: "Unusual", label: game.i18n.localize("DG.Gear.Expense.Unusual") },
        { id: "Major", label: game.i18n.localize("DG.Gear.Expense.Major") },
        { id: "Extreme", label: game.i18n.localize("DG.Gear.Expense.Extreme") },
      ].map((opt) => ({
        ...opt,
        selected: opt.id === st.catalogExpense,
      }));

      const filteredCatalog =
        st.category === "npc"
          ? filterBuilderCatalog(catalog, {
              query: st.catalogQuery,
              filterCategory: st.catalogCategory,
              filterExpense: st.catalogExpense,
            })
          : [];

      const cartUids = new Set((st.inventoryItems ?? []).map((r) => r.uid));
      const catalogRows = filteredCatalog.map((entry) => ({
        ...entry,
        inCart: cartUids.has(entry.uid),
      }));

      const spawnCountOptions = [1, 2, 3, 4, 5].map((n) => ({
        value: n,
        selected: n === (Number(st.spawnCount) || 1),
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
        threatTiers,
        cultureOptions,
        standardArrays,
        npcDerived,
        npcStatRows,
        npcSkillRows,
        availableNpcSkills,
        hasAvailableNpcSkills: availableNpcSkills.length > 0,
        npcTypedSkillRows,
        catalogCategories,
        expenseOptions,
        catalogRows,
        catalogTotalCount: filteredCatalog.length,
        inventoryItems: st.inventoryItems ?? [],
        inventoryCount: (st.inventoryItems ?? []).reduce(
          (acc, r) => acc + (Number(r.quantity) || 1),
          0,
        ),
        spawnCountOptions,
        isMultiSpawn: st.category === "npc" && Number(st.spawnCount) > 1,
        traitRows,
        hasTraitRows: traitRows.length > 0,
        showRegenField: st.category === "unnatural" || st.category === "npc",
        activeTraitsPreview,
      };
    }

    static _onSelectCategory(event, target) {
      event.preventDefault();
      const cat = target.dataset.category;
      if (!cat || !ENTITY_BUILDER_PRESETS[cat]) return;
      this._catalogHydrated = false;
      this.wizardState = createInitialWizardState(cat);
      this.render();
    }

    static _onSelectPreset(event, target) {
      event.preventDefault();
      const { presetId } = target.dataset;
      if (!presetId) return;
      const prevCulture = this.wizardState.nameCulture || "ru";
      this._catalogHydrated = false;
      this.wizardState = createInitialWizardState(
        this.wizardState.category,
        presetId,
      );
      if (this.wizardState.category === "npc") {
        this.wizardState.nameCulture = prevCulture;
        if (prevCulture !== "ru") {
          const doss = generateNpcDossier({
            archetypeId: presetId,
            namePool: prevCulture,
            withCallsign: this.wizardState.includeCallsign,
          });
          this.wizardState.name = doss.name;
          this.wizardState.profession = doss.profession;
          this.wizardState.shortDescription = doss.shortDescription;
          this.wizardState.npcHook = doss.secretHook;
        }
      }
      this.render();
    }

    static _onToggleSectionLock(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const { section } = target.dataset;
      if (section && section in this.wizardState.locks) {
        this.wizardState.locks[section] = !this.wizardState.locks[section];
        this.render();
      }
    }

    static async _onRollFullRandomNpc(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      if (st.category !== "npc") return;

      const isChaos = target.dataset.mode === "chaos";
      if (isChaos) {
        st.presetId =
          NPC_ARCHETYPE_PROFILES[
            Math.floor(Math.random() * NPC_ARCHETYPE_PROFILES.length)
          ].id;
        const tierIds = Object.keys(NPC_THREAT_TIERS);
        st.threatTier = tierIds[Math.floor(Math.random() * tierIds.length)];
      }

      if (!st.locks.dossier) {
        const dossier = generateNpcDossier({
          archetypeId: st.presetId,
          namePool: st.nameCulture || "ru",
          withCallsign: st.includeCallsign,
        });
        st.name = dossier.name;
        st.profession = dossier.profession;
        st.shortDescription = dossier.shortDescription;
        st.npcHook = dossier.secretHook;
      }

      if (!st.locks.stats) {
        st.stats = generateNpcStats({
          mode: "smart4d6",
          archetypeId: st.presetId,
          tierId: st.threatTier,
        });
        st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
      }

      if (!st.locks.skills) {
        const skPack = generateNpcSkillsForArchetype({
          archetypeId: st.presetId,
          tierId: st.threatTier,
        });
        st.npcSkills = skPack.skills;
        st.npcTypedSkills = skPack.typedSkills;
      }

      if (!st.locks.loadout) {
        const catalog = await this._ensureCatalogLoaded();
        const picks = rollRandomLoadoutUuids({
          archetypeId: st.presetId,
          tierId: st.threatTier,
          includeDisorder: st.includeRandomDisorder,
          includeHypergeometry: st.includeRandomHypergeometry,
        });
        st.inventoryItems = resolveLoadoutPicksToInventory(picks, catalog);
      }

      this.render();
    }

    static _onRollRandomDossier(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      const dossier = generateNpcDossier({
        archetypeId: st.presetId,
        namePool: st.nameCulture || "ru",
        withCallsign: st.includeCallsign,
      });
      st.name = dossier.name;
      st.profession = dossier.profession;
      st.shortDescription = dossier.shortDescription;
      st.npcHook = dossier.secretHook;
      this.render();
    }

    static _onRollStatsSmart4d6(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      st.stats = generateNpcStats({
        mode: "smart4d6",
        archetypeId: st.presetId,
        tierId: st.threatTier,
      });
      st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
      this.render();
    }

    static _onRollStatsStrict4d6(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      st.stats = generateNpcStats({
        mode: "strict4d6",
        archetypeId: st.presetId,
        tierId: st.threatTier,
      });
      st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
      this.render();
    }

    static _onApplyStandardStatArray(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      const arrayId = target.dataset.arrayId || "balanced";
      st.stats = generateNpcStats({
        mode: "array",
        arrayId,
        archetypeId: st.presetId,
        tierId: st.threatTier,
      });
      st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
      this.render();
    }

    static _onShuffleNpcStats(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      st.stats = shuffleStatsObject(st.stats);
      st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
      this.render();
    }

    static _onRollStatFeatures(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
      this.render();
    }

    static _onRollArchetypeSkills(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      const skPack = generateNpcSkillsForArchetype({
        archetypeId: st.presetId,
        tierId: st.threatTier,
      });
      st.npcSkills = skPack.skills;
      st.npcTypedSkills = skPack.typedSkills;
      this.render();
    }

    static _onAddNpcSkill(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      const key = st.addNpcSkillKey;
      if (key && ALL_HUMAN_SKILL_KEYS.includes(key) && !(key in st.npcSkills)) {
        const tier =
          NPC_THREAT_TIERS[st.threatTier] ?? NPC_THREAT_TIERS.regular;
        const defaultVal =
          Math.round(
            (tier.secondaryRange[0] + tier.secondaryRange[1]) / 2 / 5,
          ) * 5;
        st.npcSkills[key] = defaultVal;
        const remaining = ALL_HUMAN_SKILL_KEYS.find(
          (k) => !(k in st.npcSkills),
        );
        if (remaining) st.addNpcSkillKey = remaining;
        this.render();
      }
    }

    static _onRemoveNpcSkill(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const key = target.dataset.skillKey;
      if (key && key in this.wizardState.npcSkills) {
        delete this.wizardState.npcSkills[key];
        this.render();
      }
    }

    static _onAddNpcTypedSkill(event) {
      event.preventDefault();
      this._captureDomInputs();
      this.wizardState.npcTypedSkills.push({
        group: "ForeignLanguage",
        label: "Английский",
        proficiency: 50,
      });
      this.render();
    }

    static _onRemoveNpcTypedSkill(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const idx = Number(target.dataset.index);
      if (Number.isInteger(idx) && idx >= 0) {
        this.wizardState.npcTypedSkills.splice(idx, 1);
        this.render();
      }
    }

    static _onSelectCatalogCategory(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const cat = target.dataset.catalogCategory;
      if (cat && BUILDER_CATALOG_CATEGORIES.includes(cat)) {
        this.wizardState.catalogCategory = cat;
        this.render();
      }
    }

    static async _onRollRandomNpcLoadout(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      const catalog = await this._ensureCatalogLoaded();
      const picks = rollRandomLoadoutUuids({
        archetypeId: st.presetId,
        tierId: st.threatTier,
        includeDisorder: st.includeRandomDisorder,
        includeHypergeometry: st.includeRandomHypergeometry,
      });
      st.inventoryItems = resolveLoadoutPicksToInventory(picks, catalog);
      this.render();
    }

    static _onClearNpcInventory(event) {
      event.preventDefault();
      this._captureDomInputs();
      this.wizardState.inventoryItems = [];
      this.render();
    }

    static async _onAddCatalogItem(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const { uid } = target.dataset;
      if (!uid) return;
      const catalog = await this._ensureCatalogLoaded();
      const entry = catalog.find((c) => c.uid === uid);
      if (!entry) return;

      const existing = this.wizardState.inventoryItems.find(
        (r) => r.uid === uid,
      );
      if (existing) {
        existing.quantity = Math.min(20, existing.quantity + 1);
      } else {
        this.wizardState.inventoryItems.push(createInventoryCartRow(entry));
      }
      this.render();
    }

    static _onRemoveInventoryItem(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const { rowId } = target.dataset;
      this.wizardState.inventoryItems = this.wizardState.inventoryItems.filter(
        (r) => r.rowId !== rowId,
      );
      this.render();
    }

    static _onAdjustInventoryQty(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const { rowId } = target.dataset;
      const delta = Number(target.dataset.delta) || 0;
      const row = this.wizardState.inventoryItems.find(
        (r) => r.rowId === rowId,
      );
      if (!row) return;
      const next = row.quantity + delta;
      if (next <= 0) {
        this.wizardState.inventoryItems =
          this.wizardState.inventoryItems.filter((r) => r.rowId !== rowId);
      } else {
        row.quantity = Math.min(20, next);
      }
      this.render();
    }

    static _onToggleInventoryEquipped(event, target) {
      event.preventDefault();
      this._captureDomInputs();
      const { rowId } = target.dataset;
      const row = this.wizardState.inventoryItems.find(
        (r) => r.rowId === rowId,
      );
      if (row) {
        row.equipped = !row.equipped;
        this.render();
      }
    }

    static _onAddQuickCustomGear(event) {
      event.preventDefault();
      this._captureDomInputs();
      const st = this.wizardState;
      const name = String(st.quickCustomGearName || "").trim();
      if (!name) return;
      const notes = String(st.quickCustomGearNotes || "").trim();
      const customPayload = {
        name,
        type: "gear",
        img: "systems/deltagreen/assets/icons/swap-bag-black-bg.svg",
        system: {
          description: notes ? `<p>${notes}</p>` : "",
          expense: "Incidental",
          equipped: true,
        },
      };
      st.inventoryItems.push(
        createInventoryCartRow({
          uid: `custom:${Date.now()}:${name}`,
          name,
          type: "gear",
          img: customPayload.img,
          summary: notes || summarizeItemPayload(customPayload),
          itemPayload: customPayload,
        }),
      );
      st.quickCustomGearName = "";
      st.quickCustomGearNotes = "";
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
      const createdList = await createEntitiesFromWizardState(
        this.wizardState,
        { renderSheet: true },
      );
      if (createdList.length > 0) {
        if (createdList.length > 1) {
          ui?.notifications?.info(
            game.i18n.format("DG.Builder.SquadCreatedNotification", {
              count: createdList.length,
              names: createdList.map((d) => d.name).join(", "),
            }),
          );
        } else {
          ui?.notifications?.info(
            game.i18n.format("DG.Builder.CreatedNotification", {
              name: createdList[0].name,
            }),
          );
        }
        await this.close();
      }
    }
  }

  const app = new DGEntityBuilderApp(initialCategory);
  app.render(true);
  return app;
}
