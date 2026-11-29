import DGUtils from "../utils/utility-functions.js";

const MELEE_SKILLS = new Set(["melee_weapons", "unarmed_combat"]);

/**
 * Parse a weapon's `system.range` string into its base range in meters.
 * Returns `null` for melee (`0 м`), placed charges (`Установка`), or non-numeric strings.
 *
 * @param {string|number|null|undefined} rawRange
 * @returns {number|null}
 */
export function parseBaseRangeMeters(rawRange) {
  if (rawRange == null) return null;
  const text = String(rawRange).trim().toLowerCase();
  if (!text) return null;

  const match = text.match(
    /^(\d+(?:[.,]\d+)?)\s*(км|km|м|m|yd|yds|yards?)?(?![a-zа-яё])/i,
  );
  if (!match) return null;

  const numeric = Number(match[1].replace(",", "."));
  if (!Number.isFinite(numeric) || numeric <= 0) return null;

  const unit = (match[2] ?? "м").toLowerCase();
  if (unit === "км" || unit === "km") {
    return Math.round(numeric * 1000);
  }
  if (unit.startsWith("yd") || unit.startsWith("yard")) {
    return Math.max(1, Math.round(numeric * 0.9144));
  }
  return Math.round(numeric);
}

/**
 * Evaluate the canonical Delta Green range modifier (*Agent's Handbook* p. 54).
 *
 * @param {object} params
 * @param {number|null} params.distanceMeters
 * @param {number|null} params.baseRangeMeters
 * @returns {{
 *   chipId: "point_blank"|"long_range"|"extreme_range"|null,
 *   mod: number,
 *   tier: "point_blank"|"base"|"long"|"extreme"|"beyond_extreme",
 *   distanceMeters: number,
 *   baseRangeMeters: number,
 *   outOfMaxRange: boolean,
 *   summaryLabel: string
 * }|null}
 */
export function evaluateRangedDistanceModifier({
  distanceMeters,
  baseRangeMeters,
}) {
  if (
    distanceMeters == null ||
    !Number.isFinite(distanceMeters) ||
    distanceMeters < 0 ||
    baseRangeMeters == null ||
    !Number.isFinite(baseRangeMeters) ||
    baseRangeMeters <= 0
  ) {
    return null;
  }

  const dist = Math.round(distanceMeters * 10) / 10;
  const maxRange = baseRangeMeters * 5;

  if (dist <= 3) {
    return {
      chipId: "point_blank",
      mod: 20,
      tier: "point_blank",
      distanceMeters: dist,
      baseRangeMeters,
      outOfMaxRange: false,
      summaryLabel: `${DGUtils.localizeWithFallback(
        "DG.Tactical.PointBlank",
        "Point-Blank",
      )} (${dist} м)`,
    };
  }

  if (dist <= baseRangeMeters) {
    return {
      chipId: null,
      mod: 0,
      tier: "base",
      distanceMeters: dist,
      baseRangeMeters,
      outOfMaxRange: false,
      summaryLabel: `${dist} м / ${baseRangeMeters} м`,
    };
  }

  if (dist <= baseRangeMeters * 2) {
    return {
      chipId: "long_range",
      mod: -20,
      tier: "long",
      distanceMeters: dist,
      baseRangeMeters,
      outOfMaxRange: false,
      summaryLabel: `${DGUtils.localizeWithFallback(
        "DG.Tactical.LongRange",
        "Long Range",
      )} (${dist} м / ${baseRangeMeters} м)`,
    };
  }

  if (dist <= maxRange) {
    return {
      chipId: "extreme_range",
      mod: -40,
      tier: "extreme",
      distanceMeters: dist,
      baseRangeMeters,
      outOfMaxRange: false,
      summaryLabel: `${DGUtils.localizeWithFallback(
        "DG.Tactical.ExtremeRange",
        "Extreme Range",
      )} (${dist} м / ${baseRangeMeters} м)`,
    };
  }

  return {
    chipId: "extreme_range",
    mod: -40,
    tier: "beyond_extreme",
    distanceMeters: dist,
    baseRangeMeters,
    outOfMaxRange: true,
    summaryLabel: `${DGUtils.localizeWithFallback(
      "DG.Combat.OutOfMaxRangeShort",
      "Beyond 5× Range",
    )} (${dist} м > ${maxRange} м)`,
  };
}

/**
 * Compute center coordinates `{ x, y }` of a Token or TokenDocument.
 *
 * @param {any} tokenLike
 * @param {number} gridSize
 * @returns {{ x: number, y: number }|null}
 */
function getTokenCenter(tokenLike, gridSize = 100) {
  if (!tokenLike) return null;
  if (tokenLike.center && Number.isFinite(tokenLike.center.x)) {
    return { x: tokenLike.center.x, y: tokenLike.center.y };
  }
  const doc = tokenLike.document ?? tokenLike;
  if (!Number.isFinite(doc?.x) || !Number.isFinite(doc?.y)) return null;
  const w = (Number(doc.width) || 1) * gridSize;
  const h = (Number(doc.height) || 1) * gridSize;
  return { x: doc.x + w / 2, y: doc.y + h / 2 };
}

/**
 * Convert scene grid units to meters.
 *
 * @param {number} distanceInSceneUnits
 * @param {string} [units]
 * @returns {number}
 */
function convertSceneDistanceToMeters(distanceInSceneUnits, units = "m") {
  const cleanUnits = String(units ?? "m")
    .trim()
    .toLowerCase();
  if (
    cleanUnits === "ft" ||
    cleanUnits === "feet" ||
    cleanUnits === "фут" ||
    cleanUnits === "футов"
  ) {
    return distanceInSceneUnits * 0.3048;
  }
  if (cleanUnits.startsWith("yd") || cleanUnits.startsWith("yard")) {
    return distanceInSceneUnits * 0.9144;
  }
  if (cleanUnits === "km" || cleanUnits === "км") {
    return distanceInSceneUnits * 1000;
  }
  return distanceInSceneUnits;
}

/**
 * Measure scene distance in meters between the attacker token and the first targeted token.
 *
 * @param {any} attackerToken
 * @param {any} targetSnapshot
 * @returns {number|null}
 */
export function measureTokenDistanceMeters(attackerToken, targetSnapshot) {
  if (!attackerToken || !targetSnapshot) return null;
  if (typeof canvas === "undefined" || !canvas?.scene) return null;

  const gridSize = Number(canvas.grid?.size ?? canvas.scene?.grid?.size) || 100;
  const gridDistance =
    Number(canvas.grid?.distance ?? canvas.scene?.grid?.distance) || 1;
  const gridUnits = canvas.grid?.units ?? canvas.scene?.grid?.units ?? "m";

  let targetToken = null;
  if (typeof game !== "undefined" && game.user?.targets?.size) {
    targetToken =
      Array.from(game.user.targets).find(
        (t) =>
          (targetSnapshot.tokenUuid &&
            (t.document?.uuid === targetSnapshot.tokenUuid ||
              t.uuid === targetSnapshot.tokenUuid)) ||
          (targetSnapshot.actorUuid &&
            t.actor?.uuid === targetSnapshot.actorUuid),
      ) ?? Array.from(game.user.targets)[0];
  }
  if (!targetToken && targetSnapshot.tokenUuid && canvas.scene?.tokens) {
    const tokenId = String(targetSnapshot.tokenUuid).split(".").pop();
    targetToken = canvas.scene.tokens.get?.(tokenId) ?? null;
  }

  const p1 = getTokenCenter(attackerToken, gridSize);
  const p2 = getTokenCenter(targetToken, gridSize);
  if (!p1 || !p2) return null;

  if (typeof canvas.grid?.measurePath === "function") {
    const measured = canvas.grid.measurePath([p1, p2]);
    const sceneDist = Number(measured?.distance ?? measured?.cost);
    if (Number.isFinite(sceneDist)) {
      return convertSceneDistanceToMeters(sceneDist, gridUnits);
    }
  }

  const pixelDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const sceneDist = (pixelDist / gridSize) * gridDistance;
  return convertSceneDistanceToMeters(sceneDist, gridUnits);
}

/**
 * Inspect a weapon roll's attacker token, weapon item, and target snapshot to resolve
 * any automatic range band modifier.
 *
 * @param {object} params
 * @param {Item|null} [params.item]
 * @param {string} [params.key]
 * @param {any} [params.token]
 * @param {Array<any>} [params.targets]
 * @returns {ReturnType<typeof evaluateRangedDistanceModifier>}
 */
export function resolveAutomaticWeaponRange({
  item = null,
  key = "",
  token = null,
  targets = [],
} = {}) {
  if (!item || item.type !== "weapon") return null;
  const skillKey = String(key || item.system?.skill || "")
    .trim()
    .toLowerCase();
  if (MELEE_SKILLS.has(skillKey)) return null;

  const baseRangeMeters = parseBaseRangeMeters(item.system?.range);
  if (!baseRangeMeters) return null;

  const primaryTarget = targets?.[0] ?? null;
  if (!primaryTarget) return null;

  const distanceMeters = measureTokenDistanceMeters(token, primaryTarget);
  return evaluateRangedDistanceModifier({ distanceMeters, baseRangeMeters });
}

/**
 * Check whether an actor currently has a given status ID active (`actor.statuses` or `appliedEffects`/`effects`).
 *
 * @param {Actor|any} actor
 * @param {string} statusId
 * @returns {boolean}
 */
export function actorHasStatus(actor, statusId) {
  if (!actor || !statusId) return false;
  if (actor.statuses?.has?.(statusId)) return true;
  return Array.from(actor.appliedEffects ?? actor.effects ?? []).some(
    (eff) =>
      !eff.disabled &&
      !eff.isSuppressed &&
      (eff.id === statusId ||
        eff.statuses?.has?.(statusId) ||
        (Array.isArray(eff.statuses) && eff.statuses.includes(statusId))),
  );
}

/**
 * Automatically remove the `dg-aiming` (+20%) condition after an attack roll is executed
 * (*Agent's Handbook* p. 52: Aiming applies to the next attack roll).
 *
 * @param {Actor|any} actor
 * @returns {Promise<boolean>} `true` if an active `dg-aiming` status/effect was consumed.
 */
export async function consumeAimingAfterAttack(actor) {
  if (!actor) return false;

  const hasStatus = Boolean(actor.statuses?.has?.("dg-aiming"));
  const matchingEffects = Array.from(
    actor.appliedEffects ?? actor.effects ?? [],
  ).filter(
    (eff) =>
      !eff.disabled &&
      !eff.isSuppressed &&
      (eff.id === "dg-aiming" || eff.statuses?.has?.("dg-aiming")),
  );

  if (!hasStatus && matchingEffects.length === 0) return false;

  if (typeof actor.toggleStatusEffect === "function") {
    await actor.toggleStatusEffect("dg-aiming", { active: false });
    return true;
  }

  if (
    matchingEffects.length > 0 &&
    typeof actor.deleteEmbeddedDocuments === "function"
  ) {
    const ids = matchingEffects.map((e) => e.id || e._id).filter(Boolean);
    if (ids.length > 0) {
      await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
      return true;
    }
  }

  return false;
}

/**
 * Check whether a weapon is currently jammed from a critical fumble.
 *
 * @param {Item|any} weaponItem
 * @returns {boolean}
 */
export function isWeaponJammed(weaponItem) {
  return Boolean(weaponItem?.flags?.deltagreen?.jammed);
}

/**
 * Set or clear the jammed state on a weapon item.
 *
 * @param {Item|any} weaponItem
 * @param {boolean} jammed
 * @returns {Promise<void>}
 */
export async function setWeaponJammed(weaponItem, jammed) {
  if (!weaponItem || typeof weaponItem.update !== "function") return;
  await weaponItem.update({
    "flags.deltagreen.jammed": Boolean(jammed),
  });
}
