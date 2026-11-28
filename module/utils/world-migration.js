import DG from "../config/index.js";

const MIGRATION_VERSION = 3;
const ACTOR_TYPES_WITH_SKILLS = ["agent", "npc", "unnatural"];
const OBSOLETE_WORLD_SETTINGS = [
  "characterSheetFont",
  "characterSheetBackgroundImageSetting",
];
const REPAIRABLE_ITEM_PACKS = [
  "deltagreen.firearms",
  "deltagreen.hand-to-hand-weapons",
  "deltagreen.armor",
];

/**
 * @returns {void}
 */
function removeObsoleteWorldSettings() {
  const worldConfig = game.settings.storage.get("world")?.document?.config;
  const dgConfig = worldConfig?.[DG.ID];
  if (!dgConfig) return;

  for (const key of OBSOLETE_WORLD_SETTINGS) {
    delete dgConfig[key];
  }
}

/**
 * Build a lookup map of canonical compendium item `system` payloads by name and compendium UUID
 * so worlds that imported legacy v9-formatted items before v2.1.0-ru.4 have their stats restored.
 *
 * @returns {Promise<{ byUuid: Map<string, object>, byTypeAndName: Map<string, object> }>}
 */
export async function loadCompendiumRepairLookup() {
  const byUuid = new Map();
  const byTypeAndName = new Map();

  for (const packId of REPAIRABLE_ITEM_PACKS) {
    const pack = game.packs?.get?.(packId);
    if (pack) {
      // eslint-disable-next-line no-await-in-loop
      const docs = await pack.getDocuments();
      for (const doc of docs) {
        const sys = doc.system?.toObject?.() ?? doc.system;
        if (sys) {
          if (doc.uuid) byUuid.set(doc.uuid, sys);
          byTypeAndName.set(`${doc.type}:${doc.name}`, sys);
        }
      }
    }
  }

  return { byUuid, byTypeAndName };
}

/**
 * Check if an existing world/embedded weapon or armor lost its compendium `system` data
 * when imported from a pre-v2.1.0-ru.4 pack and return the `system` update payload if needed.
 *
 * @param {Item} item
 * @param {{ byUuid: Map<string, object>, byTypeAndName: Map<string, object> }} lookup
 * @returns {object|null}
 */
export function buildBrokenCompendiumItemRepair(item, lookup) {
  if (!item || (item.type !== "weapon" && item.type !== "armor")) return null;

  const needsWeaponRepair = item.type === "weapon" && !item.system?.skill;
  const needsArmorRepair =
    item.type === "armor" && !String(item.system?.description ?? "").trim();

  if (!needsWeaponRepair && !needsArmorRepair) return null;

  const sourceUuid =
    item._stats?.compendiumSource ?? item.flags?.core?.sourceId ?? null;
  const templateSystem =
    (sourceUuid && lookup.byUuid.get(sourceUuid)) ||
    lookup.byTypeAndName.get(`${item.type}:${item.name}`) ||
    null;

  if (!templateSystem) return null;

  return {
    system:
      typeof foundry !== "undefined" && foundry.utils?.deepClone
        ? foundry.utils.deepClone(templateSystem)
        : JSON.parse(JSON.stringify(templateSystem)),
  };
}

/**
 * Repair world items and embedded actor items that were created from legacy pack entries.
 *
 * @returns {Promise<number>}
 */
async function repairLegacyImportedItems() {
  const lookup = await loadCompendiumRepairLookup();
  if (!lookup.byTypeAndName.size && !lookup.byUuid.size) return 0;

  let repairedCount = 0;

  for (const item of game.items ?? []) {
    const patch = buildBrokenCompendiumItemRepair(item, lookup);
    if (patch) {
      // eslint-disable-next-line no-await-in-loop
      await item.update(patch);
      repairedCount += 1;
    }
  }

  for (const actor of game.actors ?? []) {
    for (const item of actor.items ?? []) {
      const patch = buildBrokenCompendiumItemRepair(item, lookup);
      if (patch) {
        // eslint-disable-next-line no-await-in-loop
        await item.update(patch);
        repairedCount += 1;
      }
    }
  }

  return repairedCount;
}

/**
 * Run one-time world migrations for the Delta Green system.
 *
 * @returns {Promise<void>}
 */
export default async function runWorldMigration() {
  if (!game.user.isGM) return;

  const currentVersion =
    game.settings.get(DG.ID, "schemaMigrationVersion") ?? 0;
  if (currentVersion >= MIGRATION_VERSION) return;

  let migratedActors = 0;

  if (currentVersion < 2) {
    const { ForcedDeletion } = foundry.data.operators;
    const actors = game.actors.filter((actor) =>
      ACTOR_TYPES_WITH_SKILLS.includes(actor.type),
    );

    for (const actor of actors) {
      if (actor.system.skills?.ritual) {
        // eslint-disable-next-line no-await-in-loop
        await actor.update({
          system: {
            skills: {
              ritual: new ForcedDeletion(),
            },
            schemaVersion: MIGRATION_VERSION,
          },
        });
        migratedActors += 1;
      }
    }

    removeObsoleteWorldSettings();
  }

  const repairedItems = await repairLegacyImportedItems();

  await game.settings.set(DG.ID, "schemaMigrationVersion", MIGRATION_VERSION);

  console.log(
    `Delta Green | World migration v${MIGRATION_VERSION} complete. Migrated ${migratedActors} actor(s), repaired ${repairedItems} item(s).`,
  );
}
