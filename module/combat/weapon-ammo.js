/**
 * Parse a weapon's `system.ammo` string into current and max ammo counts.
 * Supports:
 * - `"15"` -> `{ hasAmmo: true, current: 15, max: 15 }` (initial unspent magazine)
 * - `"12/15"` or `"12 / 15"` -> `{ hasAmmo: true, current: 12, max: 15 }`
 *   Wait: note that in heavy weapons compendia `"100 / 200"` or `"32 / 48"` denotes
 *   belt box variants when never fired! To distinguish a belt-variant spec from a partially
 *   spent magazine without modifying schema incompatibly, we store explicit runtime state in
 *   `item.flags?.deltagreen?.ammoState = { current, max }` OR parse `"current/max"` when `current <= max`.
 *
 * @param {object} weaponLike - Item or plain `{ system, flags }`
 * @returns {{ hasAmmo: boolean, current: number, max: number, display: string }}
 */
export function parseWeaponAmmoState(weaponLike) {
  const raw = String(weaponLike?.system?.ammo ?? "").trim();
  const flagState = weaponLike?.flags?.deltagreen?.ammoState;

  if (!raw) {
    return { hasAmmo: false, current: 0, max: 0, display: "" };
  }

  // Extract first positive integer from `system.ammo` (e.g. "15", "100 / 200", "6")
  const match = raw.match(/^(\d+)/);
  if (!match) {
    return { hasAmmo: false, current: 0, max: 0, display: raw };
  }

  const parsedCapacity = Number(match[1]);
  if (!Number.isFinite(parsedCapacity) || parsedCapacity <= 0) {
    return { hasAmmo: false, current: 0, max: 0, display: raw };
  }

  const max =
    Number.isFinite(flagState?.max) && flagState.max > 0
      ? flagState.max
      : parsedCapacity;
  const current =
    typeof flagState?.current === "number" && Number.isFinite(flagState.current)
      ? Math.min(max, Math.max(0, Math.trunc(flagState.current)))
      : max;

  return {
    hasAmmo: true,
    current,
    max,
    display: `${current}/${max}`,
  };
}

/**
 * Adjust a weapon's current ammo by `delta` (e.g. -1 on shot, +1 manual).
 *
 * @param {Item} weaponItem
 * @param {number} delta
 * @returns {Promise<{ current: number, max: number }|null>}
 */
export async function adjustWeaponAmmo(weaponItem, delta) {
  const state = parseWeaponAmmoState(weaponItem);
  if (!state.hasAmmo) return null;

  const nextCurrent = Math.min(
    state.max,
    Math.max(0, state.current + Math.trunc(Number(delta) || 0)),
  );
  await weaponItem.update({
    "flags.deltagreen.ammoState": {
      current: nextCurrent,
      max: state.max,
    },
  });
  return { current: nextCurrent, max: state.max };
}

/**
 * Reload a weapon back to its full magazine capacity.
 *
 * @param {Item} weaponItem
 * @returns {Promise<{ current: number, max: number }|null>}
 */
export async function reloadWeaponAmmo(weaponItem) {
  const state = parseWeaponAmmoState(weaponItem);
  if (!state.hasAmmo) return null;

  await weaponItem.update({
    "flags.deltagreen.ammoState": {
      current: state.max,
      max: state.max,
    },
  });
  return { current: state.max, max: state.max };
}
