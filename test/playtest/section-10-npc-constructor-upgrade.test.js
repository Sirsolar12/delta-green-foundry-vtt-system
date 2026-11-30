import {
  describe,
  expect,
  jest,
  test,
  beforeAll,
  afterAll,
} from "@jest/globals";
import fs from "fs";
import path from "path";

function walkJsonFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJsonFiles(full));
    else if (entry.name.endsWith(".json")) out.push(full);
  }
  return out;
}

describe("Section 10: Upgraded NPC Constructor — Random Tables, Stat Allocators, Full Item Catalog & Squad Spawning", () => {
  let prevFoundry;
  let prevGame;
  let prevActor;

  const ruDict = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));

  beforeAll(() => {
    prevFoundry = global.foundry;
    prevGame = global.game;
    prevActor = global.Actor;

    const packsMap = new Map();
    const packFolders = [
      "firearms",
      "hand-to-hand-weapons",
      "heavy-weapons",
      "armor",
      "equipment",
      "disorders",
    ];
    for (const folder of packFolders) {
      const packId = `deltagreen.${folder}`;
      const files = walkJsonFiles(path.join("packs/source", folder));
      const docs = files.map((f) => {
        const raw = JSON.parse(fs.readFileSync(f, "utf8"));
        return {
          ...raw,
          uuid: `Compendium.${packId}.Item.${raw._id}`,
          toObject: () => JSON.parse(JSON.stringify(raw)),
        };
      });
      packsMap.set(packId, {
        collection: packId,
        getDocuments: async () => docs,
      });
    }

    const worldItems = [
      {
        _id: "worldWeapon01",
        uuid: "Item.worldWeapon01",
        name: "Экспериментальный излучатель «Луч-4»",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/ak47.svg",
        system: {
          skill: "firearms",
          damage: "2D10",
          armorPiercing: 5,
          lethality: 15,
          expense: "Extreme",
          equipped: true,
        },
        toObject() {
          return JSON.parse(JSON.stringify(this));
        },
      },
      {
        _id: "worldTome01",
        uuid: "Item.worldTome01",
        name: "Протокол вскрытия «Дельта-Север»",
        type: "tome",
        img: "systems/deltagreen/assets/icons/book-cover.svg",
        system: {
          expense: "Major",
          unnaturalSkillIncrease: 6,
          occultSkillIncrease: 2,
          sanity: { successLoss: "1", failedLoss: "1D6" },
        },
        toObject() {
          return JSON.parse(JSON.stringify(this));
        },
      },
    ];

    global.foundry = {
      utils: {
        escapeHTML: (s) => String(s),
        getDocumentClass: (docType) =>
          docType === "Actor" ? global.Actor : null,
      },
    };

    global.game = {
      user: { isGM: true },
      i18n: {
        localize: (key) => ruDict[key] ?? key,
        format: (key, vars = {}) => {
          let str = ruDict[key] ?? key;
          for (const [k, v] of Object.entries(vars)) {
            str = str.replaceAll(`{${k}}`, String(v));
          }
          return str;
        },
      },
      packs: {
        get: (id) => packsMap.get(id),
      },
      items: worldItems,
    };
  });

  afterAll(() => {
    global.foundry = prevFoundry;
    global.game = prevGame;
    global.Actor = prevActor;
  });

  test("10.1 All 12 NPC archetypes initialize with Russian names by default, valid skills, and real tactical items", async () => {
    const { NPC_ARCHETYPE_PROFILES, generateNpcDossier } = await import(
      "../../module/applications/npc-generator-tables.js"
    );
    const {
      ALL_HUMAN_SKILL_KEYS,
      ENTITY_BUILDER_PRESETS,
      createInitialWizardState,
      buildEntityPayloadFromWizardState,
    } = await import("../../module/applications/entity-builder.js");

    expect(NPC_ARCHETYPE_PROFILES).toHaveLength(12);
    expect(ENTITY_BUILDER_PRESETS.npc).toHaveLength(12);
    expect(ALL_HUMAN_SKILL_KEYS).toHaveLength(37);
    expect(ALL_HUMAN_SKILL_KEYS).toContain("heavy_machiner");
    expect(ALL_HUMAN_SKILL_KEYS).toContain("unnatural");

    for (const profile of NPC_ARCHETYPE_PROFILES) {
      const state = createInitialWizardState("npc", profile.id);
      expect(state.nameCulture).toBe("ru");
      // Default Russian name contains Cyrillic characters
      expect(/[А-Яа-яЁё]/.test(state.name)).toBe(true);
      expect(state.profession.length).toBeGreaterThan(2);
      expect(state.npcHook.length).toBeGreaterThan(5);
      expect(state.inventoryItems.length).toBeGreaterThan(0);

      const payload = buildEntityPayloadFromWizardState(state);
      expect(payload.documentType).toBe("Actor");
      expect(payload.data.type).toBe("npc");
      expect(payload.data.items.length).toBeGreaterThan(0);
      expect(payload.data.system.notes).toContain("Зацепка / Секрет Куратора");
    }

    // Switching name pool to EN and INTL + callsign works cleanly
    const enDossier = generateNpcDossier({
      archetypeId: "investigator",
      namePool: "en",
      withCallsign: true,
    });
    expect(/[A-Za-z]/.test(enDossier.name)).toBe(true);
    expect(enDossier.name).toContain("«");

    const intlDossier = generateNpcDossier({
      archetypeId: "analyst_hacker",
      namePool: "intl",
      withCallsign: false,
    });
    expect(intlDossier.name.length).toBeGreaterThan(3);
  });

  test("10.2 Stat allocators (Smart 4D6kh3, Strict 4D6kh3, 72-pt Arrays, Shuffle) & Distinguishing Features work accurately", async () => {
    const {
      roll4d6DropLowest,
      generateNpcStats,
      shuffleStatsObject,
      generateDistinguishingFeatures,
      computeNpcDerivedPreview,
    } = await import("../../module/applications/npc-generator-tables.js");
    const { createInitialWizardState, buildEntityPayloadFromWizardState } =
      await import("../../module/applications/entity-builder.js");

    for (let i = 0; i < 40; i += 1) {
      const r = roll4d6DropLowest();
      expect(r).toBeGreaterThanOrEqual(3);
      expect(r).toBeLessThanOrEqual(18);
    }

    // 72-pt arrays at `regular` tier (delta 0) sum to 72!
    for (const arrayId of ["balanced", "specialist", "extreme"]) {
      const stats = generateNpcStats({
        mode: "array",
        arrayId,
        archetypeId: "scientist",
        tierId: "regular",
        rng: () => 0.99, // skip random adjacent swap
      });
      const sum = Object.values(stats).reduce((a, b) => a + b, 0);
      expect(sum).toBe(72);
      if (arrayId === "extreme") {
        // Scientist priority starts with INT -> highest stat (17) goes to INT!
        expect(stats.int).toBe(17);
      }
    }

    // Shuffle preserves exact multiset of values
    const baseStats = { str: 17, con: 15, dex: 12, int: 10, pow: 10, cha: 8 };
    const shuffled = shuffleStatsObject(baseStats);
    expect(Object.values(shuffled).sort((a, b) => a - b)).toEqual([
      8, 10, 10, 12, 15, 17,
    ]);

    // Distinguishing features populate for <= 8 and >= 13, and stay empty for 9..12
    const feats = generateDistinguishingFeatures(baseStats);
    expect(feats.str.length).toBeGreaterThan(2);
    expect(feats.con.length).toBeGreaterThan(2);
    expect(feats.cha.length).toBeGreaterThan(2);
    expect(feats.dex).toBe("");
    expect(feats.int).toBe("");
    expect(feats.pow).toBe("");

    // Derived preview & Actor payload wiring
    const st = createInitialWizardState("npc", "cult_priest");
    st.stats = { str: 8, con: 12, dex: 10, int: 16, pow: 15, cha: 13 };
    st.npcStatFeatures = generateDistinguishingFeatures(st.stats);
    st.npcSkills.unnatural = 25;

    const derived = computeNpcDerivedPreview(st.stats, 25);
    expect(derived.hp).toBe(10); // ceil((8+12)/2)
    expect(derived.wp).toBe(15);
    expect(derived.sanMax).toBe(74); // 99 - 25
    expect(derived.san).toBe(74); // min(74, 15*5=75)
    expect(derived.bp).toBe(59); // 74 - 15

    const payload = buildEntityPayloadFromWizardState(st);
    expect(payload.data.system.statistics.int.distinguishing_feature).toBe(
      st.npcStatFeatures.int,
    );
    expect(payload.data.system.statistics.str.distinguishing_feature).toBe(
      st.npcStatFeatures.str,
    );
    expect(payload.data.system.sanity.value).toBe(74);
    expect(payload.data.system.sanity.max).toBe(74);
    expect(payload.data.system.sanity.currentBreakingPoint).toBe(59);
  });

  test("10.3 Unified Item Catalog indexes all 119 Compendium items + 6 built-in Hypergeometry items + World items, filters & embeds Disorders/Tomes/Rituals", async () => {
    const {
      loadUnifiedBuilderItemCatalog,
      filterBuilderCatalog,
      resolveLoadoutPicksToInventory,
      createInventoryCartRow,
    } = await import("../../module/applications/builder-item-catalog.js");
    const { rollRandomLoadoutUuids } = await import(
      "../../module/applications/npc-generator-tables.js"
    );
    const { createInitialWizardState, buildEntityPayloadFromWizardState } =
      await import("../../module/applications/entity-builder.js");

    const catalog = await loadUnifiedBuilderItemCatalog({ forceReload: true });
    // 133 compendium items + 6 built-in hypergeometry + 2 world items = 141 items!
    expect(catalog.length).toBe(141);

    expect(
      filterBuilderCatalog(catalog, { filterCategory: "firearms" }).length,
    ).toBeGreaterThanOrEqual(10);
    expect(
      filterBuilderCatalog(catalog, { filterCategory: "melee" }).length,
    ).toBe(17);
    expect(
      filterBuilderCatalog(catalog, { filterCategory: "heavy" }).length,
    ).toBe(35);
    expect(
      filterBuilderCatalog(catalog, { filterCategory: "armor" }).length,
    ).toBe(6);
    expect(
      filterBuilderCatalog(catalog, { filterCategory: "disorder" }).length,
    ).toBe(23);
    // 6 built-in + 1 world tome = 7 hypergeometry entries
    expect(
      filterBuilderCatalog(catalog, { filterCategory: "hypergeometry" }).length,
    ).toBe(7);
    expect(
      filterBuilderCatalog(catalog, { filterCategory: "world" }).length,
    ).toBe(2);

    // Search & Expense filter
    const rayHits = filterBuilderCatalog(catalog, {
      query: "Луч-4",
      filterExpense: "Extreme",
    });
    expect(rayHits).toHaveLength(1);
    expect(rayHits[0].uid).toBe("Item.worldWeapon01");

    // Roll random loadout with disorder + hypergeometry enabled
    const picks = rollRandomLoadoutUuids({
      archetypeId: "cultist",
      tierId: "veteran",
      includeDisorder: true,
      includeHypergeometry: true,
    });
    const cartRows = resolveLoadoutPicksToInventory(picks, catalog);

    // Add a stacked IFAK (x3) and unequipped world weapon to verify cart controls
    const ifakEntry = catalog.find(
      (c) => c.uid === "Compendium.deltagreen.equipment.Item.NIVuFlCXVnWmEO1F",
    );
    cartRows.push(
      createInventoryCartRow(ifakEntry, { quantity: 3, equipped: true }),
    );
    cartRows.push(
      createInventoryCartRow(rayHits[0], { quantity: 1, equipped: false }),
    );

    const st = createInitialWizardState("npc", "cultist");
    st.inventoryItems = cartRows;

    const payload = buildEntityPayloadFromWizardState(st);
    const { items } = payload.data;

    // Disorder item is embedded as crossed-out active disorder
    const disorderItem = items.find((i) => i.type === "motivation");
    expect(disorderItem).toBeDefined();
    expect(disorderItem.system.disorder.length).toBeGreaterThan(2);
    expect(disorderItem.system.crossedOut).toBe(true);
    expect(disorderItem.system.disorderCured).toBe(false);

    // Hypergeometry tome or ritual is embedded
    const hyperItem = items.find(
      (i) => i.type === "tome" || i.type === "ritual",
    );
    expect(hyperItem).toBeDefined();

    // Stacked IFAK scales uses (base 4 * 3 = 12)
    const stackedIfak = items.find((i) => i.name.includes("(×3)"));
    expect(stackedIfak).toBeDefined();
    expect(stackedIfak.system.uses.max).toBe(
      ifakEntry.itemPayload.system.uses.max * 3,
    );

    // Unequipped world weapon preserves `equipped: false`
    const stowedRay = items.find((i) => i.name.includes("Луч-4"));
    expect(stowedRay).toBeDefined();
    expect(stowedRay.system.equipped).toBe(false);
  });

  test("10.4 Batch Squad Spawning creates 1..5 NPCs with individual name/stat/skill variation and respects Section Locks", async () => {
    const {
      createInitialWizardState,
      buildEntityPayloadsFromWizardState,
      createEntitiesFromWizardState,
    } = await import("../../module/applications/entity-builder.js");

    const createdActors = [];
    global.Actor = {
      createDocuments: jest.fn(async (datas) =>
        datas.map((d, i) => {
          const doc = {
            id: `npc_${i + 1}`,
            ...d,
            sheet: { render: jest.fn() },
          };
          createdActors.push(doc);
          return doc;
        }),
      ),
    };

    const st = createInitialWizardState("npc", "specops");
    st.spawnCount = 4;
    st.varySquadMembers = true;

    const docs = await createEntitiesFromWizardState(st, { renderSheet: true });
    expect(docs).toHaveLength(4);
    expect(global.Actor.createDocuments).toHaveBeenCalledTimes(1);
    expect(docs[0].sheet.render).toHaveBeenCalledTimes(1);
    expect(docs[1].sheet.render).not.toHaveBeenCalled();

    // All 4 squad members have distinct names
    const uniqueNames = new Set(docs.map((d) => d.name));
    expect(uniqueNames.size).toBe(4);

    // When stats lock is enabled, squad members keep identical stats while varying names/skills
    st.locks.stats = true;
    const lockedStatsPayloads = buildEntityPayloadsFromWizardState(st);
    expect(lockedStatsPayloads).toHaveLength(4);
    for (const p of lockedStatsPayloads) {
      expect(p.data.system.statistics.str.value).toBe(st.stats.str);
      expect(p.data.system.statistics.dex.value).toBe(st.stats.dex);
    }

    // When varySquadMembers is false, clones are numbered #1..#4
    st.varySquadMembers = false;
    const clonePayloads = buildEntityPayloadsFromWizardState(st);
    expect(clonePayloads.map((p) => p.data.name)).toEqual([
      `${st.name} #1`,
      `${st.name} #2`,
      `${st.name} #3`,
      `${st.name} #4`,
    ]);
  });

  test("10.5 Built-in Dossier, Appearance, Hook, Name, Archetype & Distinguishing Feature pools are massively expanded and every loadout UUID resolves", async () => {
    const {
      NPC_NAME_POOLS,
      NPC_APPEARANCE_DETAILS,
      NPC_SECRET_HOOKS,
      DISTINGUISHING_FEATURES_BY_STAT,
      NPC_ARCHETYPE_PROFILES,
    } = await import("../../module/applications/npc-generator-tables.js");
    const { getBuilderCatalogSnapshotSync } = await import(
      "../../module/applications/builder-item-catalog.js"
    );

    expect(NPC_SECRET_HOOKS.length).toBeGreaterThanOrEqual(55);
    expect(NPC_APPEARANCE_DETAILS.length).toBeGreaterThanOrEqual(35);

    expect(NPC_NAME_POOLS.ru.maleFirst.length).toBeGreaterThanOrEqual(50);
    expect(NPC_NAME_POOLS.ru.maleLast.length).toBeGreaterThanOrEqual(50);
    expect(NPC_NAME_POOLS.ru.femaleFirst.length).toBeGreaterThanOrEqual(45);
    expect(NPC_NAME_POOLS.ru.femaleLast.length).toBeGreaterThanOrEqual(50);
    expect(NPC_NAME_POOLS.ru.callsigns.length).toBeGreaterThanOrEqual(45);

    let totalFeatureTraits = 0;
    for (const statKey of ["str", "con", "dex", "int", "pow", "cha"]) {
      const bucket = DISTINGUISHING_FEATURES_BY_STAT[statKey];
      expect(bucket.high.length).toBeGreaterThanOrEqual(15);
      expect(bucket.low.length).toBeGreaterThanOrEqual(15);
      expect(bucket.neutral.length).toBeGreaterThanOrEqual(6);
      totalFeatureTraits +=
        bucket.high.length + bucket.low.length + bucket.neutral.length;
    }
    expect(totalFeatureTraits).toBeGreaterThanOrEqual(220);

    const syncCatalog = getBuilderCatalogSnapshotSync();
    const validUids = new Set(syncCatalog.map((c) => c.uid));

    for (const arch of NPC_ARCHETYPE_PROFILES) {
      expect(arch.occupations.length).toBeGreaterThanOrEqual(10);
      expect(arch.concepts.length).toBeGreaterThanOrEqual(8);
      for (const list of Object.values(arch.loadoutPool ?? {})) {
        for (const uid of list) {
          expect(validUids.has(uid)).toBe(true);
        }
      }
    }
  });

  test("10.6 Granular Individual Locks & Section Locks strictly protect Dossier fields, Stats, Distinguishing Features, Skills, Cart Items, Presets & Squad Spawns", async () => {
    const {
      createInitialWizardState,
      applyRollDossierToWizardState,
      applyRollStatsToWizardState,
      applyRollFeaturesToWizardState,
      applyRollSkillsToWizardState,
      applyRollLoadoutToWizardState,
      applyClearLoadoutToWizardState,
      applyFullRandomNpcToWizardState,
      applySelectPresetToWizardState,
      buildEntityPayloadsFromWizardState,
    } = await import("../../module/applications/entity-builder.js");
    const { loadUnifiedBuilderItemCatalog } = await import(
      "../../module/applications/builder-item-catalog.js"
    );

    const catalog = await loadUnifiedBuilderItemCatalog();
    const st = createInitialWizardState("npc", "specops");

    // 1. Section Dossier Lock blocks both full dossier reroll and single-field reroll
    st.name = "Илья «Север» Соболев";
    st.npcHook = "Ключевой свидетель операции";
    st.locks.dossier = true;
    expect(applyRollDossierToWizardState(st)).toBe(false);
    expect(applyRollDossierToWizardState(st, { field: "name" })).toBe(false);
    expect(st.name).toBe("Илья «Север» Соболев");
    expect(st.npcHook).toBe("Ключевой свидетель операции");
    st.locks.dossier = false;

    // 2. Individual Dossier Field Locks preserve locked fields while rerolling unlocked fields
    st.locks.fields.name = true;
    st.locks.fields.npcHook = true;
    const prevProf = st.profession;
    expect(applyRollDossierToWizardState(st)).toBe(true);
    expect(st.name).toBe("Илья «Север» Соболев");
    expect(st.npcHook).toBe("Ключевой свидетель операции");
    expect(st.profession).not.toBe(prevProf);
    // Single-field reroll on locked field returns false; on unlocked field updates ONLY that field
    expect(applyRollDossierToWizardState(st, { field: "name" })).toBe(false);
    const profAfterFull = st.profession;
    expect(
      applyRollDossierToWizardState(st, { field: "shortDescription" }),
    ).toBe(true);
    expect(st.profession).toBe(profAfterFull);

    // 3. Individual Stat & Feature Locks across Smart 4D6, Array, Shuffle, Single Stat & Single Feature
    st.stats = { str: 18, con: 14, dex: 15, int: 11, pow: 16, cha: 7 };
    st.npcStatFeatures = {
      str: "Кулаки-молоты",
      con: "Не знает усталости",
      dex: "Быстрая реакция",
      int: "",
      pow: "Несгибаемый взгляд Куратора",
      cha: "Резкий голос",
    };
    st.locks.statValues.str = true;
    st.locks.statValues.pow = true;
    st.locks.statFeatures.cha = true;

    expect(applyRollStatsToWizardState(st, { mode: "smart4d6" })).toBe(true);
    expect(st.stats.str).toBe(18);
    expect(st.stats.pow).toBe(16);
    expect(st.npcStatFeatures.str).toBe("Кулаки-молоты");
    expect(st.npcStatFeatures.pow).toBe("Несгибаемый взгляд Куратора");
    expect(st.npcStatFeatures.cha).toBe("Резкий голос");

    expect(
      applyRollStatsToWizardState(st, { mode: "array", arrayId: "extreme" }),
    ).toBe(true);
    expect(st.stats.str).toBe(18);
    expect(st.stats.pow).toBe(16);

    expect(applyRollStatsToWizardState(st, { mode: "shuffle" })).toBe(true);
    expect(st.stats.str).toBe(18);
    expect(st.stats.pow).toBe(16);

    // Single-feature reroll on a neutral (10) stat populates from the neutral feature pool!
    st.stats.int = 10;
    expect(applyRollFeaturesToWizardState(st, { singleStatKey: "int" })).toBe(
      true,
    );
    expect(st.npcStatFeatures.int.length).toBeGreaterThan(3);
    // Locked cha feature blocks single-feature reroll
    expect(applyRollFeaturesToWizardState(st, { singleStatKey: "cha" })).toBe(
      false,
    );
    expect(st.npcStatFeatures.cha).toBe("Резкий голос");

    // 4. Individual Skill & Typed Skill Locks
    st.npcSkills.firearms = 88;
    st.locks.skillKeys.firearms = true;
    st.npcTypedSkills = [
      {
        group: "ForeignLanguage",
        label: "Норвежский",
        proficiency: 75,
        locked: true,
      },
    ];
    expect(applyRollSkillsToWizardState(st)).toBe(true);
    expect(st.npcSkills.firearms).toBe(88);
    expect(
      st.npcTypedSkills.some(
        (t) => t.label === "Норвежский" && t.proficiency === 75 && t.locked,
      ),
    ).toBe(true);
    expect(
      applyRollSkillsToWizardState(st, { singleSkillKey: "firearms" }),
    ).toBe(false);
    expect(applyRollSkillsToWizardState(st, { singleTypedIndex: 0 })).toBe(
      false,
    );

    // 5. Individual Cart Item Lock survives loadout reroll, inventory clear, Full Chaos, AND Preset switch!
    const lockedItemRow = st.inventoryItems[0];
    lockedItemRow.locked = true;
    lockedItemRow.name = "Именной ПМ с глушителем";

    expect(applyClearLoadoutToWizardState(st)).toBe(true);
    expect(st.inventoryItems).toHaveLength(1);
    expect(st.inventoryItems[0].name).toBe("Именной ПМ с глушителем");

    expect(applyRollLoadoutToWizardState(st, catalog)).toBe(true);
    expect(
      st.inventoryItems.some(
        (r) => r.name === "Именной ПМ с глушителем" && r.locked,
      ),
    ).toBe(true);

    // Full Chaos roll preserves EVERY locked field, stat, feature, skill & cart item!
    applyFullRandomNpcToWizardState(st, catalog, { isChaos: true });
    expect(st.name).toBe("Илья «Север» Соболев");
    expect(st.npcHook).toBe("Ключевой свидетель операции");
    expect(st.stats.str).toBe(18);
    expect(st.stats.pow).toBe(16);
    expect(st.npcStatFeatures.cha).toBe("Резкий голос");
    expect(st.npcSkills.firearms).toBe(88);
    expect(
      st.inventoryItems.some((r) => r.name === "Именной ПМ с глушителем"),
    ).toBe(true);

    // Switching Preset on Step 1 ALSO preserves locked elements!
    const switched = applySelectPresetToWizardState(st, "scientist");
    expect(switched.presetId).toBe("scientist");
    expect(switched.name).toBe("Илья «Север» Соболев");
    expect(switched.npcHook).toBe("Ключевой свидетель операции");
    expect(switched.stats.str).toBe(18);
    expect(switched.npcSkills.firearms).toBe(88);
    expect(
      switched.inventoryItems.some((r) => r.name === "Именной ПМ с глушителем"),
    ).toBe(true);

    // Squad spawning with individual variation honors locked statValues, locked hooks & locked skills!
    switched.spawnCount = 3;
    switched.varySquadMembers = true;
    switched.locks.fields.name = false; // let squad members get distinct names while keeping hook/str/firearms locked!
    const squadPayloads = buildEntityPayloadsFromWizardState(switched);
    expect(squadPayloads).toHaveLength(3);
    for (const p of squadPayloads) {
      expect(p.data.system.statistics.str.value).toBe(18);
      expect(p.data.system.skills.firearms.proficiency).toBe(88);
      expect(p.data.system.notes).toContain("Ключевой свидетель операции");
    }
  });

  test("10.7 Self-Service Custom Pool Extension persists, imports/exports JSON, and feeds live NPC generators", async () => {
    const {
      CUSTOM_POOL_CATEGORIES,
      saveCustomGeneratorPools,
      appendCustomPoolEntry,
      setCustomPoolBucketFromText,
      exportCustomPoolsJson,
      importCustomPoolsJson,
      getBuiltInPoolForKey,
      rollSingleDossierField,
      rollSingleDistinguishingFeature,
      generateNpcSkillsForArchetype,
    } = await import("../../module/applications/npc-generator-tables.js");
    const { countTotalCustomPoolEntries } = await import(
      "../../module/applications/npc-pool-manager.js"
    );

    let worldStoredPools = {};
    global.game.settings = {
      get: (_ns, key) =>
        key === "npcCustomGeneratorPools" ? worldStoredPools : null,
      set: async (_ns, key, val) => {
        if (key === "npcCustomGeneratorPools") worldStoredPools = val;
        return val;
      },
    };

    await saveCustomGeneratorPools({});
    expect(CUSTOM_POOL_CATEGORIES.length).toBeGreaterThanOrEqual(34);
    expect(getBuiltInPoolForKey("dossier_hooks").length).toBeGreaterThanOrEqual(
      55,
    );

    const addRes = await appendCustomPoolEntry(
      "dossier_hooks",
      "Уникальная зацепка Архангельского архива",
    );
    expect(addRes.added).toBe(true);
    // Duplicate append is ignored cleanly
    const dupRes = await appendCustomPoolEntry(
      "dossier_hooks",
      "Уникальная зацепка Архангельского архива",
    );
    expect(dupRes.added).toBe(false);

    await setCustomPoolBucketFromText(
      "features_str_high",
      "Руки портового крановщика\nШрам от гарпуна на предплечье\nРуки портового крановщика",
    );
    expect(worldStoredPools.features_str_high).toEqual([
      "Руки портового крановщика",
      "Шрам от гарпуна на предплечье",
    ]);

    // Export & Import JSON merge
    const exported = exportCustomPoolsJson();
    expect(JSON.parse(exported).dossier_hooks).toContain(
      "Уникальная зацепка Архангельского архива",
    );

    await importCustomPoolsJson(
      JSON.stringify({
        typed_skills: ["Science:Криобиология вечной мерзлоты"],
      }),
      { merge: true },
    );
    expect(countTotalCustomPoolEntries()).toBe(4);

    // Verify custom entries sit at the end of merged pools (`rng = () => 0.9999` picks the last merged item!)
    const pickedHook = rollSingleDossierField("npcHook", {
      archetypeId: "investigator",
      rng: () => 0.9999,
    });
    expect(pickedHook).toBe("Уникальная зацепка Архангельского архива");

    const pickedFeat = rollSingleDistinguishingFeature("str", 16, {
      rng: () => 0.9999,
    });
    expect(pickedFeat).toBe("Шрам от гарпуна на предплечье");

    const skOut = generateNpcSkillsForArchetype({
      archetypeId: "scientist",
      tierId: "veteran",
      rng: () => 0.79999, // < 0.8 typed trigger & picks near tail of combinedTypedPool
    });
    expect(Array.isArray(skOut.typedSkills)).toBe(true);

    // Clean up custom pool state after test
    await saveCustomGeneratorPools({});
    delete global.game.settings;
  });
});
