/**
 * Delta Green Selective Fire (Burst & Full-Auto) rules per *Agent's Handbook* pp. 56–57.
 * Tracks fire mode profiles, ammo expenditure (`1`, `3`, `5`, `10`, `20`, `30` rounds),
 * burst Lethality ratings (`10%`, `15%`, `20%`), and burst kill radii (`1 м` – `4 м`).
 */

export const SELECTIVE_FIRE_MODES = /** @type {const} */ ({
  single: {
    id: "single",
    ammoCost: 1,
    isBurst: false,
    lethality: 0,
    killRadius: "",
    labelKey: "DG.Combat.FireMode.single",
    shortKey: "DG.Combat.FireModeShort.single",
    fallbackLabel: "Одиночный (1)",
    fallbackShort: "1× ОД",
  },
  burst3: {
    id: "burst3",
    ammoCost: 3,
    isBurst: true,
    lethality: 10,
    killRadius: "1 м",
    labelKey: "DG.Combat.FireMode.burst3",
    shortKey: "DG.Combat.FireModeShort.burst3",
    fallbackLabel: "Короткая очередь (3 патр. · Смерт. 10% · 1 м)",
    fallbackShort: "3× ОЧ",
  },
  burst5: {
    id: "burst5",
    ammoCost: 5,
    isBurst: true,
    lethality: 10,
    killRadius: "1 м",
    labelKey: "DG.Combat.FireMode.burst5",
    shortKey: "DG.Combat.FireModeShort.burst5",
    fallbackLabel: "Очередь (5 патр. · Смерт. 10% · 1 м)",
    fallbackShort: "5× ОЧ",
  },
  burst10: {
    id: "burst10",
    ammoCost: 10,
    isBurst: true,
    lethality: 10,
    killRadius: "2 м",
    labelKey: "DG.Combat.FireMode.burst10",
    shortKey: "DG.Combat.FireModeShort.burst10",
    fallbackLabel: "Длинная очередь (10 патр. · Смерт. 10% · 2 м)",
    fallbackShort: "10× ДЛ",
  },
  auto20: {
    id: "auto20",
    ammoCost: 20,
    isBurst: true,
    lethality: 15,
    killRadius: "3 м",
    labelKey: "DG.Combat.FireMode.auto20",
    shortKey: "DG.Combat.FireModeShort.auto20",
    fallbackLabel: "Непрерывная очередь (20 патр. · Смерт. 15% · 3 м)",
    fallbackShort: "20× АВТ",
  },
  auto30: {
    id: "auto30",
    ammoCost: 30,
    isBurst: true,
    lethality: 20,
    killRadius: "4 м",
    labelKey: "DG.Combat.FireMode.auto30",
    shortKey: "DG.Combat.FireModeShort.auto30",
    fallbackLabel: "Шквальный огонь (30 патр. · Смерт. 20% · 4 м)",
    fallbackShort: "30× ШКВ",
  },
});

export const WEAPON_FIRE_MODE_PROFILES = /** @type {const} */ ({
  single: {
    id: "single",
    labelKey: "DG.Combat.FireProfile.single",
    modes: ["single"],
  },
  burst: {
    id: "burst",
    labelKey: "DG.Combat.FireProfile.burst",
    modes: ["single", "burst3"],
  },
  auto: {
    id: "auto",
    labelKey: "DG.Combat.FireProfile.auto",
    modes: ["single", "burst3", "burst10", "auto20"],
  },
  heavy_auto: {
    id: "heavy_auto",
    labelKey: "DG.Combat.FireProfile.heavy_auto",
    modes: ["burst5", "burst10", "auto20", "auto30"],
  },
  full_spectrum: {
    id: "full_spectrum",
    labelKey: "DG.Combat.FireProfile.full_spectrum",
    modes: ["single", "burst3", "burst5", "burst10", "auto20", "auto30"],
  },
});

/**
 * Localize a key safely even in headless test environments.
 *
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
function safeLocalize(key, fallback) {
  const loc = globalThis.game?.i18n?.localize?.(key);
  if (!loc || loc === key) return fallback;
  return loc;
}

/**
 * Resolve the complete selective-fire state for a weapon Item.
 *
 * @param {Item|object|null} item
 * @returns {{
 *   hasSelectiveFire: boolean,
 *   profileId: string,
 *   allowedModeIds: string[],
 *   activeModeId: string,
 *   mode: object,
 *   ammoCost: number,
 *   isBurst: boolean,
 *   effectiveLethality: number,
 *   effectiveKillRadius: string,
 *   shortBadge: string,
 *   fullLabel: string,
 * }}
 */
export function resolveWeaponFireModeState(item) {
  const rawProfile = String(item?.system?.fireModes || "single").trim();
  const profile =
    WEAPON_FIRE_MODE_PROFILES[rawProfile] ?? WEAPON_FIRE_MODE_PROFILES.single;
  const allowedModeIds = [...profile.modes];
  const rawActive = String(item?.system?.activeFireMode || "").trim();
  const activeModeId = allowedModeIds.includes(rawActive)
    ? rawActive
    : allowedModeIds[0];

  const mode =
    SELECTIVE_FIRE_MODES[activeModeId] ?? SELECTIVE_FIRE_MODES.single;
  const baseLethality = Number(item?.system?.lethality) || 0;
  const effectiveLethality = mode.isBurst
    ? Math.max(mode.lethality, baseLethality)
    : baseLethality;
  const rawKillRadius = String(item?.system?.killRadius ?? "").trim();
  const effectiveKillRadius = mode.isBurst
    ? mode.killRadius || rawKillRadius
    : rawKillRadius;

  return {
    hasSelectiveFire: allowedModeIds.length > 1,
    profileId: profile.id,
    allowedModeIds,
    activeModeId,
    mode,
    ammoCost: mode.ammoCost,
    isBurst: mode.isBurst,
    effectiveLethality,
    effectiveKillRadius,
    shortBadge: safeLocalize(mode.shortKey, mode.fallbackShort),
    fullLabel: safeLocalize(mode.labelKey, mode.fallbackLabel),
  };
}

/**
 * Determine the Damage/Lethality roll type and display label for a weapon given its active fire mode.
 *
 * @param {Item|object|null} item
 * @returns {{
 *   rollType: "damage"|"lethality"|"damage-or-lethality"|"",
 *   display: string,
 *   effectiveLethality: number,
 *   effectiveKillRadius: string,
 * }}
 */
export function resolveWeaponDamageOutcomeMode(item) {
  const fireState = resolveWeaponFireModeState(item);
  const rawDamage = String(item?.system?.damage ?? "").trim();
  const baseLethality = Number(item?.system?.lethality) || 0;

  if (fireState.hasSelectiveFire) {
    if (fireState.isBurst) {
      return {
        rollType: "lethality",
        display: `${fireState.effectiveLethality}%`,
        effectiveLethality: fireState.effectiveLethality,
        effectiveKillRadius: fireState.effectiveKillRadius,
      };
    }
    if (rawDamage) {
      return {
        rollType: "damage",
        display: rawDamage.toUpperCase(),
        effectiveLethality: 0,
        effectiveKillRadius: "",
      };
    }
  }

  if (rawDamage && baseLethality > 0) {
    return {
      rollType: "damage-or-lethality",
      display: `${rawDamage.toUpperCase()} / ${baseLethality}%`,
      effectiveLethality: baseLethality,
      effectiveKillRadius: fireState.effectiveKillRadius,
    };
  }
  if (baseLethality > 0) {
    return {
      rollType: "lethality",
      display: `${baseLethality}%`,
      effectiveLethality: baseLethality,
      effectiveKillRadius: fireState.effectiveKillRadius,
    };
  }
  if (rawDamage) {
    return {
      rollType: "damage",
      display: rawDamage.toUpperCase(),
      effectiveLethality: 0,
      effectiveKillRadius: fireState.effectiveKillRadius,
    };
  }
  return {
    rollType: "",
    display: "",
    effectiveLethality: 0,
    effectiveKillRadius: "",
  };
}

/**
 * Cycle a weapon Item to its next allowed firing mode (`direction = 1` or `-1`).
 *
 * @param {Item} item
 * @param {number} [direction=1]
 * @returns {Promise<string|null>} New `activeFireMode` ID, or `null` if not applicable.
 */
export async function cycleWeaponFireMode(item, direction = 1) {
  if (!item || typeof item.update !== "function") return null;
  const state = resolveWeaponFireModeState(item);
  if (!state.hasSelectiveFire) return null;

  const idx = state.allowedModeIds.indexOf(state.activeModeId);
  const step = direction < 0 ? -1 : 1;
  const nextIdx =
    (idx + step + state.allowedModeIds.length) % state.allowedModeIds.length;
  const nextModeId = state.allowedModeIds[nextIdx];

  await item.update({ "system.activeFireMode": nextModeId });
  return nextModeId;
}
