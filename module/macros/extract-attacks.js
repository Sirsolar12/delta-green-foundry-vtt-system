const DAMAGE_TOKENS = new Set(["damage", "урон"]);
const LETHALITY_TOKENS = new Set(["lethality", "летальность"]);
const SINGLE_TOKEN_AP = new Set(["бронебойность", "бб"]);
const TWO_TOKEN_AP = new Set(["armor piercing", "бронепробиваемость"]);

function capitalize(string) {
  if (!string) return "";
  const [firstChar, ...rest] = string;
  return [firstChar.toUpperCase(), ...rest].join("");
}

function normalizeDiceFormula(formula) {
  if (!formula) return formula;
  return formula.replace(/(\d+)к(\d+)/gi, "$1d$2");
}

function extractLethalitiesImpl(tokens, accumulator, attackTemplate) {
  const [first, ...rest] = tokens;
  const lethalityPercent = parseInt(first);
  if (Number.isNaN(lethalityPercent)) {
    return [accumulator, tokens];
  }

  return extractLethalitiesImpl(
    rest,
    [...accumulator, { ...attackTemplate, lethality: lethalityPercent }],
    attackTemplate,
  );
}

export function extractLethalities(tokens, attackTemplate) {
  return extractLethalitiesImpl(tokens, [], attackTemplate);
}

function extractAttacksImpl(tokens, accumulatedAttacks, incompleteAttack) {
  if (tokens.length === 0) {
    return [[...accumulatedAttacks, incompleteAttack], tokens];
  }
  const partialAttack = incompleteAttack;
  const [attackName, maybeAttackDetail, ...rest] = tokens;

  if (LETHALITY_TOKENS.has(attackName)) {
    const [lethalityAttacks, remainingTokens] = extractLethalities(
      [maybeAttackDetail, ...rest],
      partialAttack,
    );
    if (lethalityAttacks.length === 1) {
      return extractAttacksImpl(remainingTokens, accumulatedAttacks, {
        ...incompleteAttack,
        ...lethalityAttacks[0],
      });
    }
    return extractAttacksImpl(
      remainingTokens,
      [...accumulatedAttacks, ...lethalityAttacks],
      incompleteAttack,
    );
  }

  if (DAMAGE_TOKENS.has(attackName)) {
    partialAttack.damage = normalizeDiceFormula(maybeAttackDetail);
    return extractAttacksImpl(rest, accumulatedAttacks, partialAttack);
  }

  const maybeArmorPiercing = [attackName, maybeAttackDetail].join(" ");
  if (TWO_TOKEN_AP.has(maybeArmorPiercing)) {
    return extractAttacksImpl(
      [maybeArmorPiercing, ...rest],
      accumulatedAttacks,
      partialAttack,
    );
  }

  const skillModifier = parseInt(maybeAttackDetail);
  if (TWO_TOKEN_AP.has(attackName) || SINGLE_TOKEN_AP.has(attackName)) {
    partialAttack.armorPiercing = skillModifier;
    return extractAttacksImpl(rest, accumulatedAttacks, partialAttack);
  }

  if (Number.isNaN(skillModifier) && typeof partialAttack.name !== "string") {
    partialAttack.name = [...partialAttack.name, attackName];
    return extractAttacksImpl(
      [maybeAttackDetail, ...rest],
      accumulatedAttacks,
      partialAttack,
    );
  }

  if (typeof partialAttack.name !== "string") {
    partialAttack.name = [...partialAttack.name, attackName]
      .map(capitalize)
      .join(" ");
    partialAttack.skillModifier = skillModifier;
    return extractAttacksImpl(rest, accumulatedAttacks, partialAttack);
  }

  return [accumulatedAttacks, tokens];
}

export function ExtractAttacks(tokens) {
  const simplifiedTokens = tokens
    .filter((token) => {
      const cleaned = token.replaceAll(/\(|\)/g, "");
      return cleaned !== "or" && cleaned !== "или";
    })
    .filter((token) => token !== ",");
  return extractAttacksImpl(simplifiedTokens, [], { name: [] });
}
