/* eslint-disable max-classes-per-file */
import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, test } from "@jest/globals";

let createInitialChaseState;
let resolveActorChaseSkillTarget;
let resolveChaseExchange;
let getCalledShotSpec;
let buildEntityPayloadFromWizardState;
let createInitialWizardState;
let getActorTraits;
let applySuppressivePinFromAttackMessage;
let resolveMeleeReactionFromAttackMessage;
let computeLethalityOutcome;
let applyVehicleCrashToCrew;
let assignActorToVehicleCrew;
let computeVehicleRamLethality;
let getVehicleCrew;
let removeVehicleCrewMember;
let setVehicleCrewRole;
let buildActorDataFromStatBlock;
let extractSanLossFromText;
let extractTraitsFromText;
let inferAttackSelectiveFireProfile;
let computeRitualActivationTarget;
let executeRitualActivation;
let executeTomeStudy;
let parseRitualCostNumbers;

function installFoundryRollAndGameStubs(fixedTotals = [25, 4, 30, 60]) {
  let cursor = 0;
  global.Roll = class MockRoll {
    constructor(formula) {
      this.formula = formula;
      this.total = 0;
    }

    async evaluate() {
      const next = fixedTotals[cursor % fixedTotals.length];
      cursor += 1;
      this.total = next;
      return this;
    }
  };

  const DummyField = class {};
  global.foundry = {
    ...(global.foundry || {}),
    abstract: { TypeDataModel: DummyField },
    data: {
      fields: {
        HTMLField: DummyField,
        SchemaField: DummyField,
        BooleanField: DummyField,
        NumberField: DummyField,
        StringField: DummyField,
        ArrayField: DummyField,
        ObjectField: DummyField,
        TypedObjectField: DummyField,
        FilePathField: DummyField,
      },
    },
    dice: {
      terms: { RollTerm: DummyField },
    },
    applications: {
      api: {
        DialogV2: DummyField,
        ApplicationV2: DummyField,
        HandlebarsApplicationMixin: (Base) => Base,
      },
      handlebars: {
        renderTemplate: async () => "<div>card</div>",
      },
    },
    utils: {
      ...(global.foundry?.utils || {}),
      escapeHTML: (s) => String(s ?? ""),
      mergeObject: (a, b) => ({ ...a, ...b }),
    },
  };

  global.game = {
    i18n: {
      localize: (k) => k,
      format: (k, data) => `${k}:${JSON.stringify(data)}`,
      has: () => true,
    },
    user: { isGM: true, targets: new Set() },
    settings: { get: () => "publicroll" },
    actors: new Map(),
  };

  global.ChatMessage = {
    create: async (payload) => payload,
    getSpeaker: () => ({}),
    getSpeakerActor: () => null,
    getWhisperRecipients: () => [],
  };

  global.ui = {
    notifications: {
      info: () => {},
      warn: () => {},
    },
  };
}

beforeAll(async () => {
  installFoundryRollAndGameStubs();

  ({
    createInitialChaseState,
    resolveActorChaseSkillTarget,
    resolveChaseExchange,
  } = await import("../../module/applications/chase-tracker.js"));
  ({ getCalledShotSpec } = await import(
    "../../module/applications/combat-mini-hud.js"
  ));
  ({ buildEntityPayloadFromWizardState, createInitialWizardState } =
    await import("../../module/applications/entity-builder.js"));
  ({ getActorTraits } = await import("../../module/combat/actor-traits.js"));
  ({
    applySuppressivePinFromAttackMessage,
    resolveMeleeReactionFromAttackMessage,
  } = await import("../../module/combat/tactical-actions.js"));
  ({ computeLethalityOutcome } = await import(
    "../../module/combat/targeting.js"
  ));
  ({
    applyVehicleCrashToCrew,
    assignActorToVehicleCrew,
    computeVehicleRamLethality,
    getVehicleCrew,
    removeVehicleCrewMember,
    setVehicleCrewRole,
  } = await import("../../module/combat/vehicle-mechanics.js"));
  ({
    buildActorDataFromStatBlock,
    extractSanLossFromText,
    extractTraitsFromText,
    inferAttackSelectiveFireProfile,
  } = await import("../../module/macros/stat-parser-macro.js"));
  ({
    computeRitualActivationTarget,
    executeRitualActivation,
    executeTomeStudy,
    parseRitualCostNumbers,
  } = await import("../../module/sanity/hypergeometry.js"));
});

describe("v2.1.0-ru.13 Roadmap Feature Verification", () => {
  test("1. Compendium PPE/armor items and all 15 vehicles carry preset traits & hugeTarget Lethality rule works", () => {
    const gasMask = JSON.parse(
      fs.readFileSync(
        "packs/source/equipment/gas_mask_cbrn_mg5eQ3kGC6RNT4do.json",
        "utf8",
      ),
    );
    expect(gasMask.flags?.deltagreen?.grantedTraits?.gasImmunity).toBe(true);

    const nvg = JSON.parse(
      fs.readFileSync(
        "packs/source/equipment/nvg_goggles_pvs14_wLlCX5Lg4g1gbNFp.json",
        "utf8",
      ),
    );
    expect(nvg.flags?.deltagreen?.grantedTraits?.blindImmunity).toBe(true);

    const hazmat = JSON.parse(
      fs.readFileSync(
        "packs/source/equipment/hazmat_suit_level_a_PMzTmt521G75As3g.json",
        "utf8",
      ),
    );
    expect(hazmat.flags?.deltagreen?.grantedTraits?.gasImmunity).toBe(true);
    expect(hazmat.flags?.deltagreen?.grantedTraits?.poisonImmunity).toBe(true);
    expect(hazmat.flags?.deltagreen?.grantedTraits?.fireImmunity).toBe(true);

    const bombSuit = JSON.parse(
      fs.readFileSync(
        "packs/source/armor/Bomb_Suit_oYJsYalfaNchDt34.json",
        "utf8",
      ),
    );
    expect(bombSuit.flags?.deltagreen?.grantedTraits?.fireImmunity).toBe(true);

    const vehicleDocs = fs
      .readdirSync("packs/source/vehicles")
      .filter((f) => f.endsWith(".json"))
      .map((vf) =>
        JSON.parse(
          fs.readFileSync(path.join("packs/source/vehicles", vf), "utf8"),
        ),
      )
      .filter((doc) => doc.type === "vehicle");
    expect(vehicleDocs.length).toBe(15);
    for (const vDoc of vehicleDocs) {
      expect(vDoc.flags?.deltagreen?.traits?.hugeTarget).toBe(true);
    }

    expect(getActorTraits({ type: "vehicle", items: [] }).hugeTarget).toBe(
      true,
    );

    const hugeOutcome = computeLethalityOutcome({
      rollTotal: 15,
      baseLethality: 20,
      targetArmor: 10,
      armorPiercing: 3,
      isHugeTarget: true,
    });
    expect(hugeOutcome.isLethalSuccess).toBe(false);
    expect(hugeOutcome.isHugeTarget).toBe(true);
    expect(hugeOutcome.netDamage).toBe(13); // 20 baseLethality - (10 armor - 3 AP) = 13 HP!
  });

  test("2. Suppressive Fire pinning, Opposed Melee Dodge/Fight Back, and Mini-HUD Called Shot specs work", async () => {
    expect(getCalledShotSpec("none")).toEqual({
      id: "none",
      mod: 0,
      ignoreArmor: false,
      badge: "",
    });
    expect(getCalledShotSpec("partial")).toEqual({
      id: "partial",
      mod: -20,
      ignoreArmor: true,
      badge: "−20%",
    });
    expect(getCalledShotSpec("heavy")).toEqual({
      id: "heavy",
      mod: -40,
      ignoreArmor: true,
      badge: "−40%",
    });

    installFoundryRollAndGameStubs([35, 35]);

    const pinnedApplied = [];
    const defenderActor = {
      id: "def1",
      name: "Агент Волков",
      type: "agent",
      flags: {},
      items: [],
      effects: [],
      system: {
        skills: {
          dodge: { proficiency: 50 },
          unarmed_combat: { proficiency: 55 },
        },
      },
      toggleStatusEffect: async (statusId) => {
        pinnedApplied.push(statusId);
        return true;
      },
      createEmbeddedDocuments: async (_type, docs) => {
        pinnedApplied.push(...docs);
      },
    };
    const fearlessActor = {
      id: "fear1",
      name: "Шоггот",
      type: "unnatural",
      flags: { deltagreen: { traits: { stunFearImmunity: true } } },
      items: [],
      effects: [],
      system: {},
    };

    global.canvas = {
      ready: true,
      dimensions: { size: 100 },
      grid: { size: 100 },
      scene: {
        grid: { size: 100, distance: 1 },
        regions: [
          {
            flags: {
              deltagreen: {
                blastTemplate: true,
                sourceItemUuid: "Actor.a1.Item.w1",
              },
            },
            shapes: [{ type: "circle", x: 100, y: 100, radius: 300 }],
          },
        ],
      },
      tokens: {
        placeables: [
          { x: 100, y: 100, width: 1, height: 1, actor: defenderActor },
          { x: 120, y: 120, width: 1, height: 1, actor: fearlessActor },
        ],
        controlled: [{ actor: defenderActor }],
      },
    };

    const missedBurstMsg = {
      rolls: [{ total: 78, target: 50, isSuccess: false, isCritical: false }],
      getFlag: (_scope, key) =>
        key === "attackContext"
          ? {
              itemUuid: "Actor.a1.Item.w1",
              killRadius: "2 м",
              fireModeId: "burst5",
              attackerName: "Пулемётчик",
            }
          : null,
    };

    const pinRes = await applySuppressivePinFromAttackMessage(missedBurstMsg);
    expect(pinRes.pinnedNames).toEqual(["Агент Волков"]);
    expect(pinRes.immuneNames).toEqual(["Шоггот"]);
    expect(pinnedApplied.length).toBe(1);

    const meleeHitMsg = {
      rolls: [{ total: 35, target: 50, isSuccess: true, isCritical: false }],
      getFlag: (_scope, key) =>
        key === "attackContext"
          ? {
              isMeleeAttack: true,
              rollTotal: 35,
              rollTarget: 50,
              attackerName: "Культист",
            }
          : null,
    };
    const dodgeRes = await resolveMeleeReactionFromAttackMessage(
      meleeHitMsg,
      "dodge",
    );
    expect(dodgeRes.defenderWon).toBe(true);
  });

  test("3. Hypergeometry Tome Study, Ritual Activation, and Constructor Tome/Ritual archetypes work", async () => {
    expect(parseRitualCostNumbers("6 ПВ, 2 ОЗ, 1D8 ОР")).toEqual({
      wpCost: 6,
      hpCost: 2,
    });
    expect(
      computeRitualActivationTarget({
        currentSan: 60,
        complexity: "Complex",
        extraWp: 2,
      }),
    ).toBe(59);

    const tomeWizard = createInitialWizardState("item", "occult_tome");
    const tomePayload = buildEntityPayloadFromWizardState(tomeWizard);
    expect(tomePayload.documentType).toBe("Item");
    expect(tomePayload.data.type).toBe("tome");
    expect(tomePayload.data.system.unnaturalSkillIncrease).toBe(8);

    const ritualWizard = createInitialWizardState("item", "hyper_ritual");
    const ritualPayload = buildEntityPayloadFromWizardState(ritualWizard);
    expect(ritualPayload.documentType).toBe("Item");
    expect(ritualPayload.data.type).toBe("ritual");
    expect(ritualPayload.data.system.complexity).toBe("Complex");

    installFoundryRollAndGameStubs([20, 3, 18, 2]);
    const scholar = {
      name: "Доктор Орлов",
      type: "npc",
      system: {
        health: { value: 12, max: 12 },
        wp: { value: 14, max: 14 },
        sanity: { value: 96, max: 99 },
        statistics: { pow: { value: 14 } },
        skills: {
          unnatural: { proficiency: 2 },
          occult: { proficiency: 40 },
        },
      },
      async update(patch) {
        for (const [k, v] of Object.entries(patch)) {
          const parts = k.split(".");
          let obj = this;
          for (let i = 0; i < parts.length - 1; i += 1) obj = obj[parts[i]];
          obj[parts[parts.length - 1]] = v;
        }
      },
    };
    const tomeDoc = {
      name: "De Vermis Mysteriis",
      flags: {},
      system: {
        unnaturalSkillIncrease: 8,
        occultSkillIncrease: 5,
        revealed: false,
        sanity: { successLoss: "1D4", failedLoss: "1D8" },
      },
      async update(patch) {
        if ("system.revealed" in patch) {
          this.system.revealed = patch["system.revealed"];
        }
      },
    };

    const studyRes = await executeTomeStudy(scholar, tomeDoc);
    expect(studyRes.newUnnatural).toBe(10);
    expect(studyRes.newOccult).toBe(45);
    expect(scholar.system.sanity.value).toBeLessThanOrEqual(89);
    expect(tomeDoc.system.revealed).toBe(true);

    const ritualDoc = {
      name: "Зов Извне",
      flags: {},
      system: {
        complexity: "Simple",
        activationCosts: "4 ПВ, 2 ОЗ",
        unnaturalSkillIncrease: 2,
        sanity: { successLoss: "2", failedLoss: "1D8" },
      },
      async update(patch) {
        Object.assign(this.flags, patch);
      },
    };
    const castRes = await executeRitualActivation(scholar, ritualDoc, {
      extraWp: 1,
    });
    expect(castRes.totalWpSpent).toBe(5);
    expect(castRes.totalHpSpent).toBe(2);
    expect(scholar.system.wp.value).toBe(9);
    expect(scholar.system.health.value).toBe(10);
  });

  test("4. Vehicle Crew assignment, Ramming Lethality, and Crew Crash damage work", async () => {
    installFoundryRollAndGameStubs([5, 6]);
    const agentA = {
      id: "ag1",
      uuid: "Actor.ag1",
      name: "Агент Соколов",
      type: "agent",
      system: {
        health: { value: 12, max: 12 },
        skills: {
          drive: { proficiency: 65 },
          heavy_weapons: { proficiency: 50 },
        },
      },
      async update(patch) {
        if ("system.health.value" in patch) {
          this.system.health.value = patch["system.health.value"];
        }
      },
    };
    const agentB = {
      id: "ag2",
      uuid: "Actor.ag2",
      name: "Агент Морозова",
      type: "agent",
      system: {
        health: { value: 11, max: 11 },
        skills: { drive: { proficiency: 40 }, firearms: { proficiency: 70 } },
      },
      async update(patch) {
        if ("system.health.value" in patch) {
          this.system.health.value = patch["system.health.value"];
        }
      },
    };
    global.game.actors.set("ag1", agentA);
    global.game.actors.set("ag2", agentB);

    const mrap = {
      id: "veh1",
      name: "Броневик MRAP",
      type: "vehicle",
      flags: { deltagreen: {} },
      system: {
        health: { value: 45, max: 45, protection: 10 },
        passengers: [],
      },
      getFlag(scope, key) {
        return this.flags?.[scope]?.[key];
      },
      async update(patch) {
        if ("flags.deltagreen.crew" in patch) {
          this.flags.deltagreen.crew = patch["flags.deltagreen.crew"];
        }
        if ("system.passengers" in patch) {
          this.system.passengers = patch["system.passengers"];
        }
      },
    };

    expect(computeVehicleRamLethality(mrap)).toBe(55);

    await assignActorToVehicleCrew(mrap, agentA);
    await assignActorToVehicleCrew(mrap, agentB);

    let crew = getVehicleCrew(mrap);
    expect(crew.length).toBe(2);
    expect(crew[0].role).toBe("driver");
    expect(crew[1].role).toBe("passenger");

    await setVehicleCrewRole(mrap, "ag2", "gunner");
    crew = getVehicleCrew(mrap);
    expect(crew.find((c) => c.actorId === "ag2")?.role).toBe("gunner");

    const crashRes = await applyVehicleCrashToCrew(mrap, {
      severity: "moderate",
    });
    expect(crashRes.results.length).toBe(2);
    expect(agentA.system.health.value).toBe(7);
    expect(agentB.system.health.value).toBe(5);

    await removeVehicleCrewMember(mrap, "ag2");
    expect(getVehicleCrew(mrap).length).toBe(1);
  });

  test("5. Interactive Chase Tracker resolves standard & critical opposed pursuit rounds", () => {
    let st = createInitialChaseState({
      mode: "vehicle",
      threshold: 3,
      pursuerName: "Перехватчик ФБР",
      pursuerTarget: 60,
      quarryName: "Беглец",
      quarryTarget: 50,
    });
    expect(st.margin).toBe(0);
    expect(st.status).toBe("active");

    st = resolveChaseExchange(st, { pursuerRoll: 33, quarryRoll: 70 });
    expect(st.margin).toBe(2);
    expect(st.status).toBe("active");

    st = resolveChaseExchange(st, { pursuerRoll: 45, quarryRoll: 80 });
    expect(st.margin).toBe(3);
    expect(st.status).toBe("pursuer_caught");

    expect(
      resolveActorChaseSkillTarget(
        {
          type: "agent",
          system: {
            skills: { athletics: { proficiency: 65 } },
            statistics: { con: { value: 12 } },
          },
        },
        "athletics",
      ),
    ).toBe(65);
  });

  test("6. Stat Block Parser extracts SAN Loss, Selective Fire modes, and RU/EN Immunities & Regeneration", () => {
    expect(extractSanLossFromText("ПОТЕРЯ РАССУДКА: 1/1к8.")).toEqual({
      successLoss: "1",
      failedLoss: "1D8",
    });
    expect(extractSanLossFromText("SAN LOSS: 1D4/1D20")).toEqual({
      successLoss: "1D4",
      failedLoss: "1D20",
    });

    const traits = extractTraitsFromText(
      "Огромная цель. Иммунитет к летальности, иммунитет к газу и яду. Пули наносят минимум 1 ОЗ. Регенерация +3 ОЗ в ход.",
    );
    expect(traits).toEqual({
      hugeTarget: true,
      lethalityImmunity: true,
      gasImmunity: true,
      poisonImmunity: true,
      bulletResistanceMin1: true,
      regeneration: 3,
    });

    expect(
      inferAttackSelectiveFireProfile({
        name: "Assault Rifle",
        lethality: 10,
      }),
    ).toEqual({
      fireModes: "auto",
      activeFireMode: "burst3",
      killRadius: "1 м",
      ammo: "30/30",
    });

    expect(
      inferAttackSelectiveFireProfile({
        name: "Крупнокалиберный пулемёт",
        lethality: 15,
      }),
    ).toEqual({
      fireModes: "heavy_auto",
      activeFireMode: "burst10",
      killRadius: "2 м",
      ammo: "100/100",
    });

    const rawCreatureBlock = [
      "ГОНЧАЯ УГЛОВ",
      "STR 20 CON 20 DEX 16 INT 12 POW 18 CHA 1",
      "HP 20 WP 18",
      "SKILLS: Alertness 70%, Athletics 75%.",
      "ATTACKS: Когти 65%, damage 1D10.",
      "SAN LOSS: 1/1D10.",
      "Иммунитет к газу. Неуязвимость к пулям. Регенерация +2.",
    ].join("\n");

    const built = buildActorDataFromStatBlock(rawCreatureBlock, "unnatural");
    expect(built.actorData.system.sanity.successLoss).toBe("1");
    expect(built.actorData.system.sanity.failedLoss).toBe("1D10");
    expect(built.actorData.flags?.deltagreen?.traits).toEqual({
      gasImmunity: true,
      bulletImmunity: true,
      regeneration: 2,
    });
  });
});
