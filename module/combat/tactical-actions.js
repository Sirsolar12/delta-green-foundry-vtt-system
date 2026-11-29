import { createDGChatMessage } from "../chat/dg-chat-card.js";
import DG from "../config/index.js";
import { resolveOpposedD100 } from "../macros/handler-tools.js";
import appendMeleeDamageBonus from "../roll/melee-damage.js";
import { isActorImmuneToCondition } from "./actor-traits.js";
import {
  findActiveBlastRegionForWeapon,
  getTokensInBlastRegion,
} from "./blast-template.js";
import { toggleActorCondition } from "./conditions.js";
import {
  applyDamagePayloadToTargets,
  captureSelectedOrTargetedTokens,
  snapshotTokenTarget,
} from "./targeting.js";

/**
 * Resolve target Actors caught in a weapon's burst / blast zone (or explicit targets)
 * and apply the `dg-pinned` ("Подавлен огнём −20%") condition per Agent's Handbook pp. 56–58.
 *
 * @param {ChatMessage|object} message
 * @param {object} [options]
 * @param {string|null} [options.itemUuid]
 * @param {string} [options.weaponName]
 * @returns {Promise<{ pinnedNames: string[], immuneNames: string[] }>}
 */
export async function applySuppressivePinFromAttackMessage(
  message,
  { itemUuid = null, weaponName = "" } = {},
) {
  const attackCtx =
    message?.getFlag?.(DG.ID, "attackContext") ??
    message?.flags?.[DG.ID]?.attackContext ??
    {};
  const resolvedItemUuid = itemUuid || attackCtx.itemUuid || null;
  const resolvedWeaponName = weaponName || attackCtx.weaponName || "";
  const attackerActorUuid = attackCtx.actorUuid || null;

  const candidateActors = [];
  const seenActorKeys = new Set();
  const pushActor = (actor, displayName = null) => {
    if (!actor) return;
    if (attackerActorUuid && actor.uuid === attackerActorUuid) return;
    const key = actor.uuid || actor.id || displayName || actor.name;
    if (seenActorKeys.has(key)) return;
    seenActorKeys.add(key);
    candidateActors.push({ actor, name: displayName || actor.name });
  };

  // 1. Prefer tokens inside an active Scene Region placed for this weapon
  if (typeof canvas !== "undefined" && canvas?.ready && canvas?.scene) {
    const activeRegion = findActiveBlastRegionForWeapon(canvas.scene, {
      sourceItemUuid: resolvedItemUuid,
      weaponName: resolvedWeaponName,
      userId: game?.user?.id ?? null,
    });
    if (activeRegion) {
      const regionTokens = getTokensInBlastRegion(
        activeRegion,
        canvas.tokens?.placeables,
        canvas.dimensions?.size ?? 100,
      );
      for (const tok of regionTokens) {
        const actor = tok?.actor ?? tok?.document?.actor ?? null;
        if (actor) {
          pushActor(actor, tok?.name ?? tok?.document?.name ?? actor.name);
        }
      }
    }
  }

  // 2. Fall back to saved attack targets or currently targeted/selected tokens
  if (!candidateActors.length) {
    const snaps = attackCtx.targets?.length
      ? attackCtx.targets
      : captureSelectedOrTargetedTokens();
    for (const snap of snaps) {
      let actor = null;
      if (snap?.tokenUuid && foundry?.utils?.fromUuid) {
        // eslint-disable-next-line no-await-in-loop
        const tokDoc = await foundry.utils.fromUuid(snap.tokenUuid);
        actor = tokDoc?.actor ?? null;
      }
      if (!actor && snap?.actorUuid && foundry?.utils?.fromUuid) {
        // eslint-disable-next-line no-await-in-loop
        actor = await foundry.utils.fromUuid(snap.actorUuid);
      }
      if (actor) pushActor(actor, snap.name || actor.name);
    }
  }

  if (!candidateActors.length) {
    ui?.notifications?.warn?.(
      game.i18n.localize("DG.Combat.NoSuppressiveTargetsWarning"),
    );
    return { pinnedNames: [], immuneNames: [] };
  }

  const pinnedNames = [];
  const immuneNames = [];

  for (const { actor, name } of candidateActors) {
    if (isActorImmuneToCondition(actor, "dg-pinned")) {
      immuneNames.push(name);
    } else if (game?.user?.isGM || actor.isOwner) {
      // eslint-disable-next-line no-await-in-loop
      await toggleActorCondition(actor, "dg-pinned", { active: true });
      pinnedNames.push(name);
    }
  }

  const lines = [];
  for (const n of pinnedNames) {
    lines.push(
      `<li><b>${foundry.utils.escapeHTML(n)}</b>: ${game.i18n.localize(
        "DG.Combat.SuppressivePinnedLine",
      )}</li>`,
    );
  }
  for (const n of immuneNames) {
    lines.push(
      `<li><b>${foundry.utils.escapeHTML(n)}</b>: <em>${game.i18n.localize(
        "DG.Combat.SuppressiveImmuneLine",
      )}</em></li>`,
    );
  }

  if (lines.length > 0) {
    await createDGChatMessage({
      rollLabel: `<b>${game.i18n.localize(
        "DG.Combat.SuppressiveChatTitle",
      )}</b>`,
      content: `<div class="dg-damage-summary"><ul class="dg-damage-summary__list">${lines.join(
        "",
      )}</ul></div>`,
    });
  }

  return { pinnedNames, immuneNames };
}

/**
 * Resolve the defending Actor & Token snapshot for an opposed melee reaction (`Dodge` / `Fight Back`).
 *
 * @param {object} attackCtx
 * @returns {Promise<{ actor: Actor|null, tokenSnap: object|null }>}
 */
async function resolveMeleeDefender(attackCtx = {}) {
  const attackerUuid = attackCtx.actorUuid || null;

  // 1. If a controlled token on canvas is NOT the attacker, prefer it (lets GM/player pick defender)
  if (typeof canvas !== "undefined" && canvas?.tokens?.controlled?.length) {
    const controlledDefender = canvas.tokens.controlled.find(
      (t) => t?.actor && t.actor.uuid !== attackerUuid,
    );
    if (controlledDefender) {
      return {
        actor: controlledDefender.actor,
        tokenSnap: snapshotTokenTarget(controlledDefender),
      };
    }
  }

  // 2. Otherwise check the saved target(s) of the melee attack
  for (const snap of attackCtx.targets ?? []) {
    let actor = null;
    if (snap?.tokenUuid && foundry?.utils?.fromUuid) {
      // eslint-disable-next-line no-await-in-loop
      const tokDoc = await foundry.utils.fromUuid(snap.tokenUuid);
      actor = tokDoc?.actor ?? null;
    }
    if (!actor && snap?.actorUuid && foundry?.utils?.fromUuid) {
      // eslint-disable-next-line no-await-in-loop
      actor = await foundry.utils.fromUuid(snap.actorUuid);
    }
    if (actor && actor.uuid !== attackerUuid) {
      return { actor, tokenSnap: snap };
    }
  }

  // 3. Fall back to current user's assigned character if not the attacker
  if (game?.user?.character && game.user.character.uuid !== attackerUuid) {
    return {
      actor: game.user.character,
      tokenSnap: {
        tokenUuid: null,
        actorUuid: game.user.character.uuid,
        name: game.user.character.name,
        img: game.user.character.img ?? "",
        armor: Number(game.user.character.system?.health?.protection ?? 0) || 0,
        actorType: game.user.character.type,
      },
    };
  }

  return { actor: null, tokenSnap: null };
}

/**
 * Resolve an opposed Melee Defense reaction (`dodge` or `fight-back`) against a melee attack
 * chat card per Agent's Handbook pp. 45 & 53.
 *
 * Per Agent's Handbook p. 53:
 * - On `dodge`: Defender escapes the attack if Defender wins OR ties on an opposed success.
 * - On `fight-back`: Defender parries & lands a counter-strike if Defender strictly beats
 *   the Attacker's opposed roll (and succeeds on their own check).
 *
 * @param {ChatMessage|object} message
 * @param {"dodge"|"fight-back"} mode
 * @returns {Promise<{ defenderWon: boolean, rollTotal: number, target: number }|null>}
 */
export async function resolveMeleeReactionFromAttackMessage(
  message,
  mode = "dodge",
) {
  const attackCtx =
    message?.getFlag?.(DG.ID, "attackContext") ??
    message?.flags?.[DG.ID]?.attackContext ??
    {};
  const { actor: defender } = await resolveMeleeDefender(attackCtx);
  if (!defender) {
    ui?.notifications?.warn?.(
      game.i18n.localize("DG.Combat.NoMeleeDefenderWarning"),
    );
    return null;
  }

  const sys = defender.system ?? {};
  let defenderTarget = 0;
  let reactionSkillLabel = "";
  let counterWeapon = null;

  if (mode === "dodge") {
    defenderTarget =
      Number(
        sys.skills?.dodge?.targetProficiency ?? sys.skills?.dodge?.proficiency,
      ) || 30;
    reactionSkillLabel = game.i18n.localize("DG.Skills.dodge");
  } else {
    const items = Array.isArray(defender.items)
      ? defender.items
      : Array.from(
          defender.items?.contents ?? defender.items?.values?.() ?? [],
        );
    counterWeapon =
      items.find(
        (i) =>
          i?.type === "weapon" &&
          i.system?.equipped !== false &&
          (i.system?.skill === "melee_weapons" ||
            i.system?.skill === "unarmed_combat"),
      ) ?? null;

    if (counterWeapon) {
      const sk = counterWeapon.system.skill || "melee_weapons";
      const baseProf =
        Number(
          sys.skills?.[sk]?.targetProficiency ?? sys.skills?.[sk]?.proficiency,
        ) || 40;
      const mod = Number(counterWeapon.system.skillModifier) || 0;
      defenderTarget = Math.max(1, Math.min(99, baseProf + mod));
      reactionSkillLabel = counterWeapon.name;
    } else {
      defenderTarget =
        Number(
          sys.skills?.unarmed_combat?.targetProficiency ??
            sys.skills?.unarmed_combat?.proficiency,
        ) || 40;
      reactionSkillLabel = game.i18n.localize("DG.Skills.unarmed_combat");
    }
  }

  const defRoll = await new Roll("1D100").evaluate();
  const defTotal = Number(defRoll.total) || 100;

  const atkTotal =
    Number(attackCtx.rollTotal ?? attackCtx.attackerRollTotal) || 50;
  const atkTarget =
    Number(attackCtx.rollTarget ?? attackCtx.attackerTarget) || 50;
  const attackerName = attackCtx.attackerName || "Атакующий";

  const opposed = resolveOpposedD100({
    rollA: atkTotal,
    targetA: atkTarget,
    rollB: defTotal,
    targetB: defenderTarget,
  });

  // Per Agent's Handbook p. 53: with Dodge, a tie on success goes to the defender!
  const defenderWon =
    mode === "dodge"
      ? opposed.outcomeB.isSuccess &&
        (opposed.winner === "B" ||
          (opposed.winner === "tie" && opposed.outcomeA.isSuccess) ||
          !opposed.outcomeA.isSuccess)
      : opposed.outcomeB.isSuccess && opposed.winner === "B";

  let counterFormula = "";
  if (mode === "fight-back" && defenderWon) {
    const baseDmg = counterWeapon?.system?.damage || "1D4-1";
    const skillKey = counterWeapon?.system?.skill || "unarmed_combat";
    counterFormula = appendMeleeDamageBonus(baseDmg, defender, skillKey);
    if (opposed.outcomeB.isCritical) {
      counterFormula = `2*(${counterFormula})`;
    }
  }

  const outcomeTitleKey =
    mode === "dodge"
      ? defenderWon
        ? "DG.Combat.MeleeDodgeSuccess"
        : "DG.Combat.MeleeDodgeFailure"
      : defenderWon
      ? "DG.Combat.MeleeCounterSuccess"
      : "DG.Combat.MeleeCounterFailure";

  const extraFlags = {};
  let counterBtnHtml = "";
  if (mode === "fight-back" && defenderWon && counterFormula) {
    extraFlags.counterAttack = {
      attackerUuid: attackCtx.actorUuid || null,
      attackerTokenUuid: attackCtx.attackerTokenUuid || null,
      attackerName,
      defenderUuid: defender.uuid || null,
      defenderName: defender.name,
      damageFormula: counterFormula,
      armorPiercing: Number(counterWeapon?.system?.armorPiercing) || 0,
      weaponSkill: counterWeapon?.system?.skill || "unarmed_combat",
      weaponName: reactionSkillLabel,
    };
    counterBtnHtml = `
      <div class="dg-result-actions" style="margin-top:6px;">
        <button type="button" data-action="apply-melee-counter-damage">
          <i class="fas fa-gavel"></i> ${game.i18n.format(
            "DG.Combat.RollCounterDamageBtn",
            { formula: counterFormula },
          )}
        </button>
      </div>`;
  }

  const content = `
    <div class="dg-opposed-melee-card">
      <div class="dg-opposed-melee-card__row">
        <span><b>${foundry.utils.escapeHTML(
          attackerName,
        )}:</b> ${atkTotal} / ${atkTarget}%</span>
        <span>vs</span>
        <span><b>${foundry.utils.escapeHTML(
          defender.name,
        )} (${foundry.utils.escapeHTML(
          reactionSkillLabel,
        )}):</b> ${defTotal} / ${defenderTarget}%</span>
      </div>
      <div class="dg-opposed-melee-card__verdict ${
        defenderWon ? "is-success" : "is-failure"
      }">
        <strong>${game.i18n.format(outcomeTitleKey, {
          defender: foundry.utils.escapeHTML(defender.name),
          attacker: foundry.utils.escapeHTML(attackerName),
        })}</strong>
      </div>
      ${counterBtnHtml}
    </div>
  `;

  await createDGChatMessage({
    actor: defender,
    rollLabel: `<b>${game.i18n.localize(
      mode === "dodge"
        ? "DG.Combat.MeleeDodgeHeader"
        : "DG.Combat.MeleeCounterHeader",
    )}</b>`,
    content,
    flags: Object.keys(extraFlags).length ? { [DG.ID]: extraFlags } : {},
  });

  return { defenderWon, rollTotal: defTotal, target: defenderTarget };
}

/**
 * Roll & apply counter-attack damage when a defender wins `Fight Back`.
 *
 * @param {ChatMessage|object} message
 * @returns {Promise<boolean>}
 */
export async function applyMeleeCounterDamageFromMessage(message) {
  const ctx =
    message?.getFlag?.(DG.ID, "counterAttack") ??
    message?.flags?.[DG.ID]?.counterAttack ??
    null;
  if (!ctx?.damageFormula) return false;

  const dmgRoll = await new Roll(ctx.damageFormula).evaluate();
  const rawDamage = Math.max(0, Number(dmgRoll.total) || 0);

  let attackerActor = null;
  if (ctx.attackerTokenUuid && foundry?.utils?.fromUuid) {
    const tokDoc = await foundry.utils.fromUuid(ctx.attackerTokenUuid);
    attackerActor = tokDoc?.actor ?? null;
  }
  if (!attackerActor && ctx.attackerUuid && foundry?.utils?.fromUuid) {
    attackerActor = await foundry.utils.fromUuid(ctx.attackerUuid);
  }

  const targets = attackerActor
    ? [
        {
          tokenUuid: ctx.attackerTokenUuid || null,
          actorUuid: attackerActor.uuid || ctx.attackerUuid || null,
          name: ctx.attackerName || attackerActor.name,
          img: attackerActor.img || "",
          armor: Number(attackerActor.system?.health?.protection ?? 0) || 0,
          actorType: attackerActor.type || "npc",
        },
      ]
    : [];

  return applyDamagePayloadToTargets({
    mode: "damage",
    rawDamage,
    armorPiercing: Number(ctx.armorPiercing) || 0,
    weaponSkill: ctx.weaponSkill || "unarmed_combat",
    weaponName: ctx.weaponName || "Counter-Attack",
    targets,
  });
}
