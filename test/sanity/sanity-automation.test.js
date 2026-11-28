import { describe, expect, test } from "@jest/globals";
import {
  computeHomeSanityChange,
  evaluateHomeD100,
} from "../../module/sanity/home-pursuits.js";
import {
  computeBondProjection,
  computeSanityLossOutcome,
  isAgentAdaptedToSanitySource,
} from "../../module/sanity/sanity-automation.js";

describe("Phase 2 Sanity, Adaptation, Bond Projection, and Home Pursuits", () => {
  test("isAgentAdaptedToSanitySource checks violence and helplessness only", () => {
    const actor = {
      type: "agent",
      system: {
        sanity: {
          adaptations: {
            violence: { isAdapted: true },
            helplessness: { isAdapted: false },
          },
        },
      },
    };
    expect(isAgentAdaptedToSanitySource(actor, "violence")).toBe(true);
    expect(isAgentAdaptedToSanitySource(actor, "helplessness")).toBe(false);
    expect(isAgentAdaptedToSanitySource(actor, "unnatural")).toBe(false);
  });

  test("computeBondProjection requires at least 1 WP remaining after spending 1d4", () => {
    // Daryl has 8 WP, 8 Bond, loses 5 SAN, rolls 3 on 1d4 -> 5 WP left, saves 3 SAN, net loss 2 SAN
    const ok = computeBondProjection({
      sanLoss: 5,
      currentWp: 8,
      bondScore: 8,
      projectionRoll: 3,
    });
    expect(ok).toEqual({
      succeeded: true,
      wpSpent: 3,
      newWp: 5,
      sanSaved: 3,
      netSanLoss: 2,
      bondDelta: 3,
      newBondScore: 5,
    });

    // Agent has only 3 WP and rolls 3 -> drops to 0 WP, projection fails!
    const failedZeroWp = computeBondProjection({
      sanLoss: 4,
      currentWp: 3,
      bondScore: 8,
      projectionRoll: 3,
    });
    expect(failedZeroWp).toEqual({
      succeeded: false,
      wpSpent: 3,
      newWp: 0,
      sanSaved: 0,
      netSanLoss: 4,
      bondDelta: 0,
      newBondScore: 8,
    });
  });

  test("computeSanityLossOutcome advances adaptation incidents and resets on Temp Insanity or Breaking Point", () => {
    // 3rd Violence loss (< 5 SAN, above Breaking Point) completes adaptation
    const thirdIncident = computeSanityLossOutcome({
      currentSan: 55,
      currentBreakingPoint: 44,
      pow: 12,
      netSanLoss: 2,
      source: "violence",
      adaptations: {
        violence: {
          incident1: true,
          incident2: true,
          incident3: false,
          isAdapted: false,
        },
      },
    });
    expect(thirdIncident.newSan).toBe(53);
    expect(thirdIncident.newlyAdapted).toBe(true);
    expect(thirdIncident.adaptationUpdate).toEqual({
      "system.sanity.adaptations.violence.incident1": true,
      "system.sanity.adaptations.violence.incident2": true,
      "system.sanity.adaptations.violence.incident3": true,
    });

    // Losing 6 SAN triggers Temporary Insanity AND hits Breaking Point, resetting incomplete incidents
    const breakdown = computeSanityLossOutcome({
      currentSan: 49,
      currentBreakingPoint: 45,
      pow: 12,
      netSanLoss: 6,
      source: "helplessness",
      adaptations: {
        helplessness: {
          incident1: true,
          incident2: true,
          incident3: false,
          isAdapted: false,
        },
      },
    });
    expect(breakdown.newSan).toBe(43);
    expect(breakdown.temporaryInsanity).toBe(true);
    expect(breakdown.breakingPointReached).toBe(true);
    expect(breakdown.nextBreakingPoint).toBe(31); // 43 - 12
    expect(breakdown.adaptationReset).toBe(true);
    expect(breakdown.newlyAdapted).toBe(false);
    expect(breakdown.adaptationUpdate).toEqual({
      "system.sanity.adaptations.helplessness.incident1": false,
      "system.sanity.adaptations.helplessness.incident2": false,
      "system.sanity.adaptations.helplessness.incident3": false,
    });
  });

  test("computeHomeSanityChange caps recovery at min(POW*5, 99-Unnatural) while preserving higher current SAN", () => {
    expect(
      computeHomeSanityChange({
        currentSan: 58,
        powX5: 60,
        sanityMax: 95,
        delta: 4,
      }),
    ).toEqual({ newSan: 60, appliedDelta: 2 });

    expect(
      computeHomeSanityChange({
        currentSan: 65,
        powX5: 60,
        sanityMax: 95,
        delta: 3,
      }),
    ).toEqual({ newSan: 65, appliedDelta: 0 });

    expect(
      computeHomeSanityChange({
        currentSan: 50,
        powX5: 60,
        sanityMax: 95,
        delta: -3,
      }),
    ).toEqual({ newSan: 47, appliedDelta: -3 });
  });

  test("evaluateHomeD100 handles criticals (1, 100, doubles) accurately", () => {
    expect(evaluateHomeD100(1, 40)).toEqual({
      isSuccess: true,
      isCritical: true,
    });
    expect(evaluateHomeD100(33, 40)).toEqual({
      isSuccess: true,
      isCritical: true,
    });
    expect(evaluateHomeD100(77, 40)).toEqual({
      isSuccess: false,
      isCritical: true,
    });
    expect(evaluateHomeD100(100, 99)).toEqual({
      isSuccess: false,
      isCritical: true,
    });
  });
});
