/**
 * Parse a weapon's `killRadius` field (Russian or English) into a blast radius in meters.
 * Examples:
 * - `"10 м"` -> `10`
 * - `"10M"` / `"15m"` -> `10` / `15`
 * - `"10 м (5 м в помещении)"` -> `10`
 * - `"1–3 м (очередь)"` / `"1-3m"` -> `3` (outer radius)
 * - `"Н/Д"`, `"N/A"`, `""`, `"1 цель"`, `"Скорость: 1d6 ходов"` -> `null`
 *
 * @param {string} killRadius
 * @returns {number|null}
 */
export function parseKillRadiusMeters(killRadius) {
  const raw = String(killRadius ?? "").trim();
  if (!raw) return null;
  if (/^(н\/д|n\/a|-|—)$/i.test(raw)) return null;

  // Match range like `1–3 м` or `1-3 m` first (use max radius)
  const rangeMatch = raw.match(
    /(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)\s*(?:м|m)\b/iu,
  );
  if (rangeMatch) {
    const upper = Number(rangeMatch[2].replace(",", "."));
    return Number.isFinite(upper) && upper > 0 ? upper : null;
  }

  // Match `<number> м` or `<number>m`
  const singleMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:м|m)(?:\b|$|\s|\))/iu);
  if (singleMatch) {
    const val = Number(singleMatch[1].replace(",", "."));
    return Number.isFinite(val) && val > 0 ? val : null;
  }

  return null;
}

/**
 * Build Foundry v14 circular blast Region document data for a weapon's Kill Radius.
 *
 * @param {object} params
 * @param {number} params.radiusMeters
 * @param {string} params.weaponName
 * @param {number} params.x
 * @param {number} params.y
 * @param {number} params.distancePixels
 * @param {string|null} [params.levelId]
 * @param {string|null} [params.userId]
 * @returns {object}
 */
export function buildBlastRegionData({
  radiusMeters,
  weaponName,
  x,
  y,
  distancePixels,
  levelId = null,
  userId = null,
}) {
  const radiusPx = radiusMeters * distancePixels;
  const visibility =
    typeof CONST !== "undefined" &&
    CONST.REGION_VISIBILITY?.ALWAYS !== undefined
      ? CONST.REGION_VISIBILITY.ALWAYS
      : 2;
  const ownerLevel =
    typeof CONST !== "undefined" &&
    CONST.DOCUMENT_OWNERSHIP_LEVELS?.OWNER !== undefined
      ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
      : 3;

  const regionData = {
    name: `${weaponName} (${radiusMeters}m)`,
    color: "#8b3a2b",
    shapes: [
      {
        type: "circle",
        x,
        y,
        radius: radiusPx,
        gridBased: true,
      },
    ],
    restriction: { enabled: false },
    highlightMode: "coverage",
    displayMeasurements: true,
    visibility,
    flags: {
      deltagreen: {
        weaponName,
        killRadiusMeters: radiusMeters,
      },
    },
  };

  if (levelId) {
    regionData.levels = [levelId];
  }
  if (userId) {
    regionData.ownership = { [userId]: ownerLevel };
  }

  return regionData;
}

/**
 * Place a circular blast Region on the active Foundry v14 scene for a weapon's Kill Radius.
 * Centers automatically on the first targeted token when one is targeted; otherwise uses
 * interactive cursor placement (`canvas.regions.placeRegion`) when available, falling back
 * to programmatic `Region` document creation at the current canvas view center.
 *
 * @param {object} params
 * @param {number} params.radiusMeters
 * @param {string} [params.weaponName]
 * @returns {Promise<Document|null>}
 */
export async function placeBlastMeasuredTemplate({
  radiusMeters,
  weaponName = "",
}) {
  const radius = Number(radiusMeters);
  if (!Number.isFinite(radius) || radius <= 0) return null;

  if (typeof canvas === "undefined" || !canvas?.ready || !canvas?.scene) {
    ui?.notifications?.warn(
      game.i18n.localize("DG.Combat.NoActiveSceneWarning"),
    );
    return null;
  }

  const resolvedName =
    weaponName || game?.i18n?.localize?.("DG.Gear.Weapons") || "Blast";
  const distancePixels =
    canvas.dimensions?.distancePixels ??
    (canvas.dimensions?.size ?? 100) / (canvas.dimensions?.distance ?? 1);

  let x = canvas.stage?.pivot?.x ?? 1000;
  let y = canvas.stage?.pivot?.y ?? 1000;

  const firstTarget = game?.user?.targets
    ? Array.from(game.user.targets)[0]
    : null;
  const hasTargetCenter = Boolean(firstTarget?.center);
  if (hasTargetCenter) {
    x = firstTarget.center.x;
    y = firstTarget.center.y;
  }

  const regionData = buildBlastRegionData({
    radiusMeters: radius,
    weaponName: resolvedName,
    x,
    y,
    distancePixels,
    levelId: canvas.level?.id ?? null,
    userId: game?.user?.id ?? null,
  });

  let createdRegion = null;
  if (!hasTargetCenter && typeof canvas.regions?.placeRegion === "function") {
    createdRegion = await canvas.regions.placeRegion(regionData, {
      create: true,
      attachToToken: false,
    });
  } else {
    const created = await canvas.scene.createEmbeddedDocuments("Region", [
      regionData,
    ]);
    createdRegion = created?.[0] ?? null;
  }

  if (createdRegion) {
    ui?.notifications?.info(
      game.i18n.format("DG.Combat.BlastTemplatePlaced", {
        name: resolvedName,
        radius,
      }),
    );
  }
  return createdRegion;
}
