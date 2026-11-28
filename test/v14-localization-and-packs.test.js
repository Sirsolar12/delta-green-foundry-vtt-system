import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "@jest/globals";
import {
  isRollableWeaponDamage,
  resolveWeaponSkillLabel,
} from "../module/utils/register-helpers.js";
import { buildBrokenCompendiumItemRepair } from "../module/utils/world-migration.js";

function walkFiles(dir, exts) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => ent.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Exact simulation of Foundry VTT's `foundry.utils.expandObject` on a localization JSON object,
 * recording any object-clobbering or primitive-vs-object path collisions.
 */
function simulateFoundryExpandObject(raw, label) {
  const expanded = {};
  const errors = [];

  function setProp(target, keyPath, val) {
    const parts = keyPath.split(".");
    let cur = target;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const part = parts[i];
      if (
        cur[part] !== undefined &&
        (typeof cur[part] !== "object" || cur[part] === null)
      ) {
        errors.push(
          `${label}: Cannot traverse "${keyPath}" because "${parts
            .slice(0, i + 1)
            .join(".")}" is primitive`,
        );
        return;
      }
      if (!(part in cur)) cur[part] = {};
      cur = cur[part];
    }
    const last = parts[parts.length - 1];
    if (
      cur[last] !== undefined &&
      typeof cur[last] === "object" &&
      (typeof val !== "object" || val === null)
    ) {
      errors.push(`${label}: Overwriting object at "${keyPath}" with string`);
    } else if (
      cur[last] !== undefined &&
      typeof val === "object" &&
      val !== null
    ) {
      errors.push(
        `${label}: Overwriting existing object at "${keyPath}" (${
          Object.keys(cur[last]).length
        } subkeys clobbered)`,
      );
    }
    cur[last] = val;
  }

  for (const [k, rawVal] of Object.entries(raw)) {
    let val = rawVal;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const sub = simulateFoundryExpandObject(val, `${label}[${k}]`);
      errors.push(...sub.errors);
      val = sub.expanded;
    }
    setProp(expanded, k, val);
  }

  return { expanded, errors };
}

function getExpandedPath(expanded, dottedKey) {
  return dottedKey.split(".").reduce((acc, part) => acc?.[part], expanded);
}

describe("Foundry v14 Localization Integrity & Compendium Schema Audit", () => {
  test("all lang/*.json files expand cleanly in Foundry expandObject with zero collisions or overwrites", () => {
    const langFiles = walkFiles("lang", [".json"]);
    expect(langFiles.length).toBeGreaterThanOrEqual(2);

    for (const file of langFiles) {
      const raw = JSON.parse(fs.readFileSync(file, "utf8"));
      const { errors } = simulateFoundryExpandObject(raw, file);
      expect(errors).toEqual([]);
    }
  });

  test("lang/ru.json and lang/en.json have 100% key parity and resolve every template/JS localization key", () => {
    const ruRaw = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));
    const enRaw = JSON.parse(fs.readFileSync("lang/en.json", "utf8"));

    expect(Object.keys(ruRaw).sort()).toEqual(Object.keys(enRaw).sort());

    const { expanded: ruExpanded } = simulateFoundryExpandObject(
      ruRaw,
      "lang/ru.json",
    );
    const { expanded: enExpanded } = simulateFoundryExpandObject(
      enRaw,
      "lang/en.json",
    );

    const templates = walkFiles("templates", [".html", ".hbs"]);
    const coreKeys = new Set(["SHEETS.FormNavLabel", "SETTINGS.Save"]);

    for (const tpl of templates) {
      const content = fs.readFileSync(tpl, "utf8");
      for (const match of content.matchAll(/localize\s+["']([^"']+)["']/g)) {
        const key = match[1];
        if (!coreKeys.has(key)) {
          expect(typeof getExpandedPath(ruExpanded, key)).toBe("string");
          expect(typeof getExpandedPath(enExpanded, key)).toBe("string");
        }
      }
    }

    // Verify essential sheet keys that were previously clobbered by nested "DG"
    expect(getExpandedPath(ruExpanded, "DG.Skills.accounting")).toBe(
      "Бухгалтерия",
    );
    expect(getExpandedPath(ruExpanded, "DG.Gear.Expense.Standard")).toBe(
      "Целевые",
    );
    expect(getExpandedPath(ruExpanded, "TYPES.Actor.agent")).toBeTruthy();
    expect(getExpandedPath(ruExpanded, "TYPES.Item.weapon")).toBeTruthy();
  });

  test("all packs/source/**/*.json documents use modern Foundry v14 schemas and valid weapon formulas", () => {
    const packFiles = walkFiles("packs/source", [".json"]);
    const validExpenses = new Set([
      "NA",
      "Incidental",
      "Standard",
      "Unusual",
      "Major",
      "Extreme",
    ]);

    for (const file of packFiles) {
      const doc = JSON.parse(fs.readFileSync(file, "utf8"));
      expect(doc.data).toBeUndefined();
      expect(doc.permission).toBeUndefined();

      if (
        doc.type === "weapon" ||
        doc.type === "armor" ||
        doc.type === "gear"
      ) {
        expect(doc.system).toBeDefined();
        if (doc.system.expense !== undefined) {
          expect(validExpenses.has(doc.system.expense)).toBe(true);
        }
      }

      if (doc.type === "weapon") {
        expect(Boolean(doc.system.skill)).toBe(true);
        if (doc.system.damage && doc.system.damage !== "0") {
          expect(isRollableWeaponDamage(doc.system.damage)).toBe(true);
        }
      }

      if (Array.isArray(doc.results) && doc._key?.startsWith("!tables!")) {
        for (const res of doc.results) {
          expect(res.type).toBe("text");
          expect(typeof res.name).toBe("string");
          expect(res.name.length).toBeGreaterThan(0);
        }
      }
    }
  });

  test("resolveWeaponSkillLabel handles statistics, custom, empty, and skill keys cleanly", () => {
    const prevGame = global.game;
    try {
      global.game = {
        i18n: {
          localize: (k) => k,
        },
      };
      expect(resolveWeaponSkillLabel("")).toBe("DG.ItemWindow.Custom");
      expect(resolveWeaponSkillLabel("custom")).toBe("DG.ItemWindow.Custom");
      expect(resolveWeaponSkillLabel("con")).toBe("DG.Attributes.con×5");
      expect(resolveWeaponSkillLabel("dex")).toBe("DG.Attributes.dex×5");
      expect(resolveWeaponSkillLabel("firearms")).toBe("DG.Skills.firearms");
    } finally {
      global.game = prevGame;
    }
  });

  test("buildBrokenCompendiumItemRepair restores system data for pre-v2.1.0-ru.4 imported weapons and armor", () => {
    const lookup = {
      byUuid: new Map([
        [
          "Compendium.deltagreen.hand-to-hand-weapons.Item.JQEMyFfCHx38gupS",
          { skill: "unarmed_combat", damage: "1D4-1", range: "0 м" },
        ],
      ]),
      byTypeAndName: new Map([
        [
          "armor:Кевларовый жилет",
          { protection: 3, description: "<p>Бронежилет.</p>" },
        ],
      ]),
    };

    const brokenUnarmed = {
      type: "weapon",
      name: "Безоружная атака",
      system: { skill: "", damage: "1D8" },
      _stats: {
        compendiumSource:
          "Compendium.deltagreen.hand-to-hand-weapons.Item.JQEMyFfCHx38gupS",
      },
    };
    expect(buildBrokenCompendiumItemRepair(brokenUnarmed, lookup)).toEqual({
      system: { skill: "unarmed_combat", damage: "1D4-1", range: "0 м" },
    });

    const healthyWeapon = {
      type: "weapon",
      name: "Тяжёлый пистолет",
      system: { skill: "firearms", damage: "1D12" },
    };
    expect(buildBrokenCompendiumItemRepair(healthyWeapon, lookup)).toBeNull();

    const brokenArmor = {
      type: "armor",
      name: "Кевларовый жилет",
      system: { protection: 3, description: "" },
    };
    expect(buildBrokenCompendiumItemRepair(brokenArmor, lookup)).toEqual({
      system: { protection: 3, description: "<p>Бронежилет.</p>" },
    });
  });
});
