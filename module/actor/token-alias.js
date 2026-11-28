/**
 * Normalize an array of operational aliases / cover names (trimmed, unique, non-empty).
 *
 * @param {string[]} aliases
 * @returns {string[]}
 */
export function normalizeAliasList(aliases) {
  if (!Array.isArray(aliases)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of aliases) {
    const trimmed = String(raw ?? "").trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Cycle through `["" (primary actor name), ...aliases]` and compute the next token display name.
 *
 * @param {object} params
 * @param {string} params.actorName
 * @param {string[]} params.aliases
 * @param {string} [params.activeAlias]
 * @returns {{ nextActiveAlias: string, tokenDisplayName: string }}
 */
export function getNextAgentAliasState({
  actorName,
  aliases = [],
  activeAlias = "",
}) {
  const cleanAliases = normalizeAliasList(aliases);
  if (cleanAliases.length === 0) {
    return {
      nextActiveAlias: "",
      tokenDisplayName: actorName,
    };
  }

  const cycle = ["", ...cleanAliases];
  const currentIdx = cycle.indexOf(String(activeAlias ?? "").trim());
  const nextIdx = currentIdx === -1 ? 1 : (currentIdx + 1) % cycle.length;
  const nextActiveAlias = cycle[nextIdx];

  return {
    nextActiveAlias,
    tokenDisplayName: nextActiveAlias || actorName,
  };
}

/**
 * Apply a specific operational alias (or `""` to restore primary name) to an Agent's
 * prototypeToken and all active scene tokens.
 *
 * @param {Actor} actor
 * @param {string} aliasToApply
 * @returns {Promise<string>} Applied token display name
 */
export async function applyAgentAliasToTokens(actor, aliasToApply = "") {
  const trimmedAlias = String(aliasToApply ?? "").trim();
  const displayName = trimmedAlias || actor.name;

  await actor.update({
    "system.biography.activeAlias": trimmedAlias,
    "prototypeToken.name": displayName,
  });

  const activeTokens = actor.getActiveTokens?.(false, true) ?? [];
  for (const tokenDoc of activeTokens) {
    if (tokenDoc?.name !== displayName) {
      // eslint-disable-next-line no-await-in-loop
      await tokenDoc.update({ name: displayName });
    }
  }

  return displayName;
}
