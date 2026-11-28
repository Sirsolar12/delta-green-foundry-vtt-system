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
 * Place a circular MeasuredTemplate on the active Foundry scene for a weapon's Kill Radius.
 * Centers on the first targeted token if present, otherwise on the center of the current canvas view.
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

  let x = canvas.stage?.pivot?.x ?? 1000;
  let y = canvas.stage?.pivot?.y ?? 1000;

  const firstTarget = game?.user?.targets
    ? Array.from(game.user.targets)[0]
    : null;
  if (firstTarget?.center) {
    x = firstTarget.center.x;
    y = firstTarget.center.y;
  }

  const templateData = {
    t: "circle",
    user: game.user.id,
    x,
    y,
    direction: 0,
    distance: radius,
    borderColor: "#556b2f",
    fillColor: "#8b3a2b",
    flags: {
      deltagreen: {
        weaponName,
        killRadiusMeters: radius,
      },
    },
  };

  const created = await canvas.scene.createEmbeddedDocuments(
    "MeasuredTemplate",
    [templateData],
  );
  if (created?.[0]) {
    ui?.notifications?.info(
      game.i18n.format("DG.Combat.BlastTemplatePlaced", {
        name: weaponName || game.i18n.localize("DG.Gear.Weapons"),
        radius,
      }),
    );
  }
  return created?.[0] ?? null;
}
