import { describe, expect, jest, test } from "@jest/globals";
import {
  buildBlastRegionData,
  parseKillRadiusMeters,
  placeBlastMeasuredTemplate,
} from "../../module/combat/blast-template.js";
import {
  buildDGStatusEffects,
  registerDGStatusEffects,
} from "../../module/combat/conditions.js";
import {
  adjustWeaponAmmo,
  parseWeaponAmmoState,
  reloadWeaponAmmo,
} from "../../module/combat/weapon-ammo.js";

describe("Phase 2 Weapon Ammo, Foundry v14 Blast Regions, and Status Effects", () => {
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

  test("buildDGStatusEffects uses Foundry v14 ActiveEffect V2 system.changes with string type and final phase", () => {
    const effects = buildDGStatusEffects();
    const pinned = effects.find((e) => e.id === "dg-pinned");
    const sedatives = effects.find((e) => e.id === "dg-sedatives");

    expect(pinned.hud).toBe(true);
    expect(pinned.statuses).toEqual(["dg-pinned"]);
    expect(pinned.system.changes).toEqual([
      {
        key: "system.rollTarget.allSkills",
        type: "add",
        value: "-20",
        phase: "final",
      },
      {
        key: "system.rollTarget.statistics",
        type: "add",
        value: "-20",
        phase: "final",
      },
    ]);

    expect(sedatives.system.changes).toEqual([
      {
        key: "system.rollTarget.sanity",
        type: "add",
        value: "20",
        phase: "final",
      },
      {
        key: "system.rollTarget.allSkills",
        type: "add",
        value: "-20",
        phase: "final",
      },
      {
        key: "system.rollTarget.statistics",
        type: "add",
        value: "-20",
        phase: "final",
      },
    ]);

    // Verify registerDGStatusEffects supports both Array and Record CONFIG.statusEffects
    const prevConfig = global.CONFIG;
    try {
      global.CONFIG = { statusEffects: [{ id: "dead" }] };
      registerDGStatusEffects();
      expect(
        global.CONFIG.statusEffects.some((e) => e.id === "dg-pinned"),
      ).toBe(true);

      global.CONFIG = { statusEffects: { dead: { id: "dead" } } };
      registerDGStatusEffects();
      expect(global.CONFIG.statusEffects["dg-aiming"]).toBeDefined();
    } finally {
      global.CONFIG = prevConfig;
    }
  });

  test("buildBlastRegionData and placeBlastMeasuredTemplate create Foundry v14 Region documents", async () => {
    const regionData = buildBlastRegionData({
      radiusMeters: 10,
      weaponName: "M67",
      x: 400,
      y: 600,
      distancePixels: 50,
      levelId: "lvl1",
      userId: "usr1",
    });

    expect(regionData.shapes).toEqual([
      { type: "circle", x: 400, y: 600, radius: 500, gridBased: true },
    ]);
    expect(regionData.levels).toEqual(["lvl1"]);

    const createEmbeddedDocuments = jest.fn(async (_type, docs) => docs);
    const placeRegion = jest.fn(async (doc) => doc);

    const prevCanvas = global.canvas;
    const prevGame = global.game;
    const prevUi = global.ui;
    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        user: { id: "usr1", targets: new Set() },
        i18n: {
          localize: (k) => k,
          format: (k) => k,
        },
      };
      global.canvas = {
        ready: true,
        level: { id: "lvl1" },
        dimensions: { distancePixels: 100 },
        stage: { pivot: { x: 250, y: 350 } },
        regions: { placeRegion },
        scene: { createEmbeddedDocuments },
      };

      // Interactive placement when no target is selected
      await placeBlastMeasuredTemplate({ radiusMeters: 15, weaponName: "M67" });
      expect(placeRegion).toHaveBeenCalledTimes(1);
      expect(placeRegion.mock.calls[0][0].shapes[0].radius).toBe(1500);

      // Direct creation centered on target when a token is targeted
      global.game.user.targets = new Set([{ center: { x: 800, y: 900 } }]);
      await placeBlastMeasuredTemplate({ radiusMeters: 10, weaponName: "M67" });
      expect(createEmbeddedDocuments).toHaveBeenCalledWith(
        "Region",
        expect.arrayContaining([
          expect.objectContaining({
            shapes: [
              expect.objectContaining({
                type: "circle",
                x: 800,
                y: 900,
                radius: 1000,
              }),
            ],
          }),
        ]),
      );
    } finally {
      global.canvas = prevCanvas;
      global.game = prevGame;
      global.ui = prevUi;
    }
  });
});
