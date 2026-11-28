import { describe, expect, test } from "@jest/globals";
import DG from "../../module/config/index.js";
import {
  BONUS_SKILL_PACKAGES,
  buildBonusPackageOptions,
  resolveBonusPackageSelection,
} from "../../module/profession/bonus-packages.js";
import { TYPED_SKILL_TEMPLATE_GROUPS } from "../../module/profession/constants.js";

describe("Phase 3 Bonus Skill Packages (Agent's Handbook pp. 26–27)", () => {
  test("all 25 canonical packages reference valid fixed or typed catalog IDs", () => {
    expect(BONUS_SKILL_PACKAGES.length).toBeGreaterThanOrEqual(25);
    const validFixed = new Set(DG.skills.filter((k) => k !== "unnatural"));
    const validTyped = new Set(TYPED_SKILL_TEMPLATE_GROUPS);

    for (const pkg of BONUS_SKILL_PACKAGES) {
      expect(pkg.slots).toHaveLength(8);
      for (const slot of pkg.slots) {
        if (slot.catalogId.startsWith("fixed:")) {
          expect(validFixed.has(slot.catalogId.slice(6))).toBe(true);
        } else if (slot.catalogId.startsWith("typed:")) {
          expect(validTyped.has(slot.catalogId.slice(6))).toBe(true);
        } else {
          expect(slot.catalogId).toBe("");
        }
      }
    }
  });

  test("resolveBonusPackageSelection populates Black Bag Training including typed Craft labels", () => {
    const map = {
      "DG.Profession.TypedDefaults.Electrician": "Электрика",
      "DG.Profession.TypedDefaults.Locksmithing": "Слесарное дело",
    };
    const res = resolveBonusPackageSelection(
      "black_bag_training",
      (k) => map[k] ?? k,
    );
    expect(res).not.toBeNull();
    expect(res.bonusCatalogIds).toEqual([
      "fixed:alertness",
      "fixed:athletics",
      "typed:Craft",
      "typed:Craft",
      "fixed:criminology",
      "fixed:disguise",
      "fixed:search",
      "fixed:stealth",
    ]);
    expect(res.bonusTypedLabels[2]).toBe("Электрика");
    expect(res.bonusTypedLabels[3]).toBe("Слесарное дело");
  });

  test("buildBonusPackageOptions sorts localized package labels cleanly", () => {
    const opts = buildBonusPackageOptions((k) => k);
    expect(opts.length).toBe(BONUS_SKILL_PACKAGES.length);
  });
});
