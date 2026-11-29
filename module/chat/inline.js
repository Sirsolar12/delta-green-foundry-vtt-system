/* eslint-disable import/prefer-default-export */
import { placeBlastMeasuredTemplate } from "../combat/blast-template.js";
import { toggleActorCondition } from "../combat/conditions.js";
import { applyHazardEffectToActor } from "../combat/hazard-regions.js";
import { setWeaponJammed } from "../combat/range-and-aim.js";
import {
  applyMeleeCounterDamageFromMessage,
  applySuppressivePinFromAttackMessage,
  resolveMeleeReactionFromAttackMessage,
} from "../combat/tactical-actions.js";
import { applyDamagePayloadToTargets } from "../combat/targeting.js";
import { parseWeaponAmmoState } from "../combat/weapon-ammo.js";
import { applyWeaponEffectsFromItem } from "../combat/weapon-effects.js";
import {
  activateDisorderAcuteEpisode,
  rollDisorderTriggerCheck,
} from "../sanity/disorder-automation.js";
import {
  applySanityLossToAgent,
  resolveSanityPromptForActor,
  showApplySanityLossDialog,
  showRepressInsanityDialog,
} from "../sanity/sanity-automation.js";

async function resolveAgentForChatAction(btnWithAction, message) {
  let targetActor = null;
  if (btnWithAction.dataset?.actorUuid) {
    targetActor = await foundry.utils.fromUuid(btnWithAction.dataset.actorUuid);
    if (targetActor?.actor) targetActor = targetActor.actor;
  }
  if (!targetActor || targetActor.type !== "agent") {
    targetActor =
      message?.speakerActor?.type === "agent"
        ? message.speakerActor
        : canvas?.tokens?.controlled?.find((t) => t.actor?.type === "agent")
            ?.actor ??
          (game.user?.character?.type === "agent" ? game.user.character : null);
  }
  return targetActor?.type === "agent" ? targetActor : null;
}

export async function handleInlineActions(btnWithAction, messageId) {
  const action = btnWithAction.dataset?.action;
  const message = game.messages.get(messageId);
  if (!message) return;

  if (action === "place-blast-template") {
    const attackCtx = message.getFlag("deltagreen", "attackContext") ?? {};
    const sourceItemUuid =
      btnWithAction.dataset.itemUuid || attackCtx.itemUuid || null;
    await placeBlastMeasuredTemplate({
      radiusMeters: Number(btnWithAction.dataset.radius) || 0,
      weaponName: btnWithAction.dataset.weaponName || "",
      sourceItemUuid,
    });
    return;
  }

  if (action === "apply-suppressive-pin") {
    await applySuppressivePinFromAttackMessage(message, {
      itemUuid: btnWithAction.dataset.itemUuid || null,
      weaponName: btnWithAction.dataset.weaponName || "",
    });
    return;
  }

  if (action === "melee-react-dodge") {
    await resolveMeleeReactionFromAttackMessage(message, "dodge");
    return;
  }

  if (action === "melee-react-fight-back") {
    await resolveMeleeReactionFromAttackMessage(message, "fight-back");
    return;
  }

  if (action === "apply-melee-counter-damage") {
    await applyMeleeCounterDamageFromMessage(message);
    return;
  }

  if (action === "apply-weapon-effects") {
    const attackCtx = message.getFlag("deltagreen", "attackContext") ?? {};
    const itemUuid =
      btnWithAction.dataset.itemUuid || attackCtx.itemUuid || null;
    const item = itemUuid ? await foundry.utils.fromUuid(itemUuid) : null;
    if (!item) return;

    const fallbackActors = [];
    for (const snap of attackCtx.targets ?? []) {
      let resolvedActor = null;
      if (snap?.tokenUuid) {
        const tokDoc = await foundry.utils.fromUuid(snap.tokenUuid);
        if (tokDoc?.actor) resolvedActor = tokDoc.actor;
      }
      if (!resolvedActor && snap?.actorUuid) {
        resolvedActor = await foundry.utils.fromUuid(snap.actorUuid);
      }
      if (resolvedActor) fallbackActors.push(resolvedActor);
    }
    await applyWeaponEffectsFromItem(item, {
      useBlastRegionTokens: true,
      fallbackActors,
    });
    return;
  }

  if (
    action === "hazard-roll-save" ||
    action === "hazard-roll-damage" ||
    action === "hazard-apply-effect" ||
    action === "hazard-roll-san"
  ) {
    const hazardPrompt = message.getFlag("deltagreen", "hazardPrompt") ?? {};
    const actorUuid = btnWithAction.dataset.actorUuid || hazardPrompt.actorUuid;
    const hazardActor = actorUuid
      ? await foundry.utils.fromUuid(actorUuid)
      : message.speakerActor ?? null;
    if (!hazardActor) return;

    if (action === "hazard-apply-effect") {
      await applyHazardEffectToActor(hazardActor, hazardPrompt);
      return;
    }

    const {
      DGPercentileRoll,
      DGDamageRoll,
      DGLethalityRoll,
      DGSanityDamageRoll,
      processDGRoll,
    } = await import("../roll/roll.js");

    if (action === "hazard-roll-save") {
      const saveStat = btnWithAction.dataset.saveStat || hazardPrompt.saveStat;
      if (!saveStat) return;
      const roll = new DGPercentileRoll(
        "1D100",
        {},
        { rollType: "stat", key: saveStat, actor: hazardActor },
      );
      await processDGRoll({}, roll);
      return;
    }

    if (action === "hazard-roll-san") {
      const sanRoll = new DGPercentileRoll(
        "1D100",
        {},
        { rollType: "sanity", key: "sanity", actor: hazardActor },
      );
      await processDGRoll({}, sanRoll);
      const rawLoss = String(
        btnWithAction.dataset.sanLoss || hazardPrompt.sanLoss || "",
      ).trim();
      if (rawLoss.includes("/")) {
        const [succ, fail] = rawLoss.split("/").map((s) => s.trim() || "0");
        const lossRoll = new DGSanityDamageRoll(
          `{${succ}, ${fail}}`,
          {},
          { rollType: "sanity-damage", actor: hazardActor },
        );
        await processDGRoll({}, lossRoll);
      }
      return;
    }

    if (action === "hazard-roll-damage") {
      const targetSnapshot = [
        {
          tokenUuid: hazardPrompt.tokenUuid || null,
          actorUuid: hazardActor.uuid ?? null,
          name: hazardActor.name,
          img: hazardActor.img ?? "",
          armor: 0,
          actorType: hazardActor.type,
        },
      ];
      const syntheticItem = {
        name: hazardPrompt.name || "Hazard",
        system: {
          damage: hazardPrompt.damageFormula || "1D6",
          lethality: Number(hazardPrompt.lethality) || 0,
          armorPiercing: 99,
          killRadius: "",
        },
      };
      if (Number(hazardPrompt.lethality) > 0) {
        const lethRoll = new DGLethalityRoll(
          "1D100",
          {},
          {
            rollType: "lethality",
            item: syntheticItem,
            actor: hazardActor,
            targets: targetSnapshot,
          },
        );
        await processDGRoll({}, lethRoll);
      } else if (hazardPrompt.damageFormula) {
        const dmgRoll = new DGDamageRoll(
          hazardPrompt.damageFormula,
          {},
          {
            rollType: "damage",
            item: syntheticItem,
            actor: hazardActor,
            targets: targetSnapshot,
            ignoreArmor: true,
          },
        );
        await processDGRoll({}, dmgRoll);
      }
      return;
    }
  }

  if (action === "fumble-jam" || action === "fumble-empty-ammo") {
    const attackCtx = message.getFlag("deltagreen", "attackContext") ?? {};
    const itemUuid = btnWithAction.dataset.itemUuid || attackCtx.itemUuid;
    const item = itemUuid ? await foundry.utils.fromUuid(itemUuid) : null;
    if (!item) return;

    if (action === "fumble-jam") {
      await setWeaponJammed(item, true);
      ui.notifications.warn(
        game.i18n.format("DG.Combat.WeaponJammedNotification", {
          name: item.name,
        }),
      );
    } else {
      const ammoState = parseWeaponAmmoState(item);
      if (ammoState.hasAmmo) {
        await item.update({
          "flags.deltagreen.ammoState": {
            current: 0,
            max: ammoState.max,
          },
        });
        ui.notifications.warn(
          game.i18n.format("DG.Combat.WeaponEmptiedNotification", {
            name: item.name,
          }),
        );
      }
    }
    return;
  }

  if (action === "fumble-expose") {
    const attackCtx = message.getFlag("deltagreen", "attackContext") ?? {};
    const actorUuid = btnWithAction.dataset.actorUuid || attackCtx.actorUuid;
    const targetActor =
      (actorUuid ? await foundry.utils.fromUuid(actorUuid) : null) ??
      message.speakerActor ??
      null;
    if (!targetActor || typeof targetActor.toggleStatusEffect !== "function") {
      return;
    }
    await targetActor.toggleStatusEffect("dg-pinned", { active: true });
    ui.notifications.warn(
      game.i18n.format("DG.Combat.FumbleExposedNotification", {
        name: targetActor.name,
      }),
    );
    return;
  }

  if (action === "sanity-prompt-roll") {
    const promptData = message.getFlag("deltagreen", "sanityPrompt") ?? {};
    const targetActor = await resolveAgentForChatAction(btnWithAction, message);
    if (!targetActor) {
      ui.notifications.warn(
        game.i18n.localize("DG.Mental.NoAgentForSanLossWarning"),
      );
      return;
    }
    if (targetActor.isOwner === false && !game.user?.isGM) {
      ui.notifications.warn(
        game.i18n.localize("DG.SanityPrompt.NotOwnerWarning"),
      );
      return;
    }
    await resolveSanityPromptForActor(targetActor, promptData);
    return;
  }

  if (action === "apply-san-loss-direct") {
    const targetActor = await resolveAgentForChatAction(btnWithAction, message);
    if (!targetActor) {
      ui.notifications.warn(
        game.i18n.localize("DG.Mental.NoAgentForSanLossWarning"),
      );
      return;
    }
    await applySanityLossToAgent(targetActor, {
      rawSanLoss: Number(btnWithAction.dataset.sanLoss) || 0,
      source: btnWithAction.dataset.sanSource || "general",
      triggerTag: btnWithAction.dataset.triggerTag || "",
    });
    return;
  }

  if (action === "apply-san-loss") {
    const targetActor = await resolveAgentForChatAction(btnWithAction, message);
    if (!targetActor) {
      ui.notifications.warn(
        game.i18n.localize("DG.Mental.NoAgentForSanLossWarning"),
      );
      return;
    }
    await showApplySanityLossDialog(targetActor, {
      sanLoss: Number(btnWithAction.dataset.sanLoss) || 0,
      source: btnWithAction.dataset.sanSource || "general",
      triggerTag: btnWithAction.dataset.triggerTag || "",
    });
    return;
  }

  if (
    action === "disorder-trigger-roll" ||
    action === "disorder-activate-episode"
  ) {
    const targetActor = await resolveAgentForChatAction(btnWithAction, message);
    if (!targetActor) {
      ui.notifications.warn(
        game.i18n.localize("DG.Mental.NoAgentForSanLossWarning"),
      );
      return;
    }
    const { itemId } = btnWithAction.dataset;
    const motivation = targetActor.items?.get?.(itemId);
    if (!motivation) return;
    if (action === "disorder-trigger-roll") {
      await rollDisorderTriggerCheck(targetActor, motivation);
    } else {
      await activateDisorderAcuteEpisode(targetActor, motivation);
    }
    return;
  }

  if (action === "repress-acute-episode") {
    const targetActor = await resolveAgentForChatAction(btnWithAction, message);
    if (!targetActor) {
      ui.notifications.warn(
        game.i18n.localize("DG.Mental.NoAgentForSanLossWarning"),
      );
      return;
    }
    await showRepressInsanityDialog(targetActor);
    return;
  }

  if (action === "apply-insanity-reaction") {
    const targetActor = await resolveAgentForChatAction(btnWithAction, message);
    const { conditionId } = btnWithAction.dataset;
    if (!targetActor || !conditionId) return;
    await toggleActorCondition(targetActor, conditionId, { active: true });
    return;
  }

  if (action === "browse-disorders-pack") {
    const pack = game.packs?.get?.("deltagreen.disorders");
    if (pack?.render) pack.render(true);
    return;
  }

  if (
    action === "apply-damage-to-target" ||
    action === "apply-damage-to-selected"
  ) {
    const payload = message.getFlag("deltagreen", "damagePayload");
    if (!payload) return;
    await applyDamagePayloadToTargets(payload, {
      useSelectedOverride: action === "apply-damage-to-selected",
      attacker: message.speakerActor ?? null,
    });
    return;
  }

  const actor = message?.speakerActor;
  if (!actor) return;

  if (action === "rollback-skill-failure-state") {
    const rollbackFlag = foundry.utils.deepClone(
      message.getFlag("deltagreen", "rollbacks") ?? {},
    );
    await actor.update(foundry.utils.deepClone(rollbackFlag));

    // eslint-disable-next-line no-use-before-define
    toggleAllSkillFailures(rollbackFlag);

    const label = btnWithAction
      .closest(".rollback-section")
      ?.querySelector("label");
    let nextContent = message.content;
    if (label) {
      const oldHtml = label.outerHTML;
      label.classList.toggle("strike");
      nextContent = message.content.replace(oldHtml, label.outerHTML);
    }

    await message.update({
      [`flags.deltagreen.rollbacks`]: rollbackFlag,
      content: nextContent,
    });
  }
}

function toggleAllSkillFailures(data) {
  if (!data || typeof data !== "object") return;
  for (const [key, value] of Object.entries(data)) {
    if (key.endsWith(".failure") && typeof value === "boolean") {
      data[key] = !value;
    }
  }
  for (const skill of Object.values(data.system?.skills || {})) {
    skill.failure = !skill.failure;
  }
  for (const skill of Object.values(data.system?.typedSkills || {})) {
    skill.failure = !skill.failure;
  }
}
