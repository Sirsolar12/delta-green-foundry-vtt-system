/* eslint-disable max-classes-per-file */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, jest, test } from "@jest/globals";

import {
  adjustGearUses,
  consumeGearUseAfterRoll,
  findActiveRespiratoryProtectionGear,
  findAvailableMedicalGear,
  formatGearSkillBonusBadge,
  parseGearUsesState,
  refillGearUses,
  resolveMatchingEquippedGearBonus,
} from "../../module/gear/gear-automation.js";
import { applyWeaponEffectsToActors } from "../../module/combat/weapon-effects.js";
import { applyHazardEffectToActor } from "../../module/combat/hazard-regions.js";
import { refreshDerivedAfterActiveEffects } from "../../module/active-effect/runtime/derived.js";

function loadItemById(dir, id) {
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith(".json")) {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      if (doc._id === id) return doc;
    }
  }
  throw new Error(`Missing ${id} in ${dir}`);
}

describe("Section 4 (v2.1.0-ru.9): Medical Kits, Gear Charges, Auto +20% Bonuses, PPE & Compendium Gear AEs", () => {
  test("4.1 IFAK, Surgical Kit, Lockpicks & Halligan resolve +20% bonuses and track uses cleanly", async () => {
    const ifak = loadItemById("packs/source/equipment", "NIVuFlCXVnWmEO1F");
    const surgicalKit = loadItemById(
      "packs/source/equipment",
      "W70odfcIIrVirG3e",
    );
    const lockpicks = loadItemById(
      "packs/source/equipment",
      "1sEsFy5N1fUtfoz9",
    );
    const halligan = loadItemById("packs/source/equipment", "yIVjId38XJYUFLzT");

    expect(parseGearUsesState(ifak)).toEqual({
      hasUses: true,
      current: 4,
      max: 4,
      display: "4/4",
    });
    expect(ifak.system.skillBonus).toEqual({
      skill: "first_aid",
      bonus: 20,
      consumeUse: true,
    });

    const liveIfak = {
      ...ifak,
      id: "ifak1",
      update: jest.fn(async function update(patch) {
        if ("system.uses.value" in patch) {
          this.system.uses.value = patch["system.uses.value"];
        }
      }),
    };

    const prevGame = global.game;
    const prevUi = global.ui;
    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        i18n: {
          localize: (k) => k,
          format: (k, d) => `${k}:${JSON.stringify(d)}`,
        },
      };

      expect(formatGearSkillBonusBadge(liveIfak)).toBe(
        "+20% DG.Skills.first_aid",
      );

      const agent = {
        type: "agent",
        system: {
          typedSkills: {
            tsLock: {
              label: "Слесарное дело",
              group: "Craft",
              proficiency: 40,
            },
          },
        },
        items: [liveIfak, surgicalKit, lockpicks, halligan],
      };

      // Matches IFAK on first_aid
      const faMatch = resolveMatchingEquippedGearBonus(agent, {
        rollType: "skill",
        key: "first_aid",
      });
      expect(faMatch).not.toBeNull();
      expect(faMatch.bonus).toBe(20);
      expect(faMatch.consumeUse).toBe(true);

      // Consume 1 charge -> 3/4
      await consumeGearUseAfterRoll(faMatch);
      expect(liveIfak.system.uses.value).toBe(3);

      // Deplete IFAK to 0/4 -> Surgical Kit (6/6) takes over for first_aid, and Surgery also gets +20%
      await adjustGearUses(liveIfak, -3);
      expect(liveIfak.system.uses.value).toBe(0);

      const fallbackMatch = findAvailableMedicalGear(
        agent,
        "hospital",
        "surgery",
      );
      expect(fallbackMatch?.itemName).toBe(surgicalKit.name);
      expect(fallbackMatch?.bonus).toBe(20);

      // Refill IFAK back to 4/4
      await refillGearUses(liveIfak);
      expect(liveIfak.system.uses.value).toBe(4);

      // Typed skill Craft (tsLock) matches Lockpicks ("craft")
      const craftMatch = resolveMatchingEquippedGearBonus(agent, {
        rollType: "skill",
        key: "tsLock",
      });
      expect(craftMatch?.itemName).toBe(lockpicks.name);
      expect(craftMatch?.bonus).toBe(20);

      // Stat check STRx5 matches Halligan breaching kit ("str")
      const strMatch = resolveMatchingEquippedGearBonus(agent, {
        rollType: "stat",
        key: "str",
      });
      expect(strMatch?.itemName).toBe(halligan.name);
      expect(strMatch?.bonus).toBe(20);
    } finally {
      global.game = prevGame;
      global.ui = prevUi;
    }
  });

  test("4.2 DGPercentileRoll + processDGRoll auto-applies +20% IFAK bonus and spends 1 charge only when rolled", async () => {
    const prevFoundry = global.foundry;
    const prevGame = global.game;
    const prevUi = global.ui;
    const prevConfig = global.CONFIG;
    const prevRoll = global.Roll;
    const prevCanvas = global.canvas;
    const prevChatMessage = global.ChatMessage;

    class DummyField {}
    class MockRoll {
      constructor(formula, data = {}, options = {}) {
        this.formula = formula;
        this.data = data;
        this.options = options;
        this.total = 35;
      }

      static _mapLegacyRollMode(m) {
        return m;
      }

      async evaluate() {
        this.total = 35;
        return this;
      }

      async render() {
        return "<div>35</div>";
      }
    }

    class MockChatMessage {
      constructor(data) {
        Object.assign(this, data);
      }

      // eslint-disable-next-line class-methods-use-this
      applyMode() {}

      static getSpeaker() {
        return {};
      }

      static async create(data) {
        return { id: "msg1", ...data };
      }
    }

    global.Roll = MockRoll;
    global.ChatMessage = MockChatMessage;
    global.canvas = { scene: null };
    global.CONFIG = { sounds: { dice: "dice.wav" } };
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
      dice: { Roll: MockRoll },
      applications: {
        api: {
          ApplicationV2: class {},
          DialogV2: class {},
          HandlebarsApplicationMixin: (Base) => class extends Base {},
        },
        sheets: { ActorSheetV2: class {}, ItemSheetV2: class {} },
        handlebars: {
          renderTemplate: jest.fn(async (_tpl, ctx) => JSON.stringify(ctx)),
        },
      },
      utils: {
        escapeHTML: (s) => String(s ?? ""),
        deepClone: (v) => JSON.parse(JSON.stringify(v)),
        mergeObject: (a, b) => ({ ...(a || {}), ...(b || {}) }),
        getProperty: (obj, key) =>
          key.split(".").reduce((acc, part) => acc?.[part], obj),
        setProperty: (obj, key, val) => {
          Object.assign(obj, { [key]: val });
        },
        getDocumentClass: () => MockChatMessage,
      },
    };

    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        user: { id: "u1", isGM: true, targets: new Set() },
        modules: new Map(),
        settings: {
          get: (_ns, key) => {
            if (key === "alwaysShowRollDialog") return false;
            if (key === "skillFailure") return false;
            return false;
          },
        },
        i18n: {
          localize: (k) => k,
          format: (k, d) => `${k}:${JSON.stringify(d)}`,
        },
      };

      const { DGPercentileRoll, processDGRoll } = await import(
        "../../module/roll/roll.js"
      );

      const ifakItem = {
        ...loadItemById("packs/source/equipment", "NIVuFlCXVnWmEO1F"),
        id: "kitIfak",
        update: jest.fn(async function update(patch) {
          this.system.uses.value = patch["system.uses.value"];
        }),
      };

      const actor = {
        id: "ag1",
        uuid: "Actor.ag1",
        name: "Агент Орлова",
        type: "agent",
        img: "icons/svg/mystery-man.svg",
        items: [ifakItem],
        system: {
          rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
          statistics: {
            str: { value: 10, x5: 50 },
            con: { value: 10, x5: 50 },
            dex: { value: 10, x5: 50 },
            int: { value: 10, x5: 50 },
            pow: { value: 10, x5: 50 },
            cha: { value: 10, x5: 50 },
          },
          skills: {
            first_aid: {
              label: "Первая помощь",
              proficiency: 30,
              targetProficiency: 30,
              failure: false,
            },
          },
          typedSkills: {},
        },
      };

      const roll = new DGPercentileRoll(
        "1D100",
        {},
        { rollType: "skill", key: "first_aid", actor },
      );
      expect(roll.matchedGearBonus?.bonus).toBe(20);

      const completed = await processDGRoll({}, roll);
      expect(completed).toBe(true);
      // Base 30% + 20% IFAK = 50% effective target, so roll 35 succeeds!
      expect(roll.effectiveTarget).toBe(50);
      expect(roll.isSuccess).toBe(true);
      expect(ifakItem.system.uses.value).toBe(3);
    } finally {
      global.foundry = prevFoundry;
      global.game = prevGame;
      global.ui = prevUi;
      global.CONFIG = prevConfig;
      global.Roll = prevRoll;
      global.canvas = prevCanvas;
      global.ChatMessage = prevChatMessage;
    }
  });

  test("4.3 Compendium PPE & EOD Suits apply transfer AEs (+6 Armor / -20%) and block CS Tear Gas & Chemical Zones", async () => {
    const gasMask = loadItemById("packs/source/equipment", "mg5eQ3kGC6RNT4do");
    const hazmat = loadItemById("packs/source/equipment", "PMzTmt521G75As3g");
    const eodGear = loadItemById("packs/source/equipment", "MfBW1CxcW9Ue7vsV");
    const eodArmor = loadItemById("packs/source/armor", "oYJsYalfaNchDt34");
    const tearGas = loadItemById(
      "packs/source/heavy-weapons",
      "PmbJw9lltzfiYu0r",
    );
    const flashbang = loadItemById(
      "packs/source/heavy-weapons",
      "uVEEIKE5P5usGpKK",
    );

    // Verify transfer: true ActiveEffects on Gas Mask, Hazmat BSL-4, EOD-9 Gear, and EOD Armor
    for (const wearable of [gasMask, hazmat, eodGear, eodArmor]) {
      expect(wearable.effects.length).toBeGreaterThanOrEqual(1);
      expect(wearable.effects[0].transfer).toBe(true);
      expect(wearable.effects[0]._key).toBe(
        `!items.effects!${wearable._id}.${wearable.effects[0]._id}`,
      );
    }

    // Verify protectionBonus (+6) from EOD-9 gear updates system.health.protection
    const eodAgent = {
      type: "agent",
      items: [{ ...eodGear, system: { ...eodGear.system, equipped: true } }],
      _source: {
        system: {
          health: { maxBonus: 0 },
          wp: { maxBonus: 0 },
          sanity: { maxBonus: 0 },
          skills: { unnatural: { proficiency: 0 } },
          statistics: {
            str: { value: 12 },
            con: { value: 12 },
            dex: { value: 10 },
            int: { value: 10 },
            pow: { value: 12 },
            cha: { value: 10 },
          },
        },
      },
      system: {
        health: {
          value: 12,
          max: 12,
          maxBonus: 0,
          protection: 0,
          protectionBonus: 6,
        },
        wp: { value: 12, max: 12, maxBonus: 0 },
        sanity: {
          value: 60,
          max: 99,
          maxBonus: 0,
          currentBreakingPoint: 48,
        },
        rollTarget: { allSkills: -20, sanity: 0, statistics: -20 },
        statistics: {
          str: { value: 12 },
          con: { value: 12 },
          dex: { value: 10 },
          int: { value: 10 },
          pow: { value: 12 },
          cha: { value: 10 },
        },
        skills: { unnatural: { proficiency: 0 } },
        typedSkills: {},
      },
    };
    refreshDerivedAfterActiveEffects(eodAgent);
    expect(eodAgent.system.health.protection).toBe(6);

    // Verify equipped Gas Mask blocks CS Tear Gas (-40%) and Chemical Hazard Zone, but NOT Flashbang
    const equippedMask = {
      ...gasMask,
      system: { ...gasMask.system, equipped: true },
    };
    const maskedEffects = [];
    const maskedAgent = {
      id: "agMasked",
      name: "Агент в противогазе",
      type: "agent",
      items: [equippedMask],
      effects: maskedEffects,
      createEmbeddedDocuments: jest.fn(async (_t, docs) => {
        maskedEffects.push(...docs);
        return docs;
      }),
    };

    expect(findActiveRespiratoryProtectionGear(maskedAgent)).toBe(equippedMask);

    const prevGame = global.game;
    const prevUi = global.ui;
    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        time: { worldTime: 0 },
        i18n: { localize: (k) => k, format: (k) => k },
      };

      const csResult = await applyWeaponEffectsToActors(tearGas, [maskedAgent]);
      expect(csResult.appliedCount).toBe(0);
      expect(maskedEffects).toHaveLength(0);

      const chemBlocked = await applyHazardEffectToActor(maskedAgent, {
        presetId: "chemical",
        name: "Облако CS",
        effectPenalty: -40,
      });
      expect(chemBlocked).toBe(false);
      expect(maskedEffects).toHaveLength(0);

      // Flashbang is non-respiratory -> still stuns the masked agent!
      const fbResult = await applyWeaponEffectsToActors(flashbang, [
        maskedAgent,
      ]);
      expect(fbResult.appliedCount).toBe(1);
      expect(maskedEffects).toHaveLength(1);
    } finally {
      global.game = prevGame;
      global.ui = prevUi;
    }
  });
});
