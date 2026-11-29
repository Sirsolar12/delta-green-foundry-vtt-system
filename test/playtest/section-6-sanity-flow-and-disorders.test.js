/* eslint-disable max-classes-per-file */
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import Handlebars from "handlebars";

const ru = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));

function setupSection6FoundryGlobals({ nextPercentileRoll = 85 } = {}) {
  const createdMessages = [];
  const hbs = Handlebars.create();
  hbs.registerHelper("localize", (key) => ru[key] ?? key);
  hbs.registerHelper("eq", (a, b) => a === b);
  hbs.registerHelper("if_eq", function ifEq(a, b, opts) {
    return a === b ? opts.fn(this) : opts.inverse(this);
  });

  global.foundry = {
    dice: {
      Roll: {
        _mapLegacyRollMode: (m) => m || "public",
      },
    },
    utils: {
      escapeHTML: (s) => String(s ?? ""),
      deepClone: (o) => JSON.parse(JSON.stringify(o)),
      mergeObject: (a = {}, b = {}) => ({
        ...a,
        ...b,
        deltagreen: { ...(a?.deltagreen || {}), ...(b?.deltagreen || {}) },
      }),
      setProperty: (obj, keyPath, val) => {
        const parts = String(keyPath).split(".");
        let cur = obj;
        for (let i = 0; i < parts.length - 1; i += 1) {
          cur[parts[i]] ??= {};
          cur = cur[parts[i]];
        }
        cur[parts[parts.length - 1]] = val;
        return true;
      },
      expandObject: (obj) => {
        const out = {};
        for (const [k, v] of Object.entries(obj)) {
          const parts = k.split(".");
          let cur = out;
          for (let i = 0; i < parts.length - 1; i += 1) {
            cur[parts[i]] ??= {};
            cur = cur[parts[i]];
          }
          cur[parts[parts.length - 1]] = v;
        }
        return out;
      },
      fromUuid: jest.fn(async () => null),
      getDocumentClass: () => global.ChatMessage,
    },
    abstract: {
      TypeDataModel: class {},
    },
    data: {
      fields: {
        HTMLField: class {},
        StringField: class {},
        NumberField: class {},
        BooleanField: class {},
        SchemaField: class {},
        ArrayField: class {},
        ObjectField: class {},
      },
    },
    applications: {
      api: {
        DialogV2: class {},
      },
      handlebars: {
        renderTemplate: jest.fn(async (tplPath, ctx) => {
          const localPath = tplPath.replace(/^systems\/deltagreen\//, "");
          const src = fs.readFileSync(localPath, "utf8");
          return hbs.compile(src)(ctx);
        }),
      },
    },
  };

  global.game = {
    i18n: {
      lang: "ru",
      localize: (k) => ru[k] ?? k,
      format: (k, data = {}) => {
        let str = ru[k] ?? k;
        for (const [dk, dv] of Object.entries(data)) {
          str = str.replaceAll(`{${dk}}`, String(dv));
        }
        return str;
      },
    },
    user: { id: "user-1", name: "Куратор", isGM: true, targets: new Set() },
    users: Object.assign([{ id: "user-1", name: "Куратор", isGM: true }], {
      get: (id) =>
        id === "user-1"
          ? { id: "user-1", name: "Куратор", isGM: true }
          : undefined,
    }),
    settings: {
      get: (_ns, key) => {
        if (key === "keepSanityPrivate") return false;
        if (key === "alwaysShowRollDialog") return false;
        if (key === "messageMode") return "public";
        return false;
      },
    },
    messages: {
      get: (id) => createdMessages.find((m) => m.id === id) ?? null,
    },
    packs: new Map([["deltagreen.disorders", { render: jest.fn() }]]),
  };

  global.canvas = {
    scene: null,
    tokens: { controlled: [] },
  };

  global.ui = {
    notifications: {
      warn: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
    },
  };

  global.CONFIG = {
    sounds: { dice: "sounds/dice.wav" },
    ChatMessage: {
      modes: { public: "Public", gm: "GM", blind: "Blind", self: "Self" },
    },
  };

  global.ChatMessage = class MockChatMessage {
    constructor(data = {}) {
      Object.assign(this, data);
    }

    applyMode() {
      return this;
    }

    static getSpeaker({ actor } = {}) {
      return { actor: actor?.id ?? null };
    }

    static applyRollMode(msg) {
      return msg;
    }

    static getWhisperRecipients() {
      return [{ id: "user-1" }];
    }

    static async create(data) {
      const msg = {
        id: `msg-${createdMessages.length + 1}`,
        ...data,
        getFlag: (ns, key) => data.flags?.[ns]?.[key],
      };
      createdMessages.push(msg);
      return msg;
    }
  };

  let d100Override = nextPercentileRoll;
  global.Roll = class MockRoll {
    constructor(formula, data = {}, options = {}) {
      this.formula = String(formula);
      this.data = data;
      this.options = options;
      this.terms = [{ results: [{ result: 3 }], terms: ["0", "1D6"] }];
      this.total = 3;
    }

    static parse(formula) {
      const m = String(formula).match(/^(\d+)[dD](\d+)$/);
      if (m) {
        return [{ formula, number: Number(m[1]), faces: Number(m[2]) }];
      }
      return [
        { formula: String(formula), number: 1, faces: Number(formula) || 0 },
      ];
    }

    static validate() {
      return true;
    }

    async evaluate() {
      const upper = this.formula.toUpperCase();
      if (upper === "1D100") {
        this.total = d100Override;
      } else if (upper === "1D4") {
        this.total = 2;
      } else if (upper === "1D6") {
        this.total = 4;
      } else if (upper === "1D8") {
        this.total = 6;
      } else if (/^\d+$/.test(upper)) {
        this.total = Number(upper);
      } else {
        this.total = 3;
      }
      return this;
    }

    async render() {
      return `<div class="dice-roll">${this.total}</div>`;
    }

    async toMessage(messageData = {}) {
      return global.ChatMessage.create({
        ...messageData,
        rolls: [this],
      });
    }
  };

  return {
    createdMessages,
    setNextD100: (v) => {
      d100Override = v;
    },
  };
}

function createMockAgent({
  san = 60,
  bp = 48,
  pow = 12,
  wp = 12,
  adaptedViolence = false,
  adaptedHelplessness = false,
  disorders = [],
  bonds = [],
} = {}) {
  const statuses = new Set();
  const itemsList = [];

  for (const d of disorders) {
    const itemEffects = d.effects ? [...d.effects] : [];
    const mot = {
      id: d.id || `mot-${itemsList.length + 1}`,
      name: d.name || "Старая травма",
      type: "motivation",
      img: "systems/deltagreen/assets/icons/cowled.svg",
      effects: itemEffects,
      system: {
        name: d.disorderName || "",
        disorder: d.disorder,
        crossedOut: d.crossedOut ?? true,
        disorderCured: d.disorderCured ?? false,
        acuteEpisode: d.acuteEpisode ?? false,
      },
      update: jest.fn(async (patch) => {
        for (const [k, v] of Object.entries(patch)) {
          if (k.startsWith("system.")) {
            mot.system[k.slice("system.".length)] = v;
          }
        }
      }),
      createEmbeddedDocuments: jest.fn(async (_docType, payloads) => {
        const created = payloads.map((p, idx) => ({
          id: `ieff-${idx + 1}`,
          ...p,
          getFlag: (ns, key) => p.flags?.[ns]?.[key],
        }));
        itemEffects.push(...created);
        return created;
      }),
    };
    itemsList.push(mot);
  }

  for (const b of bonds) {
    const bondItem = {
      id: b.id || `bond-${itemsList.length + 1}`,
      name: b.name || "Супруга",
      type: "bond",
      system: {
        score: b.score ?? 10,
        hasBeenDamagedSinceLastHomeScene: false,
      },
      update: jest.fn(async (patch) => {
        if ("system.score" in patch)
          bondItem.system.score = patch["system.score"];
        if ("system.hasBeenDamagedSinceLastHomeScene" in patch) {
          bondItem.system.hasBeenDamagedSinceLastHomeScene =
            patch["system.hasBeenDamagedSinceLastHomeScene"];
        }
      }),
    };
    itemsList.push(bondItem);
  }

  const itemsCollection = Object.assign(itemsList, {
    get: (id) => itemsList.find((i) => i.id === id) ?? null,
  });

  const actor = {
    id: "agent-1",
    uuid: "Actor.agent-1",
    name: "Агент Соколов",
    type: "agent",
    isOwner: true,
    hasPlayerOwner: true,
    statuses,
    effects: [],
    items: itemsCollection,
    itemTypes: {
      get motivation() {
        return itemsList.filter((i) => i.type === "motivation");
      },
      get bond() {
        return itemsList.filter((i) => i.type === "bond");
      },
    },
    system: {
      sanity: {
        value: san,
        max: 99,
        currentBreakingPoint: bp,
        adaptations: {
          violence: {
            incident1: adaptedViolence,
            incident2: adaptedViolence,
            incident3: adaptedViolence,
            isAdapted: adaptedViolence,
          },
          helplessness: {
            incident1: adaptedHelplessness,
            incident2: adaptedHelplessness,
            incident3: adaptedHelplessness,
            isAdapted: adaptedHelplessness,
          },
        },
      },
      wp: { value: wp, max: pow },
      statistics: {
        pow: { value: pow, effectiveValue: pow, x5: pow * 5 },
        cha: { value: 12, effectiveValue: 12, x5: 60 },
      },
      rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
      skills: {},
      typedSkills: {},
    },
    update: jest.fn(async (patch) => {
      for (const [k, v] of Object.entries(patch)) {
        if (k === "system.sanity.value") actor.system.sanity.value = v;
        if (k === "system.sanity.currentBreakingPoint") {
          actor.system.sanity.currentBreakingPoint = v;
        }
        if (k === "system.wp.value") actor.system.wp.value = v;
      }
    }),
    toggleStatusEffect: jest.fn(async (statusId, { active } = {}) => {
      const next =
        typeof active === "boolean" ? active : !statuses.has(statusId);
      if (next) statuses.add(statusId);
      else statuses.delete(statusId);
      return next;
    }),
    createEmbeddedDocuments: jest.fn(async (_t, payloads) => payloads),
    deleteEmbeddedDocuments: jest.fn(async () => {}),
  };

  return actor;
}

describe("Section 6 (v2.1.0-ru.11): Handler → Player Sanity Check Flow & Disorder Compendium ActiveEffects", () => {
  let env;

  beforeEach(() => {
    env = setupSection6FoundryGlobals({ nextPercentileRoll: 85 });
  });

  test("6.1 All 19 Mental Disorder compendium items carry valid transfer:true ActiveEffects and disorderMeta", async () => {
    const { DISORDER_MECHANICS } = await import(
      "../../module/sanity/disorder-automation.js"
    );

    const dir = "packs/source/disorders";
    const itemFiles = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".json") && !f.startsWith("Folder_"));

    expect(itemFiles).toHaveLength(19);

    for (const file of itemFiles) {
      const doc = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      expect(doc.type).toBe("motivation");
      expect(doc.system.crossedOut).toBe(true);
      expect(DISORDER_MECHANICS[doc.system.disorder]).toBeDefined();

      // Embedded transfer ActiveEffect
      expect(Array.isArray(doc.effects)).toBe(true);
      expect(doc.effects).toHaveLength(1);
      const eff = doc.effects[0];
      expect(eff._id).toMatch(/^[A-Za-z0-9]{16}$/);
      expect(eff._key).toBe(`!items.effects!${doc._id}.${eff._id}`);
      expect(eff.transfer).toBe(true);
      expect(eff.disabled).toBe(false);
      if (doc.system.disorder === "sleepDisorder") {
        expect(eff.statuses).toEqual([]);
        expect(eff.system.changes).toEqual([]);
      } else {
        expect(eff.statuses).toContain("dg-acute-episode");
        for (const ch of eff.system.changes) {
          expect(ch.type).toBe("add");
          expect(ch.phase).toBe("final");
        }
      }
      expect(eff.flags?.deltagreen?.disorderEffect).toBe(true);
      expect(eff.flags?.deltagreen?.disorderId).toBe(doc.system.disorder);

      // Disorder metadata flags
      expect(doc.flags?.deltagreen?.disorderMeta?.disorderId).toBe(
        doc.system.disorder,
      );
      expect(doc.flags?.deltagreen?.disorderMeta?.badge.length).toBeGreaterThan(
        0,
      );
    }
  });

  test("6.2 getTransferSuppressionState suppresses disorder effects unless crossedOut && !disorderCured && acuteEpisode", async () => {
    global.ActiveEffect = class MockBaseActiveEffect {};
    const { getTransferSuppressionState } = await import(
      "../../module/active-effect/documents/dg-active-effect.js"
    );

    // Dormant disorder (acuteEpisode: false) -> suppressed
    expect(
      getTransferSuppressionState({
        type: "motivation",
        system: { crossedOut: true, disorderCured: false, acuteEpisode: false },
      }),
    ).toEqual({
      inactive: true,
      reasonKey: "DG.ActiveEffects.SuppressedAcuteEpisode",
    });

    // Active acute episode -> NOT suppressed!
    expect(
      getTransferSuppressionState({
        type: "motivation",
        system: { crossedOut: true, disorderCured: false, acuteEpisode: true },
      }),
    ).toEqual({
      inactive: false,
      reasonKey: null,
    });

    // Cured disorder -> suppressed even if acuteEpisode checkbox was left true
    expect(
      getTransferSuppressionState({
        type: "motivation",
        system: { crossedOut: true, disorderCured: true, acuteEpisode: true },
      }),
    ).toEqual({
      inactive: true,
      reasonKey: "DG.ActiveEffects.SuppressedDisorderCured",
    });

    // Intact motivation (not crossed out) -> suppressed
    expect(
      getTransferSuppressionState({
        type: "motivation",
        system: { crossedOut: false, disorderCured: false, acuteEpisode: true },
      }),
    ).toEqual({
      inactive: true,
      reasonKey: "DG.ActiveEffects.SuppressedAcuteEpisode",
    });
  });

  test("6.3 Handler Sanity Prompt -> Player 1-click SAN roll evaluates pass/fail & honors Violence/Helplessness Adaptation", async () => {
    const {
      SANITY_PROMPT_PRESETS,
      isAgentAdaptedToSanitySource,
      postHandlerSanityPrompt,
      resolveSanityPromptForActor,
    } = await import("../../module/sanity/sanity-automation.js");

    expect(SANITY_PROMPT_PRESETS.length).toBeGreaterThanOrEqual(8);

    const unadaptedAgent = createMockAgent({ san: 55, adaptedViolence: false });
    const adaptedAgent = createMockAgent({ san: 55, adaptedViolence: true });
    adaptedAgent.id = "agent-2";
    adaptedAgent.uuid = "Actor.agent-2";
    adaptedAgent.name = "Агент Волков";

    expect(isAgentAdaptedToSanitySource(adaptedAgent, "violence")).toBe(true);
    expect(isAgentAdaptedToSanitySource(adaptedAgent, "unnatural")).toBe(false);

    // 1. Handler posts Sanity Check prompt card
    const promptMsg = await postHandlerSanityPrompt({
      onSuccess: "1",
      onFailure: "1D8",
      source: "violence",
      triggerTag: "gore",
      flavor: "Осмотр места бойни",
      targetActors: [unadaptedAgent, adaptedAgent],
    });

    expect(promptMsg.content).toContain("Осмотр места бойни");
    expect(promptMsg.content).toContain("1 / 1D8");
    expect(promptMsg.content).toContain("Адаптирован (авто-успех)");
    const savedPrompt = promptMsg.getFlag("deltagreen", "sanityPrompt");
    expect(savedPrompt.source).toBe("violence");
    expect(savedPrompt.triggerTag).toBe("gore");

    // 2. Unadapted Agent fails SAN check (roll 85 > SAN 55) -> rolls 1D8 (=6) and posts 1-click apply card
    env.setNextD100(85);
    const failRes = await resolveSanityPromptForActor(
      unadaptedAgent,
      savedPrompt,
    );
    expect(failRes).toEqual({
      completed: true,
      succeeded: false,
      adapted: false,
      lossTotal: 6,
    });
    const lossCard = env.createdMessages[env.createdMessages.length - 1];
    expect(lossCard.content).toContain('data-action="apply-san-loss-direct"');
    expect(lossCard.content).toContain('data-san-loss="6"');
    expect(lossCard.content).toContain('data-san-source="violence"');
    expect(lossCard.content).toContain('data-trigger-tag="gore"');

    // 3. Adapted Agent auto-succeeds WITHOUT failing even when d100 is 99 -> takes onSuccess ("1")!
    env.setNextD100(99);
    const adaptedRes = await resolveSanityPromptForActor(
      adaptedAgent,
      savedPrompt,
    );
    expect(adaptedRes).toEqual({
      completed: true,
      succeeded: true,
      adapted: true,
      lossTotal: 1,
    });

    // 4. Unnatural threat ignores Violence adaptation -> d100=99 fails!
    const unnaturalRes = await resolveSanityPromptForActor(adaptedAgent, {
      onSuccess: "0",
      onFailure: "1D6",
      source: "unnatural",
    });
    expect(unnaturalRes).toEqual({
      completed: true,
      succeeded: false,
      adapted: false,
      lossTotal: 4,
    });
  });

  test("6.4 Applying SAN loss triggers Temporary Insanity 1-click reactions, Breaking Point disorder browser, and Dormant Disorder Trigger prompt", async () => {
    const { applySanityLossToAgent } = await import(
      "../../module/sanity/sanity-automation.js"
    );
    const { rollDisorderTriggerCheck } = await import(
      "../../module/sanity/disorder-automation.js"
    );
    const { handleInlineActions } = await import("../../module/chat/inline.js");

    const agent = createMockAgent({
      san: 50,
      bp: 48,
      pow: 12,
      disorders: [{ id: "mot-ptsd", disorder: "ptsd", acuteEpisode: false }],
    });
    global.foundry.utils.fromUuid = jest.fn(async (uuid) =>
      uuid === agent.uuid ? agent : null,
    );

    // Apply 6 SAN loss from violence + gore -> crosses Breaking Point (50 -> 44 <= 48) AND causes Temporary Insanity (>= 5) AND triggers PTSD!
    const outcome = await applySanityLossToAgent(agent, {
      rawSanLoss: 6,
      source: "violence",
      triggerTag: "gore",
    });

    expect(outcome.newSan).toBe(44);
    expect(outcome.temporaryInsanity).toBe(true);
    expect(outcome.breakingPointReached).toBe(true);
    expect(outcome.nextBreakingPoint).toBe(32);

    // Verify SAN loss report contains 1-click Temporary Insanity reaction buttons & Disorder Compendium button
    const reportMsg = env.createdMessages.find((m) =>
      m.content.includes("apply-insanity-reaction"),
    );
    expect(reportMsg).toBeDefined();
    expect(reportMsg.content).toContain("dg-insanity-flee");
    expect(reportMsg.content).toContain("dg-insanity-struggle");
    expect(reportMsg.content).toContain("dg-insanity-submit");
    expect(reportMsg.content).toContain("browse-disorders-pack");

    // Verify Disorder Trigger Card was posted automatically for dormant PTSD!
    const triggerMsg = env.createdMessages.find((m) =>
      Boolean(m.getFlag("deltagreen", "disorderTrigger")),
    );
    expect(triggerMsg).toBeDefined();
    expect(triggerMsg.content).toContain("ПТСР");
    expect(triggerMsg.content).toContain('data-action="disorder-trigger-roll"');

    // Click Temporary Insanity Flee button via handleInlineActions
    await handleInlineActions(
      {
        dataset: {
          action: "apply-insanity-reaction",
          conditionId: "dg-insanity-flee",
          actorUuid: agent.uuid,
        },
      },
      reportMsg.id,
    );
    expect(agent.statuses.has("dg-insanity-flee")).toBe(true);

    // Fail the Disorder Trigger SAN check (d100=90 > SAN 44) -> PTSD acuteEpisode turns ON and canonical transfer AE is ensured!
    env.setNextD100(90);
    const ptsdItem = agent.items.get("mot-ptsd");
    const trigResult = await rollDisorderTriggerCheck(agent, ptsdItem);
    expect(trigResult.triggered).toBe(true);
    expect(ptsdItem.system.acuteEpisode).toBe(true);
    expect(ptsdItem.effects).toHaveLength(1);
    expect(ptsdItem.effects[0].transfer).toBe(true);
    expect(ptsdItem.effects[0].system.changes).toEqual([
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
    ]);
  });

  test("6.5 Sleep Disorder matches rest trigger ('sleep') and Damaged Veteran 'thingsMan' attaches transfer ActiveEffect", async () => {
    const { findMatchingDormantDisorders } = await import(
      "../../module/sanity/disorder-automation.js"
    );
    const { applyDamagedVeteranModifications } = await import(
      "../../module/profession/damaged-veteran-modifiers.js"
    );

    const agent = createMockAgent({
      disorders: [
        { id: "mot-sleep", disorder: "sleepDisorder", acuteEpisode: false },
        { id: "mot-amnesia", disorder: "amnesia", acuteEpisode: false },
      ],
    });

    const sleepMatches = findMatchingDormantDisorders(agent, {
      source: "general",
      triggerTag: "sleep",
      sanLoss: 0,
    });
    expect(sleepMatches.map((m) => m.id)).toEqual(["mot-sleep"]);

    // Verify Damaged Veteran Things Man Was Not Meant to Know attaches canonical transfer ActiveEffect
    const createdItems = [];
    const vetActor = {
      system: {
        skills: { unnatural: { proficiency: 0 }, occult: { proficiency: 10 } },
        sanity: { value: 60, currentBreakingPoint: 48 },
        statistics: { pow: { value: 12, effectiveValue: 12 } },
      },
      update: jest.fn(async () => {}),
      createEmbeddedDocuments: jest.fn(async (_type, items) => {
        createdItems.push(...items);
        return items;
      }),
    };
    await applyDamagedVeteranModifications(vetActor, {
      path: "thingsMan",
      disorder: "paranoia",
    });
    expect(createdItems).toHaveLength(1);
    expect(createdItems[0].system.disorder).toBe("paranoia");
    expect(createdItems[0].effects).toHaveLength(1);
    expect(createdItems[0].effects[0].transfer).toBe(true);
  });
});
