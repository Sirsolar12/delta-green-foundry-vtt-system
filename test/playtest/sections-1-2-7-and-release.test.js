/* eslint-disable max-classes-per-file, func-names */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
import {
  consumeAimingAfterAttack,
  evaluateRangedDistanceModifier,
  isWeaponJammed,
  parseBaseRangeMeters,
  resolveAutomaticWeaponRange,
  setWeaponJammed,
} from "../../module/combat/range-and-aim.js";
import {
  DEFAULT_ACTOR_ICONS,
  resolveDefaultActorIcon,
  syncActorHealthStatuses,
} from "../../module/medical/health-status-sync.js";

const ROOT = process.cwd();

let DGPercentileRoll;
let showPercentileRollModifyDialog;
let processDGRoll;
let handleInlineActions;
let rollSkillTestAndDamageForOwnedItem;
let registerSystemSettings;
let lastRenderedTemplateContext = null;
let renderedTemplateCalls = [];

beforeAll(async () => {
  class MockRoll {
    static _mapLegacyRollMode(mode) {
      return mode ?? "publicroll";
    }

    constructor(formula, data = {}, options = {}) {
      this.formula = formula;
      this.data = data;
      this.options = options;
      this._total = 55;
      this.dice = [{ results: [{ result: 55 }] }];
    }

    get total() {
      return this._total;
    }

    async evaluate() {
      this._evaluated = true;
      return this;
    }

    async render() {
      return `<div class="dice-roll">${this._total}</div>`;
    }
  }

  class DummyField {}
  class ArrayField extends DummyField {}
  class BooleanField extends DummyField {}
  class NumberField extends DummyField {}
  class SchemaField extends DummyField {}
  class StringField extends DummyField {}

  globalThis.Roll = MockRoll;
  globalThis.ActiveEffect = class {};
  globalThis.Actor = class {};
  globalThis.Item = class {};
  globalThis.CONST = {
    CHAT_MESSAGE_STYLES: { OTHER: 0, ROLL: 5 },
    DICE_ROLL_MODES: { PUBLIC: "publicroll" },
  };
  globalThis.CONFIG = { sounds: { dice: "dice.wav" } };
  class MockChatMessage {
    constructor(data) {
      Object.assign(this, data);
    }

    applyMode(mode) {
      this._mode = mode;
    }

    static getSpeaker() {
      return {};
    }

    static applyRollMode() {}

    static async create(data) {
      return data;
    }
  }
  globalThis.ChatMessage = MockChatMessage;
  globalThis.foundry = {
    abstract: {
      TypeDataModel: class {},
      DataModel: class {},
    },
    data: {
      operators: { ForcedDeletion: class {} },
      fields: {
        ArrayField,
        BooleanField,
        DataField: DummyField,
        HTMLField: DummyField,
        NumberField,
        ObjectField: DummyField,
        SchemaField,
        StringField,
      },
    },
    applications: {
      api: {
        ApplicationV2: class {},
        DialogV2: { wait: jest.fn(async () => null) },
        HandlebarsApplicationMixin: (Base) => Base,
      },
      sheets: {
        ActorSheetV2: class {},
        ItemSheetV2: class {},
      },
      handlebars: {
        renderTemplate: jest.fn(async (tpl, ctx) => {
          lastRenderedTemplateContext = ctx;
          renderedTemplateCalls.push({ tpl, ctx });
          return "<div></div>";
        }),
      },
      ux: {
        TextEditor: { implementation: { enrichHTML: async (s) => s } },
      },
    },
    audio: { AudioHelper: {} },
    dice: { Roll: MockRoll },
    utils: {
      deepClone: (v) => JSON.parse(JSON.stringify(v)),
      mergeObject: (a, b) => ({ ...a, ...b }),
      escapeHTML: (s) => String(s ?? ""),
      getProperty: (obj, propPath) =>
        String(propPath)
          .split(".")
          .reduce((acc, part) => acc?.[part], obj),
      setProperty: (obj, propPath, val) => {
        const parts = String(propPath).split(".");
        let cur = obj;
        for (let i = 0; i < parts.length - 1; i += 1) {
          if (!cur[parts[i]]) cur[parts[i]] = {};
          cur = cur[parts[i]];
        }
        cur[parts[parts.length - 1]] = val;
        return true;
      },
      fromUuid: jest.fn(),
      getDocumentClass: () => globalThis.ChatMessage,
    },
  };
  globalThis.ui = {
    notifications: {
      warn: jest.fn(),
      info: jest.fn(),
      error: jest.fn(),
    },
  };
  globalThis.canvas = {
    scene: { id: "scene-1", grid: { size: 100, distance: 1, units: "m" } },
    grid: {
      size: 100,
      distance: 1,
      units: "m",
      measurePath: ([a, b]) => ({
        distance: Math.hypot((b.x - a.x) / 100, (b.y - a.y) / 100),
      }),
    },
  };

  const ruLang = JSON.parse(
    fs.readFileSync(path.join(ROOT, "lang/ru.json"), "utf8"),
  );
  globalThis.game = {
    user: { id: "u1", isGM: true, targets: new Set() },
    settings: {
      _registered: new Map(),
      _values: new Map([
        ["skillFailure", true],
        ["alwaysShowRollDialog", false],
        ["trackWeaponAmmo", true],
      ]),
      registerMenu() {},
      register(ns, key, config) {
        this._registered.set(`${ns}.${key}`, config);
      },
      get(_ns, key) {
        return this._values.get(key);
      },
    },
    messages: new Map(),
    modules: new Map(),
    i18n: {
      lang: "ru",
      translations: ruLang,
      has: (key) => key in ruLang,
      localize: (key) => ruLang[key] ?? key,
      format: (key, vars = {}) => {
        let str = ruLang[key] ?? key;
        for (const [k, v] of Object.entries(vars)) {
          str = str.replaceAll(`{${k}}`, String(v));
        }
        return str;
      },
    },
  };

  ({ DGPercentileRoll } = await import(
    "../../module/roll/classes/dg-percentile-roll.js"
  ));
  ({ showPercentileRollModifyDialog } = await import(
    "../../module/roll/roll-dialogs.js"
  ));
  ({ processDGRoll } = await import("../../module/roll/roll.js"));
  ({ handleInlineActions } = await import("../../module/chat/inline.js"));
  ({ rollSkillTestAndDamageForOwnedItem } = await import(
    "../../module/macros/macro-functions.js"
  ));
  ({ default: registerSystemSettings } = await import(
    "../../module/settings.js"
  ));
});

beforeEach(() => {
  jest.clearAllMocks();
  lastRenderedTemplateContext = null;
  renderedTemplateCalls = [];
  globalThis.game.settings._values.set("skillFailure", true);
  globalThis.game.settings._values.set("alwaysShowRollDialog", false);
  globalThis.game.settings._values.set("trackWeaponAmmo", true);
  globalThis.game.user.targets = new Set();
});

describe("Release Packaging Parity (release/system.json <-> release/deltagreen.zip)", () => {
  test("release/deltagreen.zip contains compiled CSS, actor SVG icons, LevelDB packs, and exact matching system.json", () => {
    const releaseManifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, "release/system.json"), "utf8"),
    );
    const zipManifestRaw = execFileSync(
      "unzip",
      ["-p", path.join(ROOT, "release/deltagreen.zip"), "system.json"],
      { encoding: "utf8" },
    );
    const zipManifest = JSON.parse(zipManifestRaw);

    expect(zipManifest.version).toBe(releaseManifest.version);
    expect(zipManifest.manifest).toBe(releaseManifest.manifest);
    expect(zipManifest.download).toBe(releaseManifest.download);

    const zipEntries = execFileSync(
      "unzip",
      ["-Z1", path.join(ROOT, "release/deltagreen.zip")],
      { encoding: "utf8" },
    )
      .trim()
      .split("\n");

    expect(zipEntries).toEqual(
      expect.arrayContaining([
        "system.json",
        "css/deltagreen.css",
        "css/dg-dialog.css",
        "css/damage-modify.css",
        "assets/icons/actor-agent.svg",
        "assets/icons/actor-npc.svg",
        "assets/icons/actor-unnatural.svg",
        "assets/icons/actor-vehicle.svg",
      ]),
    );
    expect(
      zipEntries.some((entry) => entry.startsWith("packs/firearms/")),
    ).toBe(true);
    expect(zipEntries.some((entry) => entry.startsWith("release/"))).toBe(
      false,
    );
  });
});

describe("Section 1 — UI, Weapon Controls, Hotbar Ammo, Fast-Roll & Settings", () => {
  test("skillFailure defaults to true and alwaysShowRollDialog client setting is registered", () => {
    registerSystemSettings();
    const skillFailureCfg = globalThis.game.settings._registered.get(
      "deltagreen.skillFailure",
    );
    const alwaysShowCfg = globalThis.game.settings._registered.get(
      "deltagreen.alwaysShowRollDialog",
    );
    expect(skillFailureCfg.default).toBe(true);
    expect(alwaysShowCfg).toMatchObject({
      scope: "client",
      config: true,
      default: false,
    });
  });

  test("untrained 0% skills do NOT earn failure experience marks while trained >=1% skills do", async () => {
    const actor = {
      type: "agent",
      system: {
        skills: {
          accounting: { label: "Бухгалтерия", proficiency: 0, failure: false },
          firearms: { label: "Стрельба", proficiency: 40, failure: false },
        },
        typedSkills: {},
        statistics: {},
        sanity: { value: 50 },
      },
      effects: [],
      update: jest.fn(async () => {}),
    };

    const untrainedRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "accounting",
        actor,
      },
    );
    untrainedRoll._total = 88;
    await untrainedRoll.toChat();
    expect(untrainedRoll.isSuccess).toBe(false);
    expect(actor.update).not.toHaveBeenCalled();
    const untrainedPercentileCtx = renderedTemplateCalls.find((c) =>
      c.tpl.endsWith("percentile-roll.hbs"),
    )?.ctx;
    expect(Boolean(untrainedPercentileCtx?.failureMark)).toBe(false);

    renderedTemplateCalls = [];
    const trainedRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "firearms",
        actor,
      },
    );
    trainedRoll._total = 88;
    await trainedRoll.toChat();
    expect(trainedRoll.isSuccess).toBe(false);
    expect(actor.update).toHaveBeenCalledWith({
      "system.skills.firearms.failure": true,
    });
    const trainedPercentileCtx = renderedTemplateCalls.find((c) =>
      c.tpl.endsWith("percentile-roll.hbs"),
    )?.ctx;
    expect(trainedPercentileCtx?.failureMark).toBe(true);
  });

  test("weapons-section-partial renders 6 columns, clickable edit icon, calculator button, jam clear button, and non-empty item IDs", () => {
    const hbs = Handlebars.create();
    hbs.registerHelper("localize", (k) => k);
    hbs.registerHelper("localizeWeaponSkill", (k) => k);
    hbs.registerHelper("toUpperCase", (s) => String(s ?? "").toUpperCase());
    hbs.registerHelper("if_eq", function (a, b, opts) {
      return a === b ? opts.fn(this) : opts.inverse(this);
    });
    hbs.registerHelper("hasWeaponDamage", () => true);
    hbs.registerHelper("hasWeaponLethality", () => false);
    hbs.registerHelper("hasWeaponDamageAndLethality", () => false);
    hbs.registerHelper("dgIsWeaponJammed", (item) => Boolean(item.jammed));
    hbs.registerHelper("dgHasWeaponEffects", () => false);
    hbs.registerHelper("dgWeaponEffectsLabel", () => "");
    hbs.registerHelper("dgWeaponAmmoState", () => ({
      hasAmmo: true,
      current: 14,
      max: 15,
      display: "14/15",
    }));
    hbs.registerHelper("dgWeaponFireMode", () => ({
      isSelective: false,
      activeId: "single",
      shortBadge: "1×",
      label: "Одиночный (1 патр.)",
    }));
    hbs.registerHelper("dgWeaponDamageOutcome", () => "damage");
    hbs.registerHelper("dgBlastRadiusMeters", () => 5);

    const tplSource = fs.readFileSync(
      path.join(ROOT, "templates/actor/partials/weapons-section-partial.html"),
      "utf8",
    );
    const html = hbs.compile(tplSource)({
      actor: {
        system: { settings: { sorting: { weaponSortAlphabetical: false } } },
        weapons: [
          {
            _id: "wpn123",
            name: "Средний пистолет",
            img: "systems/deltagreen/assets/icons/colt-m1911.svg",
            jammed: true,
            system: {
              skill: "firearms",
              damage: "1d10",
              lethality: 0,
              armorPiercing: 0,
              killRadius: "5 м",
            },
          },
        ],
      },
    });

    expect(html).toContain('class="items-list weapons-items-list"');
    expect(html).toContain('data-item-id="wpn123"');
    expect(html).not.toContain('data-item-id=""');
    expect(html).toContain('class="dg-open-calc-btn"');
    expect(html).toContain('data-action="clearWeaponJam"');
    expect(html).toContain('class="weapon-icon-edit"');

    const sanityLeftBar = fs.readFileSync(
      path.join(ROOT, "templates/actor/partials/left-bar-sanity-tab.html"),
      "utf8",
    );
    expect(sanityLeftBar).toContain('class="left-bar-action-stack"');
    expect(sanityLeftBar).toContain(
      'class="item-control action-pill left-bar-action-pill"',
    );
  });

  test("Hotbar weapon macro checks jam & empty ammo, deducts 1 round on confirmed shot, and skips deduction on cancel", async () => {
    const actor = {
      id: "actor-1",
      type: "agent",
      system: {
        skills: { firearms: { label: "Стрельба", proficiency: 60 } },
        typedSkills: {},
        statistics: {},
      },
      effects: [],
      getActiveTokens: () => [],
    };
    const weapon = {
      id: "wpn-1",
      uuid: "Actor.actor-1.Item.wpn-1",
      name: "Средний пистолет",
      type: "weapon",
      parent: actor,
      flags: { deltagreen: { jammed: true } },
      system: {
        skill: "firearms",
        ammo: "15",
        damage: "1d10",
        lethality: 0,
        range: "15 м",
      },
      getFlag(scope, key) {
        return weapon.flags?.[scope]?.[key];
      },
      update: jest.fn(async (patch) => {
        if (patch["flags.deltagreen.ammoState"]) {
          weapon.flags.deltagreen.ammoState =
            patch["flags.deltagreen.ammoState"];
        }
        if ("flags.deltagreen.jammed" in patch) {
          weapon.flags.deltagreen.jammed = patch["flags.deltagreen.jammed"];
        }
      }),
      roll: jest.fn(async () => {}),
    };

    globalThis.foundry.utils.fromUuid.mockResolvedValue(weapon);

    // 1. Blocked while jammed
    const jammedRes = await rollSkillTestAndDamageForOwnedItem(
      weapon.uuid,
      true,
      {},
    );
    expect(jammedRes).toBeNull();
    expect(weapon.update).not.toHaveBeenCalled();

    // 2. Clear jam, cancel dialog -> no ammo spent
    await setWeaponJammed(weapon, false);
    weapon.update.mockClear();
    const origShowDialog = DGPercentileRoll.prototype.showDialog;
    DGPercentileRoll.prototype.showDialog = jest.fn(async () => null);
    const canceledRes = await rollSkillTestAndDamageForOwnedItem(
      weapon.uuid,
      true,
      { shiftKey: true },
    );
    expect(canceledRes).toBeNull();
    expect(weapon.update).not.toHaveBeenCalled();

    // 3. Plain hotbar click -> rolls, deducts 1 ammo (15 -> 14), triggers damage on hit
    const origToChat = DGPercentileRoll.prototype.toChat;
    DGPercentileRoll.prototype.toChat = jest.fn(async () => ({}));
    const hitRes = await rollSkillTestAndDamageForOwnedItem(
      weapon.uuid,
      true,
      {},
    );
    expect(hitRes).toBe(true);
    expect(weapon.flags.deltagreen.ammoState).toEqual({ current: 14, max: 15 });
    expect(weapon.roll).toHaveBeenCalledTimes(1);

    // 4. Empty magazine (0/15) -> warns and blocks
    weapon.flags.deltagreen.ammoState = { current: 0, max: 15 };
    weapon.update.mockClear();
    const emptyRes = await rollSkillTestAndDamageForOwnedItem(
      weapon.uuid,
      true,
      {},
    );
    expect(emptyRes).toBeNull();
    expect(weapon.update).not.toHaveBeenCalled();

    DGPercentileRoll.prototype.showDialog = origShowDialog;
    DGPercentileRoll.prototype.toChat = origToChat;
  });

  test("alwaysShowRollDialog opens calculator on plain click while Ctrl+Click (+20%) still fast-rolls", async () => {
    globalThis.game.settings._values.set("alwaysShowRollDialog", true);
    const actor = {
      type: "agent",
      system: {
        skills: { alertness: { label: "Бдительность", proficiency: 50 } },
        typedSkills: {},
        statistics: {},
      },
      effects: [],
    };

    const dialogRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "alertness",
        actor,
      },
    );
    dialogRoll.showDialog = jest.fn(async () => ({
      targetModifier: 20,
      tacticalFactors: [
        { id: "optimal", label: "Оптимальные условия", mod: 20 },
      ],
    }));
    dialogRoll.toChat = jest.fn(async () => ({}));

    await processDGRoll({}, dialogRoll);
    expect(dialogRoll.showDialog).toHaveBeenCalledTimes(1);
    expect(dialogRoll.modifier).toBe(20);

    const ctrlRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "alertness",
        actor,
      },
    );
    ctrlRoll.showDialog = jest.fn();
    ctrlRoll.toChat = jest.fn(async () => ({}));

    await processDGRoll({ ctrlKey: true }, ctrlRoll);
    expect(ctrlRoll.showDialog).not.toHaveBeenCalled();
    expect(ctrlRoll.modifier).toBe(20);
  });
});

describe("Section 2 — Range Calculation, Auto-Consume Aiming, Health Statuses & Fumbles", () => {
  test("parseBaseRangeMeters & evaluateRangedDistanceModifier match Agent's Handbook p. 54", () => {
    expect(parseBaseRangeMeters("15 м")).toBe(15);
    expect(parseBaseRangeMeters("2 км")).toBe(2000);
    expect(parseBaseRangeMeters("В упор")).toBeNull();

    expect(
      evaluateRangedDistanceModifier({
        distanceMeters: 2.5,
        baseRangeMeters: 15,
      }),
    ).toMatchObject({
      mod: 20,
      chipId: "point_blank",
      outOfMaxRange: false,
    });
    expect(
      evaluateRangedDistanceModifier({
        distanceMeters: 12,
        baseRangeMeters: 15,
      }),
    ).toMatchObject({
      mod: 0,
      tier: "base",
      outOfMaxRange: false,
    });
    expect(
      evaluateRangedDistanceModifier({
        distanceMeters: 25,
        baseRangeMeters: 15,
      }),
    ).toMatchObject({
      mod: -20,
      chipId: "long_range",
      outOfMaxRange: false,
    });
    expect(
      evaluateRangedDistanceModifier({
        distanceMeters: 60,
        baseRangeMeters: 15,
      }),
    ).toMatchObject({
      mod: -40,
      chipId: "extreme_range",
      outOfMaxRange: false,
    });
    expect(
      evaluateRangedDistanceModifier({
        distanceMeters: 90,
        baseRangeMeters: 15,
      }),
    ).toMatchObject({
      mod: -40,
      chipId: "extreme_range",
      outOfMaxRange: true,
    });
  });

  test("weapon roll auto-applies target range modifier, preselects chip in Tactical Calculator, and consumes dg-aiming", async () => {
    const attackerToken = { center: { x: 0, y: 0 }, x: 0, y: 0 };
    const targetToken = {
      id: "t-enemy",
      name: "Культист",
      document: { uuid: "Scene.1.Token.enemy" },
      actor: { uuid: "Actor.enemy", type: "npc", system: {} },
      center: { x: 2400, y: 0 },
      x: 2400,
      y: 0,
    }; // 24 m away -> >1x..2x (-20%)
    globalThis.game.user.targets = new Set([targetToken]);

    const toggleStatusEffect = jest.fn(async () => {});
    const actor = {
      type: "agent",
      statuses: new Set(["dg-aiming"]),
      effects: [{ statuses: new Set(["dg-aiming"]), disabled: false }],
      toggleStatusEffect,
      system: {
        skills: { firearms: { label: "Стрельба", proficiency: 60 } },
        typedSkills: {},
        statistics: {},
      },
    };
    const item = {
      type: "weapon",
      name: "Средний пистолет",
      system: { skill: "firearms", range: "15 м", ammo: "15" },
    };

    const autoRange = resolveAutomaticWeaponRange({
      item,
      key: "firearms",
      token: attackerToken,
      targets: [{ tokenUuid: "Scene.1.Token.enemy", actorUuid: "Actor.enemy" }],
    });
    expect(autoRange).toMatchObject({
      distanceMeters: 24,
      baseRangeMeters: 15,
      mod: -20,
      chipId: "long_range",
    });

    await showPercentileRollModifyDialog({
      label: "Стрельба",
      target: 80,
      actor,
      rollType: "weapon",
      key: "firearms",
      item,
      autoRangeInfo: autoRange,
    });
    const longRangeChip = lastRenderedTemplateContext.tacticalChips.find(
      (c) => c.id === "long_range",
    );
    expect(longRangeChip.selected).toBe(true);
    expect(lastRenderedTemplateContext.data.targetModifier).toBe(-20);

    const roll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "weapon",
        key: "firearms",
        actor,
        item,
        token: attackerToken,
      },
    );
    roll.toChat = jest.fn(async () => ({}));

    await processDGRoll({}, roll);
    expect(roll.modifier).toBe(-20);
    expect(roll.consumedAiming).toBe(true);
    expect(toggleStatusEffect).toHaveBeenCalledWith("dg-aiming", {
      active: false,
    });

    actor.statuses.clear();
    actor.effects = [];
    expect(await consumeAimingAfterAttack(actor)).toBe(false);
  });

  test("syncActorHealthStatuses toggles dead (overlay) at <=0 HP, unconscious at 1..2 HP, and clears at >=3 HP", async () => {
    const statuses = new Set();
    const actor = {
      type: "agent",
      statuses,
      effects: [],
      system: { health: { value: 0 } },
      toggleStatusEffect: jest.fn(async (id, { active }) => {
        if (active) statuses.add(id);
        else statuses.delete(id);
      }),
    };

    await syncActorHealthStatuses(actor, 5);
    expect(actor.toggleStatusEffect).toHaveBeenCalledWith("dead", {
      active: true,
      overlay: true,
    });
    expect(statuses.has("dead")).toBe(true);
    expect(statuses.has("unconscious")).toBe(false);

    actor.system.health.value = 2;
    await syncActorHealthStatuses(actor, 0);
    expect(statuses.has("dead")).toBe(false);
    expect(statuses.has("unconscious")).toBe(true);

    actor.system.health.value = 8;
    await syncActorHealthStatuses(actor, 2);
    expect(statuses.has("dead")).toBe(false);
    expect(statuses.has("unconscious")).toBe(false);
  });

  test("critical weapon fumble chat actions jam weapon, empty magazine, and apply dg-pinned", async () => {
    const weapon = {
      name: "Пистолет-пулемёт",
      type: "weapon",
      flags: { deltagreen: { ammoState: { current: 20, max: 30 } } },
      system: { ammo: "30" },
      getFlag(scope, key) {
        return weapon.flags?.[scope]?.[key];
      },
      update: jest.fn(async (patch) => {
        if ("flags.deltagreen.jammed" in patch) {
          weapon.flags.deltagreen.jammed = patch["flags.deltagreen.jammed"];
        }
        if (patch["flags.deltagreen.ammoState"]) {
          weapon.flags.deltagreen.ammoState =
            patch["flags.deltagreen.ammoState"];
        }
      }),
    };
    const attacker = {
      name: "Агент Коул",
      toggleStatusEffect: jest.fn(async () => {}),
    };

    globalThis.foundry.utils.fromUuid.mockImplementation(async (uuid) => {
      if (uuid === "Item.wpn") return weapon;
      if (uuid === "Actor.cole") return attacker;
      return null;
    });

    globalThis.game.messages.set("msg-fumble", {
      speakerActor: attacker,
      getFlag: () => ({
        itemUuid: "Item.wpn",
        actorUuid: "Actor.cole",
        isCriticalFumble: true,
      }),
    });

    await handleInlineActions(
      { dataset: { action: "fumble-jam", itemUuid: "Item.wpn" } },
      "msg-fumble",
    );
    expect(isWeaponJammed(weapon)).toBe(true);

    await handleInlineActions(
      { dataset: { action: "fumble-empty-ammo", itemUuid: "Item.wpn" } },
      "msg-fumble",
    );
    expect(weapon.flags.deltagreen.ammoState).toEqual({ current: 0, max: 30 });

    await handleInlineActions(
      { dataset: { action: "fumble-expose", actorUuid: "Actor.cole" } },
      "msg-fumble",
    );
    expect(attacker.toggleStatusEffect).toHaveBeenCalledWith("dg-pinned", {
      active: true,
    });
  });
});

describe("Section 7 — Distinct Default Actor Icons", () => {
  test("resolveDefaultActorIcon assigns distinct SVG icons per actor type while preserving custom portraits", () => {
    expect(new Set(Object.values(DEFAULT_ACTOR_ICONS)).size).toBe(4);
    for (const [type, iconPath] of Object.entries(DEFAULT_ACTOR_ICONS)) {
      expect(resolveDefaultActorIcon(type, "")).toBe(iconPath);
      expect(resolveDefaultActorIcon(type, "icons/svg/mystery-man.svg")).toBe(
        iconPath,
      );
      const absPath = path.join(
        ROOT,
        iconPath.replace(/^systems\/deltagreen\//, ""),
      );
      expect(fs.existsSync(absPath)).toBe(true);
    }
    expect(resolveDefaultActorIcon("agent", "custom/portrait.webp")).toBe(
      "custom/portrait.webp",
    );
  });
});
