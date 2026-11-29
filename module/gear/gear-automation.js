import DG from "../config/index.js";

/**
 * Parse a gear item's `system.uses` state (`{ value, max }`).
 *
 * @param {Item|object|null} item
 * @returns {{ hasUses: boolean, current: number, max: number, display: string }}
 */
export function parseGearUsesState(item) {
  const max = Math.max(0, Math.trunc(Number(item?.system?.uses?.max) || 0));
  if (max <= 0) {
    return { hasUses: false, current: 0, max: 0, display: "" };
  }
  const rawVal = Number(item?.system?.uses?.value);
  const current = Number.isFinite(rawVal)
    ? Math.max(0, Math.min(max, Math.trunc(rawVal)))
    : max;
  return {
    hasUses: true,
    current,
    max,
    display: `${current}/${max}`,
  };
}

/**
 * Adjust a gear item's remaining uses/charges by `delta`, clamped to `[0, max]`.
 *
 * @param {Item|object} item
 * @param {number} delta
 * @returns {Promise<{ current: number, max: number }|null>}
 */
export async function adjustGearUses(item, delta) {
  const state = parseGearUsesState(item);
  if (!state.hasUses || typeof item?.update !== "function") return null;
  const next = Math.max(0, Math.min(state.max, state.current + Number(delta)));
  await item.update({ "system.uses.value": next });
  return { current: next, max: state.max };
}

/**
 * Refill a gear item's uses/charges back to `system.uses.max`.
 *
 * @param {Item|object} item
 * @returns {Promise<{ current: number, max: number }|null>}
 */
export async function refillGearUses(item) {
  const state = parseGearUsesState(item);
  if (!state.hasUses || typeof item?.update !== "function") return null;
  await item.update({ "system.uses.value": state.max });
  return { current: state.max, max: state.max };
}

/**
 * Parse comma-separated skill/statistic keys from `item.system.skillBonus.skill`.
 *
 * @param {string} rawSkill
 * @returns {string[]}
 */
export function parseGearSkillKeys(rawSkill) {
  return String(rawSkill ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Format a localized summary of a gear item's `skillBonus` (e.g. `"+20% Первая помощь"`).
 *
 * @param {Item|object|null} item
 * @returns {string}
 */
export function formatGearSkillBonusBadge(item) {
  const bonus = Number(item?.system?.skillBonus?.bonus) || 0;
  const keys = parseGearSkillKeys(item?.system?.skillBonus?.skill);
  if (!bonus || !keys.length) return "";

  const sign = bonus > 0 ? "+" : "−";
  const labels = keys.map((k) => {
    if (DG.statistics?.includes?.(k)) {
      return `${
        game?.i18n?.localize?.(`DG.Attributes.${k}`) ?? k.toUpperCase()
      }×5`;
    }
    const typeGroupMap = {
      art: "DG.TypeSkills.Art",
      craft: "DG.TypeSkills.Craft",
      foreign_language: "DG.TypeSkills.ForeignLanguage",
      military_science: "DG.TypeSkills.MilitaryScience",
      pilot: "DG.TypeSkills.Pilot",
      science: "DG.TypeSkills.Science",
    };
    if (typeGroupMap[k]) {
      return game?.i18n?.localize?.(typeGroupMap[k]) ?? k;
    }
    return game?.i18n?.localize?.(`DG.Skills.${k}`) ?? k;
  });

  return `${sign}${Math.abs(bonus)}% ${labels.join(" / ")}`;
}

/**
 * Normalize a typed skill's group name into a canonical snake_case key (`craft`, `science`, etc.).
 *
 * @param {string} group
 * @returns {string}
 */
function normalizeTypedSkillGroup(group) {
  const raw = String(group ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
  const aliases = {
    ремесло: "craft",
    наука: "science",
    искусство: "art",
    пилотирование: "pilot",
    военная_наука: "military_science",
    иностранный_язык: "foreign_language",
  };
  return aliases[raw] ?? raw;
}

/**
 * Determine whether an equipped gear item grants a skill/stat bonus for a specific roll.
 *
 * @param {Item|object} item
 * @param {object} params
 * @param {string} params.rollType - `"skill"` or `"stat"`
 * @param {string} params.key - Skill key (`"first_aid"`, `"ts1"`, `"str"`, etc.)
 * @param {string} [params.typedSkillGroup=""] - Optional typed-skill group (`"Craft"`, `"Science"`, etc.)
 * @returns {boolean}
 */
export function doesGearMatchRollKey(
  item,
  { rollType, key, typedSkillGroup = "" } = {},
) {
  if (!item || item.type !== "gear") return false;
  if (item.system?.equipped === false) return false;

  const bonus = Number(item.system?.skillBonus?.bonus) || 0;
  if (!bonus) return false;

  const usesState = parseGearUsesState(item);
  if (usesState.hasUses && usesState.current <= 0) return false;

  if (rollType !== "skill" && rollType !== "stat") return false;

  const allowedKeys = parseGearSkillKeys(item.system?.skillBonus?.skill);
  if (!allowedKeys.length) return false;

  const normalizedKey = String(key ?? "")
    .trim()
    .toLowerCase();
  if (allowedKeys.includes(normalizedKey)) return true;

  if (rollType === "skill" && typedSkillGroup) {
    const normGroup = normalizeTypedSkillGroup(typedSkillGroup);
    if (allowedKeys.includes(normGroup)) return true;
  }

  return false;
}

/**
 * Find the best equipped, non-depleted gear item on `actor` granting a bonus to `{ rollType, key }`.
 * Prevents stacking multiple identical kits on a single check.
 *
 * @param {Actor|object|null} actor
 * @param {{ rollType: string, key: string }} rollSpec
 * @returns {{
 *   item: Item|object,
 *   itemId: string,
 *   itemName: string,
 *   bonus: number,
 *   consumeUse: boolean,
 *   usesState: { hasUses: boolean, current: number, max: number, display: string }
 * }|null}
 */
export function resolveMatchingEquippedGearBonus(
  actor,
  { rollType, key } = {},
) {
  if (!actor?.items) return null;
  const rawItems = Array.isArray(actor.items)
    ? actor.items
    : Array.from(actor.items.contents ?? actor.items.values?.() ?? []);

  const typedGroup =
    rollType === "skill" ? actor.system?.typedSkills?.[key]?.group ?? "" : "";

  const matches = rawItems.filter((item) =>
    doesGearMatchRollKey(item, { rollType, key, typedSkillGroup: typedGroup }),
  );
  if (!matches.length) return null;

  matches.sort((a, b) => {
    const diff =
      (Number(b.system?.skillBonus?.bonus) || 0) -
      (Number(a.system?.skillBonus?.bonus) || 0);
    if (diff !== 0) return diff;
    // Prefer non-consumable gear first when bonus values are equal
    return (
      Number(Boolean(a.system?.skillBonus?.consumeUse)) -
      Number(Boolean(b.system?.skillBonus?.consumeUse))
    );
  });

  const best = matches[0];
  const usesState = parseGearUsesState(best);
  return {
    item: best,
    itemId: best.id ?? best._id ?? "",
    itemName: best.name,
    bonus: Number(best.system?.skillBonus?.bonus) || 0,
    consumeUse: Boolean(
      best.system?.skillBonus?.consumeUse && usesState.hasUses,
    ),
    usesState,
  };
}

/**
 * Spend 1 use/charge from a matched gear item after a roll completes (never on dialog cancel).
 *
 * @param {object|null} gearMatch - Result of `resolveMatchingEquippedGearBonus`
 * @returns {Promise<{ current: number, max: number }|null>}
 */
export async function consumeGearUseAfterRoll(gearMatch) {
  if (!gearMatch?.consumeUse || !gearMatch?.item) return null;
  const updated = await adjustGearUses(gearMatch.item, -1);
  if (updated) {
    ui?.notifications?.info(
      game.i18n.format("DG.Gear.UseConsumedNotification", {
        name: gearMatch.itemName,
        uses: `${updated.current}/${updated.max}`,
      }),
    );
  }
  return updated;
}

/**
 * Find equipped medical gear on `actor` applicable to a Medical Care procedure (`first_aid`,
 * `resuscitation`, or `hospital` with `medicine`/`surgery`).
 *
 * @param {Actor|object|null} actor
 * @param {"first_aid"|"resuscitation"|"hospital"|"convalescence"|"permanent_injury"} [mode="first_aid"]
 * @param {"first_aid"|"medicine"|"surgery"} [skillKey="first_aid"]
 * @returns {ReturnType<typeof resolveMatchingEquippedGearBonus>}
 */
export function findAvailableMedicalGear(
  actor,
  mode = "first_aid",
  skillKey = "first_aid",
) {
  if (mode === "convalescence" || mode === "permanent_injury") return null;
  const lookupKey =
    mode === "hospital"
      ? skillKey === "surgery"
        ? "surgery"
        : "medicine"
      : "first_aid";
  return resolveMatchingEquippedGearBonus(actor, {
    rollType: "skill",
    key: lookupKey,
  });
}

/**
 * Return an equipped respiratory PPE gear item (Gas Mask, Rebreather, BSL-4 Hazmat Suit)
 * on `actor` if present and non-depleted.
 *
 * @param {Actor|object|null} actor
 * @returns {Item|object|null}
 */
export function findActiveRespiratoryProtectionGear(actor) {
  if (!actor?.items) return null;
  const rawItems = Array.isArray(actor.items)
    ? actor.items
    : Array.from(actor.items.contents ?? actor.items.values?.() ?? []);

  return (
    rawItems.find((item) => {
      if (!item || item.type !== "gear") return false;
      if (item.system?.equipped === false) return false;
      if (!item.system?.respiratoryProtection) return false;
      const uses = parseGearUsesState(item);
      if (uses.hasUses && uses.current <= 0) return false;
      return true;
    }) ?? null
  );
}
