import { evaluatePhysicalDamageAlerts } from "../medical/medical-automation.js";
import { syncActorHealthStatuses } from "../medical/health-status-sync.js";
import { applyTraitDamageModification, hasActorTrait } from "./actor-traits.js";

/**
 * @typedef {object} DGTargetSnapshot
 * @property {string|null} tokenUuid
 * @property {string|null} actorUuid
 * @property {string} name
 * @property {string} img
 * @property {number} armor
 * @property {string} actorType
 */

/**
 * Effective armor after subtracting weapon Armor Piercing (Agent's Handbook p. 60).
 *
 * @param {number} targetArmor
 * @param {number} armorPiercing
 * @returns {number}
 */
export function computeEffectiveArmor(targetArmor = 0, armorPiercing = 0) {
  const armor = Math.max(0, Number(targetArmor) || 0);
  const ap = Math.max(0, Number(armorPiercing) || 0);
  return Math.max(0, armor - ap);
}

/**
 * Net HP damage for a regular weapon hit after Armor and Armor Piercing
 * (or bypassing armor completely on a Called Shot, Agent's Handbook p. 59).
 *
 * @param {object} params
 * @param {number} params.rawDamage
 * @param {number} [params.targetArmor]
 * @param {number} [params.armorPiercing]
 * @param {boolean} [params.ignoreArmor]
 * @returns {{ rawDamage: number, effectiveArmor: number, netDamage: number }}
 */
export function computeNetRegularDamage({
  rawDamage,
  targetArmor = 0,
  armorPiercing = 0,
  ignoreArmor = false,
}) {
  const cleanRaw = Math.max(0, Math.trunc(Number(rawDamage) || 0));
  const effectiveArmor = ignoreArmor
    ? 0
    : computeEffectiveArmor(targetArmor, armorPiercing);
  const netDamage = Math.max(0, cleanRaw - effectiveArmor);
  return { rawDamage: cleanRaw, effectiveArmor, netDamage };
}

/**
 * Split a d100 roll total (1..100) into two d10 values per Agent's Handbook p. 57.
 * A `0` digit counts as `10` (e.g. 80 -> 8 + 10 = 18; 100 -> 10 + 10 = 20; 5 -> 10 + 5 = 15).
 *
 * @param {number} rollTotal
 * @returns {{ die1: number, die2: number, rawSum: number }}
 */
export function splitLethalityD100(rollTotal) {
  const total = Math.clamp
    ? Math.clamp(Math.trunc(Number(rollTotal) || 1), 1, 100)
    : Math.min(100, Math.max(1, Math.trunc(Number(rollTotal) || 1)));
  const str = String(total);
  let die1 = 10;
  let die2 = 10;
  if (str.length === 1) {
    die1 = 10;
    die2 = total;
  } else if (str.length === 2) {
    const [d1, d2] = str.split("").map((ch) => Number(ch) || 10);
    die1 = d1;
    die2 = d2;
  }
  return { die1, die2, rawSum: die1 + die2 };
}

/**
 * Evaluate a Lethality roll against a target per Agent's Handbook pp. 57–60 & 95:
 * - Critical attack doubles BOTH the Lethality rating and failed-Lethality HP damage.
 * - Against a Vehicle ("Huge" target, p. 60/95), Lethality deals fixed HP damage equal to the
 *   (doubled if critical) Lethality rating, reduced by effective armor.
 * - Against human-sized targets, a roll <= effectiveLethality reduces HP directly to 0
 *   (unless behind Cover, for which `coverFallbackNetDamage` is also computed).
 *
 * @param {object} params
 * @param {number} params.rollTotal
 * @param {number} params.baseLethality
 * @param {number} [params.modifier]
 * @param {boolean} [params.isCritical]
 * @param {string} [params.targetType]
 * @param {number} [params.targetArmor]
 * @param {number} [params.armorPiercing]
 */
export function computeLethalityOutcome({
  rollTotal,
  baseLethality,
  modifier = 0,
  isCritical = false,
  targetType = "agent",
  isHugeTarget = false,
  targetArmor = 0,
  armorPiercing = 0,
  ignoreArmor = false,
}) {
  const { die1, die2, rawSum } = splitLethalityD100(rollTotal);
  const cleanBase = Math.max(0, Math.trunc(Number(baseLethality) || 0));
  const doubledBase = isCritical ? Math.min(100, cleanBase * 2) : cleanBase;
  const effectiveTarget = Math.max(
    0,
    doubledBase + (Math.trunc(Number(modifier)) || 0),
  );
  const nonLethalTotal = isCritical ? rawSum * 2 : rawSum;
  const effectiveArmor = ignoreArmor
    ? 0
    : computeEffectiveArmor(targetArmor, armorPiercing);

  if (targetType === "vehicle" || isHugeTarget) {
    const netDamage = Math.max(0, doubledBase - effectiveArmor);
    return {
      die1,
      die2,
      rawSum,
      nonLethalTotal,
      effectiveTarget,
      effectiveArmor,
      isLethalSuccess: false,
      isHugeTarget: true,
      netDamage,
      coverFallbackNetDamage: netDamage,
    };
  }

  const isLethalSuccess =
    Number(rollTotal) !== 100 && Number(rollTotal) <= effectiveTarget;
  const coverFallbackNetDamage = Math.max(0, nonLethalTotal - effectiveArmor);
  return {
    die1,
    die2,
    rawSum,
    nonLethalTotal,
    effectiveTarget,
    effectiveArmor,
    isLethalSuccess,
    isHugeTarget: false,
    netDamage: isLethalSuccess ? null : coverFallbackNetDamage,
    coverFallbackNetDamage,
  };
}

/**
 * Snapshot a Foundry Token / TokenDocument into a serializable target descriptor.
 *
 * @param {Token|TokenDocument|any} tokenLike
 * @returns {DGTargetSnapshot|null}
 */
export function snapshotTokenTarget(tokenLike) {
  if (!tokenLike) return null;
  const doc = tokenLike.document ?? tokenLike;
  const actor = tokenLike.actor ?? doc?.actor ?? null;
  if (!doc && !actor) return null;

  return {
    tokenUuid: doc?.uuid ?? null,
    actorUuid: actor?.uuid ?? null,
    name: doc?.name ?? tokenLike.name ?? actor?.name ?? "—",
    img:
      doc?.texture?.src ??
      actor?.img ??
      "systems/deltagreen/assets/icons/person-black-bg.svg",
    armor: Number(actor?.system?.health?.protection ?? 0) || 0,
    actorType: actor?.type ?? "npc",
  };
}

/**
 * Capture the active user's currently targeted tokens (`game.user.targets`).
 *
 * @returns {DGTargetSnapshot[]}
 */
export function captureCurrentTargets() {
  if (typeof game === "undefined" || !game.user?.targets) return [];
  return Array.from(game.user.targets)
    .map((t) => snapshotTokenTarget(t))
    .filter(Boolean);
}

/**
 * Capture currently selected or targeted tokens for GM/owner override application.
 * Prefers `game.user.targets` if non-empty, otherwise `canvas.tokens.controlled`.
 *
 * @returns {DGTargetSnapshot[]}
 */
export function captureSelectedOrTargetedTokens() {
  const targeted = captureCurrentTargets();
  if (targeted.length > 0) return targeted;
  if (typeof canvas === "undefined" || !canvas.tokens?.controlled) return [];
  return canvas.tokens.controlled
    .map((t) => snapshotTokenTarget(t))
    .filter(Boolean);
}

/**
 * Resolve an Actor from a saved target snapshot.
 *
 * @param {DGTargetSnapshot} snap
 * @returns {Promise<{ actor: Actor|null, name: string }>}
 */
async function resolveTargetActor(snap) {
  if (snap.tokenUuid) {
    const tokenDoc = await foundry.utils.fromUuid(snap.tokenUuid);
    if (tokenDoc?.actor) {
      return {
        actor: tokenDoc.actor,
        name: tokenDoc.name ?? snap.name,
      };
    }
  }
  if (snap.actorUuid) {
    const actor = await foundry.utils.fromUuid(snap.actorUuid);
    if (actor) {
      return { actor, name: snap.name || actor.name };
    }
  }
  return { actor: null, name: snap.name };
}

/**
 * Apply a weapon damage or lethality roll payload from a chat card to target(s).
 *
 * @param {object} payload
 * @param {"damage"|"lethality"} payload.mode
 * @param {number} [payload.rawDamage]
 * @param {number} [payload.rollTotal]
 * @param {number} [payload.baseLethality]
 * @param {number} [payload.modifier]
 * @param {boolean} [payload.isCritical]
 * @param {number} [payload.armorPiercing]
 * @param {string} [payload.weaponName]
 * @param {DGTargetSnapshot[]} [payload.targets]
 * @param {object} [options]
 * @param {boolean} [options.useSelectedOverride]
 * @param {Actor|null} [options.attacker]
 * @returns {Promise<boolean>}
 */
export async function applyDamagePayloadToTargets(
  payload,
  { useSelectedOverride = false, attacker = null, postChatSummary = true } = {},
) {
  const snapshots = useSelectedOverride
    ? captureSelectedOrTargetedTokens()
    : payload.targets?.length
    ? payload.targets
    : captureSelectedOrTargetedTokens();

  if (!snapshots.length) {
    ui.notifications.warn(
      game.i18n.localize("DG.Combat.NoTargetSelectedWarning"),
    );
    return false;
  }

  const summaryLines = [];
  let appliedCount = 0;

  for (const snap of snapshots) {
    // eslint-disable-next-line no-await-in-loop
    const { actor, name } = await resolveTargetActor(snap);
    if (actor) {
      if (!game.user.isGM && !actor.isOwner) {
        ui.notifications.warn(
          game.i18n.format("DG.Combat.CannotApplyDamagePermission", { name }),
        );
      } else {
        const currentHp = Number(actor.system?.health?.value ?? 0) || 0;
        const maxHp = Number(actor.system?.health?.max ?? currentHp) || 0;
        const liveArmor =
          Number(actor.system?.health?.protection ?? snap.armor ?? 0) || 0;
        const armorPiercing = Number(payload.armorPiercing) || 0;
        const ignoreArmor = Boolean(payload.ignoreArmor);

        let newHp = currentHp;
        let lineHtml = "";

        if (payload.mode === "lethality") {
          const outcome = computeLethalityOutcome({
            rollTotal: payload.rollTotal,
            baseLethality: payload.baseLethality,
            modifier: payload.modifier ?? 0,
            isCritical: Boolean(payload.isCritical),
            targetType: actor.type,
            isHugeTarget: hasActorTrait(actor, "hugeTarget"),
            targetArmor: liveArmor,
            armorPiercing,
            ignoreArmor,
          });

          const traitMod = applyTraitDamageModification(actor, {
            dealtDamage:
              outcome.netDamage ?? outcome.coverFallbackNetDamage ?? 0,
            isLethalSuccess: outcome.isLethalSuccess,
            nonLethalFallbackDamage:
              outcome.coverFallbackNetDamage ?? outcome.netDamage ?? 0,
            weaponSkill: payload.weaponSkill ?? "",
            isHypergeometric: Boolean(payload.isHypergeometric),
            isExplosiveOrFire: Boolean(payload.isExplosiveOrFire),
          });

          if (traitMod.finalLethalSuccess) {
            newHp = 0;
            lineHtml = game.i18n.format("DG.Combat.AppliedLethalKillLine", {
              name: foundry.utils.escapeHTML(name),
              hp: newHp,
              maxHp,
            });
          } else {
            const dealt = traitMod.finalDamage;
            newHp = Math.max(0, currentHp - dealt);
            lineHtml = ignoreArmor
              ? game.i18n.format("DG.Combat.AppliedDamageBypassArmorLine", {
                  name: foundry.utils.escapeHTML(name),
                  damage: dealt,
                  hp: newHp,
                  maxHp,
                })
              : game.i18n.format("DG.Combat.AppliedDamageLine", {
                  name: foundry.utils.escapeHTML(name),
                  damage: dealt,
                  armor: outcome.effectiveArmor,
                  hp: newHp,
                  maxHp,
                });
            if (traitMod.traitAppliedKey) {
              lineHtml += ` <em>(${game.i18n.localize(
                `DG.Traits.AppliedNote.${traitMod.traitAppliedKey}`,
              )})</em>`;
            }
          }
        } else {
          const { effectiveArmor, netDamage } = computeNetRegularDamage({
            rawDamage: payload.rawDamage,
            targetArmor: liveArmor,
            armorPiercing,
            ignoreArmor,
          });
          const traitMod = applyTraitDamageModification(actor, {
            dealtDamage: netDamage,
            isLethalSuccess: false,
            nonLethalFallbackDamage: netDamage,
            weaponSkill: payload.weaponSkill ?? "",
            isHypergeometric: Boolean(payload.isHypergeometric),
            isExplosiveOrFire: Boolean(payload.isExplosiveOrFire),
          });
          const dealt = traitMod.finalDamage;
          newHp = Math.max(0, currentHp - dealt);
          lineHtml = ignoreArmor
            ? game.i18n.format("DG.Combat.AppliedDamageBypassArmorLine", {
                name: foundry.utils.escapeHTML(name),
                damage: dealt,
                hp: newHp,
                maxHp,
              })
            : game.i18n.format("DG.Combat.AppliedDamageLine", {
                name: foundry.utils.escapeHTML(name),
                damage: dealt,
                armor: effectiveArmor,
                hp: newHp,
                maxHp,
              });
          if (traitMod.traitAppliedKey) {
            lineHtml += ` <em>(${game.i18n.localize(
              `DG.Traits.AppliedNote.${traitMod.traitAppliedKey}`,
            )})</em>`;
          }
        }

        const updatePatch = { "system.health.value": newHp };
        const alerts = evaluatePhysicalDamageAlerts({
          previousHp: currentHp,
          newHp,
          conScore:
            actor.system?.statistics?.con?.effectiveValue ??
            actor.system?.statistics?.con?.value ??
            10,
        });
        if (
          alerts.resetFirstAid &&
          actor.system?.physical?.firstAidAttempted === true
        ) {
          updatePatch["system.physical.firstAidAttempted"] = false;
        }

        // eslint-disable-next-line no-await-in-loop
        await actor.update(updatePatch);
        // eslint-disable-next-line no-await-in-loop
        await syncActorHealthStatuses(actor, currentHp);
        summaryLines.push(`<li>${lineHtml}</li>`);

        if (actor.type === "agent" || actor.type === "npc") {
          if (alerts.isDead) {
            summaryLines.push(
              `<li><b>${game.i18n.format("DG.Combat.AlertDeathResuscitate", {
                name: foundry.utils.escapeHTML(name),
                minutes: alerts.resuscitationMinutes,
              })}</b></li>`,
            );
          } else if (alerts.needsPermanentInjuryCheck) {
            summaryLines.push(
              `<li><b>${game.i18n.format("DG.Combat.AlertPermanentInjuryRisk", {
                name: foundry.utils.escapeHTML(name),
              })}</b></li>`,
            );
          } else if (alerts.isAutoStunned) {
            summaryLines.push(
              `<li><b>${game.i18n.format("DG.Combat.AlertAutoStun", {
                name: foundry.utils.escapeHTML(name),
              })}</b></li>`,
            );
          }
        }
        appliedCount += 1;
      }
    }
  }

  if (appliedCount > 0) {
    if (postChatSummary) {
      const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
      const title = payload.weaponName
        ? `${game.i18n.localize(
            "DG.Combat.DamageAppliedTitle",
          )} (${foundry.utils.escapeHTML(payload.weaponName)})`
        : game.i18n.localize("DG.Combat.DamageAppliedTitle");
      await createDGChatMessage({
        actor: attacker,
        rollLabel: `<b>${title}</b>`,
        content: `<ul class="dg-applied-damage-list">${summaryLines.join(
          "",
        )}</ul>`,
      });
    }
    return true;
  }

  return false;
}
