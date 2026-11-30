import { NPC_BUILT_IN_HYPERGEOMETRY } from "./npc-generator-tables.js";

export const BUILDER_ITEM_PACK_DEFS = /** @type {const} */ ([
  { packId: "deltagreen.firearms", category: "firearms" },
  { packId: "deltagreen.hand-to-hand-weapons", category: "melee" },
  { packId: "deltagreen.heavy-weapons", category: "heavy" },
  { packId: "deltagreen.armor", category: "armor" },
  { packId: "deltagreen.equipment", category: "equipment" },
  { packId: "deltagreen.disorders", category: "disorder" },
]);

export const BUILDER_CATALOG_CATEGORIES = /** @type {const} */ ([
  "all",
  "firearms",
  "melee",
  "heavy",
  "armor",
  "equipment",
  "hypergeometry",
  "disorder",
  "world",
]);

/**
 * Built-in offline fallback entries for core compendium UUIDs used by random loadout tables
 * when running outside a live Foundry world (e.g. unit tests or before packs finish indexing).
 */
const BUILT_IN_COMPENDIUM_FALLBACKS = /** @type {const} */ ([
  {
    uid: "Compendium.deltagreen.firearms.Item.42sHG2tugOGgtFLK",
    category: "firearms",
    name: "Винтовка / карабин (лёгкая)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/ak47.svg",
    expense: "Standard",
    itemPayload: {
      name: "Винтовка / карабин (лёгкая)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/ak47.svg",
      system: {
        description:
          "<p><strong>ОГРАНИЧЕННЫЙ ОБОРОТ ПРИ НАЛИЧИИ АВТОМАТИЧЕСКОГО ОГНЯ.</strong> При стрельбе очередями используйте показатель Смертельности (10%). Примеры (5,56 мм НАТО, 5,45×39 мм, 7,62×39 мм): AR-15 / M4, АК-74, АКМ, Steyr AUG.</p>",
        skill: "firearms",
        range: "100 м",
        damage: "1D12",
        armorPiercing: 3,
        lethality: 10,
        killRadius: "Н/Д",
        ammo: "30/30",
        expense: "Standard",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
        fireModes: "auto",
        activeFireMode: "single",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.firearms.Item.0Gz1jcY28Psezqrv",
    category: "firearms",
    name: "Пистолет-пулемёт (ПП)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/spectre-m4.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Пистолет-пулемёт (ПП)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/spectre-m4.svg",
      system: {
        description:
          "<p><strong>ОГРАНИЧЕННЫЙ ОБОРОТ ПРИ НАЛИЧИИ АВТОМАТИЧЕСКОГО ОГНЯ.</strong> При стрельбе очередями используйте показатель Смертельности (10%).</p>\n<p>Примеры (5,7×28 мм, 9×19 мм, .45 ACP): B&amp;T MP9, FN P90, H&amp;K MP5, IMI Uzi, KRISS Vector, MAC-Ingram M10.</p>",
        skill: "firearms",
        range: "50 м",
        damage: "1D10",
        armorPiercing: 0,
        lethality: 10,
        killRadius: "",
        ammo: "30/30",
        expense: "Unusual",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
        fireModes: "auto",
        activeFireMode: "single",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.firearms.Item.5JoNQn7l3KiOAHlE",
    category: "firearms",
    name: "Винтовка (тяжёлая)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/lee-enfield.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Винтовка (тяжёлая)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/lee-enfield.svg",
      system: {
        description:
          "<p><strong>ОГРАНИЧЕННЫЙ ОБОРОТ ПРИ НАЛИЧИИ АВТОМАТИЧЕСКОГО ОГНЯ.</strong> При стрельбе очередями используйте показатель Смертельности (10%). Примеры (7,62 мм НАТО, 7,62×54 мм R, .30-06): H&amp;K G3, FN FAL, СВД, M1 Garand, Remington Model 700 (M24).</p>",
        skill: "firearms",
        range: "150 м",
        damage: "1D12+2",
        armorPiercing: 3,
        lethality: 10,
        killRadius: "Н/Д",
        ammo: "20/20",
        expense: "Unusual",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
        fireModes: "auto",
        activeFireMode: "single",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.firearms.Item.xb73X4SjsbuYs4D7",
    category: "firearms",
    name: "Средний пистолет",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/glock.svg",
    expense: "Standard",
    itemPayload: {
      name: "Средний пистолет",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/glock.svg",
      system: {
        description:
          "<p>Ёмкость барабана револьвера: 6. Примеры (9×19 мм, .40 S&amp;W, .45 ACP): Beretta 92FS (M9), Colt M1911A1, Glock 17, Glock 22, SIG Sauer P226.</p>",
        skill: "firearms",
        range: "15 м",
        damage: "1D10",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "20",
        expense: "Standard",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.firearms.Item.mvGLbgOB9TeGBfhr",
    category: "firearms",
    name: "Тяжёлый пистолет",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/desert-eagle.svg",
    expense: "Standard",
    itemPayload: {
      name: "Тяжёлый пистолет",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/desert-eagle.svg",
      system: {
        description:
          "<p>Ёмкость барабана револьвера: 6 (магазин обычно на 8 патронов). Примеры (10×25 мм Auto, .357 Magnum, .44 Magnum, .50 AE): Colt Delta Elite, Glock 20, S&amp;W Model 13, Desert Eagle.</p>",
        skill: "firearms",
        range: "20 м",
        damage: "1D12",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "20",
        expense: "Standard",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.TvswuYGnr0Mt6aAg",
    category: "melee",
    name: "Боевой кинжал",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/bowie-knife.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Боевой кинжал",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/bowie-knife.svg",
      system: {
        description: "<p>Боевой или охотничий нож с фиксированным клинком.</p>",
        skill: "melee_weapons",
        range: "0 м",
        damage: "1D6",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.armor.Item.Yc0n7fZZJaDKW7J1",
    category: "armor",
    name: "Тактический бронежилет",
    type: "armor",
    img: "systems/deltagreen/assets/icons/kevlar-vest.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Тактический бронежилет",
      type: "armor",
      img: "systems/deltagreen/assets/icons/kevlar-vest.svg",
      system: {
        description:
          "<p>Армейский бронежилет или жилет спецподразделений с бронепластинами. Скрытое ношение невозможно.</p>",
        protection: 5,
        equipped: true,
        expense: "Unusual",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.armor.Item.h8KAJDpLe03y2qWK",
    category: "armor",
    name: "Кевларовый шлем",
    type: "armor",
    img: "systems/deltagreen/assets/icons/helmet.svg",
    expense: "Standard",
    itemPayload: {
      name: "Кевларовый шлем",
      type: "armor",
      img: "systems/deltagreen/assets/icons/helmet.svg",
      system: {
        description:
          "<p>Прибавляет свой показатель защиты (+1) к любой другой броне. Скрытое ношение невозможно.</p>",
        protection: 1,
        equipped: true,
        expense: "Standard",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.NIVuFlCXVnWmEO1F",
    category: "equipment",
    name: "Тактическая аптечка первой помощи (IFAK / травмоукладка)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Тактическая аптечка первой помощи (IFAK / травмоукладка)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
      system: {
        name: "",
        description:
          "<p>Кровоостанавливающие турникеты CAT, гемостатические бинты, окклюзионные пластыри при проникающих ранениях груди, декомпрессионная игла и обезболивающее. Даёт бонус <strong>+20% к проверке Первой помощи</strong> (до 4 применений, стр. 102).</p>",
        equipped: true,
        expense: "Incidental",
        uses: {
          value: 4,
          max: 4,
        },
        skillBonus: {
          skill: "first_aid",
          bonus: 20,
          consumeUse: true,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.CcTG7MzpryobFpBD",
    category: "equipment",
    name: "Зашифрованная тактическая рация (AES-256 / AN/PRC-152)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/walkie-talkie.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Зашифрованная тактическая рация (AES-256 / AN/PRC-152)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/walkie-talkie.svg",
      system: {
        name: "",
        description:
          "<p>Ударопрочная влагозащищённая УКВ/ДМВ радиостанция со стойким криптографическим шифрованием голоса и ларингофоном/гарнитурой скрытого ношения. Дальность 5–15 км на пересечённой местности; перехват без ключей требует сложной проверки <strong>Радиоэлектронной разведки (−40%)</strong> (стр. 100).</p>",
        equipped: true,
        expense: "Unusual",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.mg5eQ3kGC6RNT4do",
    category: "equipment",
    name: "Военный противогаз РХБЗ (M50 / ПМК)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/gas-mask.svg",
    expense: "Standard",
    itemPayload: {
      name: "Военный противогаз РХБЗ (M50 / ПМК)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/gas-mask.svg",
      system: {
        name: "",
        description:
          "<p>Защищает органы дыхания и глаза от слезоточивого газа (CS/OC), дыма, радиоактивной пыли, спор и большинства боевых отравляющих веществ при исправной фильтрующей коробке; накладывает штраф −10% к обзору/Бдительности по усмотрению Куратора (стр. 96, 102).</p>",
        equipped: false,
        expense: "Standard",
        uses: {
          value: 4,
          max: 4,
        },
        skillBonus: {
          skill: "",
          bonus: 0,
          consumeUse: false,
        },
        respiratoryProtection: true,
      },
      effects: [
        {
          _id: "dgEffGasMaskM501",
          name: "Противогаз РХБЗ (−10% обзор, защита дыхания)",
          img: "systems/deltagreen/assets/icons/gas-mask.svg",
          description:
            "<p>Защищает органы дыхания и глаза от аэрозолей CS/OC и дыма; ограничивает периферийный обзор и речь (−10% к проверкам навыков).</p>",
          transfer: true,
          disabled: false,
          duration: {},
          statuses: [],
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-10",
                phase: "final",
              },
            ],
          },
          flags: {},
          sort: 0,
          _key: "!items.effects!mg5eQ3kGC6RNT4do.dgEffGasMaskM501",
        },
      ],
      flags: {
        deltagreen: {
          grantedTraits: {
            gasImmunity: true,
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.wLlCX5Lg4g1gbNFp",
    category: "equipment",
    name: "Очки ночного видения поколения III+ (AN/PVS-14 / PVS-31)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/goggles.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Очки ночного видения поколения III+ (AN/PVS-14 / PVS-31)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/goggles.svg",
      system: {
        name: "",
        description:
          "<p>Армейский прибор ночного видения на шлем или оголовье: снимает штрафы за темноту при наличии хотя бы звёздного света или ИК-подсветки, а также позволяет видеть инфракрасные лазерные целеуказатели. Внезапная яркая вспышка (например, светошумовая граната) может временно ослепить оператора (стр. 101).</p>",
        equipped: true,
        expense: "Unusual",
      },
      flags: {
        deltagreen: {
          grantedTraits: {
            blindImmunity: true,
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.heavy-weapons.Item.uVEEIKE5P5usGpKK",
    category: "heavy",
    name: "Светошумовая граната (M84)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/flash-bang-grenade.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Светошумовая граната (M84)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/flash-bang-grenade.svg",
      system: {
        name: "",
        description:
          "<p>Ослепительная вспышка (1,5 млн кандел) и звуковой удар (170 дБ). Все цели в радиусе поражения проходят проверку <strong>ВЫН×5</strong> (с штрафом −20%, если граната сработала в закрытом помещении; беруши и защитные очки нивелируют штраф) или оказываются <strong>оглушены</strong> на 1d6 ходов (стр. 96–97).</p>",
        skill: "athletics",
        skillModifier: 0,
        customSkillTarget: 50,
        range: "20 м",
        damage: "",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "10 м (5 м в помещении)",
        ammo: "1",
        expense: "Incidental",
        equipped: true,
      },
      effects: [
        {
          _id: "dgEffFlashbang01",
          name: "Оглушён светошумовой гранатой (−40%)",
          img: "systems/deltagreen/assets/icons/flash-bang-grenade.svg",
          description:
            "<p>Ослепляющая вспышка и контузия слуха на 1d6 ходов (при провале ВЫН×5): статус «Оглушён» и штраф −40% ко всем проверкам.</p>",
          transfer: false,
          disabled: false,
          duration: {
            value: 4,
            units: "rounds",
          },
          statuses: ["dg-stunned"],
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-40",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-40",
                phase: "final",
              },
            ],
          },
          flags: {},
          sort: 0,
          _key: "!items.effects!uVEEIKE5P5usGpKK.dgEffFlashbang01",
        },
      ],
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.gA0MbJCaqd6HIpeg",
    category: "disorder",
    name: "Утраченная мотивация (ПТСР)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (ПТСР)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Посттравматическое стрессовое расстройство (ПТСР)",
        description:
          "<p><strong>Источник:</strong> Насилие (стр. 71).</p><p>Навязчивые флешбэки, ночные кошмары и эмоциональное оцепенение после смертельной опасности. При <strong>Обострении</strong> агент либо бурно и агрессивно реагирует на мнимую угрозу, видимую только ему, либо замыкается в себе со штрафом <strong>−20% ко всем навыкам</strong>.</p>",
        disorder: "ptsd",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff17gA0MbJCa",
          name: "Обострение: Посттравматическое стрессовое расстройство (ПТСР)",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Насилие (стр. 71).</p><p>Навязчивые флешбэки, ночные кошмары и эмоциональное оцепенение после смертельной опасности. При <strong>Обострении</strong> агент либо бурно и агрессивно реагирует на мнимую угрозу, видимую только ему, либо замыкается в себе со штрафом <strong>−20% ко всем навыкам</strong>.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "ptsd",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!gA0MbJCaqd6HIpeg.DsrEff17gA0MbJCa",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "ptsd",
            badge: "−20% к проверкам",
            triggerSources: ["violence"],
            triggerTags: ["gore", "loud_noise", "firefight", "trauma"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.firearms.Item.Zh1TVVNUFBxfxAOc",
    category: "firearms",
    name: "Дробовик (дробь)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/sawed-off-shotgun.svg",
    expense: "Standard",
    itemPayload: {
      name: "Дробовик (дробь)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/sawed-off-shotgun.svg",
      system: {
        description:
          "<p>Бонус +20% к попаданию на всех дистанциях; броня цели против дроби удваивается. Полный урон (2D8) до 20 м; 1D8 от 21 до 50 м; 1D4 свыше 50 м.</p>\n<p>Примеры (12-й калибр): Mossberg Model 500, Remington Model 870, Ruger Red Label (двустволка: 2 патрона).</p>",
        skill: "firearms",
        range: "50 м",
        damage: "2d10",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "20",
        expense: "Standard",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.c7Vl2gFQ9Tz8uQbM",
    category: "melee",
    name: "Полицейская дубинка",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/telescopic-baton.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Полицейская дубинка",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/telescopic-baton.svg",
      system: {
        description: "",
        skill: "melee_weapons",
        range: "0 м",
        damage: "1D6",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "Н/Д",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.heavy-weapons.Item.4qygZvnzCnvbXob9",
    category: "heavy",
    name: "Дистанционный электрошокер (Taser X26 / X2)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/electroshock.svg",
    expense: "Standard",
    itemPayload: {
      name: "Дистанционный электрошокер (Taser X26 / X2)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/electroshock.svg",
      system: {
        name: "",
        description:
          "<p>Выстреливает два электрода на проводах до 4–7 метров; контактный электрошокер требует проверки <strong>ЛВК×5</strong> вплотную. Цель проходит проверку <strong>ВЫН×5 со штрафом −20%</strong> или оказывается парализована (оглушена) на 1d6 ходов (стр. 96).</p>",
        skill: "firearms",
        skillModifier: 0,
        customSkillTarget: 50,
        range: "4 м",
        damage: "",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "Н/Д",
        ammo: "2",
        expense: "Standard",
        equipped: true,
      },
      effects: [
        {
          _id: "dgEffTaserStun01",
          name: "Шоковый разряд тазера (−40%)",
          img: "systems/deltagreen/assets/icons/electroshock.svg",
          description:
            "<p>Парализующий разряд тазера на 1d6 ходов (при провале ВЫН×5 −20%): оглушение и штраф −40% ко всем проверкам.</p>",
          transfer: false,
          disabled: false,
          duration: {
            value: 4,
            units: "rounds",
          },
          statuses: ["dg-stunned"],
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-40",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-40",
                phase: "final",
              },
            ],
          },
          flags: {},
          sort: 0,
          _key: "!items.effects!4qygZvnzCnvbXob9.dgEffTaserStun01",
        },
      ],
    },
  },
  {
    uid: "Compendium.deltagreen.armor.Item.3PqRqzKL6Y3G3N0r",
    category: "armor",
    name: "Кевларовый жилет",
    type: "armor",
    img: "systems/deltagreen/assets/icons/kevlar.svg",
    expense: "Standard",
    itemPayload: {
      name: "Кевларовый жилет",
      type: "armor",
      img: "systems/deltagreen/assets/icons/kevlar.svg",
      system: {
        description:
          "<p>Если надет под верхней одеждой, заметить его можно только при успешной проверке Бдительности.</p>",
        protection: 3,
        equipped: true,
        expense: "Standard",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.ifBfnUzOaG0zJA2g",
    category: "equipment",
    name: "Стальные наручники / пачка силовых стяжек",
    type: "gear",
    img: "systems/deltagreen/assets/icons/handcuffs.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Стальные наручники / пачка силовых стяжек",
      type: "gear",
      img: "systems/deltagreen/assets/icons/handcuffs.svg",
      system: {
        name: "",
        description:
          "<p>Штатное средство сковывания задержанных (предел прочности сопоставим с проверкой СИЛ×5 со штрафом −40% или требует ключа/ножа/отмычки, стр. 102).</p>",
        equipped: true,
        expense: "Incidental",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.7mgA8Ftt3OF3AOrK",
    category: "equipment",
    name: "Ударопрочный тактический фонарь (1000+ люмен)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/flashlight.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Ударопрочный тактический фонарь (1000+ люмен)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/flashlight.svg",
      system: {
        name: "",
        description:
          "<p>Ручной или подствольный светодиодный фонарь с режимом ослепляющего стробоскопа (стр. 102).</p>",
        equipped: true,
        expense: "Incidental",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.41nHy5muxdsWw4PP",
    category: "disorder",
    name: "Утраченная мотивация (Расстройство сна)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Расстройство сна)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Расстройство сна",
        description:
          "<p><strong>Источник:</strong> Насилие или Сверхъестественное (стр. 71–72).</p><p>Каждый раз, когда агент пытается уснуть, он проходит проверку <strong>ОР</strong>. При провале его будят кошмары и паника: он не способен отдохнуть и не восстанавливает Очки Воли в течение 24 часов, рискуя быстро впасть в <strong>Истощение</strong> (стр. 47).</p>",
        disorder: "sleepDisorder",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff1841nHy5mu",
          name: "Обострение: Расстройство сна",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Насилие или Сверхъестественное (стр. 71–72).</p><p>Каждый раз, когда агент пытается уснуть, он проходит проверку <strong>ОР</strong>. При провале его будят кошмары и паника: он не способен отдохнуть и не восстанавливает Очки Воли в течение 24 часов, рискуя быстро впасть в <strong>Истощение</strong> (стр. 47).</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: [],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "sleepDisorder",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!41nHy5muxdsWw4PP.DsrEff1841nHy5mu",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "sleepDisorder",
            badge: "Отдых: тест ОР",
            triggerSources: ["violence", "unnatural"],
            triggerTags: ["sleep", "rest", "nightmare"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.firearms.Item.7TSuCYbhLeHIRpod",
    category: "firearms",
    name: "Лёгкий пистолет",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/walther-ppk.svg",
    expense: "Standard",
    itemPayload: {
      name: "Лёгкий пистолет",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/walther-ppk.svg",
      system: {
        description:
          "<p>Ёмкость барабана револьвера: 6. Примеры (.22 LR, .32 ACP, .380 ACP, .38 Special): S&amp;W Model 36 Chief’s Special, Walther PPK, ПСМ.</p>",
        skill: "firearms",
        range: "10 м",
        damage: "1D8",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "20",
        expense: "Standard",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.OsW9m877sce0LdsO",
    category: "melee",
    name: "Нож",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/switchblade.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Нож",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/switchblade.svg",
      system: {
        description: "<p>Складной, кухонный или карманный нож.</p>",
        skill: "melee_weapons",
        range: "0 м",
        damage: "1D4",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.TumiVMIYL7uCGrJW",
    category: "melee",
    name: "Кастет",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/brass-knuckles.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Кастет",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/brass-knuckles.svg",
      system: {
        description: "<p>Или тяжёлые ботинки со стальным носком.</p>",
        skill: "unarmed_combat",
        range: "0 м",
        damage: "1D4",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "Н/Д",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.qEM7Gz7raecORkj0",
    category: "melee",
    name: "Бейсбольная бита",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/baseball-bat.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Бейсбольная бита",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/baseball-bat.svg",
      system: {
        description: "",
        skill: "melee_weapons",
        range: "0 м",
        damage: "1D8",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "Н/Д",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.PDF2LOiMH8XBgxy0",
    category: "equipment",
    name: "Одноразовый предоплаченный телефон («Бёрнер»)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/phone.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Одноразовый предоплаченный телефон («Бёрнер»)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/phone.svg",
      system: {
        name: "",
        description:
          "<p>Дешёвый кнопочный телефон или смартфон, купленный за наличные без привязки к паспорту. Базовый инструмент ячеек «Дельта Грин» для связи между оперативниками и куратором; после операции аккумулятор извлекается, а аппарат уничтожается (стр. 100).</p>",
        equipped: true,
        expense: "Incidental",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.1sEsFy5N1fUtfoz9",
    category: "equipment",
    name: "Набор отмычек / пистолет-отмычка",
    type: "gear",
    img: "systems/deltagreen/assets/icons/lockpick-kit.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Набор отмычек / пистолет-отмычка",
      type: "gear",
      img: "systems/deltagreen/assets/icons/lockpick-kit.svg",
      system: {
        name: "",
        description:
          "<p>Профессиональный слесарный набор натяжителей, крючков и бампинг-ключей для бесшумного вскрытия механических цилиндровых и сувальдных замков с помощью <strong>Ремесла (Слесарное дело)</strong> (в ряде штатов хранение без лицензии незаконно, стр. 102).</p>",
        equipped: true,
        expense: "Incidental",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "craft",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.eK5QMOzAHY2KKd6c",
    category: "equipment",
    name: "Тактический глушитель (ПБС)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/suppressor.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Тактический глушитель (ПБС)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/suppressor.svg",
      system: {
        name: "",
        description:
          "<p>Гасит дульную вспышку и снижает звук выстрела пистолета или карабина (с дозвуковым боеприпасом — до щелчка затвора). На дистанции свыше 20–30 м проверка <strong>Бдительности</strong> на определение направления выстрела проходит со штрафом <strong>−20% / −40%</strong>. В США требует регистрации ATF или нелегального приобретения (стр. 101).</p>",
        equipped: true,
        expense: "Unusual",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.ry7zcnCaL3VkoG73",
    category: "disorder",
    name: "Утраченная мотивация (Зависимость)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Зависимость)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Зависимость (алкоголь, седативные, опиоиды)",
        description:
          "<p><strong>Источник:</strong> Насилие или Беспомощность (стр. 70 «Справочника агента»).</p><p>Непреодолимая потребность в веществе или деструктивной привычке ради притупления травмы. Если агент в течение 24 часов не удовлетворяет зависимость, он получает штраф <strong>−20% ко всем проверкам</strong>, пока не сорвётся. При провале проверки ОР на триггер агент идёт на безрассудные шаги ради дозы или выпивки.</p>",
        disorder: "addiction",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff01ry7zcnCa",
          name: "Обострение: Зависимость (алкоголь, седативные, опиоиды)",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Насилие или Беспомощность (стр. 70 «Справочника агента»).</p><p>Непреодолимая потребность в веществе или деструктивной привычке ради притупления травмы. Если агент в течение 24 часов не удовлетворяет зависимость, он получает штраф <strong>−20% ко всем проверкам</strong>, пока не сорвётся. При провале проверки ОР на триггер агент идёт на безрассудные шаги ради дозы или выпивки.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "addiction",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!ry7zcnCaL3VkoG73.DsrEff01ry7zcnCa",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "addiction",
            badge: "−20% к проверкам",
            triggerSources: ["violence", "helplessness", "unnatural"],
            triggerTags: ["deprivation", "temptation", "stress"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.4Jx3kBoCQBXFuptb",
    category: "disorder",
    name: "Утраченная мотивация (Приступы гнева)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Приступы гнева)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Приступы гнева (синдром эпизодического нарушения контроля)",
        description:
          "<p><strong>Источник:</strong> Насилие (стр. 70).</p><p>Вспышки слепой, неконтролируемой ярости, непропорциональные поводу. При <strong>Обострении</strong> агент взрывается агрессией и набрасывается на предполагаемый источник раздражения или ближайших людей/предметы (аналогично реакции «Сражайся»), пока не будет остановлен или не придёт в себя.</p>",
        disorder: "intermittentExplosiveDisorder",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff104Jx3kBoC",
          name: "Обострение: Приступы гнева (синдром эпизодического нарушения контроля)",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Насилие (стр. 70).</p><p>Вспышки слепой, неконтролируемой ярости, непропорциональные поводу. При <strong>Обострении</strong> агент взрывается агрессией и набрасывается на предполагаемый источник раздражения или ближайших людей/предметы (аналогично реакции «Сражайся»), пока не будет остановлен или не придёт в себя.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "intermittentExplosiveDisorder",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!4Jx3kBoCQBXFuptb.DsrEff104Jx3kBoC",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "intermittentExplosiveDisorder",
            badge: "−20% к проверкам",
            triggerSources: ["violence"],
            triggerTags: ["gore", "threat", "authority", "stress"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.u5fnrg385Z79DUK6",
    category: "melee",
    name: "Тяжёлый фонарь",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/flashlight.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Тяжёлый фонарь",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/flashlight.svg",
      system: {
        description: "",
        skill: "unarmed_combat",
        range: "0 м",
        damage: "1D4",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "Н/Д",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.k93euuf0z12kVNp9",
    category: "equipment",
    name: "Легенда прикрытия и пакет документов («Чистая личность»)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/envelope.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Легенда прикрытия и пакет документов («Чистая личность»)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/envelope.svg",
      system: {
        name: "",
        description:
          "<p>Поддельные или оперативные документы (водительские права штата, карта соцстрахования, кредитная карта, служебный бейдж). На уровне <em>Необычных</em> расходов выдерживают визуальную и базовую полицейскую проверку; на уровне <em>Крупных</em> расходов проведены по федеральным базам данных (стр. 85, 100).</p>",
        equipped: true,
        expense: "Unusual",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "persuade,bureaucracy",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.E3dR7zSsPvhxCOHo",
    category: "equipment",
    name: "Комплект: Криминалистический чемодан осмотра места происшествия",
    type: "gear",
    img: "systems/deltagreen/assets/icons/book-cover.svg",
    expense: "Standard",
    itemPayload: {
      name: "Комплект: Криминалистический чемодан осмотра места происшествия",
      type: "gear",
      img: "systems/deltagreen/assets/icons/book-cover.svg",
      system: {
        name: "",
        description:
          "<p>Ультрафиолетовый осветитель и реагент «Люминол» для поиска замытой крови, дактилоскопические порошки и плёнки, стерильные пробирки для ДНК-смывов, пакеты и пломбы для вещественных доказательств, масштабные линейки и цифровая зеркальная камера с макрообъективом. Необходим для полноценного применения навыка <strong>Криминалистика</strong> без штрафа за отсутствие инструментов.</p>",
        equipped: true,
        expense: "Standard",
        uses: {
          value: 10,
          max: 10,
        },
        skillBonus: {
          skill: "forensics",
          bonus: 20,
          consumeUse: true,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.7AqPzYo6DuwmJxxS",
    category: "equipment",
    name: "Магнитный GPS-маячок скрытого слежения",
    type: "gear",
    img: "systems/deltagreen/assets/icons/gps-tracking.svg",
    expense: "Standard",
    itemPayload: {
      name: "Магнитный GPS-маячок скрытого слежения",
      type: "gear",
      img: "systems/deltagreen/assets/icons/gps-tracking.svg",
      system: {
        name: "",
        description:
          "<p>Водонепроницаемый трекер на неодимовом магните для установки под днище автомобиля за 3 секунды (проверка <strong>Скрытности</strong>). Передаёт маршрут в реальном времени или накапливает лог до двух недель автономной работы (стр. 101).</p>",
        equipped: true,
        expense: "Standard",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.rWbRjZEK0wy2vMdl",
    category: "disorder",
    name: "Утраченная мотивация (Паранойя)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Паранойя)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Паранойя",
        description:
          "<p><strong>Источник:</strong> Насилие или Сверхъестественное (стр. 71–72).</p><p>Убеждённость в повсеместном заговоре, слежке и предательстве даже со стороны ближайших напарников по ячейке. При <strong>Обострении</strong> агент не способен доверять союзникам, принимать помощь (включая Первую помощь и Психотерапию) и видит в каждой случайности враждебный умысел (штраф −20% на социальное взаимодействие и командную работу).</p>",
        disorder: "paranoia",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff15rWbRjZEK",
          name: "Обострение: Паранойя",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Насилие или Сверхъестественное (стр. 71–72).</p><p>Убеждённость в повсеместном заговоре, слежке и предательстве даже со стороны ближайших напарников по ячейке. При <strong>Обострении</strong> агент не способен доверять союзникам, принимать помощь (включая Первую помощь и Психотерапию) и видит в каждой случайности враждебный умысел (штраф −20% на социальное взаимодействие и командную работу).</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "paranoia",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!rWbRjZEK0wy2vMdl.DsrEff15rWbRjZEK",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "paranoia",
            badge: "−20% к проверкам",
            triggerSources: ["violence", "unnatural"],
            triggerTags: ["betrayal", "authority", "stress"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.PMzTmt521G75As3g",
    category: "equipment",
    name: "Изолирующий костюм био- и химзащиты (Уровень A / BSL-4)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/hazmat-suit.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Изолирующий костюм био- и химзащиты (Уровень A / BSL-4)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/hazmat-suit.svg",
      system: {
        name: "",
        description:
          "<p>Полностью герметичный защитный скафандр с замкнутым дыхательным аппаратом избыточного давления (запас воздуха 45–60 минут). Обеспечивает полную защиту от контакта с кислотами, токсичными парами, спорами и смертельными патогенами до тех пор, пока оболочка не пробита режущим или огнестрельным уроном (стр. 102, 130, 163).</p>",
        equipped: false,
        expense: "Unusual",
        uses: {
          value: 3,
          max: 3,
        },
        skillBonus: {
          skill: "",
          bonus: 0,
          consumeUse: false,
        },
        respiratoryProtection: true,
      },
      effects: [
        {
          _id: "dgEffHazmatBSL41",
          name: "Изолирующий скафандр BSL-4 (−20% скованность)",
          img: "systems/deltagreen/assets/icons/hazmat-suit.svg",
          description:
            "<p>Полная герметичная био- и химзащита с автономной подачей воздуха; сковывает движения и обзор (−20% ко всем навыкам и характеристикам).</p>",
          transfer: true,
          disabled: false,
          duration: {},
          statuses: [],
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          flags: {},
          sort: 0,
          _key: "!items.effects!PMzTmt521G75As3g.dgEffHazmatBSL41",
        },
      ],
      flags: {
        deltagreen: {
          grantedTraits: {
            gasImmunity: true,
            poisonImmunity: true,
            fireImmunity: true,
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.whjPBuaEFDGI7uDA",
    category: "equipment",
    name: "Комплект: Полевая эпидемиологическая укладка (CDC / USAMRIID)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/hazmat-suit.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Комплект: Полевая эпидемиологическая укладка (CDC / USAMRIID)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/hazmat-suit.svg",
      system: {
        name: "",
        description:
          "<p>Защитные комбинезоны биозащиты (СИЗ), полнолицевые респираторы P100, криоконтейнер для транспортировки опасных биопроб, экспресс-анализатор ПЦР, антисептические распылители и карантинные ленты (стр. 160).</p>",
        equipped: true,
        expense: "Unusual",
        uses: {
          value: 5,
          max: 5,
        },
        skillBonus: {
          skill: "medicine,science",
          bonus: 20,
          consumeUse: true,
        },
        respiratoryProtection: true,
      },
      flags: {
        deltagreen: {
          grantedTraits: {
            gasImmunity: true,
            poisonImmunity: true,
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.W70odfcIIrVirG3e",
    category: "equipment",
    name: "Полевой хирургический и реанимационный уклад",
    type: "gear",
    img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Полевой хирургический и реанимационный уклад",
      type: "gear",
      img: "systems/deltagreen/assets/icons/first-aid-kit.svg",
      system: {
        name: "",
        description:
          "<p>Стерильные скальпели, зажимы, шовный материал, антибиотики широкого спектра, местная и общая анестезия, плазмозаменители и дефибриллятор. Позволяет проводить экстренные операции и стабилизацию с навыками <strong>Медицина</strong> и <strong>Хирургия</strong> вне стационара со сниженным штрафом (стр. 102).</p>",
        equipped: true,
        expense: "Unusual",
        uses: {
          value: 6,
          max: 6,
        },
        skillBonus: {
          skill: "first_aid,medicine,surgery",
          bonus: 20,
          consumeUse: true,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.yO7krzvUpSm9TckD",
    category: "equipment",
    name: "Дозиметр-радиометр и многокомпонентный газоанализатор",
    type: "gear",
    img: "systems/deltagreen/assets/icons/3d-printer.svg",
    expense: "Standard",
    itemPayload: {
      name: "Дозиметр-радиометр и многокомпонентный газоанализатор",
      type: "gear",
      img: "systems/deltagreen/assets/icons/3d-printer.svg",
      system: {
        name: "",
        description:
          "<p>Карманный прибор радиационного и химического контроля: подаёт звуковой и вибросигнал при превышении фона гамма-/бета-излучения, нехватке кислорода, утечке угарного газа, сероводорода или летучих токсинов (стр. 61–62, 163).</p>",
        equipped: true,
        expense: "Standard",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.RKYAePmqxZKpNxjy",
    category: "disorder",
    name: "Утраченная мотивация (ОКР)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (ОКР)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Обсессивно-компульсивное расстройство (ОКР)",
        description:
          "<p><strong>Источник:</strong> Беспомощность (стр. 72).</p><p>Попытка удержать иллюзию контроля через жёсткие ритуалы порядка, счёта, проверки замков или стерильности. Нарушение ритуала вызывает острую тревогу и штраф <strong>−20% ко всем проверкам</strong>, пока порядок не восстановлен.</p>",
        disorder: "obsessiveCompulsiveDisorder",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff14RKYAePmq",
          name: "Обострение: Обсессивно-компульсивное расстройство (ОКР)",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Беспомощность (стр. 72).</p><p>Попытка удержать иллюзию контроля через жёсткие ритуалы порядка, счёта, проверки замков или стерильности. Нарушение ритуала вызывает острую тревогу и штраф <strong>−20% ко всем проверкам</strong>, пока порядок не восстановлен.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "obsessiveCompulsiveDisorder",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!RKYAePmqxZKpNxjy.DsrEff14RKYAePmq",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "obsessiveCompulsiveDisorder",
            badge: "−20% к проверкам",
            triggerSources: ["helplessness"],
            triggerTags: ["stress", "contamination", "deprivation"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.9xdphjc63jI1ZexV",
    category: "equipment",
    name: "Защищённый ноутбук с криптозащитой и спецПО",
    type: "gear",
    img: "systems/deltagreen/assets/icons/computer.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Защищённый ноутбук с криптозащитой и спецПО",
      type: "gear",
      img: "systems/deltagreen/assets/icons/computer.svg",
      system: {
        name: "",
        description:
          "<p>Армейский ударопрочный ноутбук (Panasonic Toughbook) с аппаратным шифрованием накопителя, экранированием, виртуальными средами анализа данных, криминалистическим ПО и спутниковым модемом (стр. 100).</p>",
        equipped: true,
        expense: "Unusual",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "computer_science,sigint",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.VrQuaDxoEU53l7Sm",
    category: "equipment",
    name: "Ложная базовая станция сотовой связи («Стингрей» / IMSI-catcher)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/imsi-catcher.svg",
    expense: "Major",
    itemPayload: {
      name: "Ложная базовая станция сотовой связи («Стингрей» / IMSI-catcher)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/imsi-catcher.svg",
      system: {
        name: "",
        description:
          "<p>Спецкомплекс радиоэлектронной разведки (ФБР, DEA SOD, АНБ, ЦРУ), имитирующий сотовую вышку: перехватывает идентификаторы всех телефонов в радиусе 500–1000 м, определяет местоположение абонента с точностью до квартиры и перехватывает метаданные и незашифрованный трафик при проверке <strong>Радиоэлектронной разведки</strong> (стр. 100).</p>",
        equipped: true,
        expense: "Major",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "sigint",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.NBheFrfberkcmVr3",
    category: "equipment",
    name: "Постановщик радиопомех («Глушилка» GSM / Wi-Fi / GPS)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/jammer.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Постановщик радиопомех («Глушилка» GSM / Wi-Fi / GPS)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/jammer.svg",
      system: {
        name: "",
        description:
          "<p>Портативный генератор помех в кейсе или ранце: блокирует сотовую связь, GPS-трекеры, бытовые дроны и радиоуправляемые взрыватели СВУ в радиусе от 15 до 50 метров. Строго ограничен федеральным законодательством (стр. 100).</p>",
        equipped: true,
        expense: "Unusual",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.5pZ6utR4wP2ceQje",
    category: "equipment",
    name: "Детектор жучков и нелинейный локатор",
    type: "gear",
    img: "systems/deltagreen/assets/icons/bug-detector.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Детектор жучков и нелинейный локатор",
      type: "gear",
      img: "systems/deltagreen/assets/icons/bug-detector.svg",
      system: {
        name: "",
        description:
          "<p>Обнаруживает активные радиопередатчики, скрытые Wi-Fi/GSM-камеры, GPS-маячки, а в режиме нелинейного локатора — даже выключенную полупроводниковую электронику и SIM-карты в стенах и мебели (бонус <strong>+20% к Поиску</strong> при проверке помещения на прослушку, стр. 101).</p>",
        equipped: true,
        expense: "Unusual",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "search",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.aZvhwaXmjMhn54Sg",
    category: "equipment",
    name: "Разведывательный квадрокоптер с тепловизором",
    type: "gear",
    img: "systems/deltagreen/assets/icons/drone.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Разведывательный квадрокоптер с тепловизором",
      type: "gear",
      img: "systems/deltagreen/assets/icons/drone.svg",
      system: {
        name: "",
        description:
          "<p>Компактный складной беспилотник (управляется навыком <strong>Пилотирование (Дрон)</strong> или <strong>ЛВК×5</strong> в простых условиях): дальность связи до 5 км, время полёта 35 минут, стабилизированная дневная и ИК-камера 4K (стр. 99, 101).</p>",
        equipped: true,
        expense: "Unusual",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.f5XDLNXBLg5eDBup",
    category: "equipment",
    name: "Спутниковый телефон / терминал (Iridium / BGAN)",
    type: "gear",
    img: "systems/deltagreen/assets/icons/satellite-phone.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Спутниковый телефон / терминал (Iridium / BGAN)",
      type: "gear",
      img: "systems/deltagreen/assets/icons/satellite-phone.svg",
      system: {
        name: "",
        description:
          "<p>Обеспечивает голосовую связь и передачу данных в любой точке планеты вне покрытия сотовых сетей (океан, тайга, горы, пустыня) при наличии открытого неба. Внимание: факт выхода в эфир и координаты терминала могут быть запеленгованы АНБ или иностранной радиоразведкой (стр. 100).</p>",
        equipped: true,
        expense: "Unusual",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.dygc6jfoaFp9XRAq",
    category: "disorder",
    name: "Утраченная мотивация (Мания величия)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Мания величия)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Мания величия",
        description:
          "<p><strong>Источник:</strong> Сверхъестественное (стр. 72).</p><p>Пережив столкновение с запредельным, агент убеждается в собственной избранности или стоянии по ту сторону человеческой морали. Во время <strong>Обострения</strong> автоматически проваливаются проверки <strong>ХАР×5, Бюрократии, Маскировки, Убеждения и Психотерапии</strong>, поскольку любое возражение вызывает яростное высокомерие.</p>",
        disorder: "megalomania",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff12dygc6jfo",
          name: "Обострение: Мания величия",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.statistics.cha.modifier",
                type: "add",
                value: "-4",
                phase: "final",
              },
              {
                key: "system.skills.humint.proficiency",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.skills.persuade.proficiency",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Сверхъестественное (стр. 72).</p><p>Пережив столкновение с запредельным, агент убеждается в собственной избранности или стоянии по ту сторону человеческой морали. Во время <strong>Обострения</strong> автоматически проваливаются проверки <strong>ХАР×5, Бюрократии, Маскировки, Убеждения и Психотерапии</strong>, поскольку любое возражение вызывает яростное высокомерие.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "megalomania",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!dygc6jfoaFp9XRAq.DsrEff12dygc6jfo",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "megalomania",
            badge: "−20% ХАР / общение",
            triggerSources: ["unnatural"],
            triggerTags: ["authority", "unnatural"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.dMoN6P6VrxsLBMNV",
    category: "equipment",
    name: "Военный / туристический GPS-навигатор",
    type: "gear",
    img: "systems/deltagreen/assets/icons/handheld-gps.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Военный / туристический GPS-навигатор",
      type: "gear",
      img: "systems/deltagreen/assets/icons/handheld-gps.svg",
      system: {
        name: "",
        description:
          "<p>Автономный спутниковый приёмник с офлайн-топографическими картами; даёт бонус <strong>+20% к Навигации</strong> при работе под открытым небом (стр. 100).</p>",
        equipped: true,
        expense: "Incidental",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "navigation",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.heavy-weapons.Item.sytkOd7n4fvez6XJ",
    category: "heavy",
    name: "Перцовый баллончик (OC)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/pepper-spray-can.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Перцовый баллончик (OC)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/pepper-spray-can.svg",
      system: {
        name: "",
        description:
          "<p>Нелетальное средство самообороны (проверка <strong>ЛВК×5</strong>). Поражённая в лицо цель получает штраф <strong>−20%</strong> ко всем действиям на 1 час или до тщательного промывания глаз (стр. 96).</p>",
        skill: "dex",
        skillModifier: 0,
        customSkillTarget: 50,
        range: "3 м",
        damage: "",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "1 цель (до 2)",
        ammo: "12",
        expense: "Incidental",
        equipped: true,
      },
      effects: [
        {
          _id: "dgEffPepperOC001",
          name: "Перцовый аэрозоль в лицо (−20%)",
          img: "systems/deltagreen/assets/icons/pepper-spray-can.svg",
          description:
            "<p>Сильное жжение слизистых и слезотечение: штраф −20% ко всем проверкам навыков и характеристик на 1 час или до промывания глаз.</p>",
          transfer: false,
          disabled: false,
          duration: {
            value: 1,
            units: "hours",
          },
          statuses: [],
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          flags: {
            deltagreen: {
              respiratoryHazard: true,
            },
          },
          sort: 0,
          _key: "!items.effects!sytkOd7n4fvez6XJ.dgEffPepperOC001",
        },
      ],
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.RVf6Go3IwGHHLlhi",
    category: "equipment",
    name: "Комплект миниатюрных «жучков» и пинхол-камер",
    type: "gear",
    img: "systems/deltagreen/assets/icons/sound.svg",
    expense: "Standard",
    itemPayload: {
      name: "Комплект миниатюрных «жучков» и пинхол-камер",
      type: "gear",
      img: "systems/deltagreen/assets/icons/sound.svg",
      system: {
        name: "",
        description:
          "<p>Скрытые радиозакладки и микрокамеры с датчиком движения/голоса. Качество маскировки определяется встречной проверкой <strong>Скрытности</strong> (или <strong>Ремесла: Микроэлектроника</strong>) против <strong>Поиска</strong> (стр. 101).</p>",
        equipped: true,
        expense: "Standard",
      },
    },
  },
  {
    uid: "Compendium.deltagreen.equipment.Item.Mjx15x0ZmWY5HhSp",
    category: "equipment",
    name: "Направленный / лазерный микрофон дальнего прослушивания",
    type: "gear",
    img: "systems/deltagreen/assets/icons/microphone.svg",
    expense: "Unusual",
    itemPayload: {
      name: "Направленный / лазерный микрофон дальнего прослушивания",
      type: "gear",
      img: "systems/deltagreen/assets/icons/microphone.svg",
      system: {
        name: "",
        description:
          "<p>Параболическая антенна или лазерный виброакустический съёмник с оконного стекла: позволяет прослушивать и записывать разговор шёпотом на расстоянии до 100–200 метров при проверке <strong>Бдительности</strong> или <strong>Радиоэлектронной разведки</strong> (стр. 101).</p>",
        equipped: true,
        expense: "Unusual",
        uses: {
          value: 0,
          max: 0,
        },
        skillBonus: {
          skill: "alertness",
          bonus: 20,
          consumeUse: false,
        },
        respiratoryProtection: false,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.Z0AIIZ11MraFZBlQ",
    category: "disorder",
    name: "Утраченная мотивация (Тревожное расстройство)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Тревожное расстройство)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Тревожное расстройство (панические атаки)",
        description:
          "<p><strong>Источник:</strong> Беспомощность (стр. 71).</p><p>Приступы неконтролируемой тревоги, удушья, тахикардии и жестоких панических атак. Во время <strong>Обострения</strong> все проверки навыков проходят со штрафом <strong>−20%</strong>.</p>",
        disorder: "anxietyDisorder",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff03Z0AIIZ11",
          name: "Обострение: Тревожное расстройство (панические атаки)",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Беспомощность (стр. 71).</p><p>Приступы неконтролируемой тревоги, удушья, тахикардии и жестоких панических атак. Во время <strong>Обострения</strong> все проверки навыков проходят со штрафом <strong>−20%</strong>.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "anxietyDisorder",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!Z0AIIZ11MraFZBlQ.DsrEff03Z0AIIZ11",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "anxietyDisorder",
            badge: "−20% к проверкам",
            triggerSources: ["helplessness", "violence", "unnatural"],
            triggerTags: ["stress", "panic"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.b9hKP3QHJPzk45YD",
    category: "melee",
    name: "Меч / мачете",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/stiletto.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Меч / мачете",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/stiletto.svg",
      system: {
        description: "",
        skill: "melee_weapons",
        range: "0 м",
        damage: "1D8",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.heavy-weapons.Item.YaKLcJeROqSxA1Qp",
    category: "heavy",
    name: "Самодельное взрывное устройство (трубчатая бомба)",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/ied.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Самодельное взрывное устройство (трубчатая бомба)",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/ied.svg",
      system: {
        name: "",
        description:
          "<p>Небольшое кустарное СВУ в стальной трубе с поражающими элементами. Провал с критической ошибкой при сборке или установке приводит к нештатному срабатыванию (стр. 97).</p>",
        skill: "demolitions",
        skillModifier: 0,
        customSkillTarget: 50,
        range: "15 м / таймер",
        damage: "",
        armorPiercing: 0,
        lethality: 15,
        killRadius: "5 м",
        ammo: "1",
        expense: "Incidental",
        equipped: true,
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.jkW2EHu9Jtv5kbbU",
    category: "disorder",
    name: "Утраченная мотивация (Одержимость)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Одержимость)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Навязчивая идея (Одержимость)",
        description:
          "<p><strong>Источник:</strong> Беспомощность (стр. 72).</p><p>Разум агента целиком поглощён человеком, местом, тайной или ритуалом действия. Во время <strong>Обострения</strong> любые длительные действия, не связанные с предметом одержимости, получают штраф <strong>−20%</strong>.</p>",
        disorder: "obsession",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff13jkW2EHu9",
          name: "Обострение: Навязчивая идея (Одержимость)",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-20",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-20",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Беспомощность (стр. 72).</p><p>Разум агента целиком поглощён человеком, местом, тайной или ритуалом действия. Во время <strong>Обострения</strong> любые длительные действия, не связанные с предметом одержимости, получают штраф <strong>−20%</strong>.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "obsession",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!jkW2EHu9Jtv5kbbU.DsrEff13jkW2EHu9",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "obsession",
            badge: "−20% вне фиксации",
            triggerSources: ["helplessness", "unnatural"],
            triggerTags: ["temptation", "obsession", "stress"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.disorders.Item.Zj3K01UNnSDzDO2J",
    category: "disorder",
    name: "Утраченная мотивация (Тотемический предмет)",
    type: "motivation",
    img: "systems/deltagreen/assets/icons/cowled.svg",
    expense: "NA",
    itemPayload: {
      name: "Утраченная мотивация (Тотемический предмет)",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      system: {
        name: "Тотемический невроз навязчивости",
        description:
          "<p><strong>Источник:</strong> Насилие (стр. 71).</p><p>Агент зацикливается на конкретном предмете, бывшем при нём в момент травмы (табельный пистолет, жетон, зажигалка, бронежилет), приписывая ему своё «спасение». Если предмет отнят, утерян или оставлен, агент охвачен паникой и получает штраф <strong>−20% (или проваливает проверки по решению Куратора)</strong>, пока не вернёт талисман.</p>",
        disorder: "totemicCompulsion",
        crossedOut: true,
        disorderCured: false,
        acuteEpisode: false,
      },
      effects: [
        {
          _id: "DsrEff19Zj3K01UN",
          name: "Обострение: Тотемический невроз навязчивости",
          img: "systems/deltagreen/assets/icons/cowled.svg",
          type: "base",
          system: {
            changes: [
              {
                key: "system.rollTarget.allSkills",
                type: "add",
                value: "-10",
                phase: "final",
              },
              {
                key: "system.rollTarget.statistics",
                type: "add",
                value: "-10",
                phase: "final",
              },
              {
                key: "system.rollTarget.sanity",
                type: "add",
                value: "-10",
                phase: "final",
              },
            ],
          },
          disabled: false,
          start: null,
          duration: {
            value: null,
            units: "seconds",
            expiry: null,
            expired: false,
          },
          description:
            "<p><strong>Источник:</strong> Насилие (стр. 71).</p><p>Агент зацикливается на конкретном предмете, бывшем при нём в момент травмы (табельный пистолет, жетон, зажигалка, бронежилет), приписывая ему своё «спасение». Если предмет отнят, утерян или оставлен, агент охвачен паникой и получает штраф <strong>−20% (или проваливает проверки по решению Куратора)</strong>, пока не вернёт талисман.</p>",
          origin: null,
          tint: "#ffffff",
          transfer: true,
          statuses: ["dg-acute-episode"],
          sort: 0,
          flags: {
            deltagreen: {
              disorderEffect: true,
              disorderId: "totemicCompulsion",
            },
          },
          _stats: {
            coreVersion: "14.364",
            systemId: "deltagreen",
            systemVersion: "2.1.0-ru.2",
            createdTime: 1785001000000,
            modifiedTime: 1785001000000,
            lastModifiedBy: "961R6wJiqwnS0zD3",
            exportSource: null,
            compendiumSource: null,
            duplicateSource: null,
          },
          _key: "!items.effects!Zj3K01UNnSDzDO2J.DsrEff19Zj3K01UN",
        },
      ],
      flags: {
        deltagreen: {
          disorderMeta: {
            disorderId: "totemicCompulsion",
            badge: "−10% ко всему (без фетиша)",
            triggerSources: ["violence", "helplessness"],
            triggerTags: ["deprivation", "totem_lost"],
          },
        },
      },
    },
  },
  {
    uid: "Compendium.deltagreen.hand-to-hand-weapons.Item.77d2U7eSBn5AaQk7",
    category: "melee",
    name: "Топор дровосека",
    type: "weapon",
    img: "systems/deltagreen/assets/icons/wood-axe.svg",
    expense: "Incidental",
    itemPayload: {
      name: "Топор дровосека",
      type: "weapon",
      img: "systems/deltagreen/assets/icons/wood-axe.svg",
      system: {
        description: "",
        skill: "melee_weapons",
        range: "0 м",
        damage: "1D10",
        armorPiercing: 0,
        lethality: 0,
        killRadius: "Н/Д",
        ammo: "",
        expense: "Incidental",
        equipped: true,
        skillModifier: 0,
        customSkillTarget: 50,
      },
    },
  },
]);

/**
 * Format a compact 1-line tactical summary for any Item payload (`weapon`, `armor`, `gear`, `tome`, `ritual`, `motivation`).
 *
 * @param {object} payload
 * @returns {string}
 */
export function summarizeItemPayload(payload = {}) {
  const sys = payload.system ?? {};
  const type = payload.type || "gear";

  if (type === "weapon") {
    const parts = [];
    if (sys.damage) parts.push(sys.damage);
    if (Number(sys.lethality) > 0) parts.push(`Лет. ${sys.lethality}%`);
    if (Number(sys.armorPiercing) > 0) parts.push(`ББ ${sys.armorPiercing}`);
    if (sys.fireModes && sys.fireModes !== "single") parts.push("Авто/Очер.");
    if (sys.killRadius && sys.killRadius !== "N/A") parts.push(sys.killRadius);
    return parts.join(", ") || "Оружие";
  }

  if (type === "armor") {
    return `Броня ${Number(sys.protection) || 0}`;
  }

  if (type === "tome") {
    const san = `${sys.sanity?.successLoss || "0"}/${
      sys.sanity?.failedLoss || "1D6"
    }`;
    return `ОР ${san}, +${Number(sys.unnaturalSkillIncrease) || 0}% Неест.`;
  }

  if (type === "ritual") {
    return `${sys.complexity || "Simple"}, ${sys.activationCosts || "ПВ"}`;
  }

  if (type === "motivation") {
    return sys.disorder
      ? `Расстройство: ${sys.disorder}`
      : "Мотивация / Расстройство";
  }

  // `gear`
  const parts = [];
  if (
    sys.skillBonus?.skill &&
    Number(sys.skillBonus?.modifier || sys.skillBonus?.bonus)
  ) {
    const mod = Number(sys.skillBonus.modifier || sys.skillBonus.bonus);
    parts.push(`${mod > 0 ? `+${mod}` : mod}%`);
  }
  if (Number(sys.uses?.max) > 0) {
    parts.push(`${sys.uses.max} зар.`);
  }
  if (
    sys.respiratoryProtection ||
    payload.flags?.deltagreen?.grantedTraits?.gasImmunity
  ) {
    parts.push("СИЗ дыхания");
  }
  return (
    parts.join(", ") ||
    (sys.expense && sys.expense !== "NA" ? sys.expense : "Снаряжение")
  );
}

/**
 * Convert a live Foundry Item document (or raw source object) into a clean, serializable catalog entry.
 */
export function normalizeDocumentToCatalogEntry(
  doc,
  { category = "equipment", uidPrefix = "", isWorldItem = false } = {},
) {
  const raw =
    typeof doc?.toObject === "function"
      ? doc.toObject()
      : JSON.parse(JSON.stringify(doc));
  const itemType = raw.type || "gear";
  const resolvedCategory =
    itemType === "tome" || itemType === "ritual"
      ? "hypergeometry"
      : itemType === "motivation"
      ? "disorder"
      : category;

  const cleanPayload = {
    name: raw.name || "Предмет",
    type: itemType,
    img: raw.img || "systems/deltagreen/assets/icons/swap-bag-black-bg.svg",
    system: raw.system ? JSON.parse(JSON.stringify(raw.system)) : {},
    effects: Array.isArray(raw.effects)
      ? JSON.parse(JSON.stringify(raw.effects))
      : [],
    flags: raw.flags ? JSON.parse(JSON.stringify(raw.flags)) : {},
  };

  if (itemType === "motivation" && cleanPayload.system.disorder) {
    cleanPayload.system.crossedOut = true;
    cleanPayload.system.disorderCured = false;
  }

  const uid =
    doc?.uuid ||
    (uidPrefix && raw._id
      ? `${uidPrefix}.${raw._id}`
      : `item:${cleanPayload.type}:${cleanPayload.name}`);

  return {
    uid,
    name: cleanPayload.name,
    type: itemType,
    img: cleanPayload.img,
    category: resolvedCategory,
    isWorldItem: Boolean(isWorldItem),
    expense: cleanPayload.system?.expense || "NA",
    summary: summarizeItemPayload(cleanPayload),
    itemPayload: cleanPayload,
  };
}

let cachedCatalog = null;

/**
 * Load and unify all items from:
 * 1. All 6 Delta Green Item compendiums (`firearms`, `hand-to-hand-weapons`, `heavy-weapons`, `armor`, `equipment`, `disorders`)
 * 2. Built-in Hypergeometry Tomes & Rituals (`NPC_BUILT_IN_HYPERGEOMETRY`)
 * 3. All World Items (`game.items`)
 * 4. Offline fallback definitions when `game.packs` is unavailable
 *
 * @param {object} [options]
 * @param {boolean} [options.forceReload=false]
 * @returns {Promise<Array<object>>}
 */
export async function loadUnifiedBuilderItemCatalog({
  forceReload = false,
} = {}) {
  const entriesByUid = new Map();

  // Seed offline fallbacks first (overwritten immediately if live compendium packs are loaded)
  for (const fb of BUILT_IN_COMPENDIUM_FALLBACKS) {
    entriesByUid.set(fb.uid, {
      ...fb,
      isWorldItem: false,
      summary: fb.summary || summarizeItemPayload(fb.itemPayload),
    });
  }

  // Always include built-in Hypergeometry Tomes & Rituals
  for (const hg of NPC_BUILT_IN_HYPERGEOMETRY) {
    entriesByUid.set(hg.uid, {
      ...hg,
      category: "hypergeometry",
      isWorldItem: false,
      summary: hg.summary || summarizeItemPayload(hg.itemPayload),
    });
  }

  // Load live Compendium packs (cached after first load unless forceReload)
  if (!cachedCatalog || forceReload) {
    const packEntries = [];
    if (globalThis.game?.packs) {
      for (const { packId, category } of BUILDER_ITEM_PACK_DEFS) {
        const pack = game.packs.get(packId);
        if (pack?.getDocuments) {
          try {
            // eslint-disable-next-line no-await-in-loop
            const docs = await pack.getDocuments();
            for (const doc of docs) {
              if (doc?.type) {
                packEntries.push(
                  normalizeDocumentToCatalogEntry(doc, {
                    category,
                    uidPrefix: `Compendium.${packId}.Item`,
                  }),
                );
              }
            }
          } catch (_err) {
            // Keep fallback entries if pack read fails
          }
        }
      }
    }
    if (packEntries.length > 0) {
      cachedCatalog = packEntries;
    }
  }

  for (const entry of cachedCatalog ?? []) {
    entriesByUid.set(entry.uid, entry);
  }

  // Always merge live World Items (`game.items`) dynamically so newly built items appear immediately!
  const worldItems = Array.from(globalThis.game?.items ?? []);
  for (const wDoc of worldItems) {
    if (
      wDoc?.type &&
      ["weapon", "armor", "gear", "tome", "ritual", "motivation"].includes(
        wDoc.type,
      )
    ) {
      let cat = "equipment";
      if (wDoc.type === "weapon") {
        cat =
          wDoc.system?.skill === "melee_weapons" ||
          wDoc.system?.skill === "unarmed_combat"
            ? "melee"
            : wDoc.system?.skill === "heavy_weapons"
            ? "heavy"
            : "firearms";
      } else if (wDoc.type === "armor") {
        cat = "armor";
      } else if (wDoc.type === "tome" || wDoc.type === "ritual") {
        cat = "hypergeometry";
      } else if (wDoc.type === "motivation") {
        cat = "disorder";
      }

      const norm = normalizeDocumentToCatalogEntry(wDoc, {
        category: cat,
        uidPrefix: "Item",
        isWorldItem: true,
      });
      entriesByUid.set(norm.uid, norm);
    }
  }

  return Array.from(entriesByUid.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "ru"),
  );
}

/**
 * Synchronous catalog snapshot using already-cached entries + fallbacks + `game.items`.
 */
export function getBuilderCatalogSnapshotSync() {
  const entriesByUid = new Map();
  for (const fb of BUILT_IN_COMPENDIUM_FALLBACKS) {
    entriesByUid.set(fb.uid, {
      ...fb,
      isWorldItem: false,
      summary: fb.summary || summarizeItemPayload(fb.itemPayload),
    });
  }
  for (const hg of NPC_BUILT_IN_HYPERGEOMETRY) {
    entriesByUid.set(hg.uid, {
      ...hg,
      category: "hypergeometry",
      isWorldItem: false,
      summary: hg.summary || summarizeItemPayload(hg.itemPayload),
    });
  }
  for (const entry of cachedCatalog ?? []) {
    entriesByUid.set(entry.uid, entry);
  }
  for (const wDoc of Array.from(globalThis.game?.items ?? [])) {
    if (
      wDoc?.type &&
      ["weapon", "armor", "gear", "tome", "ritual", "motivation"].includes(
        wDoc.type,
      )
    ) {
      const norm = normalizeDocumentToCatalogEntry(wDoc, {
        category: "equipment",
        uidPrefix: "Item",
        isWorldItem: true,
      });
      entriesByUid.set(norm.uid, norm);
    }
  }
  return Array.from(entriesByUid.values());
}

/**
 * Filter unified catalog entries by search query, category tab, and expense level.
 */
export function filterBuilderCatalog(
  catalog = [],
  { query = "", filterCategory = "all", filterExpense = "all" } = {},
) {
  const cleanQuery = String(query || "")
    .trim()
    .toLowerCase();

  return catalog.filter((entry) => {
    if (filterCategory && filterCategory !== "all") {
      if (filterCategory === "world") {
        if (!entry.isWorldItem) return false;
      } else if (entry.category !== filterCategory) {
        return false;
      }
    }

    if (filterExpense && filterExpense !== "all") {
      if ((entry.expense || "NA") !== filterExpense) return false;
    }

    if (cleanQuery) {
      const hay = `${entry.name} ${entry.summary} ${entry.type}`.toLowerCase();
      if (!hay.includes(cleanQuery)) return false;
    }

    return true;
  });
}

let nextCartRowCounter = 1;

/**
 * Create an inventory cart row from a catalog entry (or custom item payload).
 */
export function createInventoryCartRow(
  catalogEntry,
  { quantity = 1, equipped = true, locked = false } = {},
) {
  nextCartRowCounter += 1;
  const payload = JSON.parse(JSON.stringify(catalogEntry.itemPayload));
  return {
    rowId: `inv_${nextCartRowCounter}`,
    uid: catalogEntry.uid || `custom:${nextCartRowCounter}`,
    name: payload.name || catalogEntry.name,
    type: payload.type || catalogEntry.type || "gear",
    img:
      payload.img ||
      catalogEntry.img ||
      "systems/deltagreen/assets/icons/swap-bag-black-bg.svg",
    summary: catalogEntry.summary || summarizeItemPayload(payload),
    quantity: Math.max(1, Math.min(20, Math.trunc(Number(quantity) || 1))),
    equipped: Boolean(equipped),
    locked: Boolean(locked),
    itemPayload: payload,
  };
}

/**
 * Resolve a list of `{ uid, quantity, equipped }` loadout picks against a catalog array,
 * preserving any locked existing cart rows without duplicating them.
 */
export function resolveLoadoutPicksToInventory(
  picks = [],
  catalog = [],
  existingLockedRows = [],
) {
  const byUid = new Map(catalog.map((c) => [c.uid, c]));
  const rows = [];
  const seenUid = new Map();

  for (const lockedRow of existingLockedRows) {
    if (lockedRow) {
      const cloned = {
        ...lockedRow,
        locked: true,
        itemPayload: JSON.parse(JSON.stringify(lockedRow.itemPayload)),
      };
      rows.push(cloned);
      if (cloned.uid) {
        seenUid.set(cloned.uid, cloned);
      }
    }
  }

  for (const pick of picks) {
    const entry = byUid.get(pick.uid);
    if (entry) {
      if (seenUid.has(pick.uid)) {
        if (!seenUid.get(pick.uid).locked) {
          seenUid.get(pick.uid).quantity += Number(pick.quantity) || 1;
        }
      } else {
        const row = createInventoryCartRow(entry, {
          quantity: pick.quantity ?? 1,
          equipped: pick.equipped !== false,
          locked: false,
        });
        seenUid.set(pick.uid, row);
        rows.push(row);
      }
    }
  }
  return rows;
}
