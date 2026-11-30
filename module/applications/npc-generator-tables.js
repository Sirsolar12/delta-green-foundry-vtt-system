/**
 * Random tables, archetype profiles, stat allocators, and squad variation helpers
 * for the Delta Green NPC Constructor (`DGEntityBuilderApp`).
 */

export const ALL_NPC_SKILL_KEYS = /** @type {const} */ ([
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

export const NPC_TYPED_SKILL_GROUPS = /** @type {const} */ ([
  "ForeignLanguage",
  "Science",
  "Pilot",
  "MilitaryScience",
  "Craft",
  "Art",
  "Other",
]);

export const NPC_THREAT_TIERS = /** @type {const} */ ({
  civilian: {
    id: "civilian",
    labelKey: "DG.Builder.Tier.civilian",
    statDelta: -1,
    coreRange: [30, 45],
    secondaryRange: [20, 35],
    extraGearCount: 1,
  },
  regular: {
    id: "regular",
    labelKey: "DG.Builder.Tier.regular",
    statDelta: 0,
    coreRange: [45, 60],
    secondaryRange: [35, 50],
    extraGearCount: 2,
  },
  veteran: {
    id: "veteran",
    labelKey: "DG.Builder.Tier.veteran",
    statDelta: 1,
    coreRange: [60, 75],
    secondaryRange: [45, 60],
    extraGearCount: 3,
  },
  elite: {
    id: "elite",
    labelKey: "DG.Builder.Tier.elite",
    statDelta: 2,
    coreRange: [75, 85],
    secondaryRange: [55, 70],
    extraGearCount: 4,
  },
});

export const NPC_STAT_ARRAYS = /** @type {const} */ ({
  balanced: {
    id: "balanced",
    labelKey: "DG.Builder.StatArray.balanced",
    values: [13, 13, 12, 12, 11, 11],
  },
  specialist: {
    id: "specialist",
    labelKey: "DG.Builder.StatArray.specialist",
    values: [15, 14, 13, 12, 10, 8],
  },
  extreme: {
    id: "extreme",
    labelKey: "DG.Builder.StatArray.extreme",
    values: [17, 15, 12, 10, 10, 8],
  },
});

export const NPC_NAME_POOLS = /** @type {const} */ ({
  ru: {
    maleFirst: [
      "Алексей",
      "Дмитрий",
      "Сергей",
      "Андрей",
      "Виктор",
      "Павел",
      "Максим",
      "Игорь",
      "Олег",
      "Роман",
      "Артём",
      "Илья",
      "Константин",
      "Михаил",
      "Николай",
      "Глеб",
      "Вадим",
      "Денис",
    ],
    maleLast: [
      "Соколов",
      "Волков",
      "Морозов",
      "Ковалёв",
      "Орлов",
      "Кравцов",
      "Белов",
      "Громов",
      "Тарасов",
      "Захаров",
      "Власов",
      "Ершов",
      "Климов",
      "Сафонов",
      "Рябов",
      "Воронов",
      "Лавров",
      "Шестаков",
    ],
    femaleFirst: [
      "Елена",
      "Анна",
      "Ольга",
      "Мария",
      "Наталья",
      "Ирина",
      "Татьяна",
      "Екатерина",
      "Дарья",
      "Вера",
      "Полина",
      "Ксения",
      "Марина",
      "Юлия",
    ],
    femaleLast: [
      "Соколова",
      "Волкова",
      "Морозова",
      "Ковалёва",
      "Орлова",
      "Кравцова",
      "Белова",
      "Громова",
      "Тарасова",
      "Захарова",
      "Власова",
      "Климова",
      "Сафонова",
      "Воронова",
    ],
    callsigns: [
      "Гранит",
      "Север",
      "Туман",
      "Сумрак",
      "Вектор",
      "Беркут",
      "Искра",
      "Тень",
      "Кварц",
      "Пепел",
      "Контур",
      "Штиль",
    ],
  },
  en: {
    maleFirst: [
      "Marcus",
      "David",
      "Thomas",
      "Daniel",
      "Robert",
      "Nathan",
      "Lucas",
      "Raymond",
      "Cole",
      "Evan",
      "Samuel",
      "Arthur",
      "Vincent",
      "Grant",
    ],
    maleLast: [
      "Mercer",
      "Vance",
      "Callahan",
      "Kowalski",
      "Holloway",
      "Reeves",
      "miller",
      "Graves",
      "Shepard",
      "Keller",
      "Donovan",
      "Bauer",
      "Cross",
      "Sloane",
    ].map((s) => s[0].toUpperCase() + s.slice(1)),
    femaleFirst: [
      "Claire",
      "Hannah",
      "Rachel",
      "Evelyn",
      "Sarah",
      "Lauren",
      "Diana",
      "Miriam",
      "Nora",
      "Valerie",
      "Morgan",
      "Elena",
    ],
    femaleLast: [
      "Mercer",
      "Vance",
      "Callahan",
      "Holloway",
      "Reeves",
      "Graves",
      "Shepard",
      "Keller",
      "Donovan",
      "Cross",
      "Sloane",
      "ward",
    ].map((s) => s[0].toUpperCase() + s.slice(1)),
    callsigns: [
      "Rook",
      "Warden",
      "Ash",
      "Cipher",
      "Hound",
      "Slate",
      "Viper",
      "Echo",
      "Frost",
      "nomad",
    ].map((s) => s[0].toUpperCase() + s.slice(1)),
  },
  intl: {
    maleFirst: [
      "Carlos",
      "Jean-Luc",
      "Tariq",
      "Kenji",
      "Mateo",
      "Lukas",
      "Henrik",
      "Farid",
      "Rafael",
      "Tomasz",
    ],
    maleLast: [
      "Delgado",
      "Moreau",
      "Al-Mansoor",
      "Takahashi",
      "Novak",
      "Lindqvist",
      "Haddad",
      "Navarro",
      "Zieliński",
      "Vargas",
    ],
    femaleFirst: [
      "Camila",
      "Céline",
      "Layla",
      "Keiko",
      "Sofia",
      "Astrid",
      "Yasmin",
      "Ines",
      "Katarzyna",
      "Mei",
    ],
    femaleLast: [
      "Delgado",
      "Moreau",
      "Al-Mansoor",
      "Takahashi",
      "Novak",
      "Lindqvist",
      "Haddad",
      "Navarro",
      "Vargas",
      "Chen",
    ],
    callsigns: [
      "Sierra",
      "Mirage",
      "Kestrel",
      "Onyx",
      "Atlas",
      "Zero",
      "Cobalt",
      "Lynx",
    ],
  },
});

export const DISTINGUISHING_FEATURES_BY_STAT = /** @type {const} */ ({
  str: {
    high: [
      "Жилистые руки и тяжёлое рукопожатие",
      "Широкий разворот плеч, выправка силовика",
      "Сбитые костяшки и старые шрамы",
    ],
    low: [
      "Сутулая, хрупкая комплекция",
      "Тонкие запястья, избегает физического труда",
    ],
  },
  con: {
    high: [
      "Закалённый вид, не морщится от боли и холода",
      "Ровное дыхание и железная выносливость",
    ],
    low: [
      "Болезненная бледность и круги под глазами",
      "Частый сухой кашель, быстро задыхается",
    ],
  },
  dex: {
    high: ["Хищная, бесшумная походка", "Точные, выверенные движения пальцев"],
    low: ["Лёгкая хромота на правую ногу", "Скованные, резковатые движения"],
  },
  int: {
    high: [
      "Цепкий аналитический взгляд, подмечает мелочи",
      "Говорит точными формулировками, держит в уме цифры",
    ],
    low: [
      "Рассеянный взгляд, путается в сложных терминах",
      "Привычка переспрашивать очевидные вещи",
    ],
  },
  pow: {
    high: [
      "Холодное самообладание даже под прицелом",
      "Немигающий тяжёлый взгляд",
    ],
    low: [
      "Нервный тик века, вздрагивает от резких звуков",
      "Постоянно крутит в пальцах зажигалку или жетон",
    ],
  },
  cha: {
    high: [
      "Располагающий тембр голоса, мгновенно вызывает доверие",
      "Уверенная харизма прирождённого переговорщика",
    ],
    low: [
      "Отталкивающая манера избегать зрительного контакта",
      "Резкая, колючая речь без тени эмпатии",
    ],
  },
});

export const NPC_SECRET_HOOKS = /** @type {const} */ ([
  "Крупный карточный долг — готов продать служебный доступ за наличные.",
  "Тайно копирует закрытые отчёты в собственный тайник («зелёный ящик») на случай зачистки.",
  "Уже сталкивался с аномалией два года назад и панически боится темноты.",
  "Шантажируем бывшим напарником; при давлении через HUMINT выдаст явку.",
  "Искренне верит, что прикрывает государственную тайну, и пойдёт до конца без приказа.",
  "Скрывает зависимость от сильнодействующих стимуляторов и бессонницу.",
  "Ищет пропавшего родственника, чьё имя всплыло в материалах операции.",
  "Ведёт двойную игру и сливает метаданные третьей стороне через одноразовый телефон.",
  "Хранит при себе зашифрованный накопитель с координатами запасного схрона.",
  "При угрозе собственной семье немедленно пойдёт на сделку с агентами.",
  "Одержим оккультной символикой, но тщательно скрывает это от коллег.",
  "Единственный свидетель прошлого инцидента, которому изменили биографию прикрытия.",
]);

/**
 * Built-in Hypergeometry Tomes & Rituals always available in the Constructor catalog
 * (even when the world has zero custom `tome`/`ritual` items yet).
 */
export const NPC_BUILT_IN_HYPERGEOMETRY = /** @type {const} */ ([
  {
    uid: "builtin:tome:spheres",
    name: "Рукопись «О пересечении сфер»",
    type: "tome",
    img: "systems/deltagreen/assets/icons/book-cover.svg",
    expense: "Major",
    summary: "Латынь, ОР 1D4/1D8, +8% Неестеств., +5% Оккульт.",
    itemPayload: {
      name: "Рукопись «О пересечении сфер»",
      type: "tome",
      img: "systems/deltagreen/assets/icons/book-cover.svg",
      system: {
        description:
          "<p>Переплетённый в кожу трактат с неевклидовыми чертежами и расчётами углов.</p>",
        expense: "Major",
        language: "Латынь / Древнегреческий",
        studyTime: "4 недели",
        unnaturalSkillIncrease: 8,
        occultSkillIncrease: 5,
        revealed: false,
        sanity: { successLoss: "1D4", failedLoss: "1D8" },
      },
    },
  },
  {
    uid: "builtin:tome:expedition_diary",
    name: "Полевой дневник пропавшей экспедиции",
    type: "tome",
    img: "systems/deltagreen/assets/icons/papers.svg",
    expense: "Unusual",
    summary: "Русский / Англ., ОР 1/1D6, +4% Неестеств., +6% Оккульт.",
    itemPayload: {
      name: "Полевой дневник пропавшей экспедиции",
      type: "tome",
      img: "systems/deltagreen/assets/icons/papers.svg",
      system: {
        description:
          "<p>Исписанная лихорадочным почерком тетрадь со схемами ритуальных знаков и аудиостенограммой.</p>",
        expense: "Unusual",
        language: "Русский / Английский",
        studyTime: "1 неделя",
        unnaturalSkillIncrease: 4,
        occultSkillIncrease: 6,
        revealed: true,
        sanity: { successLoss: "1", failedLoss: "1D6" },
      },
    },
  },
  {
    uid: "builtin:tome:encrypted_archive",
    name: "Зашифрованный архив «Сумрак-9»",
    type: "tome",
    img: "systems/deltagreen/assets/icons/software.svg",
    expense: "Extreme",
    summary: "Криптоконтейнер, ОР 1D4/1D10, +10% Неестеств.",
    itemPayload: {
      name: "Зашифрованный архив «Сумрак-9»",
      type: "tome",
      img: "systems/deltagreen/assets/icons/software.svg",
      system: {
        description:
          "<p>Защищённый твердотельный накопитель с фототаблицами вскрытий и математической моделью гипергеометрии.</p>",
        expense: "Extreme",
        language: "Криптошифр / Русский",
        studyTime: "2 недели",
        unnaturalSkillIncrease: 10,
        occultSkillIncrease: 3,
        revealed: false,
        sanity: { successLoss: "1D4", failedLoss: "1D10" },
      },
    },
  },
  {
    uid: "builtin:ritual:breach",
    name: "Ритуал пространственного прокола",
    type: "ritual",
    img: "systems/deltagreen/assets/icons/magic-palm.svg",
    expense: "NA",
    summary: "Сложный (−20%), 6 ПВ, 2 ОЗ, ОР 1/1D8",
    itemPayload: {
      name: "Ритуал пространственного прокола",
      type: "ritual",
      img: "systems/deltagreen/assets/icons/magic-palm.svg",
      system: {
        description:
          "<p>Сгибает локальную топологию помещения, открывая нестабильный проход через смежный угол.</p>",
        complexity: "Complex",
        activationTime: "1 час",
        activationCosts: "6 ПВ, 2 ОЗ",
        studyTime: "1 неделя",
        unnaturalSkillIncrease: 2,
        revealed: false,
        sanity: { successLoss: "1", failedLoss: "1D8" },
        learnedSanity: { successLoss: "1", failedLoss: "1D8" },
      },
    },
  },
  {
    uid: "builtin:ritual:mind_veil",
    name: "Печать отвода глаз",
    type: "ritual",
    img: "systems/deltagreen/assets/icons/magic-shield.svg",
    expense: "NA",
    summary: "Простой (0%), 4 ПВ, ОР 1/1D6",
    itemPayload: {
      name: "Печать отвода глаз",
      type: "ritual",
      img: "systems/deltagreen/assets/icons/magic-shield.svg",
      system: {
        description:
          "<p>Заставляет случайных наблюдателей игнорировать присутствие оператора и следы вторжения.</p>",
        complexity: "Simple",
        activationTime: "3 раунда",
        activationCosts: "4 ПВ",
        studyTime: "3 дня",
        unnaturalSkillIncrease: 1,
        revealed: false,
        sanity: { successLoss: "1", failedLoss: "1D6" },
        learnedSanity: { successLoss: "1", failedLoss: "1D6" },
      },
    },
  },
  {
    uid: "builtin:ritual:wither_word",
    name: "Формула иссушающего резонанса",
    type: "ritual",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    summary: "Сложный (−20%), 5 ПВ, 1 ОЗ, ОР 1D4/1D8",
    itemPayload: {
      name: "Формула иссушающего резонанса",
      type: "ritual",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        description:
          "<p>Акустическая гипергеометрическая инвокация, вызывающая внутренние кровоизлияния у видимой цели.</p>",
        complexity: "Complex",
        activationTime: "1 раунд",
        activationCosts: "5 ПВ, 1 ОЗ",
        studyTime: "5 дней",
        unnaturalSkillIncrease: 2,
        revealed: false,
        sanity: { successLoss: "1D4", failedLoss: "1D8" },
        learnedSanity: { successLoss: "1D4", failedLoss: "1D8" },
      },
    },
  },
]);

/**
 * 12 full NPC Archetype profiles (preserving the original 5 IDs `specops`, `cultist`,
 * `investigator`, `scientist`, `civilian` + 7 new tactical/investigative roles).
 */
export const NPC_ARCHETYPE_PROFILES = /** @type {const} */ ([
  {
    id: "specops",
    labelKey: "DG.Builder.Presets.specops",
    fallbackLabel: "Боец спецназа / ЧВК",
    defaultName: "Оперативник штурмовой группы",
    occupations: [
      "Штурмовик спецподразделения",
      "Контрактник ЧВК",
      "Боец группы захвата SWAT",
      "Оператор войсковой разведки",
    ],
    concepts: [
      "Подготовленный боец в тактической экипировке, действует слаженно и хладнокровно",
      "Ветеран горячих точек с отточенной стрелковой подготовкой",
    ],
    statPriority: ["dex", "con", "str", "pow", "int", "cha"],
    coreSkills: ["firearms", "alertness", "athletics", "dodge"],
    secondaryPool: [
      "unarmed_combat",
      "melee_weapons",
      "stealth",
      "first_aid",
      "demolitions",
      "heavy_weapons",
      "navigate",
      "survival",
    ],
    typedPool: [
      { group: "MilitaryScience", label: "Сухопутные операции" },
      { group: "ForeignLanguage", label: "Английский" },
    ],
    loadoutPool: {
      primary: [
        "Compendium.deltagreen.firearms.Item.42sHG2tugOGgtFLK",
        "Compendium.deltagreen.firearms.Item.0Gz1jcY28Psezqrv",
        "Compendium.deltagreen.firearms.Item.5JoNQn7l3KiOAHlE",
      ],
      sidearm: [
        "Compendium.deltagreen.firearms.Item.xb73X4SjsbuYs4D7",
        "Compendium.deltagreen.firearms.Item.mvGLbgOB9TeGBfhr",
      ],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.TvswuYGnr0Mt6aAg",
      ],
      armor: [
        "Compendium.deltagreen.armor.Item.Yc0n7fZZJaDKW7J1",
        "Compendium.deltagreen.armor.Item.h8KAJDpLe03y2qWK",
      ],
      gear: [
        "Compendium.deltagreen.equipment.Item.NIVuFlCXVnWmEO1F",
        "Compendium.deltagreen.equipment.Item.CcTG7MzpryobFpBD",
        "Compendium.deltagreen.equipment.Item.mg5eQ3kGC6RNT4do",
        "Compendium.deltagreen.equipment.Item.wLlCX5Lg4g1gbNFp",
        "Compendium.deltagreen.heavy-weapons.Item.uVEEIKE5P5usGpKK",
      ],
      disorders: ["Compendium.deltagreen.disorders.Item.gA0MbJCaqd6HIpeg"],
      hyper: [],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "patrol_guard",
    labelKey: "DG.Builder.Presets.patrol_guard",
    fallbackLabel: "Патрульный / Охранник / Телохранитель",
    defaultName: "Сотрудник службы безопасности",
    occupations: [
      "Патрульный полицейский",
      "Начальник смены охраны объекта",
      "Личный телохранитель",
      "Вооружённый инкассатор",
    ],
    concepts: [
      "Внимательный дежурный с рацией и табельным оружием, хорошо знает периметр",
      "Бывший силовик на частном контракте охраны закрытого периметра",
    ],
    statPriority: ["con", "str", "dex", "pow", "cha", "int"],
    coreSkills: ["alertness", "firearms", "unarmed_combat", "search"],
    secondaryPool: [
      "drive",
      "dodge",
      "melee_weapons",
      "humint",
      "law",
      "first_aid",
      "persuade",
    ],
    typedPool: [],
    loadoutPool: {
      primary: [
        "Compendium.deltagreen.firearms.Item.Zh1TVVNUFBxfxAOc",
        "Compendium.deltagreen.firearms.Item.0Gz1jcY28Psezqrv",
      ],
      sidearm: ["Compendium.deltagreen.firearms.Item.xb73X4SjsbuYs4D7"],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.c7Vl2gFQ9Tz8uQbM",
        "Compendium.deltagreen.heavy-weapons.Item.4qygZvnzCnvbXob9",
      ],
      armor: ["Compendium.deltagreen.armor.Item.3PqRqzKL6Y3G3N0r"],
      gear: [
        "Compendium.deltagreen.equipment.Item.ifBfnUzOaG0zJA2g",
        "Compendium.deltagreen.equipment.Item.7mgA8Ftt3OF3AOrK",
        "Compendium.deltagreen.equipment.Item.CcTG7MzpryobFpBD",
      ],
      disorders: ["Compendium.deltagreen.disorders.Item.41nHy5muxdsWw4PP"],
      hyper: [],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "criminal",
    labelKey: "DG.Builder.Presets.criminal",
    fallbackLabel: "Криминал / Боевик / Контрабандист",
    defaultName: "Уличный боевик",
    occupations: [
      "Силовик криминального синдиката",
      "Торговец чёрного рынка",
      "Наёмный взломщик",
      "Решала теневого картеля",
    ],
    concepts: [
      "Опытный уголовник со связями на чёрном рынке и нелегальным стволом",
      "Холодный исполнитель грязных поручений, не задающий лишних вопросов",
    ],
    statPriority: ["str", "dex", "con", "pow", "cha", "int"],
    coreSkills: ["criminology", "firearms", "melee_weapons", "stealth"],
    secondaryPool: [
      "unarmed_combat",
      "dodge",
      "drive",
      "alertness",
      "persuade",
      "disguise",
      "search",
    ],
    typedPool: [{ group: "Craft", label: "Взлом замков" }],
    loadoutPool: {
      primary: [
        "Compendium.deltagreen.firearms.Item.Zh1TVVNUFBxfxAOc",
        "Compendium.deltagreen.firearms.Item.0Gz1jcY28Psezqrv",
      ],
      sidearm: [
        "Compendium.deltagreen.firearms.Item.mvGLbgOB9TeGBfhr",
        "Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod",
      ],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.OsW9m877sce0LdsO",
        "Compendium.deltagreen.hand-to-hand-weapons.Item.TumiVMIYL7uCGrJW",
        "Compendium.deltagreen.hand-to-hand-weapons.Item.qEM7Gz7raecORkj0",
      ],
      armor: ["Compendium.deltagreen.armor.Item.3PqRqzKL6Y3G3N0r"],
      gear: [
        "Compendium.deltagreen.equipment.Item.PDF2LOiMH8XBgxy0",
        "Compendium.deltagreen.equipment.Item.1sEsFy5N1fUtfoz9",
        "Compendium.deltagreen.equipment.Item.eK5QMOzAHY2KKd6c",
      ],
      disorders: [
        "Compendium.deltagreen.disorders.Item.ry7zcnCaL3VkoG73",
        "Compendium.deltagreen.disorders.Item.4Jx3kBoCQBXFuptb",
      ],
      hyper: [],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "investigator",
    labelKey: "DG.Builder.Presets.investigator",
    fallbackLabel: "Агент разведки / Детектив",
    defaultName: "Полевой агент",
    occupations: [
      "Следователь по особо важным делам",
      "Оперативник контрразведки",
      "Куратор выездной ячейки",
      "Инспектор криминального розыска",
    ],
    concepts: [
      "Опытный оперативник под прикрытием, умеющий давить на свидетелей и заметать следы",
      "Методичный следователь, собирающий улики быстрее местной полиции",
    ],
    statPriority: ["int", "pow", "cha", "dex", "con", "str"],
    coreSkills: ["alertness", "search", "humint", "persuade", "firearms"],
    secondaryPool: [
      "criminology",
      "stealth",
      "forensics",
      "bureaucracy",
      "law",
      "drive",
      "disguise",
      "dodge",
    ],
    typedPool: [{ group: "ForeignLanguage", label: "Английский" }],
    loadoutPool: {
      primary: [],
      sidearm: [
        "Compendium.deltagreen.firearms.Item.xb73X4SjsbuYs4D7",
        "Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod",
      ],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.u5fnrg385Z79DUK6",
      ],
      armor: ["Compendium.deltagreen.armor.Item.3PqRqzKL6Y3G3N0r"],
      gear: [
        "Compendium.deltagreen.equipment.Item.k93euuf0z12kVNp9",
        "Compendium.deltagreen.equipment.Item.PDF2LOiMH8XBgxy0",
        "Compendium.deltagreen.equipment.Item.ifBfnUzOaG0zJA2g",
        "Compendium.deltagreen.equipment.Item.E3dR7zSsPvhxCOHo",
        "Compendium.deltagreen.equipment.Item.7AqPzYo6DuwmJxxS",
      ],
      disorders: [
        "Compendium.deltagreen.disorders.Item.rWbRjZEK0wy2vMdl",
        "Compendium.deltagreen.disorders.Item.41nHy5muxdsWw4PP",
      ],
      hyper: ["builtin:tome:expedition_diary"],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "scientist",
    labelKey: "DG.Builder.Presets.scientist",
    fallbackLabel: "Учёный / Медик / ХБРЯ-специалист",
    defaultName: "Специалист биозащиты",
    occupations: [
      "Вирусолог-эпидемиолог полевой группы",
      "Судебно-медицинский эксперт",
      "Химик-радиолог ХБРЯ",
      "Военный хирург-реаниматолог",
    ],
    concepts: [
      "Полевой исследователь аномальных образцов в защитном снаряжении",
      "Хладнокровный клиницист, способный провести операцию в полевом лагере",
    ],
    statPriority: ["int", "pow", "dex", "con", "cha", "str"],
    coreSkills: ["medicine", "forensics", "first_aid", "pharmacy"],
    secondaryPool: [
      "surgery",
      "search",
      "computer_science",
      "bureaucracy",
      "psychotherapy",
      "alertness",
    ],
    typedPool: [
      { group: "Science", label: "Микробиология" },
      { group: "Science", label: "Химия и токсикология" },
    ],
    loadoutPool: {
      primary: [],
      sidearm: ["Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod"],
      melee: [],
      armor: [],
      gear: [
        "Compendium.deltagreen.equipment.Item.PMzTmt521G75As3g",
        "Compendium.deltagreen.equipment.Item.mg5eQ3kGC6RNT4do",
        "Compendium.deltagreen.equipment.Item.whjPBuaEFDGI7uDA",
        "Compendium.deltagreen.equipment.Item.W70odfcIIrVirG3e",
        "Compendium.deltagreen.equipment.Item.yO7krzvUpSm9TckD",
      ],
      disorders: ["Compendium.deltagreen.disorders.Item.RKYAePmqxZKpNxjy"],
      hyper: ["builtin:tome:encrypted_archive"],
    },
    traits: { poisonImmunity: true, regeneration: 0 },
  },
  {
    id: "analyst_hacker",
    labelKey: "DG.Builder.Presets.analyst_hacker",
    fallbackLabel: "Аналитик / Хакер / Специалист РЭБ",
    defaultName: "Оператор радиоэлектронной разведки",
    occupations: [
      "Криптоаналитик SIGINT",
      "Специалист наступательной кибербезопасности",
      "Инженер техразведки и БПЛА",
      "Системный архитектор закрытого контура",
    ],
    concepts: [
      "Мастер перехвата трафика, вскрытия сетей и контрнаблюдения",
      "Технический специалист ячейки, управляющий дронами и глушилками",
    ],
    statPriority: ["int", "dex", "pow", "con", "cha", "str"],
    coreSkills: ["computer_science", "sigint", "search", "alertness"],
    secondaryPool: [
      "accounting",
      "criminology",
      "bureaucracy",
      "stealth",
      "firearms",
      "forensics",
    ],
    typedPool: [
      { group: "Craft", label: "Микроэлектроника" },
      { group: "Science", label: "Математика и криптография" },
    ],
    loadoutPool: {
      primary: [],
      sidearm: ["Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod"],
      melee: [],
      armor: [],
      gear: [
        "Compendium.deltagreen.equipment.Item.9xdphjc63jI1ZexV",
        "Compendium.deltagreen.equipment.Item.VrQuaDxoEU53l7Sm",
        "Compendium.deltagreen.equipment.Item.NBheFrfberkcmVr3",
        "Compendium.deltagreen.equipment.Item.5pZ6utR4wP2ceQje",
        "Compendium.deltagreen.equipment.Item.aZvhwaXmjMhn54Sg",
      ],
      disorders: ["Compendium.deltagreen.disorders.Item.rWbRjZEK0wy2vMdl"],
      hyper: ["builtin:tome:encrypted_archive"],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "bureaucrat_diplomat",
    labelKey: "DG.Builder.Presets.bureaucrat_diplomat",
    fallbackLabel: "Чиновник / Юрист / Куратор ведомства",
    defaultName: "Старший советник департамента",
    occupations: [
      "Федеральный прокурор / Юрисконсульт",
      "Заместитель руководителя департамента",
      "Сотрудник дипмиссии под крышей",
      "Аудитор закрытых бюджетных программ",
    ],
    concepts: [
      "Знает все рычаги аппаратного давления, допусков и официального прикрытия",
      "Опасный кабинетный игрок, способный одним звонком закрыть или похоронить дело",
    ],
    statPriority: ["cha", "int", "pow", "con", "dex", "str"],
    coreSkills: ["bureaucracy", "law", "persuade", "humint"],
    secondaryPool: [
      "accounting",
      "history",
      "criminology",
      "alertness",
      "search",
    ],
    typedPool: [
      { group: "ForeignLanguage", label: "Французский" },
      { group: "ForeignLanguage", label: "Китайский" },
    ],
    loadoutPool: {
      primary: [],
      sidearm: ["Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod"],
      melee: [],
      armor: [],
      gear: [
        "Compendium.deltagreen.equipment.Item.k93euuf0z12kVNp9",
        "Compendium.deltagreen.equipment.Item.f5XDLNXBLg5eDBup",
        "Compendium.deltagreen.equipment.Item.PDF2LOiMH8XBgxy0",
      ],
      disorders: ["Compendium.deltagreen.disorders.Item.dygc6jfoaFp9XRAq"],
      hyper: [],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "driver_pilot",
    labelKey: "DG.Builder.Presets.driver_pilot",
    fallbackLabel: "Водитель / Пилот / Механик эвакуации",
    defaultName: "Специалист транспортной группы",
    occupations: [
      "Водитель группы оперативного вывода",
      "Пилот санитарного / чартерного вертолёта",
      "Шкипер скоростного катера",
      "Тяжёлый механик-испытатель",
    ],
    concepts: [
      "Вытащит группу из любого оцепления на пробитых колёсах",
      "Опытный пилот малых высот, привыкший летать без транспондера",
    ],
    statPriority: ["dex", "con", "pow", "int", "str", "cha"],
    coreSkills: ["drive", "heavy_machiner", "navigate", "alertness"],
    secondaryPool: [
      "firearms",
      "dodge",
      "survival",
      "first_aid",
      "athletics",
      "swim",
    ],
    typedPool: [
      { group: "Pilot", label: "Вертолёты и лёгкие самолёты" },
      { group: "Craft", label: "Автомеханика" },
    ],
    loadoutPool: {
      primary: ["Compendium.deltagreen.firearms.Item.0Gz1jcY28Psezqrv"],
      sidearm: ["Compendium.deltagreen.firearms.Item.xb73X4SjsbuYs4D7"],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.u5fnrg385Z79DUK6",
      ],
      armor: ["Compendium.deltagreen.armor.Item.3PqRqzKL6Y3G3N0r"],
      gear: [
        "Compendium.deltagreen.equipment.Item.dMoN6P6VrxsLBMNV",
        "Compendium.deltagreen.equipment.Item.CcTG7MzpryobFpBD",
        "Compendium.deltagreen.equipment.Item.NIVuFlCXVnWmEO1F",
      ],
      disorders: [],
      hyper: [],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "journalist_informant",
    labelKey: "DG.Builder.Presets.journalist_informant",
    fallbackLabel: "Журналист / Частный сыщик / Информатор",
    defaultName: "Репортёр криминальной хроники",
    occupations: [
      "Журналист-расследователь",
      "Частный детектив",
      "Местный архивариус-краевед",
      "Стрингер в зоне ЧС",
    ],
    concepts: [
      "Слишком глубоко копнул закрытую тему и собрал папку опасных фотографий",
      "Цепкий наблюдатель с диктофоном и сетью уличных информаторов",
    ],
    statPriority: ["int", "cha", "pow", "dex", "con", "str"],
    coreSkills: ["search", "persuade", "humint", "history"],
    secondaryPool: [
      "stealth",
      "disguise",
      "alertness",
      "anthropology",
      "occult",
      "computer_science",
      "dodge",
    ],
    typedPool: [{ group: "Art", label: "Репортажная фотография" }],
    loadoutPool: {
      primary: [],
      sidearm: ["Compendium.deltagreen.heavy-weapons.Item.sytkOd7n4fvez6XJ"],
      melee: [],
      armor: [],
      gear: [
        "Compendium.deltagreen.equipment.Item.RVf6Go3IwGHHLlhi",
        "Compendium.deltagreen.equipment.Item.Mjx15x0ZmWY5HhSp",
        "Compendium.deltagreen.equipment.Item.PDF2LOiMH8XBgxy0",
      ],
      disorders: ["Compendium.deltagreen.disorders.Item.Z0AIIZ11MraFZBlQ"],
      hyper: ["builtin:tome:expedition_diary"],
    },
    traits: { regeneration: 0 },
  },
  {
    id: "cultist",
    labelKey: "DG.Builder.Presets.cultist",
    fallbackLabel: "Культист / Фанатик",
    defaultName: "Адепт культа",
    occupations: [
      "Рядовой фанатик тайного братства",
      "Хранитель ритуального схрона",
      "Завербованный сектант",
      "Ночной дозорный общины",
    ],
    concepts: [
      "Одержимый служитель запретного знания, не страшащийся смерти",
      "Сломленный человек, нашедший пугающий смысл за гранью реальности",
    ],
    statPriority: ["pow", "con", "str", "dex", "int", "cha"],
    coreSkills: ["occult", "melee_weapons", "stealth", "alertness"],
    secondaryPool: [
      "firearms",
      "unarmed_combat",
      "persuade",
      "disguise",
      "survival",
      "unnatural",
    ],
    typedPool: [{ group: "Art", label: "Ритуальная каллиграфия" }],
    loadoutPool: {
      primary: ["Compendium.deltagreen.firearms.Item.Zh1TVVNUFBxfxAOc"],
      sidearm: ["Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod"],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.TvswuYGnr0Mt6aAg",
        "Compendium.deltagreen.hand-to-hand-weapons.Item.b9hKP3QHJPzk45YD",
      ],
      armor: [],
      gear: [
        "Compendium.deltagreen.equipment.Item.PDF2LOiMH8XBgxy0",
        "Compendium.deltagreen.heavy-weapons.Item.YaKLcJeROqSxA1Qp",
      ],
      disorders: [
        "Compendium.deltagreen.disorders.Item.jkW2EHu9Jtv5kbbU",
        "Compendium.deltagreen.disorders.Item.Zj3K01UNnSDzDO2J",
      ],
      hyper: ["builtin:ritual:mind_veil"],
    },
    traits: { stunFearImmunity: true, regeneration: 0 },
  },
  {
    id: "cult_priest",
    labelKey: "DG.Builder.Presets.cult_priest",
    fallbackLabel: "Жрец культа / Оператор гипергеометрии",
    defaultName: "Наставник внутреннего круга",
    occupations: [
      "Верховный проповедник ячейки",
      "Антиквар и переводчик мёртвых языков",
      "Оккультный исследователь-затворник",
      "Хранитель гримуара",
    ],
    concepts: [
      "Харизматичный лидер культа, владеющий подлинными формулами гипергеометрии",
      "Учёный с выжженным рассудком, практикующий пространственные ритуалы",
    ],
    statPriority: ["pow", "int", "cha", "con", "dex", "str"],
    coreSkills: ["occult", "persuade", "history", "anthropology", "unnatural"],
    secondaryPool: [
      "archeology",
      "humint",
      "melee_weapons",
      "stealth",
      "psychotherapy",
    ],
    typedPool: [
      { group: "ForeignLanguage", label: "Латынь" },
      { group: "ForeignLanguage", label: "Арабский" },
    ],
    loadoutPool: {
      primary: [],
      sidearm: ["Compendium.deltagreen.firearms.Item.mvGLbgOB9TeGBfhr"],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.TvswuYGnr0Mt6aAg",
      ],
      armor: [],
      gear: ["Compendium.deltagreen.equipment.Item.k93euuf0z12kVNp9"],
      disorders: [
        "Compendium.deltagreen.disorders.Item.dygc6jfoaFp9XRAq",
        "Compendium.deltagreen.disorders.Item.jkW2EHu9Jtv5kbbU",
      ],
      hyper: [
        "builtin:tome:spheres",
        "builtin:ritual:breach",
        "builtin:ritual:wither_word",
      ],
    },
    traits: { stunFearImmunity: true, regeneration: 0 },
  },
  {
    id: "civilian",
    labelKey: "DG.Builder.Presets.civilian",
    fallbackLabel: "Гражданский свидетель",
    defaultName: "Местный житель",
    occupations: [
      "Владелец придорожного мотеля",
      "Дежурный диспетчер электросети",
      "Фермер / Лесничий",
      "Преподаватель муниципального колледжа",
      "Водитель междугороднего рейса",
    ],
    concepts: [
      "Случайный очевидец операции, оказавшийся не в то время не в том месте",
      "Старожил района, знающий все заброшенные дороги и местных жителей",
    ],
    statPriority: ["con", "int", "pow", "cha", "dex", "str"],
    coreSkills: ["alertness", "drive", "search"],
    secondaryPool: [
      "first_aid",
      "persuade",
      "survival",
      "heavy_machiner",
      "accounting",
      "swim",
      "dodge",
    ],
    typedPool: [{ group: "Craft", label: "Слесарное дело и ремонт" }],
    loadoutPool: {
      primary: ["Compendium.deltagreen.firearms.Item.Zh1TVVNUFBxfxAOc"],
      sidearm: [],
      melee: [
        "Compendium.deltagreen.hand-to-hand-weapons.Item.u5fnrg385Z79DUK6",
        "Compendium.deltagreen.hand-to-hand-weapons.Item.77d2U7eSBn5AaQk7",
      ],
      armor: [],
      gear: ["Compendium.deltagreen.equipment.Item.7mgA8Ftt3OF3AOrK"],
      disorders: ["Compendium.deltagreen.disorders.Item.Z0AIIZ11MraFZBlQ"],
      hyper: [],
    },
    traits: { regeneration: 0 },
  },
]);

function pickOne(arr, rng = Math.random) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const idx = Math.min(
    arr.length - 1,
    Math.max(0, Math.floor(rng() * arr.length)),
  );
  return arr[idx];
}

function sampleUnique(arr, count, rng = Math.random) {
  const copy = [...(arr || [])];
  const out = [];
  const n = Math.min(copy.length, Math.max(0, count));
  for (let i = 0; i < n; i += 1) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function roundToFive(val, min = 10, max = 95) {
  const rounded = Math.round(val / 5) * 5;
  return Math.max(min, Math.min(max, rounded));
}

export function getNpcArchetypeProfile(archetypeId) {
  return (
    NPC_ARCHETYPE_PROFILES.find((p) => p.id === archetypeId) ??
    NPC_ARCHETYPE_PROFILES[0]
  );
}

/**
 * Roll `4D6` drop lowest (`3..18`) per Agent's Handbook p. 18.
 */
export function roll4d6DropLowest(rng = Math.random) {
  const dice = [0, 0, 0, 0].map(() => Math.floor(rng() * 6) + 1);
  dice.sort((a, b) => a - b);
  return dice[1] + dice[2] + dice[3];
}

/**
 * Generate NPC statistics (`str`, `con`, `dex`, `int`, `pow`, `cha`) using:
 * - `"smart4d6"`: rolls 6× `4D6kh3` and assigns highest rolls to the archetype's priority stats.
 * - `"strict4d6"`: rolls 6× `4D6kh3` strictly in order `STR..CHA`.
 * - `"array"`: assigns a 72-point array (`balanced`, `specialist`, `extreme`) by archetype priority.
 *
 * Applies threat tier modifier (`civilian: -1`, `regular: 0`, `veteran: +1`, `elite: +2`) clamped to `3..18`.
 */
export function generateNpcStats({
  mode = "smart4d6",
  arrayId = "specialist",
  archetypeId = "specops",
  tierId = "regular",
  rng = Math.random,
} = {}) {
  const profile = getNpcArchetypeProfile(archetypeId);
  const tier = NPC_THREAT_TIERS[tierId] ?? NPC_THREAT_TIERS.regular;
  const delta = tier.statDelta || 0;
  const statKeys = ["str", "con", "dex", "int", "pow", "cha"];
  const clampStat = (v) => Math.max(3, Math.min(18, Math.trunc(v)));

  if (mode === "strict4d6") {
    const out = {};
    for (const k of statKeys) {
      out[k] = clampStat(roll4d6DropLowest(rng) + delta);
    }
    return out;
  }

  let pool;
  if (mode === "array") {
    const arr =
      NPC_STAT_ARRAYS[arrayId]?.values ?? NPC_STAT_ARRAYS.specialist.values;
    pool = [...arr];
  } else {
    pool = statKeys.map(() => roll4d6DropLowest(rng)).sort((a, b) => b - a);
  }

  // Slight natural swap between adjacent priority pairs (30% chance) so two generated NPCs aren't identical
  const priority = [...profile.statPriority];
  if (rng() < 0.3 && priority.length >= 2) {
    [priority[0], priority[1]] = [priority[1], priority[0]];
  }
  if (rng() < 0.3 && priority.length >= 4) {
    [priority[2], priority[3]] = [priority[3], priority[2]];
  }

  const out = {};
  priority.forEach((statKey, idx) => {
    out[statKey] = clampStat((pool[idx] ?? 10) + delta);
  });
  return out;
}

/**
 * Randomly permute the 6 existing stat values across `str..cha`.
 */
export function shuffleStatsObject(stats = {}, rng = Math.random) {
  const keys = ["str", "con", "dex", "int", "pow", "cha"];
  const vals = keys.map((k) => Number(stats[k]) || 10);
  for (let i = vals.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [vals[i], vals[j]] = [vals[j], vals[i]];
  }
  const out = {};
  keys.forEach((k, idx) => {
    out[k] = vals[idx];
  });
  return out;
}

/**
 * Generate Distinguishing Features for notable stats (`<= 8` or `>= 13`) per Agent's Handbook p. 19.
 */
export function generateDistinguishingFeatures(stats = {}, rng = Math.random) {
  const features = {};
  for (const k of ["str", "con", "dex", "int", "pow", "cha"]) {
    const val = Number(stats[k]) || 10;
    const table = DISTINGUISHING_FEATURES_BY_STAT[k];
    if (val >= 13 && table?.high?.length) {
      features[k] = pickOne(table.high, rng);
    } else if (val <= 8 && table?.low?.length) {
      features[k] = pickOne(table.low, rng);
    } else {
      features[k] = "";
    }
  }
  return features;
}

/**
 * Compute live derived NPC stats (`hp`, `wp`, `san`, `breakingPoint`, `statSum`).
 */
export function computeNpcDerivedPreview(stats = {}, unnaturalProf = 0) {
  const str = Number(stats.str) || 10;
  const con = Number(stats.con) || 10;
  const dex = Number(stats.dex) || 10;
  const int = Number(stats.int) || 10;
  const pow = Number(stats.pow) || 10;
  const cha = Number(stats.cha) || 10;

  const hp = Math.max(1, Math.ceil((str + con) / 2));
  const wp = Math.max(1, pow);
  const maxSan = Math.max(0, 99 - (Number(unnaturalProf) || 0));
  const san = Math.min(maxSan, pow * 5);
  const breakingPoint = Math.max(0, san - pow);
  const statSum = str + con + dex + int + pow + cha;

  return {
    hp,
    wp,
    san,
    maxSan,
    sanMax: maxSan,
    breakingPoint,
    bp: breakingPoint,
    statSum,
  };
}

/**
 * Generate a full NPC identity & dossier (`name`, `profession`, `shortDescription`, `secretHook`).
 * Default `namePool` is `"ru"` (Russian / CIS) per user specification!
 */
export function generateNpcDossier({
  archetypeId = "specops",
  namePool = "ru",
  withCallsign = false,
  rng = Math.random,
} = {}) {
  const profile = getNpcArchetypeProfile(archetypeId);
  const pool = NPC_NAME_POOLS[namePool] ?? NPC_NAME_POOLS.ru;
  const isFemale = rng() < 0.35;
  const first =
    pickOne(isFemale ? pool.femaleFirst : pool.maleFirst, rng) || "Алексей";
  const last =
    pickOne(isFemale ? pool.femaleLast : pool.maleLast, rng) || "Волков";
  const callsign = withCallsign ? pickOne(pool.callsigns, rng) : null;

  const name = callsign ? `${first} «${callsign}» ${last}` : `${first} ${last}`;
  const profession = pickOne(profile.occupations, rng) || profile.fallbackLabel;
  const shortDescription = pickOne(profile.concepts, rng) || "";
  const secretHook = pickOne(NPC_SECRET_HOOKS, rng) || "";

  return { name, profession, shortDescription, secretHook };
}

/**
 * Generate randomized NPC skills & typed skills for an archetype + threat tier.
 */
export function generateNpcSkillsForArchetype({
  archetypeId = "specops",
  tierId = "regular",
  rng = Math.random,
} = {}) {
  const profile = getNpcArchetypeProfile(archetypeId);
  const tier = NPC_THREAT_TIERS[tierId] ?? NPC_THREAT_TIERS.regular;
  const [cMin, cMax] = tier.coreRange;
  const [sMin, sMax] = tier.secondaryRange;

  const skills = {};
  for (const sk of profile.coreSkills) {
    if (sk === "unnatural") {
      skills.unnatural =
        archetypeId === "cult_priest" ? 20 + Math.floor(rng() * 3) * 5 : 10;
    } else {
      const raw = cMin + rng() * (cMax - cMin);
      skills[sk] = roundToFive(raw, 20, 95);
    }
  }

  const secCount = Math.min(
    profile.secondaryPool.length,
    2 + Math.floor(rng() * 3),
  );
  for (const sk of sampleUnique(profile.secondaryPool, secCount, rng)) {
    if (sk === "unnatural") {
      skills.unnatural = 5 + Math.floor(rng() * 3) * 5;
    } else {
      const raw = sMin + rng() * (sMax - sMin);
      skills[sk] = roundToFive(raw, 20, 85);
    }
  }

  const typedSkills = [];
  if (profile.typedPool?.length && rng() < 0.75) {
    const chosenTyped = pickOne(profile.typedPool, rng);
    if (chosenTyped) {
      typedSkills.push({
        group: chosenTyped.group,
        label: chosenTyped.label,
        proficiency: roundToFive(sMin + rng() * (sMax - sMin), 30, 80),
      });
    }
  }

  return { skills, typedSkills };
}

/**
 * Roll a randomized list of Compendium UUIDs / built-in hypergeometry UIDs for an NPC's loadout.
 */
export function rollRandomLoadoutUuids({
  archetypeId = "specops",
  tierId = "regular",
  includeDisorder = false,
  includeHypergeometry = false,
  rng = Math.random,
} = {}) {
  const profile = getNpcArchetypeProfile(archetypeId);
  const tier = NPC_THREAT_TIERS[tierId] ?? NPC_THREAT_TIERS.regular;
  const lp = profile.loadoutPool ?? {};
  const picks = [];

  if (lp.primary?.length && (tierId !== "civilian" || rng() < 0.35)) {
    const p = pickOne(lp.primary, rng);
    if (p) picks.push({ uid: p, equipped: true, quantity: 1 });
  }
  if (lp.sidearm?.length) {
    const s = pickOne(lp.sidearm, rng);
    if (s) picks.push({ uid: s, equipped: true, quantity: 1 });
  }
  if (lp.melee?.length && rng() < 0.75) {
    const m = pickOne(lp.melee, rng);
    if (m) picks.push({ uid: m, equipped: true, quantity: 1 });
  }
  if (lp.armor?.length && tierId !== "civilian") {
    const a = pickOne(lp.armor, rng);
    if (a) picks.push({ uid: a, equipped: true, quantity: 1 });
    if (tierId === "elite" && lp.armor.length > 1) {
      picks.push({ uid: lp.armor[1], equipped: true, quantity: 1 });
    }
  }
  if (lp.gear?.length) {
    const gearPicks = sampleUnique(lp.gear, tier.extraGearCount, rng);
    for (const g of gearPicks) {
      picks.push({ uid: g, equipped: true, quantity: 1 });
    }
  }

  if (includeDisorder) {
    const disPool = lp.disorders?.length
      ? lp.disorders
      : [
          "Compendium.deltagreen.disorders.Item.gA0MbJCaqd6HIpeg",
          "Compendium.deltagreen.disorders.Item.rWbRjZEK0wy2vMdl",
          "Compendium.deltagreen.disorders.Item.41nHy5muxdsWw4PP",
        ];
    const d = pickOne(disPool, rng);
    if (d) picks.push({ uid: d, equipped: true, quantity: 1 });
  }

  if (includeHypergeometry || archetypeId === "cult_priest") {
    const hPool = lp.hyper?.length
      ? lp.hyper
      : [
          "builtin:tome:expedition_diary",
          "builtin:ritual:mind_veil",
          "builtin:ritual:breach",
        ];
    const count = archetypeId === "cult_priest" ? 2 : 1;
    for (const h of sampleUnique(hPool, count, rng)) {
      picks.push({ uid: h, equipped: true, quantity: 1 });
    }
  }

  return picks;
}

/**
 * Create a varied clone of a wizard NPC state for batch squad spawning (`1..5` NPCs).
 * Member `#0` uses the exact configured preview state (unless unnamed); members `#1..N-1`
 * receive distinct names, `±1..2` stat variation, and `±5%` skill variation!
 */
export function createVariedSquadMemberState(
  baseState,
  memberIndex = 0,
  optionsOrRng = Math.random,
) {
  const rng =
    typeof optionsOrRng === "function"
      ? optionsOrRng
      : optionsOrRng?.rng ?? Math.random;
  const usedNames =
    typeof optionsOrRng === "object" && optionsOrRng?.usedNames instanceof Set
      ? optionsOrRng.usedNames
      : null;

  const clone = JSON.parse(JSON.stringify(baseState));
  if (memberIndex === 0) return clone;

  const culture = clone.nameCulture || clone.namePool || "ru";
  const withCallsign = Boolean(clone.includeCallsign ?? clone.withCallsign);

  if (!clone.locks?.dossier) {
    let chosenDossier = null;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const candidate = generateNpcDossier({
        archetypeId: clone.presetId || "specops",
        namePool: culture,
        withCallsign,
        rng,
      });
      chosenDossier = candidate;
      if (!usedNames || !usedNames.has(candidate.name)) {
        if (usedNames) usedNames.add(candidate.name);
        break;
      }
    }
    if (chosenDossier) {
      clone.name = chosenDossier.name;
      clone.npcHook = chosenDossier.secretHook;
      clone.secretHook = chosenDossier.secretHook;
    }
  } else {
    clone.name = `${clone.name} #${memberIndex + 1}`;
  }

  if (!clone.locks?.stats) {
    for (const k of ["str", "con", "dex", "int", "pow", "cha"]) {
      const shift = Math.floor(rng() * 5) - 2; // -2..+2
      clone.stats[k] = Math.max(
        3,
        Math.min(18, (Number(clone.stats[k]) || 10) + shift),
      );
    }
    const feats = generateDistinguishingFeatures(clone.stats, rng);
    clone.npcStatFeatures = feats;
    clone.distinguishingFeatures = feats;
  }

  if (!clone.locks?.skills) {
    for (const [sk, val] of Object.entries(clone.npcSkills ?? {})) {
      if (Number(val) > 0 && sk !== "unnatural") {
        const step = (Math.floor(rng() * 3) - 1) * 5; // -5, 0, +5
        clone.npcSkills[sk] = Math.max(10, Math.min(95, Number(val) + step));
      }
    }
  }

  return clone;
}
