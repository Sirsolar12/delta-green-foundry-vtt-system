/* eslint-disable max-classes-per-file, class-methods-use-this */
import { describe, expect, jest, test } from "@jest/globals";
import fs from "fs";

describe("Section 8 (v2.1.0-ru.12): HUD Right-Click Fix, Sleep Disorder, PPE Dynamic Hazard Sync, Hotbar Skills, Selective Fire & Step-by-Step Constructors", () => {
  test("8.1 Combat Mini-HUD right-clicking a weapon after 10 re-renders triggers roll handler strictly ONCE", async () => {
    const prevFoundry = global.foundry;
    const prevGame = global.game;
    const prevCanvas = global.canvas;
    const prevUi = global.ui;
    const prevRoll = global.Roll;
    const prevHtmlEl = global.HTMLElement;

    let dialogCalls = 0;

    try {
      class FakeElement {}
      global.HTMLElement = FakeElement;

      const dragHandle = {
        dataset: {},
        addEventListener: jest.fn(),
      };
      const weaponBtn = Object.assign(new FakeElement(), {
        dataset: {
          action: "hudRoll",
          rolltype: "weapon",
          iid: "w1",
          key: "firearms",
        },
        closest: (sel) => (sel.includes("hudRoll") ? weaponBtn : null),
      });

      const listeners = {};
      const persistentEl = {
        dataset: {},
        style: {},
        addEventListener: (type, fn) => {
          listeners[type] ??= [];
          listeners[type].push(fn);
        },
        querySelector: (sel) => {
          if (sel === ".dg-mini-hud__drag-handle") return dragHandle;
          if (sel === "[data-action='hudRoll']") return weaponBtn;
          return null;
        },
        querySelectorAll: () => [],
      };

      class MockAppV2 {
        constructor() {
          this.element = persistentEl;
          this.rendered = true;
          this.render = jest.fn();
        }
      }

      class DummyField {}
      global.foundry = {
        abstract: { TypeDataModel: class {} },
        data: {
          fields: {
            SchemaField: DummyField,
            BooleanField: DummyField,
            NumberField: DummyField,
            StringField: DummyField,
            HTMLField: DummyField,
            ArrayField: DummyField,
            ObjectField: DummyField,
            TypedObjectField: DummyField,
            FilePathField: DummyField,
          },
          operators: { ForcedDeletion: class {} },
        },
        applications: {
          api: {
            ApplicationV2: MockAppV2,
            DialogV2: class {},
            HandlebarsApplicationMixin: (Base) => Base,
          },
          sheets: { ActorSheetV2: class {}, ItemSheetV2: class {} },
          handlebars: {
            renderTemplate: jest.fn(async () => "<div>chat</div>"),
          },
        },
        dice: {
          Roll: { _mapLegacyRollMode: (m) => m || "public" },
        },
        utils: {
          getProperty: () => 0,
          escapeHTML: (s) => String(s ?? ""),
          deepClone: (v) => JSON.parse(JSON.stringify(v)),
        },
      };

      const weapon = {
        id: "w1",
        _id: "w1",
        name: "Glock 19",
        type: "weapon",
        system: {
          skill: "firearms",
          damage: "1D10",
          lethality: 0,
          ammo: "15/15",
          fireModes: "single",
          activeFireMode: "single",
          equipped: true,
        },
        flags: {},
      };

      const actor = {
        id: "ag1",
        uuid: "Actor.ag1",
        name: "Агент Орлов",
        type: "agent",
        items: Object.assign([weapon], {
          get: (id) => (id === "w1" ? weapon : null),
        }),
        system: {
          health: { value: 12, max: 12, protection: 0 },
          wp: { value: 12, max: 12 },
          sanity: { value: 60, currentBreakingPoint: 48 },
          statistics: { dex: { value: 12, x5: 60 } },
          skills: { firearms: { proficiency: 60, targetProficiency: 60 } },
          typedSkills: {},
          rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
        },
      };

      global.canvas = {
        ready: true,
        tokens: { controlled: [{ id: "t1", actor }], placeables: [] },
      };
      global.ui = { notifications: { warn: jest.fn(), info: jest.fn() } };
      global.game = {
        user: { id: "u1", isGM: true, character: actor, targets: new Set() },
        i18n: { localize: (k) => k, format: (k) => k },
        settings: { get: () => false },
      };
      global.Roll = class {
        constructor(formula, data = {}, options = {}) {
          this.formula = formula;
          this.data = data;
          this.options = options;
          this.total = 42;
        }

        async showDialog() {
          dialogCalls += 1;
          return null; // Cancel dialog after counting invocation
        }
      };

      jest.resetModules();
      const { getCombatMiniHud } = await import(
        "../../module/applications/combat-mini-hud.js"
      );
      const { DGPercentileRoll } = await import("../../module/roll/roll.js");
      jest
        .spyOn(DGPercentileRoll.prototype, "showDialog")
        .mockImplementation(async () => {
          dialogCalls += 1;
          return null;
        });

      const hud = getCombatMiniHud();
      await hud._onFirstRender({}, {});
      for (let i = 0; i < 10; i += 1) {
        hud._onRender({}, {});
      }

      expect(listeners.contextmenu).toHaveLength(1);
      expect(listeners.click).toHaveLength(1);
      expect(dragHandle.addEventListener).toHaveBeenCalledTimes(1);

      for (const handler of listeners.contextmenu) {
        handler({
          type: "contextmenu",
          button: 2,
          which: 3,
          target: weaponBtn,
          preventDefault: jest.fn(),
          stopPropagation: jest.fn(),
        });
      }

      await new Promise((r) => {
        setTimeout(r, 20);
      });
      expect(dialogCalls).toBe(1);
    } finally {
      global.foundry = prevFoundry;
      global.game = prevGame;
      global.canvas = prevCanvas;
      global.ui = prevUi;
      global.Roll = prevRoll;
      global.HTMLElement = prevHtmlEl;
    }
  });

  test("8.2 Sleep Disorder (`Расстройство сна`) has ZERO -20% check penalties, heals legacy effects, and requires a SAN check on Rest", async () => {
    const sleepPackDoc = JSON.parse(
      fs.readFileSync(
        "packs/source/disorders/sleep_disorder_41nHy5muxdsWw4PP.json",
        "utf8",
      ),
    );
    expect(sleepPackDoc.effects[0].system.changes).toEqual([]);
    expect(sleepPackDoc.effects[0].statuses).toEqual([]);

    const prevFoundry = global.foundry;
    const prevGame = global.game;
    const prevChatMessage = global.ChatMessage;
    const prevConfig = global.CONFIG;
    const prevRoll = global.Roll;

    let nextD100 = 88;
    const chatCreated = [];

    try {
      global.CONFIG = {
        sounds: { dice: "sounds/dice.wav" },
        ChatMessage: { modes: { public: "Public" } },
      };
      class DummyField {}
      global.foundry = {
        abstract: { TypeDataModel: class {} },
        data: {
          fields: {
            SchemaField: DummyField,
            BooleanField: DummyField,
            NumberField: DummyField,
            StringField: DummyField,
            HTMLField: DummyField,
            ArrayField: DummyField,
            ObjectField: DummyField,
            TypedObjectField: DummyField,
            FilePathField: DummyField,
          },
          operators: { ForcedDeletion: class {} },
        },
        applications: {
          api: {
            ApplicationV2: class {},
            DialogV2: class {},
            HandlebarsApplicationMixin: (Base) => Base,
          },
          sheets: { ActorSheetV2: class {}, ItemSheetV2: class {} },
          handlebars: {
            renderTemplate: jest.fn(
              async (_tpl, ctx) => ctx?.content || "<div/>",
            ),
          },
        },
        dice: {
          Roll: { _mapLegacyRollMode: (m) => m || "public" },
        },
        utils: {
          escapeHTML: (s) => String(s ?? ""),
          getProperty: () => 0,
          setProperty: () => true,
          getDocumentClass: () => global.ChatMessage,
          deepClone: (v) => JSON.parse(JSON.stringify(v)),
          mergeObject: (a = {}, b = {}) => ({ ...a, ...b }),
        },
      };
      global.game = {
        user: { id: "u1", isGM: false },
        users: { get: () => ({ name: "Player" }) },
        i18n: {
          lang: "ru",
          localize: (k) => k,
          format: (k, d) => `${k}:${JSON.stringify(d)}`,
        },
        settings: { get: () => false },
      };
      global.ChatMessage = class {
        constructor(data) {
          Object.assign(this, data);
        }

        applyMode() {}

        static getSpeaker() {
          return {};
        }

        static applyRollMode(m) {
          return m;
        }

        static async create(data) {
          chatCreated.push(data);
          return data;
        }
      };
      global.Roll = class {
        constructor(formula, data = {}, options = {}) {
          this.formula = formula;
          this.data = data;
          this.options = options;
          this.terms = [{ results: [{ result: nextD100 }] }];
        }

        async evaluate() {
          this.total = nextD100;
          this._evaluated = true;
          return this;
        }

        async render() {
          return "<div>roll</div>";
        }

        async toMessage(data) {
          return global.ChatMessage.create(data);
        }
      };

      jest.resetModules();
      const {
        DISORDER_MECHANICS,
        evaluateSleepDisorderBeforeRest,
        sanitizeSleepDisorderEffectsOnActor,
      } = await import("../../module/sanity/disorder-automation.js");

      expect(DISORDER_MECHANICS.sleepDisorder.changes).toEqual([]);

      const legacyEffect = {
        statuses: ["dg-acute-episode"],
        system: {
          changes: [{ key: "system.rollTarget.allSkills", value: "-20" }],
        },
        update: jest.fn(async (patch) => {
          legacyEffect.statuses = patch.statuses;
          legacyEffect.system.changes = patch["system.changes"];
        }),
      };

      const sleepMotivation = {
        id: "m1",
        type: "motivation",
        name: "Расстройство сна",
        system: {
          disorder: "sleepDisorder",
          crossedOut: true,
          disorderCured: false,
          acuteEpisode: false,
        },
        effects: [legacyEffect],
        update: jest.fn(async (patch) => {
          if ("system.acuteEpisode" in patch) {
            sleepMotivation.system.acuteEpisode = patch["system.acuteEpisode"];
          }
        }),
      };

      const agent = {
        id: "ag1",
        uuid: "Actor.ag1",
        name: "Агент Белов",
        type: "agent",
        items: [sleepMotivation],
        itemTypes: { motivation: [sleepMotivation] },
        system: {
          sanity: { value: 50, max: 99, currentBreakingPoint: 40 },
          wp: { value: 4, max: 12 },
          physical: { exhausted: true },
          rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
          skills: {},
          typedSkills: {},
          statistics: { pow: { value: 12, x5: 60 } },
        },
      };

      const cleanedCount = await sanitizeSleepDisorderEffectsOnActor(agent);
      expect(cleanedCount).toBe(1);
      expect(legacyEffect.system.changes).toEqual([]);
      expect(legacyEffect.statuses).toEqual([]);

      // 1. Failed SAN check (88 > 50) -> blocks rest!
      nextD100 = 88;
      const failRest = await evaluateSleepDisorderBeforeRest(agent);
      expect(failRest).toEqual({
        hasSleepDisorder: true,
        blocked: true,
        failedSanCheck: true,
      });
      expect(sleepMotivation.system.acuteEpisode).toBe(true);
      expect(
        chatCreated.some((m) =>
          String(m.content || "").includes("DG.SleepDisorder.RestFailedBody"),
        ),
      ).toBe(true);

      // 2. Passed SAN check (25 <= 50) -> unblocks rest and clears acuteEpisode!
      nextD100 = 25;
      const passRest = await evaluateSleepDisorderBeforeRest(agent);
      expect(passRest).toEqual({
        hasSleepDisorder: true,
        blocked: false,
        failedSanCheck: false,
      });
      expect(sleepMotivation.system.acuteEpisode).toBe(false);
    } finally {
      global.foundry = prevFoundry;
      global.game = prevGame;
      global.ChatMessage = prevChatMessage;
      global.CONFIG = prevConfig;
      global.Roll = prevRoll;
    }
  });

  test("8.3 Hazard Scene Regions & PPE (`СИЗ`): unequipping PPE inside a chemical/smoke zone applies penalty; equipping PPE removes penalty automatically", async () => {
    const prevGame = global.game;
    const prevUi = global.ui;

    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        user: { id: "gm1", isGM: true },
        i18n: {
          localize: (k) => k,
          format: (k, d) => `${k}:${JSON.stringify(d)}`,
        },
      };

      const {
        buildHazardRegionData,
        applyHazardEffectToActor,
        syncActorRespiratoryHazardEffects,
      } = await import("../../module/combat/hazard-regions.js");

      const gasMask = {
        id: "ppe1",
        name: "Противогаз M50",
        type: "gear",
        system: { equipped: true, respiratoryProtection: true },
      };

      const activeEffects = [];
      const agent = {
        id: "agPpe",
        uuid: "Actor.agPpe",
        name: "Агент Громов",
        type: "agent",
        items: [gasMask],
        effects: activeEffects,
        flags: {},
        createEmbeddedDocuments: jest.fn(async (_type, docs) => {
          docs.forEach((d, idx) =>
            activeEffects.push({ ...d, id: `hazEff${idx}` }),
          );
          return activeEffects;
        }),
        deleteEmbeddedDocuments: jest.fn(async (_type, ids) => {
          for (const id of ids) {
            const idx = activeEffects.findIndex((e) => e.id === id);
            if (idx >= 0) activeEffects.splice(idx, 1);
          }
        }),
      };

      const regionDoc = {
        id: "chemReg1",
        ...buildHazardRegionData({
          presetId: "chemical",
          name: "Хлорное облако",
          radiusMeters: 10,
          x: 500,
          y: 500,
          distancePixels: 50,
          effectPenalty: -40,
        }),
      };

      const scene = {
        dimensions: { size: 100 },
        tokens: [
          {
            id: "tokPpe",
            actorId: "agPpe",
            actor: agent,
            center: { x: 520, y: 510 },
          },
        ],
        regions: [regionDoc],
      };

      // Entering while PPE is equipped -> blocked, 0 effects!
      const initialApply = await applyHazardEffectToActor(
        agent,
        regionDoc.flags.deltagreen.hazardConfig,
        { regionId: regionDoc.id },
      );
      expect(initialApply).toBe(false);
      expect(activeEffects).toHaveLength(0);

      // Unequip PPE while standing inside the chemical zone -> -40% penalty applied automatically!
      gasMask.system.equipped = false;
      const unequipSync = await syncActorRespiratoryHazardEffects(agent, {
        scene,
      });
      expect(unequipSync).toEqual({ removedCount: 0, appliedCount: 1 });
      expect(activeEffects).toHaveLength(1);
      expect(activeEffects[0].system.changes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            key: "system.rollTarget.allSkills",
            value: "-40",
          }),
        ]),
      );

      // Re-equip PPE while affected -> -40% penalty removed automatically!
      gasMask.system.equipped = true;
      const reequipSync = await syncActorRespiratoryHazardEffects(agent, {
        scene,
      });
      expect(reequipSync).toEqual({ removedCount: 1, appliedCount: 0 });
      expect(activeEffects).toHaveLength(0);
    } finally {
      global.game = prevGame;
      global.ui = prevUi;
    }
  });

  test("8.4 Dragging Skills/Stats/SAN to Hotbar creates executable macros & Mini-HUD builds Quick Skills drawer", async () => {
    const prevFoundry = global.foundry;
    const prevGame = global.game;
    const prevMacro = global.Macro;
    const prevCanvas = global.canvas;
    const prevChatMessage = global.ChatMessage;
    const prevConfig = global.CONFIG;
    const prevRoll = global.Roll;

    try {
      global.CONFIG = {
        sounds: { dice: "sounds/dice.wav" },
        ChatMessage: { modes: { public: "Public" } },
      };
      class DummyField {}
      global.foundry = {
        abstract: { TypeDataModel: class {} },
        data: {
          fields: {
            SchemaField: DummyField,
            BooleanField: DummyField,
            NumberField: DummyField,
            StringField: DummyField,
            HTMLField: DummyField,
            ArrayField: DummyField,
            ObjectField: DummyField,
            TypedObjectField: DummyField,
            FilePathField: DummyField,
          },
          operators: { ForcedDeletion: class {} },
        },
        applications: {
          api: {
            ApplicationV2: class {},
            DialogV2: class {},
            HandlebarsApplicationMixin: (Base) => Base,
          },
          sheets: { ActorSheetV2: class {}, ItemSheetV2: class {} },
          handlebars: { renderTemplate: jest.fn(async () => "<div/>") },
        },
        dice: {
          Roll: { _mapLegacyRollMode: (m) => m || "public" },
        },
        utils: {
          fromUuid: jest.fn(async () => null),
          getProperty: () => 0,
          setProperty: () => true,
          getDocumentClass: () => global.ChatMessage,
          escapeHTML: (s) => String(s ?? ""),
          deepClone: (v) => JSON.parse(JSON.stringify(v)),
          mergeObject: (a = {}, b = {}) => ({ ...a, ...b }),
        },
      };

      const assigned = [];
      global.Macro = {
        create: jest.fn(async (data) => ({ id: "mac1", ...data })),
      };

      const controlledActor = {
        id: "agSkill",
        uuid: "Actor.agSkill",
        name: "Агент Морозова",
        type: "agent",
        items: [],
        system: {
          health: { value: 11, max: 11, protection: 0 },
          wp: { value: 13, max: 13 },
          sanity: { value: 65, currentBreakingPoint: 52 },
          statistics: {
            str: { value: 10, x5: 50 },
            con: { value: 12, x5: 60 },
            dex: { value: 13, x5: 65 },
            int: { value: 14, x5: 70 },
            pow: { value: 13, x5: 65 },
            cha: { value: 11, x5: 55 },
          },
          skills: {
            alertness: { proficiency: 60, targetProficiency: 60 },
            search: { proficiency: 55, targetProficiency: 55 },
          },
          typedSkills: {
            ts1: {
              group: "foreign_language",
              label: "Арабский",
              proficiency: 40,
              targetProficiency: 40,
            },
          },
          specialTraining: [
            { name: "Подводное плавание", attribute: "con", targetNumber: 60 },
          ],
          rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
        },
      };

      global.canvas = {
        ready: true,
        tokens: {
          controlled: [{ id: "tokS", actor: controlledActor }],
          placeables: [],
        },
      };
      global.ChatMessage = class {
        constructor(data) {
          Object.assign(this, data);
        }

        applyMode() {}

        static getSpeaker() {
          return {};
        }

        static applyRollMode(m) {
          return m;
        }

        static async create(d) {
          return d;
        }
      };
      global.Roll = class {
        constructor(formula, data = {}, options = {}) {
          this.formula = formula;
          this.data = data;
          this.options = options;
          this.terms = [{ results: [{ result: 33 }] }];
        }

        async evaluate() {
          this.total = 33;
          this._evaluated = true;
          return this;
        }

        async render() {
          return "<div>roll</div>";
        }

        async toMessage(d) {
          return d;
        }
      };
      global.game = {
        macros: [],
        user: {
          id: "u1",
          assignHotbarMacro: jest.fn(async (m, slot) =>
            assigned.push({ m, slot }),
          ),
        },
        users: { get: () => ({ name: "Player" }) },
        i18n: { localize: (k) => k, format: (k) => k },
        settings: { get: () => false },
      };

      jest.resetModules();
      const { createDeltaGreenMacro, rollActorCheckMacro } = await import(
        "../../module/macros/macro-functions.js"
      );
      const { buildCombatMiniHudContext } = await import(
        "../../module/applications/combat-mini-hud.js"
      );

      const macro = await createDeltaGreenMacro(
        {
          type: "DGSkillRoll",
          actorUuid: "Actor.agSkill",
          rollType: "skill",
          key: "alertness",
          label: "Бдительность",
        },
        3,
      );

      expect(macro.name).toBe("Бдительность");
      expect(macro.command).toContain("game.deltagreen.rollActorCheckMacro");
      expect(assigned).toHaveLength(1);
      expect(assigned[0].slot).toBe(3);

      const rolled = await rollActorCheckMacro({
        rollType: "skill",
        key: "alertness",
        actorUuid: "Actor.agSkill",
      });
      expect(rolled).toBe(true);

      const hudCtx = buildCombatMiniHudContext(controlledActor, {
        skillsExpanded: true,
      });
      expect(hudCtx.skillsExpanded).toBe(true);
      expect(hudCtx.quickStats).toHaveLength(6);
      expect(hudCtx.quickSkills.length).toBeGreaterThanOrEqual(4);
    } finally {
      global.foundry = prevFoundry;
      global.game = prevGame;
      global.Macro = prevMacro;
      global.canvas = prevCanvas;
      global.ChatMessage = prevChatMessage;
      global.CONFIG = prevConfig;
      global.Roll = prevRoll;
    }
  });

  test("8.5 Selective Fire cycles Burst & Auto modes, enforces burst Lethality & radii, and deducts exact ammo rounds", async () => {
    const {
      cycleWeaponFireMode,
      resolveWeaponDamageOutcomeMode,
      resolveWeaponFireModeState,
    } = await import("../../module/combat/selective-fire.js");
    const { adjustWeaponAmmo, parseWeaponAmmoState } = await import(
      "../../module/combat/weapon-ammo.js"
    );

    const rifle = {
      id: "wAuto",
      name: "M4A1",
      type: "weapon",
      system: {
        damage: "1D12",
        lethality: 10,
        ammo: "30/30",
        fireModes: "auto",
        activeFireMode: "single",
      },
      flags: {},
      update: jest.fn(async (patch) => {
        if ("system.activeFireMode" in patch) {
          rifle.system.activeFireMode = patch["system.activeFireMode"];
        }
        if ("system.ammo" in patch) {
          rifle.system.ammo = patch["system.ammo"];
        }
        if ("flags.deltagreen.ammoState" in patch) {
          rifle.flags.deltagreen = {
            ...(rifle.flags.deltagreen ?? {}),
            ammoState: patch["flags.deltagreen.ammoState"],
          };
        }
      }),
    };

    // Single shot: 1 round, regular damage 1D12
    expect(resolveWeaponFireModeState(rifle)).toMatchObject({
      hasSelectiveFire: true,
      activeModeId: "single",
      ammoCost: 1,
      isBurst: false,
    });
    expect(resolveWeaponDamageOutcomeMode(rifle)).toMatchObject({
      rollType: "damage",
      display: "1D12",
    });

    // Cycle -> burst3 (3 rounds, Lethality 10%, 1 м)
    await cycleWeaponFireMode(rifle);
    expect(resolveWeaponFireModeState(rifle)).toMatchObject({
      activeModeId: "burst3",
      ammoCost: 3,
      isBurst: true,
      effectiveLethality: 10,
      effectiveKillRadius: "1 м",
    });
    expect(resolveWeaponDamageOutcomeMode(rifle)).toMatchObject({
      rollType: "lethality",
      display: "10%",
    });
    await adjustWeaponAmmo(rifle, -3);
    expect(parseWeaponAmmoState(rifle).current).toBe(27);

    // Cycle -> burst10 (10 rounds, Lethality 10%, 2 м)
    await cycleWeaponFireMode(rifle);
    expect(resolveWeaponFireModeState(rifle)).toMatchObject({
      activeModeId: "burst10",
      ammoCost: 10,
      effectiveLethality: 10,
      effectiveKillRadius: "2 м",
    });
    await adjustWeaponAmmo(rifle, -10);
    expect(parseWeaponAmmoState(rifle).current).toBe(17);

    // Cycle -> auto20 (20 rounds, Lethality 15%, 3 м)
    await cycleWeaponFireMode(rifle);
    const autoState = resolveWeaponFireModeState(rifle);
    expect(autoState).toMatchObject({
      activeModeId: "auto20",
      ammoCost: 20,
      effectiveLethality: 15,
      effectiveKillRadius: "3 м",
    });
    // Remaining 17 < 20 needed for auto20!
    expect(parseWeaponAmmoState(rifle).current < autoState.ammoCost).toBe(true);
  });

  test("8.6 Step-by-Step Constructors create Unnatural, NPC, Vehicle & Item payloads and enforce Mechanical Immunities & Regeneration", async () => {
    const prevGame = global.game;
    const prevFoundry = global.foundry;

    try {
      global.game = {
        user: { isGM: true },
        i18n: {
          localize: (k) => k,
          format: (k, d) => `${k}:${JSON.stringify(d)}`,
        },
      };
      global.foundry = {
        utils: { escapeHTML: (s) => String(s ?? "") },
      };

      const { createInitialWizardState, buildEntityPayloadFromWizardState } =
        await import("../../module/applications/entity-builder.js");
      const {
        applyTraitDamageModification,
        getActorTraits,
        isActorImmuneToCondition,
        isActorImmuneToHazard,
      } = await import("../../module/combat/actor-traits.js");

      // 1. Unnatural Predator preset
      const houndState = createInitialWizardState("unnatural", "predator");
      const houndPayload = buildEntityPayloadFromWizardState(houndState);
      expect(houndPayload.documentType).toBe("Actor");
      expect(houndPayload.data.type).toBe("unnatural");
      expect(houndPayload.data.flags.deltagreen.traits).toMatchObject({
        bulletResistanceMin1: true,
        gasImmunity: true,
        blindImmunity: true,
        regeneration: 2,
      });
      expect(houndPayload.data.items.length).toBeGreaterThanOrEqual(3);

      // Firearms deal max 1 HP and NO Lethality instant kill against `bulletResistanceMin1`!
      const min1Mod = applyTraitDamageModification(houndPayload.data, {
        dealtDamage: 14,
        isLethalSuccess: true,
        nonLethalFallbackDamage: 14,
        weaponSkill: "firearms",
      });
      expect(min1Mod).toEqual({
        finalDamage: 1,
        finalLethalSuccess: false,
        traitAppliedKey: "bulletResistanceMin1",
      });

      // 2. Incorporeal entity with complete `bulletImmunity`
      const ghostState = createInitialWizardState("unnatural", "incorporeal");
      const ghostPayload = buildEntityPayloadFromWizardState(ghostState);
      const zeroBulletMod = applyTraitDamageModification(ghostPayload.data, {
        dealtDamage: 11,
        isLethalSuccess: false,
        weaponSkill: "firearms",
      });
      expect(zeroBulletMod).toEqual({
        finalDamage: 0,
        finalLethalSuccess: false,
        traitAppliedKey: "bulletImmunity",
      });
      // Melee dark-alloy blade still deals full damage!
      const meleeMod = applyTraitDamageModification(ghostPayload.data, {
        dealtDamage: 9,
        isLethalSuccess: false,
        weaponSkill: "melee_weapons",
      });
      expect(meleeMod.finalDamage).toBe(9);

      // 3. NPC SpecOps preset + Vehicle SWAT APC preset + Hazmat Armor Item preset
      const npcPayload = buildEntityPayloadFromWizardState(
        createInitialWizardState("npc", "specops"),
      );
      expect(npcPayload.data.type).toBe("npc");
      expect(
        npcPayload.data.items.some((i) => i.system?.fireModes === "auto"),
      ).toBe(true);

      const apcPayload = buildEntityPayloadFromWizardState(
        createInitialWizardState("vehicle", "swat_apc"),
      );
      expect(apcPayload.data.type).toBe("vehicle");
      expect(apcPayload.data.flags.deltagreen.traits.gasImmunity).toBe(true);

      const hazmatPayload = buildEntityPayloadFromWizardState(
        createInitialWizardState("item", "hazmat_armor"),
      );
      expect(hazmatPayload.documentType).toBe("Item");
      expect(hazmatPayload.data.type).toBe("armor");
      expect(hazmatPayload.data.flags.deltagreen.grantedTraits).toMatchObject({
        gasImmunity: true,
        poisonImmunity: true,
        fireImmunity: true,
      });

      // Equipping the Hazmat Armor on an ordinary human NPC grants gas, poison & fire immunities!
      const humanWearingHazmat = {
        type: "npc",
        flags: {},
        items: [hazmatPayload.data],
      };
      expect(getActorTraits(humanWearingHazmat)).toMatchObject({
        gasImmunity: true,
        poisonImmunity: true,
        fireImmunity: true,
      });
      expect(
        isActorImmuneToHazard(humanWearingHazmat, { presetId: "chemical" }),
      ).toBe(true);
      expect(
        isActorImmuneToHazard(humanWearingHazmat, { presetId: "fire" }),
      ).toBe(true);
      expect(isActorImmuneToCondition(humanWearingHazmat, "dg-burning")).toBe(
        true,
      );

      // Unequipping the Hazmat Armor removes those granted immunities immediately!
      hazmatPayload.data.system.equipped = false;
      expect(
        isActorImmuneToHazard(humanWearingHazmat, { presetId: "chemical" }),
      ).toBe(false);
    } finally {
      global.game = prevGame;
      global.foundry = prevFoundry;
    }
  });
});
