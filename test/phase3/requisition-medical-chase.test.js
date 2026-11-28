import { describe, expect, test } from "@jest/globals";
import {
  computeFavorOutcome,
  computeOfficialRequisitionTarget,
  computePersonalFundsOutcome,
} from "../../module/gear/requisition.js";
import {
  generateCoverIdentity,
  resolveOpposedD100,
} from "../../module/macros/handler-tools.js";
import {
  computeMedicalHealingOutcome,
  evaluatePhysicalDamageAlerts,
} from "../../module/medical/medical-automation.js";

describe("Phase 3 Requisitions, Medical Care, Opposed/Chase & Handler Tools", () => {
  test("computeOfficialRequisitionTarget applies expense and priority modifiers per pp. 86–87", () => {
    expect(
      computeOfficialRequisitionTarget({
        baseSkill: 50,
        expense: "incidental",
        priority: "normal",
      }),
    ).toEqual({ autoSuccess: true, modifier: 0, target: 100 });

    expect(
      computeOfficialRequisitionTarget({
        baseSkill: 60,
        expense: "major",
        priority: "low",
      }),
    ).toEqual({ autoSuccess: false, modifier: -40, target: 20 });

    expect(
      computeOfficialRequisitionTarget({
        baseSkill: 50,
        expense: "extreme",
        priority: "high",
      }),
    ).toEqual({ autoSuccess: false, modifier: -20, target: 30 });
  });

  test("computePersonalFundsOutcome & computeFavorOutcome follow p. 89 Bond strain rules", () => {
    expect(
      computePersonalFundsOutcome({
        expense: "major",
        isWealthy: false,
        rollPassed: false,
        d4Primary: 3,
      }),
    ).toEqual({
      needsRoll: true,
      rollBonus: 0,
      acquired: true,
      primaryBondLoss: 3,
      otherBondsLoss: 1,
    });

    expect(
      computeFavorOutcome({
        expense: "extreme",
        rollPassed: false,
        d4Roll: 2,
        d6Roll: 5,
      }),
    ).toEqual({
      rollModifier: -20,
      acquired: false,
      bondLoss: 5,
    });
  });

  test("evaluatePhysicalDamageAlerts & computeMedicalHealingOutcome follow pp. 54–55", () => {
    // 10 HP -> 4 HP (lost 6 >= 5) -> Auto-Stunned + resets First Aid!
    const stunHit = evaluatePhysicalDamageAlerts({
      previousHp: 10,
      newHp: 4,
      conScore: 12,
    });
    expect(stunHit.isAutoStunned).toBe(true);
    expect(stunHit.resetFirstAid).toBe(true);
    expect(stunHit.needsPermanentInjuryCheck).toBe(false);

    // 6 HP -> 2 HP -> Unconscious + Permanent Injury check!
    const critWound = evaluatePhysicalDamageAlerts({
      previousHp: 6,
      newHp: 2,
      conScore: 12,
    });
    expect(critWound.isUnconscious).toBe(true);
    expect(critWound.needsPermanentInjuryCheck).toBe(true);

    // Critical First Aid heals 2d4 and marks firstAidAttempted = true
    expect(
      computeMedicalHealingOutcome({
        mode: "first_aid",
        isSuccess: true,
        isCritical: true,
        d4Roll: 3,
        critD4Roll: 7,
      }),
    ).toEqual({ hpDelta: 7, markFirstAidAttempted: true });

    // Fumbled First Aid deals -1d4 complication damage
    expect(
      computeMedicalHealingOutcome({
        mode: "first_aid",
        isSuccess: false,
        isCritical: true,
        d4Roll: 3,
      }),
    ).toEqual({ hpDelta: -3, markFirstAidAttempted: true });
  });

  test("resolveOpposedD100 awards critical priority, higher-roll tiebreak, and 2x Chase points", () => {
    // Both regular successes (42 <= 60 vs 31 <= 50) -> higher roll (42) wins 1 Chase point!
    const regularTiebreak = resolveOpposedD100({
      rollA: 42,
      targetA: 60,
      rollB: 31,
      targetB: 50,
    });
    expect(regularTiebreak.winner).toBe("A");
    expect(regularTiebreak.chasePoints).toBe(1);

    // Critical success (22 <= 50) beats higher regular success (48 <= 60) and scores 2 Chase points!
    const critBeat = resolveOpposedD100({
      rollA: 48,
      targetA: 60,
      rollB: 22,
      targetB: 50,
    });
    expect(critBeat.winner).toBe("B");
    expect(critBeat.chasePoints).toBe(2);
  });

  test("generateCoverIdentity produces deterministic legend with custom RNG", () => {
    const cover = generateCoverIdentity(() => 0.25);
    expect(cover.fullName).toBeTruthy();
    expect(cover.badgeId).toMatch(/^US-\d{6}$/);
    expect(cover.greenBox).toBeTruthy();
  });
});
