/* eslint-disable max-classes-per-file, class-methods-use-this, no-empty-function, lines-between-class-members */
import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, test } from "@jest/globals";

const ru = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));

class BaseField {
  constructor(options = {}, context = {}) {
    this.options = options;
    this.name = context.name;
  }
}
class SchemaField extends BaseField {
  constructor(fields = {}, options = {}, context = {}) {
    super(options, context);
    this.fields = fields;
  }
}

beforeAll(() => {
  global.CONFIG = { sounds: { dice: "sounds/dice.wav" } };
  global.Actor = class {
    constructor(data = {}) {
      Object.assign(this, data);
    }
    prepareData() {}
    async update(data) {
      return data;
    }
  };
  global.ChatMessage = {
    getSpeaker: ({ alias } = {}) => ({ alias: alias || "Agent" }),
    create: async (data) => data,
  };
  global.TokenDocument = class {};
  global.Roll = class {
    constructor(formula = "1d100", data = {}, options = {}) {
      this.formula = formula;
      this.data = data;
      this.options = options;
      this.total = null;
    }
    async evaluate() {
      return this;
    }
  };
  global.canvas = {
    scene: null,
    tokens: { controlled: [], get: () => null },
  };
  global.foundry = {
    abstract: { TypeDataModel: class {} },
    applications: {
      api: {
        DialogV2: class {},
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => Base,
      },
      handlebars: {
        renderTemplate: async (_tpl, ctx) => `<div>${ctx?.content ?? ""}</div>`,
      },
    },
    dice: {
      Roll: global.Roll,
    },
    data: {
      fields: {
        SchemaField,
        BooleanField: class extends BaseField {},
        NumberField: class extends BaseField {},
        StringField: class extends BaseField {},
        HTMLField: class extends BaseField {},
        ArrayField: class extends BaseField {},
        ObjectField: class extends BaseField {},
        TypedObjectField: class extends BaseField {},
        FilePathField: class extends BaseField {},
      },
    },
    utils: {
      escapeHTML: (s) => String(s ?? ""),
      deepClone: (o) => JSON.parse(JSON.stringify(o)),
      mergeObject: (a, b) => ({ ...a, ...b }),
      randomID: () => "id12345678901234",
      hasProperty: (obj, key) => key in (obj || {}),
      expandObject: (obj) => obj,
      getProperty: (obj, dotPath) =>
        dotPath.split(".").reduce((acc, p) => acc?.[p], obj),
    },
  };
  global.game = {
    i18n: {
      lang: "ru",
      localize: (k) => ru[k] ?? k,
      format: (k, d = {}) => {
        let s = ru[k] ?? k;
        for (const [key, val] of Object.entries(d)) {
          s = s.replaceAll(`{${key}}`, String(val));
        }
        return s;
      },
      has: (k) => k in ru,
    },
    settings: { get: () => false },
    user: { id: "gm1", isGM: true },
    users: new Map([["gm1", { id: "gm1", name: "Куратор" }]]),
  };
});

describe("Suite 3: Rules & Formula Fuzzing + Bug 1–8 Regressions", () => {
  test("Bug 1 regression: clampPercentileRollTarget keeps 0% base skills at 0% under negative modifiers while clamping >0% skills at 1%", async () => {
    const { clampPercentileRollTarget } = await import(
      "../../module/active-effect/runtime/derived.js"
    );

    expect(clampPercentileRollTarget(0, -20)).toBe(0);
    expect(clampPercentileRollTarget(0, -40)).toBe(0);
    expect(clampPercentileRollTarget(0, 20)).toBe(20);
    expect(clampPercentileRollTarget(10, -20)).toBe(1);
    expect(clampPercentileRollTarget(1, -20)).toBe(1);
    expect(clampPercentileRollTarget(85, 30)).toBe(99);
    expect(clampPercentileRollTarget(120, 20, { allowOver99: true })).toBe(140);
  });

  test("Bug 2 regression: DGPercentileRoll respects targetProficiency === 0 and never classifies roll 01 on a 0% target as a Fumble", async () => {
    const { DGPercentileRoll } = await import(
      "../../module/roll/classes/dg-percentile-roll.js"
    );

    const mockActor = {
      type: "agent",
      system: {
        statistics: { str: { x5: 50 } },
        skills: {
          demolitions: { proficiency: 40, targetProficiency: 0 },
          alertness: { proficiency: 20, targetProficiency: 20 },
        },
        typedSkills: {},
        sanity: { value: 50, ritual: 49 },
        rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
      },
    };

    const zeroSkillRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "demolitions",
        actor: mockActor,
      },
    );
    expect(zeroSkillRoll.target).toBe(0);
    expect(zeroSkillRoll.effectiveTarget).toBe(0);

    // Roll 01 on 0% skill -> regular failure (NOT success, NOT critical fumble!)
    zeroSkillRoll.total = 1;
    expect(zeroSkillRoll.isSuccess).toBe(false);
    expect(zeroSkillRoll.isCritical).toBe(false);

    // Roll 11 or 100 on 0% skill -> critical failure (fumble)
    zeroSkillRoll.total = 11;
    expect(zeroSkillRoll.isSuccess).toBe(false);
    expect(zeroSkillRoll.isCritical).toBe(true);
    zeroSkillRoll.total = 100;
    expect(zeroSkillRoll.isSuccess).toBe(false);
    expect(zeroSkillRoll.isCritical).toBe(true);

    // Roll 01 on >=1% skill -> critical success
    const trainedRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "alertness",
        actor: mockActor,
      },
    );
    trainedRoll.total = 1;
    expect(trainedRoll.isSuccess).toBe(true);
    expect(trainedRoll.isCritical).toBe(true);
  });

  test("Bug 3 & 4 regression: Home Pursuits, Medical, Requisition, and Opposed d100 handle 0% targets and capped Bond gains accurately", async () => {
    const { evaluateHomeD100, executeHomePursuit } = await import(
      "../../module/sanity/home-pursuits.js"
    );
    const { resolveOpposedD100 } = await import(
      "../../module/macros/handler-tools.js"
    );

    // 0% target never succeeds even on 01, and 01 is not a fumble
    expect(evaluateHomeD100(1, 0)).toEqual({
      isSuccess: false,
      isCritical: false,
    });
    expect(evaluateHomeD100(11, 0)).toEqual({
      isSuccess: false,
      isCritical: true,
    });
    expect(evaluateHomeD100(1, 1)).toEqual({
      isSuccess: true,
      isCritical: true,
    });
    expect(evaluateHomeD100(100, 99)).toEqual({
      isSuccess: false,
      isCritical: true,
    });

    const opposedZero = resolveOpposedD100({
      rollA: 1,
      targetA: 0,
      rollB: 45,
      targetB: 50,
    });
    expect(opposedZero.outcomeA.isSuccess).toBe(false);
    expect(opposedZero.winner).toBe("B");

    // Verify Bond delta display when Bond gain caps at CHA (e.g. 11 + 5 -> 12 at CHA 12 => +1, not +5!)
    const prevRoll = global.Roll;
    const prevChatCreate = global.ChatMessage.create;
    const rollQueue = [20, 5]; // d100 = 20 (success vs SAN 60), 1d6 = 5
    global.Roll = class {
      constructor() {
        this.total = rollQueue.shift() ?? 1;
      }
      async evaluate() {
        return this;
      }
    };
    let capturedChatHtml = "";
    global.ChatMessage.create = async (data) => {
      capturedChatHtml = data.content;
      return data;
    };

    try {
      const bond = {
        id: "b1",
        name: "Семья",
        system: { score: 11 },
        async update(patch) {
          if ("system.score" in patch)
            this.system.score = patch["system.score"];
        },
      };
      const actor = {
        type: "agent",
        name: "Агент",
        items: { get: (id) => (id === "b1" ? bond : null) },
        system: {
          statistics: {
            cha: { value: 12, effectiveValue: 12 },
            pow: { x5: 60 },
          },
          sanity: { value: 60, max: 99 },
        },
        async update() {},
      };

      await executeHomePursuit(actor, {
        pursuit: "fulfill_responsibilities",
        bondId: "b1",
      });
      expect(bond.system.score).toBe(12);
      expect(capturedChatHtml).toContain("+1");
      expect(capturedChatHtml).not.toContain("+5");
    } finally {
      global.Roll = prevRoll;
      global.ChatMessage.create = prevChatCreate;
    }
  });

  test("Bug 5 regression: Every query in all 4 STANDARD_LOADOUTS resolves to the exact intended localized compendium item", async () => {
    const { STANDARD_LOADOUTS } = await import("../../module/gear/loadouts.js");

    const packDocs = new Map();
    for (const dir of fs.readdirSync("packs/source")) {
      const docs = [];
      for (const f of fs.readdirSync(path.join("packs/source", dir))) {
        if (f.endsWith(".json")) {
          const doc = JSON.parse(
            fs.readFileSync(path.join("packs/source", dir, f), "utf8"),
          );
          if (doc._key && !doc._key.startsWith("!folders!")) docs.push(doc);
        }
      }
      packDocs.set(`deltagreen.${dir}`, docs);
    }

    const matchedNamesByLoadout = {};
    for (const lo of STANDARD_LOADOUTS) {
      matchedNamesByLoadout[lo.id] = [];
      for (const q of lo.queries) {
        const docs = packDocs.get(q.pack) || [];
        const found = docs.find((d) => q.match.test(d.name));
        expect(found).toBeDefined();
        matchedNamesByLoadout[lo.id].push(found.name);
      }
    }

    expect(matchedNamesByLoadout.federal_agent).toContain(
      "Зашифрованная тактическая рация (AES-256 / AN/PRC-152)",
    );
    expect(matchedNamesByLoadout.swat_tactical).toContain("Дробовик (дробь)");
    expect(matchedNamesByLoadout.swat_tactical).toContain("Боевой кинжал");
    expect(matchedNamesByLoadout.special_operator).toContain("Боевой кинжал");
    expect(matchedNamesByLoadout.special_operator).toContain(
      "Очки ночного видения поколения III+ (AN/PVS-14 / PVS-31)",
    );
    expect(matchedNamesByLoadout.special_operator).toContain(
      "Военный / туристический GPS-навигатор",
    );
    expect(matchedNamesByLoadout.police_officer).toContain(
      "Усиленный кевларовый жилет",
    );
  });

  test("Bug 6 regression: Damaged Veterans Captivity & Things Man compute exact Breaking Points and clamp low stats at 1", async () => {
    const { computeAgentBreakingPoint } = await import(
      "../../module/data/derived/actor-derived.js"
    );
    const { applyDamagedVeteranModifications } = await import(
      "../../module/profession/damaged-veteran-modifiers.js"
    );

    // POW 12 -> Captivity reduces POW to 9 and SAN to 55; Breaking Point stays 48 (60 - 12), NOT 36!
    const captivityActor = {
      system: {
        statistics: { pow: { value: 9, effectiveValue: 9 } },
        sanity: { value: 55 },
      },
    };
    expect(computeAgentBreakingPoint(captivityActor, "captivity")).toBe(48);

    // Things Man Was Not Meant to Know resets Breaking Point to new SAN - POW (48 - 12 = 36)
    const thingsManActor = {
      system: {
        statistics: { pow: { value: 12, effectiveValue: 12 } },
        sanity: { value: 48 },
      },
    };
    expect(computeAgentBreakingPoint(thingsManActor, "thingsMan")).toBe(36);

    // Low POW/CHA (3) clamps at 1 instead of dropping to 0
    let appliedUpdate = null;
    const minStatActor = {
      system: {
        statistics: {
          pow: { value: 3, effectiveValue: 3 },
          cha: { value: 3, effectiveValue: 3 },
        },
        skills: { occult: { proficiency: 10 } },
        sanity: { value: 15 },
      },
      async update(u) {
        appliedUpdate = u;
      },
    };
    await applyDamagedVeteranModifications(
      minStatActor,
      { path: "captivity" },
      {},
    );
    expect(appliedUpdate["system.statistics.pow.value"]).toBe(1);
    expect(appliedUpdate["system.sanity.value"]).toBe(10);
  });

  test("Bug 7 regression: Vehicle armor guard, createDGChatMessage rolls forwarding, and flat rollback-skill-failure-state toggle", async () => {
    const DeltaGreenActor = (await import("../../module/actor/actor.js"))
      .default;
    const { createDGChatMessage } = await import(
      "../../module/chat/dg-chat-card.js"
    );
    const { handleInlineActions } = await import("../../module/chat/inline.js");

    // 7A: Vehicle with existing armor or DefaultVehicleArmorAdded === true never duplicates armor
    let embeddedCalls = 0;
    const vehicle = Object.create(DeltaGreenActor.prototype);
    vehicle.items = [{ type: "armor", name: "Кузов" }];
    vehicle.getFlag = async () => false;
    vehicle.setFlag = async () => {};
    vehicle.createEmbeddedDocuments = async () => {
      embeddedCalls += 1;
      return [];
    };
    await vehicle.AddBaseVehicleItemsIfMissing();
    expect(embeddedCalls).toBe(0);

    // 7B: createDGChatMessage forwards rolls array to ChatMessage.create
    let createdPayload = null;
    const prevCreate = global.ChatMessage.create;
    global.ChatMessage.create = async (p) => {
      createdPayload = p;
      return p;
    };
    try {
      const mockRoll = { total: 42 };
      await createDGChatMessage({
        actor: { name: "Агент", system: {} },
        rollLabel: "<b>Медицина</b>",
        content: "<p>Лечение</p>",
        rolls: [mockRoll],
      });
      expect(createdPayload.rolls).toEqual([mockRoll]);
    } finally {
      global.ChatMessage.create = prevCreate;
    }

    // 7C: rollback-skill-failure-state toggles flat dotted keys cleanly back and forth
    const actorUpdates = [];
    let storedRollback = { "system.skills.alertness.failure": false };
    const mockMsg = {
      speakerActor: {
        update: async (u) => actorUpdates.push(u),
      },
      content: '<div class="rollback-section"><label>Marked</label></div>',
      getFlag: (_scope, key) => (key === "rollbacks" ? storedRollback : null),
      update: async (u) => {
        if (u["flags.deltagreen.rollbacks"]) {
          storedRollback = u["flags.deltagreen.rollbacks"];
        }
      },
    };
    global.game.messages = { get: () => mockMsg };

    const mockBtn = {
      dataset: { action: "rollback-skill-failure-state" },
      closest: () => null,
    };
    await handleInlineActions(mockBtn, "m1");
    expect(actorUpdates[0]).toEqual({
      "system.skills.alertness.failure": false,
    });
    expect(storedRollback).toEqual({ "system.skills.alertness.failure": true });

    await handleInlineActions(mockBtn, "m1");
    expect(actorUpdates[1]).toEqual({
      "system.skills.alertness.failure": true,
    });
    expect(storedRollback).toEqual({
      "system.skills.alertness.failure": false,
    });
  });

  test("Bug 8 regression: Stat Block Parser imports both Russian and English stat blocks with full TypeDataModel compliance", async () => {
    const { buildActorDataFromStatBlock } = await import(
      "../../module/macros/stat-parser-macro.js"
    );

    const ruBlock = [
      "ОПЕРАТИВНИК КУЛЬТА",
      "СИЛ 13 ТЕЛ 12 ЛОВ 11 ИНТ 10 ВОЛ 12 ХАР 9",
      "ОЗ 13 СВ 12 ОР 45 Точка надлома 36",
      "Навыки: Бдительность 50%, Стрельба 55%, Поиск 45%, Тяжёлая техника 30%, Наука (Биология) 60%.",
      "Атаки: Средний пистолет 55%, урон 1к10, бронебойность 2. Осколочная граната 50%, летальность 15%.",
      "Снаряжение: Кевларовый жилет (броня 3), защищённая рация.",
      "Адаптации: адаптирован к насилию, паранойя.",
    ].join("\n");

    const { actorData, statBlock } = buildActorDataFromStatBlock(
      ruBlock,
      "npc",
    );
    expect(actorData.name).toBe("оперативник культа");
    expect(actorData.system.statistics.str.value).toBe(13);
    expect(actorData.system.statistics.pow.value).toBe(12);
    expect(actorData.system.health.value).toBe(13);
    expect(actorData.system.wp.value).toBe(12);
    expect(actorData.system.sanity.value).toBe(45);
    expect(actorData.system.sanity.currentBreakingPoint).toBe(36);
    expect(actorData.system.sanity.adaptations.violence.incident1).toBe(true);
    expect(actorData.system.skills.alertness.proficiency).toBe(50);
    expect(actorData.system.skills.firearms.proficiency).toBe(55);
    expect(actorData.system.skills.search.proficiency).toBe(45);
    expect(actorData.system.skills.heavy_machiner.proficiency).toBe(30);
    expect(typeof actorData.system.notes).toBe("string");

    const typedEntries = Object.values(actorData.system.typedSkills);
    expect(typedEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          group: "Science",
          label: "биология",
          proficiency: 60,
        }),
      ]),
    );

    expect(statBlock.armor).toEqual({ name: "кевларовый жилет", value: 3 });
    expect(statBlock.attacks).toEqual([
      expect.objectContaining({
        damage: "1d10",
        armorPiercing: 2,
        skillModifier: 55,
      }),
      expect.objectContaining({
        lethality: 15,
        skillModifier: 50,
      }),
    ]);

    // Agent mode also populates all 6 core statistics cleanly
    const agentParsed = buildActorDataFromStatBlock(ruBlock, "agent");
    expect(agentParsed.actorData.system.statistics.str.value).toBe(13);
    expect(agentParsed.actorData.system.statistics.cha.value).toBe(9);
  });

  test("Lethality d100 bijection (2d10), AP > Armor clamping, Sanity BP & Bond projection fuzzing, and all 61 Professions + 28 Bonus Packages", async () => {
    const {
      splitLethalityD100,
      computeLethalityOutcome,
      computeNetRegularDamage,
    } = await import("../../module/combat/targeting.js");
    const { computeBondProjection, computeSanityLossOutcome } = await import(
      "../../module/sanity/sanity-automation.js"
    );
    const { BONUS_SKILL_PACKAGES } = await import(
      "../../module/profession/bonus-packages.js"
    );
    const { parseProfessionSkillKey } = await import(
      "../../module/profession/keys.js"
    );

    // 1. splitLethalityD100(1..100) forms an exact bijection onto {1..10} x {1..10} (2d10)
    const seenPairs = new Set();
    for (let r = 1; r <= 100; r += 1) {
      const { die1, die2, rawSum } = splitLethalityD100(r);
      expect(die1).toBeGreaterThanOrEqual(1);
      expect(die1).toBeLessThanOrEqual(10);
      expect(die2).toBeGreaterThanOrEqual(1);
      expect(die2).toBeLessThanOrEqual(10);
      expect(rawSum).toBe(die1 + die2);
      seenPairs.add(`${die1},${die2}`);
    }
    expect(seenPairs.size).toBe(100);

    // 2. Lethality 100 always fails (even on crit 100% target -> 40 HP damage) & Vehicle immunity
    const critRoll100 = computeLethalityOutcome({
      rollTotal: 100,
      baseLethality: 50,
      isCritical: true,
      targetType: "agent",
      targetArmor: 0,
    });
    expect(critRoll100.isLethalSuccess).toBe(false);
    expect(critRoll100.netDamage).toBe(40);

    const vsVehicle = computeLethalityOutcome({
      rollTotal: 11,
      baseLethality: 15,
      targetType: "vehicle",
      targetArmor: 5,
    });
    expect(vsVehicle.isLethalSuccess).toBe(false);
    expect(vsVehicle.isHugeTarget).toBe(true);
    expect(vsVehicle.netDamage).toBe(10);

    // 3. AP > Armor never turns negative armor into extra bonus damage
    expect(
      computeNetRegularDamage({
        rawDamage: 6,
        targetArmor: 3,
        armorPiercing: 10,
      }).netDamage,
    ).toBe(6);
    expect(
      computeNetRegularDamage({
        rawDamage: 2,
        targetArmor: 5,
        armorPiercing: 0,
      }).netDamage,
    ).toBe(0);

    // 4. Bond projection when WP runs out mid-projection and SAN clamping at 0
    const proj = computeBondProjection({
      sanLoss: 4,
      projectionRoll: 4,
      currentWp: 2, // < 1 WP after spending -> projection fails!
      bondScore: 10,
    });
    expect(proj.succeeded).toBe(false);
    expect(proj.netSanLoss).toBe(4);
    expect(proj.newWp).toBe(0);

    const sanOut = computeSanityLossOutcome({
      currentSan: 3,
      currentBreakingPoint: 10,
      pow: 12,
      netSanLoss: 8,
    });
    expect(sanOut.newSan).toBe(0);
    expect(sanOut.permanentInsanity).toBe(true);

    // 5. All 28 Bonus Packages have 8 slots and valid ru labels
    expect(BONUS_SKILL_PACKAGES.length).toBe(28);
    for (const pkg of BONUS_SKILL_PACKAGES) {
      expect(pkg.slots.length).toBe(8);
      expect(pkg.labelKey in ru).toBe(true);
    }

    // 6. All 19 professions + 42 federal agencies have valid parseable skill keys & bonds 1..4
    for (const packDir of ["professions", "federal-agencies"]) {
      for (const f of fs.readdirSync(path.join("packs/source", packDir))) {
        if (f.endsWith(".json")) {
          const doc = JSON.parse(
            fs.readFileSync(path.join("packs/source", packDir, f), "utf8"),
          );
          if (doc.type === "profession") {
            expect(doc.system.bonds).toBeGreaterThanOrEqual(1);
            expect(doc.system.bonds).toBeLessThanOrEqual(4);
            for (const k of Object.keys(doc.system.automaticSkills || {})) {
              expect(parseProfessionSkillKey(k)).not.toBeNull();
            }
            for (const k of Object.keys(doc.system.optionSkills || {})) {
              if (k !== "optionPicks") {
                expect(parseProfessionSkillKey(k)).not.toBeNull();
              }
            }
          }
        }
      }
    }
  });
});
