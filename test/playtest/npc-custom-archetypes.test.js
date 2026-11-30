import { describe, test, expect, afterEach } from "@jest/globals";
import {
  createCustomNpcArchetype,
  renameCustomNpcArchetype,
  deleteCustomNpcArchetype,
  getCustomNpcArchetypes,
  getNpcArchetypeProfile,
  getAllNpcArchetypeProfiles,
  saveCustomGeneratorPools,
  getCustomGeneratorPools,
  appendCustomPoolEntry,
  setCustomPoolBucketFromText,
  scopedPoolKey,
  getMergedPoolList,
  getBuiltInPoolForKey,
  exportCustomPoolsJson,
  importCustomPoolsJson,
  rollSingleDossierField,
  rollSingleDistinguishingFeature,
  generateNpcSkillsForArchetype,
} from "../../module/applications/npc-generator-tables.js";
import {
  createInitialWizardState,
  getBuilderPresets,
  applySelectPresetToWizardState,
  applyRollFeaturesToWizardState,
  applyRollSkillsToWizardState,
} from "../../module/applications/entity-builder.js";

const originalGame = global.game;
function mockSettings() {
  const values = { npcCustomGeneratorPools: {}, npcCustomArchetypes: [] };
  global.game = {
    settings: {
      get: (_namespace, key) => values[key],
      set: async (_namespace, key, value) => {
        values[key] = value;
        return value;
      },
    },
  };
  return values;
}

afterEach(() => {
  global.game = originalGame;
});

describe("NPC archetype-specific pools", () => {
  test("custom roles persist, inherit their base and participate in the builder", async () => {
    const store = mockSettings();
    const entry = await createCustomNpcArchetype("Полярник", "scientist");
    expect(store.npcCustomArchetypes).toEqual([entry]);
    const base = getNpcArchetypeProfile("scientist");
    const custom = getNpcArchetypeProfile(entry.id);
    expect(custom.coreSkills).toEqual(base.coreSkills);
    expect(custom.loadoutPool).toEqual(base.loadoutPool);
    expect(getBuilderPresets("npc").some((p) => p.id === entry.id)).toBe(true);
    expect(createInitialWizardState("npc", entry.id).presetId).toBe(entry.id);
    expect(
      applySelectPresetToWizardState(createInitialWizardState("npc"), entry.id)
        .presetId,
    ).toBe(entry.id);
    await renameCustomNpcArchetype(entry.id, "Ледовый исследователь");
    expect(getNpcArchetypeProfile(entry.id).fallbackLabel).toBe(
      "Ледовый исследователь",
    );
    await expect(createCustomNpcArchetype("", "scientist")).rejects.toThrow();
    await expect(
      createCustomNpcArchetype("Нет базы", "missing"),
    ).rejects.toThrow();
  });

  test("global entries stay compatible, scoped entries feed only the matching role in all generators", async () => {
    mockSettings();
    const custom = await createCustomNpcArchetype("Полярник", "scientist");
    const { id } = custom;
    await saveCustomGeneratorPools({ dossier_hooks: ["общая зацепка"] });
    for (const [key, value] of Object.entries({
      dossier_hooks: "полярная зацепка",
      dossier_occupations_any: "полярная профессия",
      dossier_concepts_any: "полярный типаж",
      dossier_appearances: "полярная внешность",
      features_str_high: "полярная примета",
      typed_skills: "Science:Полярная наука",
      names_ru_maleFirst: "Арктур",
      names_ru_maleLast: "Полярный",
    }))
      await appendCustomPoolEntry(scopedPoolKey(key, id), value);

    expect(getMergedPoolList([], "dossier_hooks", id)).toEqual([
      "общая зацепка",
      "полярная зацепка",
    ]);
    expect(getMergedPoolList([], "dossier_hooks", "scientist")).toEqual([
      "общая зацепка",
    ]);
    expect(
      rollSingleDossierField("npcHook", { archetypeId: id, rng: () => 0.999 }),
    ).toBe("полярная зацепка");
    expect(
      rollSingleDossierField("npcHook", {
        archetypeId: "scientist",
        rng: () => 0.999,
      }),
    ).toBe("общая зацепка");
    expect(
      rollSingleDossierField("profession", {
        archetypeId: id,
        rng: () => 0.999,
      }),
    ).toBe("полярная профессия");
    expect(
      rollSingleDossierField("shortDescription", {
        archetypeId: id,
        rng: () => 0.999,
      }),
    ).toBe("полярный типаж. полярная внешность");
    expect(
      rollSingleDossierField("name", { archetypeId: id, rng: () => 0.999 }),
    ).toBe("Арктур Полярный");
    expect(
      rollSingleDistinguishingFeature("str", 16, {
        archetypeId: id,
        rng: () => 0.999,
      }),
    ).toBe("полярная примета");
    expect(
      rollSingleDistinguishingFeature("str", 16, {
        archetypeId: "scientist",
        rng: () => 0.999,
      }),
    ).not.toBe("полярная примета");
    const profile = getNpcArchetypeProfile(id);
    const lockedSkillKeys = Object.fromEntries(
      [...profile.coreSkills, ...profile.secondaryPool].map((key) => [
        key,
        true,
      ]),
    );
    const rolls = [0, 0, 0, 0, 0.999, 0.5];
    const skillResult = generateNpcSkillsForArchetype({
      archetypeId: id,
      lockedSkillKeys,
      rng: () => rolls.shift() ?? 0.5,
    });
    expect(skillResult.typedSkills.map((skill) => skill.label)).toContain(
      "Полярная наука",
    );
    const state = createInitialWizardState("npc", id);
    state.stats.str = 16;
    applyRollFeaturesToWizardState(state, {
      singleStatKey: "str",
      rng: () => 0.999,
    });
    expect(state.npcStatFeatures.str).toBe("полярная примета");
    state.npcTypedSkills = [
      { group: "Science", label: "Старая", proficiency: 50 },
    ];
    applyRollSkillsToWizardState(state, {
      singleTypedIndex: 0,
      rng: () => 0.999,
    });
    expect(state.npcTypedSkills[0].label).toBe("Полярная наука");
    expect(getBuiltInPoolForKey("dossier_occupations_any", id)).toEqual(
      getNpcArchetypeProfile("scientist").occupations,
    );
    await setCustomPoolBucketFromText(
      scopedPoolKey("dossier_hooks", id),
      "новая\nновая",
    );
    expect(
      getCustomGeneratorPools()[scopedPoolKey("dossier_hooks", id)],
    ).toEqual(["новая"]);
  });

  test("JSON round trips roles and scoped pools; legacy JSON merges; deletion is isolated", async () => {
    mockSettings();
    const a = await createCustomNpcArchetype("Первый", "scientist");
    const b = await createCustomNpcArchetype("Второй", "specops");
    await appendCustomPoolEntry(
      scopedPoolKey("dossier_hooks", a.id),
      "тайна А",
    );
    await appendCustomPoolEntry(
      scopedPoolKey("dossier_hooks", b.id),
      "тайна Б",
    );
    const json = exportCustomPoolsJson();
    await deleteCustomNpcArchetype(a.id);
    expect(
      getCustomGeneratorPools()[scopedPoolKey("dossier_hooks", a.id)],
    ).toBeUndefined();
    expect(
      getCustomGeneratorPools()[scopedPoolKey("dossier_hooks", b.id)],
    ).toEqual(["тайна Б"]);
    await importCustomPoolsJson(json);
    expect(getAllNpcArchetypeProfiles().some((p) => p.id === a.id)).toBe(true);
    expect(
      getCustomGeneratorPools()[scopedPoolKey("dossier_hooks", a.id)],
    ).toEqual(["тайна А"]);
    await importCustomPoolsJson('{"dossier_hooks":["старая запись"]}');
    expect(getCustomNpcArchetypes()).toHaveLength(2);
    expect(getCustomGeneratorPools().dossier_hooks).toEqual(["старая запись"]);
    const conflict = JSON.stringify({
      __archetypes: [{ ...a, name: "другая роль" }],
    });
    await expect(importCustomPoolsJson(conflict)).rejects.toThrow();
    expect(getNpcArchetypeProfile(a.id).fallbackLabel).toBe("Первый");
  });
  test("manager actions create a role and save only its selected bucket", async () => {
    const store = mockSettings();
    const priorFoundry = global.foundry;
    const priorUi = global.ui;
    class FakeApplication {
      render() {
        return this;
      }

      async _prepareContext() {
        return {};
      }
    }
    global.foundry = {
      applications: {
        api: {
          ApplicationV2: FakeApplication,
          HandlebarsApplicationMixin: (base) => base,
          DialogV2: () => {},
        },
      },
    };
    global.ui = { notifications: { info: () => {}, warn: () => {} } };
    global.game.user = { isGM: true };
    global.game.i18n = { localize: (key) => key };
    try {
      const { openNpcPoolManager } = await import(
        "../../module/applications/npc-pool-manager.js"
      );
      let saved = 0;
      const app = await openNpcPoolManager({
        initialArchetypeId: "scientist",
        onSaved: () => {
          saved += 1;
        },
      });
      const nodes = {
        "[name='archetypeName']": { value: "Полярник" },
        "[name='archetypeBase']": { value: "scientist" },
        "[name='customLines']": { value: "" },
      };
      app.element = { querySelector: (key) => nodes[key] ?? null };
      const { actions } = app.constructor.DEFAULT_OPTIONS;
      const event = { preventDefault() {} };
      await actions.createArchetype.call(app, event);
      const role = store.npcCustomArchetypes[0];
      expect(app.activeArchetypeId).toBe(role.id);
      expect((await app._prepareContext({})).isCustomArchetype).toBe(true);
      nodes["[name='customLines']"].value = "Ледяной след";
      await actions.savePoolBucket.call(app, event);
      expect(
        store.npcCustomGeneratorPools[scopedPoolKey("dossier_hooks", role.id)],
      ).toEqual(["Ледяной след"]);
      expect(saved).toBe(2);
    } finally {
      global.foundry = priorFoundry;
      global.ui = priorUi;
    }
  });
});
