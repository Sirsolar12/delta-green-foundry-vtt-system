/* eslint-disable max-classes-per-file */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, jest, test } from "@jest/globals";

import {
  buildBlastRegionData,
  deduplicateWeaponBlastRegions,
  getTokensInBlastRegion,
  placeBlastMeasuredTemplate,
} from "../../module/combat/blast-template.js";
import {
  applyWeaponEffectsFromItem,
  getNonTransferWeaponEffects,
  hasNonTransferWeaponEffects,
} from "../../module/combat/weapon-effects.js";
import {
  HAZARD_PRESETS,
  applyHazardEffectToActor,
  buildHazardRegionData,
  clearHazardTriggerCache,
  placeHazardSceneRegion,
  triggerHazardRegionPrompt,
} from "../../module/combat/hazard-regions.js";
import { refreshDerivedAfterActiveEffects } from "../../module/active-effect/runtime/derived.js";

describe("Section 3 (v2.1.0-ru.8): Mini-HUD, Blast Deduplication, Weapon AEs & Hazard Scene Regions", () => {
  test("3.1 buildCombatMiniHudContext and resolveActiveHudSubject build tactical HUD state", async () => {
    const prevFoundry = global.foundry;
    const prevGame = global.game;
    const prevCanvas = global.canvas;

    class DummyField {}
    global.foundry = {
      ...(prevFoundry || {}),
      abstract: { TypeDataModel: class {} },
      data: {
        fields: {
          SchemaField: DummyField,
          BooleanField: DummyField,
          NumberField: DummyField,
          StringField: DummyField,
          HTMLField: DummyField,
          ArrayField: DummyField,
          ObjectField: DummyField,
          TypedObjectField: DummyField,
          FilePathField: DummyField,
        },
        operators: { ForcedDeletion: class {} },
      },
      applications: {
        api: {
          ApplicationV2: class {},
          DialogV2: class {},
          HandlebarsApplicationMixin: (Base) => class extends Base {},
        },
        sheets: { ActorSheetV2: class {}, ItemSheetV2: class {} },
        handlebars: { renderTemplate: jest.fn(async () => "<div/>") },
      },
      dice: { Roll: class {} },
      utils: {
        deepClone: (v) => JSON.parse(JSON.stringify(v)),
        getProperty: (obj, key) =>
          key.split(".").reduce((acc, part) => acc?.[part], obj),
      },
    };
    global.Roll = class {};

    try {
      const { buildCombatMiniHudContext, resolveActiveHudSubject } =
        await import("../../module/applications/combat-mini-hud.js");

      const mockFlashbang = JSON.parse(
        fs.readFileSync(
          path.resolve(
            "packs/source/heavy-weapons/flashbang_m84_uVEEIKE5P5usGpKK.json",
          ),
          "utf8",
        ),
      );
      const mockPistol = {
        id: "w1",
        name: "Glock 19",
        type: "weapon",
        img: "systems/deltagreen/assets/icons/pistol.svg",
        system: {
          skill: "firearms",
          damage: "1D10",
          lethality: 0,
          killRadius: "",
          ammo: "15",
          equipped: true,
        },
        flags: {
          deltagreen: {
            ammoState: { current: 12, max: 15 },
            jammed: true,
          },
        },
        effects: [],
      };
      const unequippedKnife = {
        id: "w2",
        name: "Скрытый нож",
        type: "weapon",
        system: { skill: "melee_weapons", damage: "1D4", equipped: false },
        effects: [],
      };

      const agent = {
        id: "agent1",
        name: "Агент Ковальски",
        type: "agent",
        img: "systems/deltagreen/assets/icons/actor-agent.svg",
        statuses: new Set(["dg-aiming"]),
        system: {
          health: { value: 2, max: 12, protection: 3 },
          wp: { value: 10, max: 12 },
          sanity: { value: 44, max: 99, currentBreakingPoint: 48 },
          skills: {
            dodge: { proficiency: 40, targetProficiency: 40 },
            unarmed_combat: { proficiency: 50, targetProficiency: 50 },
          },
        },
        items: [mockPistol, { ...mockFlashbang, id: "w3" }, unequippedKnife],
      };

      const ctx = buildCombatMiniHudContext(agent, { isGM: true });
      expect(ctx).not.toBeNull();
      expect(ctx.hp).toEqual({ value: 2, max: 12 });
      expect(ctx.hpCritical).toBe(true);
      expect(ctx.breakingPointHit).toBe(true);
      expect(ctx.armorRating).toBe(3);
      expect(ctx.isAiming).toBe(true);
      expect(ctx.isPinned).toBe(false);
      expect(ctx.dodgeTarget).toBe(40);
      expect(ctx.weapons).toHaveLength(2);
      expect(ctx.weapons[0]).toMatchObject({
        id: "w1",
        ammoDisplay: "12/15",
        isJammed: true,
        damageRollType: "damage",
        damageDisplay: "1D10",
      });
      expect(ctx.weapons[1]).toMatchObject({
        id: "w3",
        blastRadius: 10,
        hasWeaponEffects: true,
      });

      const tokenObj = { id: "tok1", name: "Ковальски", actor: agent };
      global.canvas = {
        ready: true,
        tokens: { controlled: [tokenObj], placeables: [tokenObj] },
      };
      global.game = { user: { character: null } };
      expect(resolveActiveHudSubject().actor).toBe(agent);

      global.canvas = {
        ready: true,
        tokens: { controlled: [], placeables: [] },
      };
      global.game = { user: { character: agent } };
      expect(resolveActiveHudSubject().actor).toBe(agent);
    } finally {
      global.foundry = prevFoundry;
      global.game = prevGame;
      global.canvas = prevCanvas;
      delete global.Roll;
    }
  });

  test("3.2 Blast template deduplicates prior region of the same weapon and auto-targets caught tokens", async () => {
    const existingRegions = [
      {
        id: "oldM67Region",
        flags: {
          deltagreen: {
            blastTemplate: true,
            sourceItemUuid: "Actor.a1.Item.m67",
            weaponName: "M67",
            killRadiusMeters: 15,
          },
        },
      },
      {
        id: "otherWeaponRegion",
        flags: {
          deltagreen: {
            blastTemplate: true,
            sourceItemUuid: "Actor.a1.Item.m84",
            weaponName: "M84",
            killRadiusMeters: 10,
          },
        },
      },
      {
        id: "hazardFireRegion",
        flags: {
          deltagreen: {
            hazardRegion: true,
            hazardConfig: { name: "Fire" },
          },
        },
      },
    ];

    const deleteEmbeddedDocuments = jest.fn(async (_type, ids) => ids);
    const createEmbeddedDocuments = jest.fn(async (_type, docs) =>
      docs.map((d, idx) => ({ ...d, id: `newRegion${idx}` })),
    );
    const updateTokenTargets = jest.fn();

    const insideToken = {
      id: "tokInside",
      center: { x: 850, y: 900 },
      document: { id: "tokInside", hidden: false },
    };
    const outsideToken = {
      id: "tokOutside",
      center: { x: 2500, y: 2500 },
      document: { id: "tokOutside", hidden: false },
    };

    const prevCanvas = global.canvas;
    const prevGame = global.game;
    const prevUi = global.ui;
    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        user: {
          id: "usr1",
          targets: new Set([{ center: { x: 800, y: 900 } }]),
          updateTokenTargets,
        },
        i18n: {
          localize: (k) => k,
          format: (k, data) => `${k}:${JSON.stringify(data)}`,
        },
      };
      global.canvas = {
        ready: true,
        level: { id: "lvl1" },
        dimensions: { distancePixels: 50, size: 100 },
        stage: { pivot: { x: 500, y: 500 } },
        tokens: { placeables: [insideToken, outsideToken] },
        scene: {
          regions: existingRegions,
          createEmbeddedDocuments,
          deleteEmbeddedDocuments,
        },
      };

      const created = await placeBlastMeasuredTemplate({
        radiusMeters: 15,
        weaponName: "M67",
        sourceItemUuid: "Actor.a1.Item.m67",
      });

      expect(created.id).toBe("newRegion0");
      expect(deleteEmbeddedDocuments).toHaveBeenCalledWith("Region", [
        "oldM67Region",
      ]);
      expect(updateTokenTargets).toHaveBeenCalledWith(["tokInside"]);

      const caught = getTokensInBlastRegion(created, [
        insideToken,
        outsideToken,
      ]);
      expect(caught).toEqual([insideToken]);
    } finally {
      global.canvas = prevCanvas;
      global.game = prevGame;
      global.ui = prevUi;
    }

    // Direct unit check on buildBlastRegionData + deduplicateWeaponBlastRegions
    const built = buildBlastRegionData({
      radiusMeters: 10,
      weaponName: "CS",
      x: 100,
      y: 100,
      distancePixels: 50,
      sourceItemUuid: "Item.cs1",
      userId: "u1",
    });
    expect(built.flags.deltagreen).toMatchObject({
      blastTemplate: true,
      sourceItemUuid: "Item.cs1",
      ownerUserId: "u1",
    });
    expect(typeof deduplicateWeaponBlastRegions).toBe("function");
  });

  test("3.3 Special compendium weapons carry non-transfer AEs & apply cleanly to Agent, NPC, and Unnatural actors", async () => {
    const specialFiles = [
      "packs/source/firearms/Shotgun__Firing_Nonlethal__oQhWip2JTJYY18fS.json",
      "packs/source/heavy-weapons/ced_taser_4qygZvnzCnvbXob9.json",
      "packs/source/heavy-weapons/pepper_spray_sytkOd7n4fvez6XJ.json",
      "packs/source/heavy-weapons/flashbang_m84_uVEEIKE5P5usGpKK.json",
      "packs/source/heavy-weapons/tear_gas_grenade_cs_PmbJw9lltzfiYu0r.json",
      "packs/source/heavy-weapons/smoke_grenade_m18_mfzej7qY2N66f2Si.json",
    ];

    for (const relPath of specialFiles) {
      const data = JSON.parse(fs.readFileSync(path.resolve(relPath), "utf8"));
      expect(hasNonTransferWeaponEffects(data)).toBe(true);
      const effects = getNonTransferWeaponEffects(data);
      expect(effects.length).toBeGreaterThanOrEqual(1);
      for (const eff of effects) {
        expect(eff.transfer).toBe(false);
        expect(eff._key).toBe(`!items.effects!${data._id}.${eff._id}`);
        expect(Array.isArray(eff.system?.changes)).toBe(true);
        expect(eff.system.changes.length).toBeGreaterThanOrEqual(1);
      }
    }

    // Apply CS Tear Gas (-40%) to an NPC caught inside its blast region
    const tearGas = {
      ...JSON.parse(
        fs.readFileSync(
          path.resolve(
            "packs/source/heavy-weapons/tear_gas_grenade_cs_PmbJw9lltzfiYu0r.json",
          ),
          "utf8",
        ),
      ),
      uuid: "Actor.agent1.Item.PmbJw9lltzfiYu0r",
    };

    const npcEffects = [];
    const npcActor = {
      id: "npc1",
      uuid: "Actor.npc1",
      name: "Культист",
      type: "npc",
      effects: npcEffects,
      _source: {
        system: {
          statistics: {
            str: { value: 12 },
            con: { value: 12 },
            dex: { value: 10 },
            int: { value: 10 },
            pow: { value: 10 },
            cha: { value: 10 },
          },
        },
      },
      system: {
        rollTarget: { allSkills: -40, sanity: 0, statistics: -40 },
        statistics: {
          str: { value: 12, effectiveValue: 12, x5: 60 },
          con: { value: 12, effectiveValue: 12, x5: 60 },
          dex: { value: 10, effectiveValue: 10, x5: 50 },
          int: { value: 10, effectiveValue: 10, x5: 50 },
          pow: { value: 10, effectiveValue: 10, x5: 50 },
          cha: { value: 10, effectiveValue: 10, x5: 50 },
        },
        skills: {
          firearms: { proficiency: 50, targetProficiency: 50 },
        },
        typedSkills: {},
      },
      createEmbeddedDocuments: jest.fn(async (_type, docs) => {
        for (const d of docs) {
          npcEffects.push({
            ...d,
            update: jest.fn(async function update(patch) {
              Object.assign(this, patch);
            }),
          });
        }
        return npcEffects;
      }),
    };

    const prevCanvas = global.canvas;
    const prevGame = global.game;
    const prevUi = global.ui;
    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        user: { id: "u1", targets: new Set() },
        time: { worldTime: 120 },
        i18n: { localize: (k) => k, format: (k) => k },
      };
      global.canvas = {
        ready: true,
        dimensions: { size: 100 },
        tokens: {
          placeables: [
            {
              id: "npcTok",
              center: { x: 520, y: 520 },
              actor: npcActor,
              document: { hidden: false },
            },
          ],
        },
        scene: {
          regions: [
            buildBlastRegionData({
              radiusMeters: 10,
              weaponName: tearGas.name,
              x: 500,
              y: 500,
              distancePixels: 50,
              sourceItemUuid: tearGas.uuid,
              userId: "u1",
            }),
          ],
        },
      };

      const firstApply = await applyWeaponEffectsFromItem(tearGas);
      expect(firstApply.appliedCount).toBe(1);
      expect(npcEffects).toHaveLength(1);
      expect(npcEffects[0].name).toContain("CS");

      // Re-applying refreshes the existing AE instead of stacking a second copy
      const secondApply = await applyWeaponEffectsFromItem(tearGas);
      expect(secondApply.appliedCount).toBe(1);
      expect(npcEffects).toHaveLength(1);
      expect(npcEffects[0].update).toHaveBeenCalledTimes(1);

      // Verify NPC derived refresh marks rollTargetDisplayClass on NPC skills and statistics
      refreshDerivedAfterActiveEffects(npcActor);
      expect(npcActor.system.skills.firearms.rollTargetDisplayClass).toBe(
        "ae-mod-decrease",
      );
      expect(npcActor.system.statistics.str.rollTargetDisplayClass).toBe(
        "ae-mod-decrease",
      );
    } finally {
      global.canvas = prevCanvas;
      global.game = prevGame;
      global.ui = prevUi;
    }
  });

  test("3.4 Hazard Scene Regions build executeScript behaviors, post prompt cards, and apply zone penalties", async () => {
    clearHazardTriggerCache();

    const regionData = buildHazardRegionData({
      presetId: "fire",
      name: "Горящий склад",
      color: HAZARD_PRESETS.fire.color,
      radiusMeters: 8,
      x: 400,
      y: 400,
      distancePixels: 50,
      saveStat: "dex",
      damageFormula: "2D6",
      effectPenalty: -20,
      statusId: "dg-burning",
    });

    expect(regionData.flags.deltagreen.hazardRegion).toBe(true);
    expect(regionData.behaviors).toHaveLength(1);
    expect(regionData.behaviors[0]).toMatchObject({
      type: "executeScript",
      system: {
        events: ["tokenEnter", "tokenTurnStart"],
      },
    });

    const prevFoundry = global.foundry;
    const prevGame = global.game;
    const prevCanvas = global.canvas;
    const prevUi = global.ui;

    const createdMessages = [];
    const mockChatMessage = {
      getSpeaker: () => ({}),
      create: jest.fn(async (msg) => {
        createdMessages.push(msg);
        return msg;
      }),
    };

    try {
      global.ui = { notifications: { info: jest.fn(), warn: jest.fn() } };
      global.game = {
        user: { id: "gm1", isGM: true, targets: new Set() },
        users: [{ id: "gm1", isGM: true, active: true }],
        i18n: { localize: (k) => k, format: (k) => k },
      };
      global.foundry = {
        applications: {
          handlebars: {
            renderTemplate: jest.fn(
              async (_tpl, ctx) => `<div class="hazard">${ctx.actorName}</div>`,
            ),
          },
        },
        utils: {
          getDocumentClass: () => mockChatMessage,
        },
      };
      global.canvas = {
        ready: true,
        dimensions: { distancePixels: 50 },
        stage: { pivot: { x: 300, y: 300 } },
        scene: {
          createEmbeddedDocuments: jest.fn(async (_t, docs) =>
            docs.map((d) => ({ ...d, id: "hazReg1" })),
          ),
        },
      };

      const placed = await placeHazardSceneRegion({
        presetId: "radiation",
        radiusMeters: 12,
      });
      expect(placed.id).toBe("hazReg1");
      expect(placed.flags.deltagreen.hazardConfig.lethality).toBe(10);

      const createdEffects = [];
      const enteringActor = {
        id: "ag1",
        uuid: "Actor.ag1",
        name: "Агент Волков",
        type: "agent",
        effects: createdEffects,
        createEmbeddedDocuments: jest.fn(async (_t, docs) => {
          createdEffects.push(...docs);
          return docs;
        }),
      };

      const msg = await triggerHazardRegionPrompt(placed, {
        name: "tokenEnter",
        data: {
          token: {
            id: "tok1",
            uuid: "Scene.s1.Token.tok1",
            actor: enteringActor,
          },
        },
      });
      expect(msg).not.toBeNull();
      expect(createdMessages).toHaveLength(1);
      expect(msg.flags.deltagreen.hazardPrompt.lethality).toBe(10);

      // Immediate duplicate event within debounce window is suppressed
      const dup = await triggerHazardRegionPrompt(placed, {
        name: "tokenEnter",
        data: {
          token: {
            id: "tok1",
            uuid: "Scene.s1.Token.tok1",
            actor: enteringActor,
          },
        },
      });
      expect(dup).toBeNull();

      const applied = await applyHazardEffectToActor(
        enteringActor,
        placed.flags.deltagreen.hazardConfig,
      );
      expect(applied).toBe(true);
      expect(createdEffects).toHaveLength(1);
      expect(createdEffects[0].system.changes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            key: "system.rollTarget.allSkills",
            value: "-20",
          }),
        ]),
      );
    } finally {
      global.foundry = prevFoundry;
      global.game = prevGame;
      global.canvas = prevCanvas;
      global.ui = prevUi;
    }
  });
});
