import { describe, expect, jest, test } from "@jest/globals";
import { parseKillRadiusMeters } from "../../module/combat/blast-template.js";
import { buildDGStatusEffects } from "../../module/combat/conditions.js";
import {
  adjustWeaponAmmo,
  parseWeaponAmmoState,
  reloadWeaponAmmo,
} from "../../module/combat/weapon-ammo.js";

describe("Phase 2 Weapon Ammo, Blast Radius Parsing, and Status Effects", () => {
  test("parseWeaponAmmoState parses initial and flagged magazine states", async () => {
    const melee = { system: { ammo: "" }, flags: {} };
    expect(parseWeaponAmmoState(melee).hasAmmo).toBe(false);

    const glock = {
      system: { ammo: "15" },
      flags: {},
      update: jest.fn(async function updateWeapon(patch) {
        this.flags = {
          deltagreen: { ammoState: patch["flags.deltagreen.ammoState"] },
        };
      }),
    };
    expect(parseWeaponAmmoState(glock)).toEqual({
      hasAmmo: true,
      current: 15,
      max: 15,
      display: "15/15",
    });

    await adjustWeaponAmmo(glock, -3);
    expect(parseWeaponAmmoState(glock)).toEqual({
      hasAmmo: true,
      current: 12,
      max: 15,
      display: "12/15",
    });

    await reloadWeaponAmmo(glock);
    expect(parseWeaponAmmoState(glock).current).toBe(15);
  });

  test("parseKillRadiusMeters extracts meter radii from Russian and English specs", () => {
    expect(parseKillRadiusMeters("10 м")).toBe(10);
    expect(parseKillRadiusMeters("10M")).toBe(10);
    expect(parseKillRadiusMeters("10 м (5 м в помещении)")).toBe(10);
    expect(parseKillRadiusMeters("1–3 м (очередь)")).toBe(3);
    expect(parseKillRadiusMeters("Н/Д")).toBeNull();
    expect(parseKillRadiusMeters("N/A")).toBeNull();
    expect(parseKillRadiusMeters("Скорость: 1d6 ходов")).toBeNull();
    expect(parseKillRadiusMeters("")).toBeNull();
  });

  test("buildDGStatusEffects provides mechanical ActiveEffect modifiers", () => {
    const effects = buildDGStatusEffects(2);
    const pinned = effects.find((e) => e.id === "dg-pinned");
    const sedatives = effects.find((e) => e.id === "dg-sedatives");
    expect(pinned.changes).toEqual([
      { key: "system.rollTarget.allSkills", mode: 2, value: -20 },
      { key: "system.rollTarget.statistics", mode: 2, value: -20 },
    ]);
    expect(sedatives.changes).toEqual([
      { key: "system.rollTarget.sanity", mode: 2, value: 20 },
      { key: "system.rollTarget.allSkills", mode: 2, value: -20 },
      { key: "system.rollTarget.statistics", mode: 2, value: -20 },
    ]);
  });
});
