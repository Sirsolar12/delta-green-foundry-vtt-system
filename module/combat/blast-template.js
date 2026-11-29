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
 * @param {string|null} [params.sourceItemUuid]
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
  sourceItemUuid = null,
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

  const dgFlags = {
    blastTemplate: true,
    weaponName,
    killRadiusMeters: radiusMeters,
  };
  if (sourceItemUuid) dgFlags.sourceItemUuid = sourceItemUuid;
  if (userId) dgFlags.ownerUserId = userId;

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
      deltagreen: dgFlags,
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
 * Check whether an existing Scene Region belongs to the same weapon blast source.
 *
 * @param {object} region
 * @param {{ sourceItemUuid?: string|null, weaponName?: string, userId?: string|null }} match
 * @returns {boolean}
 */
function isMatchingBlastRegion(
  region,
  { sourceItemUuid = null, weaponName = "", userId = null } = {},
) {
  const dg = region?.flags?.deltagreen;
  if (!dg) return false;
  if (dg.hazardRegion) return false;
  const isBlast = dg.blastTemplate === true || Number(dg.killRadiusMeters) > 0;
  if (!isBlast) return false;

  if (sourceItemUuid && dg.sourceItemUuid) {
    return dg.sourceItemUuid === sourceItemUuid;
  }

  if (weaponName && dg.weaponName === weaponName) {
    if (userId && dg.ownerUserId) {
      return dg.ownerUserId === userId;
    }
    return true;
  }
  return false;
}

/**
 * Remove any previously placed blast Region(s) for the same weapon so at most 1 template
 * per weapon stays active on the scene at a time.
 *
 * @param {Scene} scene
 * @param {Document|object|null} keepRegion
 * @param {{ sourceItemUuid?: string|null, weaponName?: string, userId?: string|null }} match
 * @returns {Promise<string[]>} Deleted region IDs
 */
export async function deduplicateWeaponBlastRegions(
  scene,
  keepRegion,
  match = {},
) {
  if (!scene?.regions || typeof scene.deleteEmbeddedDocuments !== "function") {
    return [];
  }
  const keepId = keepRegion?.id ?? keepRegion?._id ?? null;
  const regionsList = Array.from(scene.regions.values?.() ?? scene.regions);
  const staleIds = regionsList
    .filter((region) => {
      const id = region?.id ?? region?._id;
      if (!id || (keepId && id === keepId)) return false;
      return isMatchingBlastRegion(region, match);
    })
    .map((region) => region.id ?? region._id);

  if (staleIds.length > 0) {
    await scene.deleteEmbeddedDocuments("Region", staleIds);
  }
  return staleIds;
}

/**
 * Find the currently active blast Region on a Scene for a given weapon.
 *
 * @param {Scene} scene
 * @param {{ sourceItemUuid?: string|null, weaponName?: string, userId?: string|null }} match
 * @returns {object|null}
 */
export function findActiveBlastRegionForWeapon(scene, match = {}) {
  if (!scene?.regions) return null;
  const regionsList = Array.from(scene.regions.values?.() ?? scene.regions);
  return (
    regionsList.find((region) => isMatchingBlastRegion(region, match)) ?? null
  );
}

/**
 * Resolve token center coordinates from a placeable Token or TokenDocument.
 *
 * @param {object} token
 * @param {number} [gridSize=100]
 * @returns {{ x: number, y: number }|null}
 */
function resolveTokenCenter(token, gridSize = 100) {
  if (
    token?.center &&
    Number.isFinite(token.center.x) &&
    Number.isFinite(token.center.y)
  ) {
    return token.center;
  }
  const doc = token?.document ?? token;
  if (Number.isFinite(doc?.x) && Number.isFinite(doc?.y)) {
    const w = (Number(doc.width) || 1) * gridSize;
    const h = (Number(doc.height) || 1) * gridSize;
    return { x: doc.x + w / 2, y: doc.y + h / 2 };
  }
  return null;
}

/**
 * Return all placeable tokens (or token documents) whose center lies inside a blast Region.
 *
 * @param {object} regionDoc
 * @param {Iterable<object>} [tokens]
 * @param {number} [gridSize=100]
 * @returns {object[]}
 */
export function getTokensInBlastRegion(regionDoc, tokens, gridSize = 100) {
  if (!regionDoc) return [];
  const tokenList = Array.from(
    tokens ??
      (typeof canvas !== "undefined" ? canvas?.tokens?.placeables : null) ??
      [],
  );
  if (!tokenList.length) return [];

  const circleShapes = (regionDoc.shapes ?? []).filter(
    (s) =>
      s?.type === "circle" &&
      Number.isFinite(s.x) &&
      Number.isFinite(s.y) &&
      Number.isFinite(s.radius),
  );

  return tokenList.filter((token) => {
    const doc = token?.document ?? token;
    if (doc?.hidden) return false;
    const center = resolveTokenCenter(token, gridSize);
    if (!center) return false;

    if (typeof regionDoc.testPoint === "function") {
      try {
        return Boolean(
          regionDoc.testPoint({
            x: center.x,
            y: center.y,
            elevation: doc?.elevation ?? 0,
          }),
        );
      } catch (_err) {
        // Fall through to analytical circle test
      }
    }

    return circleShapes.some(
      (shape) =>
        Math.hypot(center.x - shape.x, center.y - shape.y) <= shape.radius,
    );
  });
}

/**
 * Place a circular blast Region on the active Foundry v14 scene for a weapon's Kill Radius.
 * Centers automatically on the first targeted token when one is targeted; otherwise uses
 * interactive cursor placement (`canvas.regions.placeRegion`) when available, falling back
 * to programmatic `Region` document creation at the current canvas view center.
 *
 * Automatically deduplicates any previous blast Region from the same weapon (keeping 1 active
 * blast template per weapon) and optionally targets tokens inside the blast radius.
 *
 * @param {object} params
 * @param {number} params.radiusMeters
 * @param {string} [params.weaponName]
 * @param {string|null} [params.sourceItemUuid]
 * @param {boolean} [params.autoTargetTokens=true]
 * @returns {Promise<Document|null>}
 */
export async function placeBlastMeasuredTemplate({
  radiusMeters,
  weaponName = "",
  sourceItemUuid = null,
  autoTargetTokens = true,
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
  const userId = game?.user?.id ?? null;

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
    userId,
    sourceItemUuid,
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
    await deduplicateWeaponBlastRegions(canvas.scene, createdRegion, {
      sourceItemUuid,
      weaponName: resolvedName,
      userId,
    });

    const caughtTokens = getTokensInBlastRegion(
      createdRegion,
      canvas.tokens?.placeables,
      canvas.dimensions?.size ?? 100,
    );

    if (autoTargetTokens && caughtTokens.length > 0) {
      const targetIds = caughtTokens
        .map((t) => t.id ?? t.document?.id)
        .filter(Boolean);
      if (
        targetIds.length > 0 &&
        typeof game?.user?.updateTokenTargets === "function"
      ) {
        game.user.updateTokenTargets(targetIds);
      } else {
        caughtTokens.forEach((t, idx) => {
          if (typeof t.setTarget === "function") {
            t.setTarget(true, { releaseOthers: idx === 0 });
          }
        });
      }
    }

    const notifyKey =
      caughtTokens.length > 0
        ? "DG.Combat.BlastTemplatePlacedWithTargets"
        : "DG.Combat.BlastTemplatePlaced";
    ui?.notifications?.info(
      game.i18n.format(notifyKey, {
        name: resolvedName,
        radius,
        count: caughtTokens.length,
      }),
    );
  }
  return createdRegion;
}
