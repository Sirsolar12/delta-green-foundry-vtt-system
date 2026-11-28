import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import {
  applyCombatantAutoDexInitiative,
  computeActorDexInitiative,
  createDGCombatClass,
  getInitiativeFormulaForActor,
} from "../../module/combat/dg-combat.js";

describe("DG Combat deterministic DEX initiative", () => {
  beforeEach(() => {
    globalThis.game = {
      settings: {
        get: jest.fn((namespace, key) =>
          namespace === "deltagreen" && key === "autoDexInitiative"
            ? true
            : undefined,
        ),
      },
    };
  });

  test("computeActorDexInitiative prefers effectiveValue and returns 0 for vehicles", () => {
    expect(computeActorDexInitiative(null)).toBe(0);
    expect(
      computeActorDexInitiative({
        type: "vehicle",
        system: { statistics: { dex: { value: 14, effectiveValue: 16 } } },
      }),
    ).toBe(0);
    expect(
      computeActorDexInitiative({
        type: "agent",
        system: { statistics: { dex: { value: 12, effectiveValue: 15 } } },
      }),
    ).toBe(15);
    expect(
      computeActorDexInitiative({
        type: "npc",
        system: { statistics: { dex: { value: 11 } } },
      }),
    ).toBe(11);
  });

  test("getInitiativeFormulaForActor returns deterministic DEX attribute paths", () => {
    expect(getInitiativeFormulaForActor({ type: "vehicle" })).toBe("0");
    expect(
      getInitiativeFormulaForActor({
        type: "agent",
        system: { statistics: { dex: { value: 12, effectiveValue: 14 } } },
      }),
    ).toBe("@statistics.dex.effectiveValue");
    expect(
      getInitiativeFormulaForActor({
        type: "npc",
        system: { statistics: { dex: { value: 10 } } },
      }),
    ).toBe("@statistics.dex.value");
  });

  test("applyCombatantAutoDexInitiative populates missing initiative when enabled", () => {
    const updateSource = jest.fn();
    const combatant = {
      initiative: null,
      actor: {
        type: "agent",
        system: { statistics: { dex: { value: 13, effectiveValue: 13 } } },
      },
      updateSource,
    };

    applyCombatantAutoDexInitiative(combatant, {});
    expect(updateSource).toHaveBeenCalledWith({ initiative: 13 });
  });

  test("applyCombatantAutoDexInitiative preserves explicit initiative overrides", () => {
    const updateSource = jest.fn();
    const combatant = {
      initiative: null,
      actor: {
        type: "agent",
        system: { statistics: { dex: { value: 13 } } },
      },
      updateSource,
    };

    applyCombatantAutoDexInitiative(combatant, { initiative: 18 });
    expect(updateSource).not.toHaveBeenCalled();
  });

  test("createDGCombatClass populates missing initiatives on startCombat", async () => {
    class MockBaseCombat {
      constructor(combatants) {
        this.combatants = combatants;
        this.updateEmbeddedDocuments = jest.fn(async () => {});
        this.started = false;
      }

      async startCombat() {
        this.started = true;
        return this;
      }
    }

    const DGCombat = createDGCombatClass(MockBaseCombat);
    const combat = new DGCombat([
      {
        id: "c1",
        initiative: null,
        actor: {
          type: "agent",
          system: { statistics: { dex: { value: 14 } } },
        },
      },
      {
        id: "c2",
        initiative: 9,
        actor: {
          type: "npc",
          system: { statistics: { dex: { value: 9 } } },
        },
      },
    ]);

    await combat.startCombat();
    expect(combat.updateEmbeddedDocuments).toHaveBeenCalledWith("Combatant", [
      { _id: "c1", initiative: 14 },
    ]);
    expect(combat.started).toBe(true);
  });
});
