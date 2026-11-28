import { describe, expect, jest, test } from "@jest/globals";
import {
  applyDamagePayloadToTargets,
  computeEffectiveArmor,
  computeLethalityOutcome,
  computeNetRegularDamage,
  snapshotTokenTarget,
  splitLethalityD100,
} from "../../module/combat/targeting.js";

describe("DG Combat targeting, Armor/AP, and Lethality math", () => {
  test("computeEffectiveArmor and computeNetRegularDamage follow Agent's Handbook p. 58-60", () => {
    expect(computeEffectiveArmor(5, 3)).toBe(2);
    expect(computeEffectiveArmor(3, 5)).toBe(0);

    expect(
      computeNetRegularDamage({
        rawDamage: 9,
        targetArmor: 5,
        armorPiercing: 3,
      }),
    ).toEqual({
      rawDamage: 9,
      effectiveArmor: 2,
      netDamage: 7,
    });

    expect(
      computeNetRegularDamage({
        rawDamage: 2,
        targetArmor: 5,
        armorPiercing: 0,
      }),
    ).toEqual({
      rawDamage: 2,
      effectiveArmor: 5,
      netDamage: 0,
    });
  });

  test("splitLethalityD100 treats 0 digits as 10 per Agent's Handbook p. 57", () => {
    expect(splitLethalityD100(5)).toEqual({ die1: 10, die2: 5, rawSum: 15 });
    expect(splitLethalityD100(80)).toEqual({ die1: 8, die2: 10, rawSum: 18 });
    expect(splitLethalityD100(100)).toEqual({
      die1: 10,
      die2: 10,
      rawSum: 20,
    });
    expect(splitLethalityD100(37)).toEqual({ die1: 3, die2: 7, rawSum: 10 });
  });

  test("computeLethalityOutcome handles human-sized targets, critical 2x lethality, and armor", () => {
    // Normal lethality success (roll 12 <= 15%): drops HP to 0 regardless of body armor
    const lethalHit = computeLethalityOutcome({
      rollTotal: 12,
      baseLethality: 15,
      isCritical: false,
      targetType: "agent",
      targetArmor: 5,
      armorPiercing: 0,
    });
    expect(lethalHit.isLethalSuccess).toBe(true);
    expect(lethalHit.netDamage).toBeNull();
    // Fallback if Handler rules physical Cover protected the target: (1+2) - 5 = 0
    expect(lethalHit.coverFallbackNetDamage).toBe(0);

    // Failed lethality on critical attack: base 15% -> 30%, roll 46 -> (4+6)*2 = 20 HP damage minus armor
    const critNonLethal = computeLethalityOutcome({
      rollTotal: 46,
      baseLethality: 15,
      isCritical: true,
      targetType: "npc",
      targetArmor: 5,
      armorPiercing: 3,
    });
    expect(critNonLethal.effectiveTarget).toBe(30);
    expect(critNonLethal.isLethalSuccess).toBe(false);
    expect(critNonLethal.nonLethalTotal).toBe(20);
    expect(critNonLethal.effectiveArmor).toBe(2);
    expect(critNonLethal.netDamage).toBe(18);
  });

  test("computeLethalityOutcome applies fixed Lethality damage against Huge (vehicle) targets", () => {
    const vehicleOutcome = computeLethalityOutcome({
      rollTotal: 3,
      baseLethality: 30,
      isCritical: false,
      targetType: "vehicle",
      targetArmor: 8,
      armorPiercing: 5,
    });
    expect(vehicleOutcome.isHugeTarget).toBe(true);
    expect(vehicleOutcome.isLethalSuccess).toBe(false);
    expect(vehicleOutcome.effectiveArmor).toBe(3);
    expect(vehicleOutcome.netDamage).toBe(27);
  });

  test("snapshotTokenTarget and applyDamagePayloadToTargets update target HP accurately", async () => {
    const mockActor = {
      uuid: "Actor.target1",
      name: "Боевик культа",
      img: "icons/svg/mystery-man.svg",
      type: "npc",
      isOwner: true,
      system: {
        health: { value: 12, min: 0, max: 12, protection: 3 },
      },
      update: jest.fn(async function updateActor(patch) {
        this.system.health.value = patch["system.health.value"];
      }),
    };

    globalThis.game = {
      user: { isGM: true },
      i18n: {
        localize: (k) => k,
        format: (k, data) => `${k}:${JSON.stringify(data)}`,
      },
    };
    globalThis.ui = { notifications: { warn: jest.fn(), info: jest.fn() } };
    globalThis.foundry = {
      utils: {
        escapeHTML: (s) => String(s),
        fromUuid: jest.fn(async (uuid) =>
          uuid === "Actor.target1" ? mockActor : null,
        ),
      },
    };

    const snap = snapshotTokenTarget({ actor: mockActor });
    expect(snap.armor).toBe(3);

    const applied = await applyDamagePayloadToTargets(
      {
        mode: "damage",
        rawDamage: 8,
        armorPiercing: 1,
        weaponName: "Средний пистолет",
        targets: [snap],
      },
      { postChatSummary: false },
    );

    expect(applied).toBe(true);
    expect(mockActor.system.health.value).toBe(6); // 12 - (8 - (3 - 1)) = 6
    expect(mockActor.update).toHaveBeenCalledWith({ "system.health.value": 6 });
  });
});
