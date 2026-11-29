/* eslint-disable import/prefer-default-export */
import { placeBlastMeasuredTemplate } from "../combat/blast-template.js";
import { applyDamagePayloadToTargets } from "../combat/targeting.js";
import { showApplySanityLossDialog } from "../sanity/sanity-automation.js";

export async function handleInlineActions(btnWithAction, messageId) {
  const action = btnWithAction.dataset?.action;
  const message = game.messages.get(messageId);
  if (!message) return;

  if (action === "place-blast-template") {
    await placeBlastMeasuredTemplate({
      radiusMeters: Number(btnWithAction.dataset.radius) || 0,
      weaponName: btnWithAction.dataset.weaponName || "",
    });
    return;
  }

  if (action === "apply-san-loss") {
    let targetActor = null;
    if (btnWithAction.dataset.actorUuid) {
      targetActor = await foundry.utils.fromUuid(
        btnWithAction.dataset.actorUuid,
      );
    }
    if (!targetActor || targetActor.type !== "agent") {
      targetActor =
        message.speakerActor?.type === "agent"
          ? message.speakerActor
          : canvas?.tokens?.controlled?.find((t) => t.actor?.type === "agent")
              ?.actor ??
            (game.user?.character?.type === "agent"
              ? game.user.character
              : null);
    }
    if (!targetActor) {
      ui.notifications.warn(
        game.i18n.localize("DG.Mental.NoAgentForSanLossWarning"),
      );
      return;
    }
    await showApplySanityLossDialog(targetActor, {
      sanLoss: Number(btnWithAction.dataset.sanLoss) || 0,
    });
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
