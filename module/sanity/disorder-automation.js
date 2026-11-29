import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import {
  getDisorderLabel,
  resolveDisorderId,
} from "../profession/disorders.js";
import {
  DISORDER_MECHANICS,
  buildDisorderTransferEffectData,
  getDisorderMechanic,
} from "./disorder-mechanics.js";

export {
  DISORDER_MECHANICS,
  buildDisorderTransferEffectData,
  getDisorderMechanic,
};

/**
 * Ensure a crossed-out disorder `motivation` item has a `transfer: true` ActiveEffect
 * so toggling `system.acuteEpisode` immediately activates its mechanical penalty even on
 * legacy or manually created motivation items.
 *
 * @param {Item} motivationItem
 * @returns {Promise<boolean>}
 */
export async function ensureMotivationDisorderEffect(motivationItem) {
  if (!motivationItem || motivationItem.type !== "motivation") return false;
  if (!motivationItem.system?.crossedOut || !motivationItem.system?.disorder) {
    return false;
  }
  const existing = [...(motivationItem.effects ?? [])].some(
    (e) => e.transfer === true,
  );
  if (existing) return false;
  if (typeof motivationItem.createEmbeddedDocuments !== "function") {
    return false;
  }

  const effectData = buildDisorderTransferEffectData(
    motivationItem.system.disorder,
    {
      img: motivationItem.img || "systems/deltagreen/assets/icons/cowled.svg",
    },
  );
  await motivationItem.createEmbeddedDocuments("ActiveEffect", [effectData]);
  return true;
}

/**
 * Find dormant (crossed-out, uncured, `acuteEpisode !== true`) disorders on an Agent
 * that match a Sanity loss event or situational trigger tag.
 *
 * Per Agent's Handbook pp. 71–73, whenever an Agent with a Mental Disorder suffers
 * significant stress / SAN loss (`>= 2` SAN, Temporary Insanity, Breaking Point) or
 * encounters a specific trigger (`triggerTag` or matching `source`), they must pass a
 * SAN check or suffer an Acute Episode of that disorder.
 *
 * @param {Actor} actor
 * @param {object} [context]
 * @param {string} [context.source]
 * @param {string} [context.triggerTag]
 * @param {number} [context.sanLoss]
 * @param {boolean} [context.breakingPointReached]
 * @param {boolean} [context.temporaryInsanity]
 * @returns {Array<{ item: Item, id: string, disorderId: string, label: string, badge: string, triggerHint: string }>}
 */
export function findMatchingDormantDisorders(
  actor,
  {
    source = "general",
    triggerTag = "",
    sanLoss = 0,
    breakingPointReached = false,
    temporaryInsanity = false,
  } = {},
) {
  if (!actor || actor.type !== "agent") return [];
  const motivations =
    actor.itemTypes?.motivation ??
    [...(actor.items ?? [])].filter((i) => i.type === "motivation");

  const cleanTag = String(triggerTag ?? "")
    .trim()
    .toLowerCase();
  const cleanSource = String(source ?? "general")
    .trim()
    .toLowerCase();
  const cleanLoss = Number(sanLoss) || 0;
  const severeStress =
    cleanLoss >= 2 ||
    Boolean(breakingPointReached) ||
    Boolean(temporaryInsanity);

  const matched = [];
  for (const item of motivations) {
    const sys = item.system ?? {};
    const isDormantDisorder =
      Boolean(sys.crossedOut) &&
      !sys.disorderCured &&
      !sys.acuteEpisode &&
      Boolean(String(sys.disorder ?? "").trim());

    if (isDormantDisorder) {
      const mech = getDisorderMechanic(sys.disorder);
      if (mech) {
        const tagMatched =
          Boolean(cleanTag) &&
          (cleanTag === "all" ||
            cleanTag === "stress" ||
            mech.triggerTags.includes(cleanTag));
        const sourceMatched =
          cleanSource !== "general" &&
          mech.triggerSources.includes(cleanSource) &&
          (cleanLoss >= 1 || Boolean(cleanTag));
        const generalStressMatched = severeStress && cleanLoss >= 2;

        if (tagMatched || sourceMatched || generalStressMatched) {
          const label = getDisorderLabel(sys.disorder) || item.name;
          const hintKey = `DG.DisorderTrigger.Hint.${mech.id}`;
          const triggerHint =
            game?.i18n?.localize && game.i18n.localize(hintKey) !== hintKey
              ? game.i18n.localize(hintKey)
              : "";
          matched.push({
            item,
            id: item.id,
            disorderId: mech.id,
            label,
            badge: mech.badge,
            triggerHint,
          });
        }
      }
    }
  }
  return matched;
}

/**
 * Post an interactive Acute Episode Trigger Prompt card to chat when an Agent's dormant
 * disorder(s) are triggered during play.
 *
 * @param {Actor} actor
 * @param {object} [triggerContext]
 * @returns {Promise<ChatMessage|null>}
 */
export async function postDisorderTriggerPrompt(actor, triggerContext = {}) {
  const matched = findMatchingDormantDisorders(actor, triggerContext);
  if (matched.length === 0) return null;

  const { renderTemplate } = foundry.applications.handlebars;
  const html = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/chat/disorder-trigger-card.hbs`,
    {
      actorName: actor.name,
      actorUuid: actor.uuid ?? "",
      disorders: matched,
    },
  );

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  return createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize("DG.DisorderTrigger.CardTitle")}</b>`,
    content: html,
    flags: {
      [DG.ID]: {
        disorderTrigger: {
          actorUuid: actor.uuid ?? "",
          disorderItemIds: matched.map((m) => m.id),
        },
      },
    },
  });
}

/**
 * Activate an Acute Episode on a specific `motivation` disorder item, ensuring its
 * `transfer: true` ActiveEffect exists and posting a chat report with a 1-click
 * "Repress via Bond" button.
 *
 * @param {Actor} actor
 * @param {Item} motivationItem
 * @returns {Promise<boolean>}
 */
export async function activateDisorderAcuteEpisode(actor, motivationItem) {
  if (!actor || !motivationItem || motivationItem.type !== "motivation") {
    return false;
  }
  await ensureMotivationDisorderEffect(motivationItem);
  await motivationItem.update({ "system.acuteEpisode": true });

  const mech = getDisorderMechanic(motivationItem.system?.disorder);
  const label =
    getDisorderLabel(motivationItem.system?.disorder) || motivationItem.name;
  const badge = mech?.badge ?? "";

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  const repressBtn = `<div class="dg-damage-apply-actions">
    <button type="button"
            data-action="repress-acute-episode"
            data-actor-uuid="${actor.uuid ?? ""}">
      <i class="fas fa-hand-fist"></i> ${game.i18n.localize(
        "DG.Mental.RepressInsanityShort",
      )}
    </button>
  </div>`;

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.DisorderTrigger.EpisodeActivatedTitle",
    )}</b>`,
    content: `<div class="dg-sanity-alert dg-sanity-alert--bp">${game.i18n.format(
      "DG.DisorderTrigger.EpisodeActivatedBody",
      {
        disorder: foundry.utils.escapeHTML(label),
        badge: foundry.utils.escapeHTML(badge),
      },
    )}${repressBtn}</div>`,
  });
  return true;
}

/**
 * Roll a SAN check to resist an Acute Disorder Episode; on failure, automatically activate
 * `system.acuteEpisode = true` (turning on the disorder's `transfer: true` ActiveEffect).
 *
 * @param {Actor} actor
 * @param {Item} motivationItem
 * @param {Event|object} [event]
 * @returns {Promise<{ triggered: boolean, rollCompleted: boolean }>}
 */
export async function rollDisorderTriggerCheck(
  actor,
  motivationItem,
  event = {},
) {
  if (!actor || !motivationItem || motivationItem.type !== "motivation") {
    return { triggered: false, rollCompleted: false };
  }

  const { DGPercentileRoll, processDGRoll } = await import("../roll/roll.js");
  const sanRoll = new DGPercentileRoll(
    "1D100",
    {},
    {
      rollType: "sanity",
      key: "sanity",
      actor,
    },
  );
  const completed = await processDGRoll(event, sanRoll);
  if (!completed) {
    return { triggered: false, rollCompleted: false };
  }

  const label =
    getDisorderLabel(motivationItem.system?.disorder) || motivationItem.name;

  if (!sanRoll.isSuccess) {
    await activateDisorderAcuteEpisode(actor, motivationItem);
    return { triggered: true, rollCompleted: true };
  }

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.DisorderTrigger.CheckPassedTitle",
    )}</b>`,
    content: `<p>${game.i18n.format("DG.DisorderTrigger.CheckPassedBody", {
      disorder: foundry.utils.escapeHTML(label),
    })}</p>`,
  });
  return { triggered: false, rollCompleted: true };
}

/**
 * Strip any legacy `-20%` rollTarget changes or `dg-acute-episode` status from embedded
 * `sleepDisorder` motivation items on an Agent (self-healing pre-`v2.1.0-ru.12` actors).
 *
 * @param {Actor|null|undefined} actor
 * @returns {Promise<number>} Number of effects cleaned.
 */
export async function sanitizeSleepDisorderEffectsOnActor(actor) {
  if (!actor || actor.type !== "agent") return 0;
  const motivations =
    actor.itemTypes?.motivation ??
    [...(actor.items ?? [])].filter((i) => i.type === "motivation");

  let cleaned = 0;
  for (const item of motivations) {
    const disId =
      resolveDisorderId(item.system?.disorder) ||
      resolveDisorderId(item.system?.name);
    if (disId === "sleepDisorder") {
      const effects = Array.isArray(item.effects)
        ? item.effects
        : Array.from(item.effects?.contents ?? item.effects?.values?.() ?? []);
      for (const eff of effects) {
        const hasChanges = (eff.system?.changes?.length ?? 0) > 0;
        const statusesArr = Array.isArray(eff.statuses)
          ? eff.statuses
          : Array.from(eff.statuses ?? []);
        const hasAcuteStatus = statusesArr.includes("dg-acute-episode");
        if (
          (hasChanges || hasAcuteStatus) &&
          typeof eff.update === "function"
        ) {
          // eslint-disable-next-line no-await-in-loop
          await eff.update({
            statuses: [],
            "system.changes": [],
          });
          cleaned += 1;
        }
      }
    }
  }
  return cleaned;
}

/**
 * Find all active (crossed-out, uncured) Sleep Disorder items on an Agent.
 *
 * @param {Actor|null|undefined} actor
 * @returns {Item[]}
 */
export function findSleepDisorderItems(actor) {
  if (!actor || actor.type !== "agent") return [];
  const motivations =
    actor.itemTypes?.motivation ??
    [...(actor.items ?? [])].filter((i) => i.type === "motivation");

  return motivations.filter((item) => {
    const sys = item.system ?? {};
    if (!sys.crossedOut || sys.disorderCured) return false;
    const disId =
      resolveDisorderId(sys.disorder) || resolveDisorderId(sys.name);
    return disId === "sleepDisorder";
  });
}

/**
 * Enforce Delta Green Sleep Disorder (`Расстройство сна`, Agent's Handbook p. 72) when an Agent
 * attempts to rest (`_restAgent`):
 * - Automatically rolls a `1D100` Sanity Check BEFORE WP recovery / Exhaustion clearing.
 * - On failure: blocks rest (0 WP recovered, Exhaustion remains), marks `acuteEpisode: true`
 *   (with `changes: []` — NO `-20%` roll penalty!), and posts a clear chat report.
 * - On success: clears `acuteEpisode: false` on the Sleep Disorder item and allows normal rest.
 *
 * @param {Actor} actor
 * @param {object} [options]
 * @param {TokenDocument|Token|null} [options.token=null]
 * @param {Event|object} [options.event={}]
 * @returns {Promise<{ hasSleepDisorder: boolean, blocked: boolean, cancelled?: boolean, failedSanCheck?: boolean }>}
 */
export async function evaluateSleepDisorderBeforeRest(
  actor,
  { token = null, event = {} } = {},
) {
  await sanitizeSleepDisorderEffectsOnActor(actor);

  const sleepItems = findSleepDisorderItems(actor);
  if (!sleepItems.length) {
    return { hasSleepDisorder: false, blocked: false };
  }

  const { DGPercentileRoll, processDGRoll } = await import("../roll/roll.js");
  const { createDGChatMessage, getDGRollToken } = await import(
    "../chat/dg-chat-card.js"
  );

  const sanRoll = new DGPercentileRoll(
    "1D100",
    {},
    {
      rollType: "sanity",
      key: "sanity",
      actor,
      token: getDGRollToken(actor, token),
    },
  );
  const completed = await processDGRoll(event, sanRoll);
  if (!completed) {
    return { hasSleepDisorder: true, blocked: true, cancelled: true };
  }

  if (!sanRoll.isSuccess) {
    for (const item of sleepItems) {
      if (typeof item.update === "function" && !item.system?.acuteEpisode) {
        // eslint-disable-next-line no-await-in-loop
        await item.update({ "system.acuteEpisode": true });
      }
    }

    await createDGChatMessage({
      actor,
      rollLabel: `<b>${game.i18n.localize(
        "DG.SleepDisorder.RestFailedTitle",
      )}</b>`,
      content: `<div class="dg-sanity-alert dg-sanity-alert--bp">${game.i18n.format(
        "DG.SleepDisorder.RestFailedBody",
        { name: foundry.utils.escapeHTML(actor.name) },
      )}</div>`,
    });

    return {
      hasSleepDisorder: true,
      blocked: true,
      failedSanCheck: true,
    };
  }

  for (const item of sleepItems) {
    if (typeof item.update === "function" && item.system?.acuteEpisode) {
      // eslint-disable-next-line no-await-in-loop
      await item.update({ "system.acuteEpisode": false });
    }
  }

  return {
    hasSleepDisorder: true,
    blocked: false,
    failedSanCheck: false,
  };
}
