import fs from "node:fs";
import path from "node:path";
import { describe, expect, jest, test } from "@jest/globals";
import Handlebars from "handlebars";

import {
  DG_CONDITION_CATALOG,
  applyConditionPresetItemToActor,
  buildDGStatusEffects,
  buildQuickConditionGroups,
  handleConditionCanvasDrop,
  isActorConditionActive,
  isConditionPresetItem,
  registerDGStatusEffects,
  toggleActorCondition,
} from "../../module/combat/conditions.js";

function createMockCharacterActor(type = "agent") {
  const statuses = new Set();
  const effects = [];
  const actor = {
    id: `${type}-1`,
    name: `Тест-${type}`,
    type,
    statuses,
    effects,
    items: [],
    _source: {
      system: {
        physical: {
          exhausted: false,
          exhaustedPenalty: -20,
          suppressExhaustion: false,
        },
      },
    },
    system: {
      physical: {
        exhausted: false,
        exhaustedPenalty: -20,
        suppressExhaustion: false,
      },
      rollTarget: { allSkills: 0, sanity: 0, statistics: 0 },
    },
    update: jest.fn(async (patch) => {
      if ("system.physical.exhausted" in patch) {
        const next = Boolean(patch["system.physical.exhausted"]);
        actor.system.physical.exhausted = next;
        actor._source.system.physical.exhausted = next;
      }
    }),
    toggleStatusEffect: jest.fn(async (statusId, { active } = {}) => {
      const next =
        typeof active === "boolean" ? active : !statuses.has(statusId);
      if (next) {
        statuses.add(statusId);
      } else {
        statuses.delete(statusId);
      }
      return next;
    }),
    createEmbeddedDocuments: jest.fn(async (_docName, payloads) => {
      const created = payloads.map((p, idx) => ({
        id: `eff-${effects.length + idx + 1}`,
        ...p,
        getFlag: (ns, key) => p.flags?.[ns]?.[key],
      }));
      effects.push(...created);
      return created;
    }),
    deleteEmbeddedDocuments: jest.fn(async (_docName, ids) => {
      for (const id of ids) {
        const idx = effects.findIndex((e) => e.id === id);
        if (idx >= 0) effects.splice(idx, 1);
      }
    }),
  };
  return actor;
}

describe("Section 5 (v2.1.0-ru.10): Compendium deltagreen.conditions & 1-Click Actor Condition Toggles", () => {
  test("5.1 DG_CONDITION_CATALOG & buildDGStatusEffects register all 18 conditions cleanly without duplicating core statuses", () => {
    expect(DG_CONDITION_CATALOG).toHaveLength(18);

    const statusEffects = buildDGStatusEffects();
    // 17 dg-* statuses (core "unconscious" is kept on Foundry core)
    expect(statusEffects).toHaveLength(17);
    expect(statusEffects.some((s) => s.id === "unconscious")).toBe(false);
    expect(statusEffects.some((s) => s.id === "dg-blinded")).toBe(true);
    expect(statusEffects.some((s) => s.id === "dg-bleeding")).toBe(true);
    expect(statusEffects.some((s) => s.id === "dg-grappled")).toBe(true);

    const blinded = statusEffects.find((s) => s.id === "dg-blinded");
    expect(blinded.system.changes).toEqual([
      {
        key: "system.rollTarget.allSkills",
        type: "add",
        value: "-40",
        phase: "final",
      },
      {
        key: "system.rollTarget.statistics",
        type: "add",
        value: "-40",
        phase: "final",
      },
    ]);

    const prevConfig = global.CONFIG;
    try {
      global.CONFIG = {
        statusEffects: [{ id: "dead" }, { id: "unconscious" }],
      };
      registerDGStatusEffects();
      const ids = global.CONFIG.statusEffects.map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain("unconscious");
      expect(ids).toContain("dg-pinned");
      expect(ids).toContain("dg-suffocating");
    } finally {
      global.CONFIG = prevConfig;
    }
  });

  test("5.2 1-click toggleActorCondition supports Agent, NPC & Unnatural, Temporary Insanity mutual exclusion, and Agent Exhaustion sync", async () => {
    const agent = createMockCharacterActor("agent");
    const npc = createMockCharacterActor("npc");
    const unnatural = createMockCharacterActor("unnatural");

    // Combat & hazard toggles across all 3 character types
    await toggleActorCondition(agent, "dg-pinned");
    await toggleActorCondition(npc, "dg-blinded");
    await toggleActorCondition(unnatural, "dg-burning");

    expect(isActorConditionActive(agent, "dg-pinned")).toBe(true);
    expect(isActorConditionActive(npc, "dg-blinded")).toBe(true);
    expect(isActorConditionActive(unnatural, "dg-burning")).toBe(true);

    // Toggle off
    await toggleActorCondition(agent, "dg-pinned");
    expect(isActorConditionActive(agent, "dg-pinned")).toBe(false);

    // Temporary Insanity mutual exclusion: Flee -> Struggle -> Submit
    await toggleActorCondition(agent, "dg-insanity-flee");
    expect(isActorConditionActive(agent, "dg-insanity-flee")).toBe(true);

    await toggleActorCondition(agent, "dg-insanity-struggle");
    expect(isActorConditionActive(agent, "dg-insanity-flee")).toBe(false);
    expect(isActorConditionActive(agent, "dg-insanity-struggle")).toBe(true);

    await toggleActorCondition(agent, "dg-insanity-submit");
    expect(isActorConditionActive(agent, "dg-insanity-struggle")).toBe(false);
    expect(isActorConditionActive(agent, "dg-insanity-submit")).toBe(true);

    // Bi-directional Exhaustion sync on Agent vs direct status on NPC
    await toggleActorCondition(agent, "dg-exhausted");
    expect(agent.system.physical.exhausted).toBe(true);
    expect(isActorConditionActive(agent, "dg-exhausted")).toBe(true);

    await toggleActorCondition(npc, "dg-exhausted");
    expect(npc.statuses.has("dg-exhausted")).toBe(true);
    expect(isActorConditionActive(npc, "dg-exhausted")).toBe(true);
  });

  test("5.3 Compendium deltagreen.conditions has all 18 condition presets + 3 folders and applies cleanly on Sheet & Canvas Token drop", async () => {
    for (const sysPath of ["system.json", "release/system.json"]) {
      const sys = JSON.parse(fs.readFileSync(sysPath, "utf8"));
      const pack = sys.packs.find((p) => p.name === "conditions");
      expect(pack).toBeDefined();
      expect(pack.path).toBe("packs/conditions");
      expect(pack.type).toBe("Item");
      expect(sys.packFolders[0].packs).toContain("conditions");
    }

    const condDir = "packs/source/conditions";
    const files = fs.readdirSync(condDir).filter((f) => f.endsWith(".json"));
    const docs = files.map((f) =>
      JSON.parse(fs.readFileSync(path.join(condDir, f), "utf8")),
    );

    const folders = docs.filter((d) => d._key?.startsWith("!folders!"));
    const items = docs.filter((d) => d._key?.startsWith("!items!"));
    expect(folders).toHaveLength(3);
    expect(items).toHaveLength(18);

    const catalogIds = new Set(DG_CONDITION_CATALOG.map((c) => c.id));
    for (const item of items) {
      expect(isConditionPresetItem(item)).toBe(true);
      const cid = item.flags.deltagreen.conditionId;
      expect(catalogIds.has(cid)).toBe(true);
      expect(item.effects).toHaveLength(1);
      expect(item.effects[0].statuses).toEqual([cid]);
    }

    // Drop on Actor sheet & Canvas Token
    const prevGame = global.game;
    const prevUi = global.ui;
    const prevFromUuid = global.fromUuid;
    try {
      const pinnedItem = items.find(
        (i) => i.flags.deltagreen.conditionId === "dg-pinned",
      );
      const bleedingItem = items.find(
        (i) => i.flags.deltagreen.conditionId === "dg-bleeding",
      );

      global.ui = { notifications: { info: jest.fn() } };
      global.game = {
        i18n: {
          localize: (k) => k,
          format: (k, d) => `${k}:${JSON.stringify(d)}`,
        },
      };
      global.fromUuid = jest.fn(async () => bleedingItem);

      const npc = createMockCharacterActor("npc");
      const appliedSheet = await applyConditionPresetItemToActor(
        npc,
        pinnedItem,
      );
      expect(appliedSheet).toBe(true);
      expect(isActorConditionActive(npc, "dg-pinned")).toBe(true);
      expect(npc.items).toHaveLength(0);

      const mockCanvas = {
        tokens: {
          placeables: [{ x: 200, y: 200, w: 100, h: 100, actor: npc }],
        },
      };
      const appliedCanvas = await handleConditionCanvasDrop(mockCanvas, {
        type: "Item",
        uuid: "Compendium.deltagreen.conditions.Item.CndItmBleedng007",
        x: 250,
        y: 250,
      });
      expect(appliedCanvas).toBe(true);
      expect(isActorConditionActive(npc, "dg-bleeding")).toBe(true);
    } finally {
      global.game = prevGame;
      global.ui = prevUi;
      global.fromUuid = prevFromUuid;
    }
  });

  test("5.4 Actor Effects Tab template renders all 18 quick-toggle chips with active state & compendium browse button", async () => {
    const ru = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));
    const prevGame = global.game;
    try {
      global.game = {
        i18n: {
          localize: (k) => ru[k] ?? k,
        },
      };

      const agent = createMockCharacterActor("agent");
      await toggleActorCondition(agent, "dg-aiming");
      await toggleActorCondition(agent, "dg-sedatives");

      const quickConditionGroups = buildQuickConditionGroups(agent);
      expect(quickConditionGroups).toHaveLength(3);

      const hbs = Handlebars.create();
      hbs.registerHelper("localize", (k) => ru[k] ?? k);
      const tpl = hbs.compile(
        fs.readFileSync("templates/actor/parts/effects-tab.html", "utf8"),
      );
      const html = tpl({
        tabs: { effects: { cssClass: "active" } },
        canManageEffects: true,
        quickConditionGroups,
        sheetEffects: { temporary: [], permanent: [] },
      });

      const chipMatches = [
        ...html.matchAll(/data-action="toggleQuickCondition"/g),
      ];
      expect(chipMatches).toHaveLength(18);
      expect(html).toContain('data-pack-type="conditions"');
      expect(html).toContain('data-condition-id="dg-aiming"');
      expect(html).toMatch(
        /class="dg-condition-chip is-active"[\s\S]*?data-condition-id="dg-aiming"/,
      );
      expect(html).toMatch(
        /class="dg-condition-chip is-active"[\s\S]*?data-condition-id="dg-sedatives"/,
      );
    } finally {
      global.game = prevGame;
    }
  });
});
