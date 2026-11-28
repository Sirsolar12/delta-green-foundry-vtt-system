import { describe, expect, jest, test } from "@jest/globals";
import {
  applyAgentAliasToTokens,
  getNextAgentAliasState,
  normalizeAliasList,
} from "../../module/actor/token-alias.js";

describe("Agent operational aliases / cover identities (#164)", () => {
  test("normalizeAliasList trims blanks and deduplicates while preserving order", () => {
    expect(
      normalizeAliasList([
        "  Агент Смит ",
        "",
        "Агент Смит",
        "Джон Доу (ФБР)",
        "   ",
      ]),
    ).toEqual(["Агент Смит", "Джон Доу (ФБР)"]);
  });

  test("getNextAgentAliasState cycles cleanly through cover aliases and back to primary name", () => {
    const aliases = ["Спецагент Нолан (ФБР)", "Ричард Грин (CDC)"];

    const step1 = getNextAgentAliasState({
      actorName: "Майкл Картер",
      aliases,
      activeAlias: "",
    });
    expect(step1).toEqual({
      nextActiveAlias: "Спецагент Нолан (ФБР)",
      tokenDisplayName: "Спецагент Нолан (ФБР)",
    });

    const step2 = getNextAgentAliasState({
      actorName: "Майкл Картер",
      aliases,
      activeAlias: step1.nextActiveAlias,
    });
    expect(step2).toEqual({
      nextActiveAlias: "Ричард Грин (CDC)",
      tokenDisplayName: "Ричард Грин (CDC)",
    });

    const step3 = getNextAgentAliasState({
      actorName: "Майкл Картер",
      aliases,
      activeAlias: step2.nextActiveAlias,
    });
    expect(step3).toEqual({
      nextActiveAlias: "",
      tokenDisplayName: "Майкл Картер",
    });
  });

  test("applyAgentAliasToTokens updates actor activeAlias, prototypeToken, and scene tokens", async () => {
    const tokenDoc1 = { name: "Майкл Картер", update: jest.fn() };
    const tokenDoc2 = { name: "Спецагент Нолан (ФБР)", update: jest.fn() };
    const actor = {
      name: "Майкл Картер",
      update: jest.fn(),
      getActiveTokens: jest.fn(() => [tokenDoc1, tokenDoc2]),
    };

    const appliedName = await applyAgentAliasToTokens(
      actor,
      "Спецагент Нолан (ФБР)",
    );

    expect(appliedName).toBe("Спецагент Нолан (ФБР)");
    expect(actor.update).toHaveBeenCalledWith({
      "system.biography.activeAlias": "Спецагент Нолан (ФБР)",
      "prototypeToken.name": "Спецагент Нолан (ФБР)",
    });
    expect(tokenDoc1.update).toHaveBeenCalledWith({
      name: "Спецагент Нолан (ФБР)",
    });
    expect(tokenDoc2.update).not.toHaveBeenCalled();
  });
});
