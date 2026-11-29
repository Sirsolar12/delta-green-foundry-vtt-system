/* eslint-disable max-classes-per-file */
import fs from "node:fs";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
  computePreviewEffectiveTarget,
  getTacticalChipsForRoll,
  hasActiveAimingEffect,
  resolveTacticalRollScope,
  summarizeTacticalSelection,
  toggleTacticalChipSelection,
} from "../../module/roll/tactical-modifiers.js";
import {
  applyDamagePayloadToTargets,
  computeLethalityOutcome,
  computeNetRegularDamage,
} from "../../module/combat/targeting.js";
import { buildRollTargetDisplayHtml } from "../../module/utils/roll-target-tooltip.js";

const ru = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));

describe("QoL #1: Tactical Roll Calculator, Called-Shot Armor Bypass, & Fast Hotkeys", () => {
  beforeEach(() => {
    globalThis.game = {
      user: { id: "u1", isGM: true, targets: new Set() },
      settings: {
        get: jest.fn((_ns, key) => {
          if (key === "trackWeaponAmmo") return true;
          if (key === "skillFailure") return false;
          if (key === "keepSanityPrivate") return false;
          if (key === "hideUnnaturalFromPlayers") return false;
          if (key === "characterSheetStyle") return "program";
          return false;
        }),
      },
      i18n: {
        has: (k) => k in ru,
        localize: (k) => ru[k] ?? k,
        format: (k, data = {}) => {
          let str = ru[k] ?? k;
          for (const [hk, hv] of Object.entries(data)) {
            str = str.replaceAll(`{${hk}}`, String(hv));
          }
          return str;
        },
      },
    };
    globalThis.ui = {
      notifications: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
    };
    class MockField {}
    globalThis.foundry = {
      abstract: {
        TypeDataModel: class {},
      },
      data: {
        fields: {
          HTMLField: MockField,
          StringField: MockField,
          NumberField: MockField,
          BooleanField: MockField,
          ArrayField: MockField,
          SchemaField: MockField,
          ObjectField: MockField,
          TypedObjectField: MockField,
        },
      },
      utils: {
        escapeHTML: (s) => String(s ?? ""),
        getProperty: (obj, path) =>
          path.split(".").reduce((acc, part) => acc?.[part], obj),
        fromUuid: jest.fn(),
      },
      applications: {
        handlebars: {
          renderTemplate: jest.fn(async (_tpl, ctx) => JSON.stringify(ctx)),
        },
        api: {
          ApplicationV2: class {},
          DialogV2: { wait: jest.fn() },
        },
      },
    };
  });

  test("resolveTacticalRollScope maps ranged, melee, sanity, lethality, and general checks", () => {
    expect(
      resolveTacticalRollScope({ rollType: "weapon", key: "firearms" }),
    ).toBe("ranged");
    expect(
      resolveTacticalRollScope({ rollType: "weapon", key: "heavy_weapons" }),
    ).toBe("ranged");
    expect(
      resolveTacticalRollScope({ rollType: "skill", key: "artillery" }),
    ).toBe("ranged");
    expect(
      resolveTacticalRollScope({ rollType: "weapon", key: "melee_weapons" }),
    ).toBe("melee");
    expect(
      resolveTacticalRollScope({ rollType: "skill", key: "unarmed_combat" }),
    ).toBe("melee");
    expect(resolveTacticalRollScope({ rollType: "sanity", key: "san" })).toBe(
      "sanity",
    );
    expect(resolveTacticalRollScope({ rollType: "lethality" })).toBe(
      "lethality",
    );
    expect(
      resolveTacticalRollScope({ rollType: "skill", key: "computer_science" }),
    ).toBe("general");
    expect(resolveTacticalRollScope({ rollType: "stat", key: "dex" })).toBe(
      "general",
    );
  });

  test("hasActiveAimingEffect locks the Aiming tactical chip when dg-aiming AE is active on an Agent", () => {
    const aimingAgent = {
      type: "agent",
      appliedEffects: [
        {
          id: "dg-aiming",
          disabled: false,
          isSuppressed: false,
          statuses: new Set(["dg-aiming"]),
        },
      ],
    };
    expect(hasActiveAimingEffect(aimingAgent)).toBe(true);

    const chips = getTacticalChipsForRoll({
      rollType: "weapon",
      key: "firearms",
      actor: aimingAgent,
    });
    const aimingChip = chips.find((c) => c.id === "aiming");
    expect(aimingChip.lockedByEffect).toBe(true);

    // Attempting to toggle a locked chip must be a no-op (prevents +40% double-dipping)
    const selected = toggleTacticalChipSelection(new Set(), "aiming", chips);
    expect(selected.size).toBe(0);
  });

  test("toggleTacticalChipSelection enforces exclusiveGroup and summarizeTacticalSelection tracks ignoreArmor", () => {
    const chips = getTacticalChipsForRoll({
      rollType: "weapon",
      key: "firearms",
    });

    let selected = new Set();
    selected = toggleTacticalChipSelection(selected, "point_blank", chips);
    selected = toggleTacticalChipSelection(selected, "long_range", chips);
    expect([...selected]).toEqual(["point_blank", "long_range"]);

    // Extreme range (-40%) replaces Long range (-20%) automatically
    selected = toggleTacticalChipSelection(selected, "extreme_range", chips);
    expect(selected.has("long_range")).toBe(false);
    expect(selected.has("extreme_range")).toBe(true);

    // Called shot (-20%) activates ignoreArmor; switching to -40% replaces -20%
    selected = toggleTacticalChipSelection(
      selected,
      "called_shot_partial",
      chips,
    );
    expect(summarizeTacticalSelection(selected, chips).ignoreArmor).toBe(true);

    selected = toggleTacticalChipSelection(
      selected,
      "called_shot_heavy",
      chips,
    );
    expect(selected.has("called_shot_partial")).toBe(false);
    expect(selected.has("called_shot_heavy")).toBe(true);

    const summary = summarizeTacticalSelection(selected, chips);
    // +20 (point_blank) - 40 (extreme_range) - 40 (called_shot_heavy) = -60
    expect(summary.chipModifierTotal).toBe(-60);
    expect(summary.ignoreArmor).toBe(true);
    expect(summary.selectedFactors.map((f) => f.id)).toEqual([
      "point_blank",
      "extreme_range",
      "called_shot_heavy",
    ]);
  });

  test("computePreviewEffectiveTarget clamps 1..99, preserves 0% untrained floor, and supports inhuman/lethality", () => {
    expect(
      computePreviewEffectiveTarget({
        baseTarget: 50,
        preDialogModifier: -20,
        dialogModifier: 40,
      }),
    ).toBe(70);
    expect(
      computePreviewEffectiveTarget({
        baseTarget: 85,
        dialogModifier: 40,
      }),
    ).toBe(99);
    expect(
      computePreviewEffectiveTarget({
        baseTarget: 15,
        dialogModifier: -40,
      }),
    ).toBe(1);
    expect(
      computePreviewEffectiveTarget({
        baseTarget: 0,
        dialogModifier: -20,
      }),
    ).toBe(0);
    expect(
      computePreviewEffectiveTarget({
        baseTarget: 120,
        dialogModifier: 20,
        allowOver99: true,
      }),
    ).toBe(140);
    expect(
      computePreviewEffectiveTarget({
        baseTarget: 15,
        dialogModifier: -20,
        isLethality: true,
      }),
    ).toBe(0);
  });

  test("buildRollTargetDisplayHtml renders named tactical factors without duplicating generic RollModifier", () => {
    const html = buildRollTargetDisplayHtml({
      targetValue: "50%",
      base: 50,
      manualModifier: 0,
      tacticalFactors: [
        { label: "В упор (≤ 3 м)", mod: 20 },
        { label: "В обход брони (−20%)", mod: -20 },
      ],
      finalTarget: 50,
    });

    // Opposing +20% and -20% still show breakdown tooltip & both arrows!
    expect(html).toContain("В упор (≤ 3 м)");
    expect(html).toContain("В обход брони (−20%)");
    expect(html).toContain("ae-mod-increase");
    expect(html).toContain("ae-mod-decrease");
    expect(html).not.toContain(ru["DG.Tooltip.RollTarget.RollModifier"]);
  });

  test("ignoreArmor Called Shot bypasses armor in regular damage, failed lethality, and applyDamagePayloadToTargets", async () => {
    expect(
      computeNetRegularDamage({
        rawDamage: 8,
        targetArmor: 5,
        armorPiercing: 0,
        ignoreArmor: false,
      }).netDamage,
    ).toBe(3);

    expect(
      computeNetRegularDamage({
        rawDamage: 8,
        targetArmor: 5,
        armorPiercing: 0,
        ignoreArmor: true,
      }),
    ).toEqual({
      rawDamage: 8,
      effectiveArmor: 0,
      netDamage: 8,
    });

    const failedLethalityBypass = computeLethalityOutcome({
      rollTotal: 46, // 4 + 6 = 10
      baseLethality: 15,
      isCritical: false,
      targetType: "npc",
      targetArmor: 6,
      armorPiercing: 0,
      ignoreArmor: true,
    });
    expect(failedLethalityBypass.effectiveArmor).toBe(0);
    expect(failedLethalityBypass.netDamage).toBe(10);

    const armoredNpc = {
      uuid: "Actor.armored1",
      name: "Охранник в броне",
      type: "npc",
      isOwner: true,
      system: {
        health: { value: 12, max: 12, protection: 6 },
        statistics: { con: { value: 12 } },
      },
      update: jest.fn(async function update(patch) {
        this.system.health.value = patch["system.health.value"];
      }),
    };
    globalThis.foundry.utils.fromUuid = jest.fn(async (uuid) =>
      uuid === "Actor.armored1" ? armoredNpc : null,
    );

    const applied = await applyDamagePayloadToTargets(
      {
        mode: "damage",
        rawDamage: 7,
        armorPiercing: 0,
        ignoreArmor: true,
        weaponName: "Пистолет",
        targets: [
          { actorUuid: "Actor.armored1", name: "Охранник в броне", armor: 6 },
        ],
      },
      { postChatSummary: false },
    );

    expect(applied).toBe(true);
    // Full 7 HP dealt (12 -> 5), completely ignoring 6 points of armor!
    expect(armoredNpc.system.health.value).toBe(5);
  });

  test("processDGRoll supports Ctrl+Click (+20%), Alt+Click (-20%), Shift/RMB dialog, andRollSheetMixin skips ammo deduction on cancel", async () => {
    class MockRoll {
      constructor(formula = "1d100", data = {}, options = {}) {
        this.formula = formula;
        this.data = data;
        this.options = options;
        this.total = 42;
      }

      async evaluate() {
        this._evaluated = true;
        return this;
      }
    }
    globalThis.Roll = MockRoll;

    const { DGPercentileRoll, processDGRoll } = await import(
      "../../module/roll/roll.js"
    );
    const { default: RollSheetMixin } = await import(
      "../../module/sheets/mixins/roll-sheet-mixin.js"
    );

    const makeMockActor = () => ({
      type: "agent",
      items: new Map(),
      system: {
        skills: { firearms: { proficiency: 50, targetProficiency: 50 } },
        typedSkills: {},
        statistics: { dex: { value: 12, x5: 60 } },
        sanity: { value: 60, ritual: 39 },
        settings: { rolling: { defaultPercentileModifier: 20 } },
      },
    });

    const actor = makeMockActor();

    // 1. Ctrl+Click -> +20% instant roll without dialog
    const ctrlRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "firearms",
        actor,
      },
    );
    ctrlRoll.toChat = jest.fn(async () => ({}));
    ctrlRoll.showDialog = jest.fn();

    const ctrlCompleted = await processDGRoll({ ctrlKey: true }, ctrlRoll);
    expect(ctrlCompleted).toBe(true);
    expect(ctrlRoll.showDialog).not.toHaveBeenCalled();
    expect(ctrlRoll.modifier).toBe(20);
    expect(ctrlRoll.effectiveTarget).toBe(70);
    expect(ctrlRoll.tacticalFactors[0].mod).toBe(20);

    // 2. Alt+Click -> -20% instant roll without dialog
    const altRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "skill",
        key: "firearms",
        actor,
      },
    );
    altRoll.toChat = jest.fn(async () => ({}));
    const altCompleted = await processDGRoll({ altKey: true }, altRoll);
    expect(altCompleted).toBe(true);
    expect(altRoll.modifier).toBe(-20);
    expect(altRoll.effectiveTarget).toBe(30);
    expect(altRoll.tacticalFactors[0].mod).toBe(-20);

    // 3. Right-Click (contextmenu) canceled -> returns false AND does NOT deduct weapon ammo!
    const weaponItem = {
      id: "w1",
      uuid: "Item.w1",
      name: "Glock 17",
      type: "weapon",
      flags: {},
      system: {
        skill: "firearms",
        skillModifier: 0,
        ammo: "15",
        damage: "1d10",
        armorPiercing: 3,
      },
      update: jest.fn(async function updateWeapon(patch) {
        this.flags = {
          deltagreen: { ammoState: patch["flags.deltagreen.ammoState"] },
        };
      }),
    };
    actor.items.set("w1", weaponItem);

    class TestSheet extends RollSheetMixin(class {}) {
      constructor(sheetActor) {
        super();
        this.actor = sheetActor;
        this.token = null;
      }
    }

    const sheet = new TestSheet(actor);
    const targetEl = {
      classList: { contains: () => false },
      dataset: { rolltype: "weapon", key: "firearms", iid: "w1" },
    };

    // Mock processRoll once for dialog cancel (false), then once for confirmed roll (true)
    sheet.processRoll = jest
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    await TestSheet._onRoll.call(
      sheet,
      { type: "contextmenu", button: 2 },
      targetEl,
    );
    expect(weaponItem.update).not.toHaveBeenCalled();

    await TestSheet._onRoll.call(sheet, { which: 1 }, targetEl);
    expect(weaponItem.update).toHaveBeenCalledTimes(1);
    expect(weaponItem.flags.deltagreen.ammoState).toEqual({
      current: 14,
      max: 15,
    });

    // 4. Shift+Click with Called Shot dialog result propagates ignoreArmor + tacticalFactors to attackContext
    const shiftAttackRoll = new DGPercentileRoll(
      "1D100",
      {},
      {
        rollType: "weapon",
        key: "firearms",
        actor,
        item: weaponItem,
        targets: [{ actorUuid: "Actor.t1", name: "Цель", armor: 4 }],
      },
    );
    shiftAttackRoll.total = 25; // <= 30% -> hit!
    let capturedChatPayload = null;
    shiftAttackRoll.toMessage = jest.fn(async (msgData) => {
      capturedChatPayload = msgData;
      return msgData;
    });
    shiftAttackRoll.showDialog = jest.fn(async () => ({
      targetModifier: -20,
      tacticalFactors: [
        {
          id: "called_shot_partial",
          label: ru["DG.Tactical.CalledShotPartial"],
          mod: -20,
          ignoreArmor: true,
        },
      ],
      ignoreArmor: true,
    }));

    const shiftCompleted = await processDGRoll(
      { shiftKey: true },
      shiftAttackRoll,
    );
    expect(shiftCompleted).toBe(true);
    expect(shiftAttackRoll.effectiveTarget).toBe(30);
    expect(shiftAttackRoll.ignoreArmor).toBe(true);
    expect(capturedChatPayload.flags.deltagreen.attackContext.ignoreArmor).toBe(
      true,
    );
    expect(capturedChatPayload.rollLabel).toContain(
      ru["DG.Combat.BypassArmorTag"],
    );
  });
});
