import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import {
  INSANITY_CONDITION_IDS,
  toggleActorCondition,
} from "../combat/conditions.js";
import { postDisorderTriggerPrompt } from "./disorder-automation.js";

export const SANITY_SOURCES = /** @type {const} */ ([
  "general",
  "violence",
  "helplessness",
  "unnatural",
]);

/**
 * Standard Agent's Handbook Sanity Check presets for 1-click Handler dispatch (pp. 67–69).
 */
export const SANITY_PROMPT_PRESETS = [
  {
    id: "corpse",
    labelKey: "DG.SanityPrompt.Preset.Corpse",
    source: "violence",
    onSuccess: "0",
    onFailure: "1D4",
    triggerTag: "gore",
  },
  {
    id: "firefight",
    labelKey: "DG.SanityPrompt.Preset.Firefight",
    source: "violence",
    onSuccess: "0",
    onFailure: "1D6",
    triggerTag: "loud_noise",
  },
  {
    id: "atrocity",
    labelKey: "DG.SanityPrompt.Preset.Atrocity",
    source: "violence",
    onSuccess: "1",
    onFailure: "1D8",
    triggerTag: "gore",
  },
  {
    id: "allyDown",
    labelKey: "DG.SanityPrompt.Preset.AllyDown",
    source: "helplessness",
    onSuccess: "1",
    onFailure: "1D6",
    triggerTag: "helplessness",
  },
  {
    id: "catastrophe",
    labelKey: "DG.SanityPrompt.Preset.Catastrophe",
    source: "helplessness",
    onSuccess: "1",
    onFailure: "1D8",
    triggerTag: "confinement",
  },
  {
    id: "minorUnnatural",
    labelKey: "DG.SanityPrompt.Preset.MinorUnnatural",
    source: "unnatural",
    onSuccess: "0",
    onFailure: "1D6",
    triggerTag: "unnatural",
  },
  {
    id: "manifestation",
    labelKey: "DG.SanityPrompt.Preset.Manifestation",
    source: "unnatural",
    onSuccess: "1",
    onFailure: "1D8",
    triggerTag: "unnatural",
  },
  {
    id: "cosmicHorror",
    labelKey: "DG.SanityPrompt.Preset.CosmicHorror",
    source: "unnatural",
    onSuccess: "1D4",
    onFailure: "1D20",
    triggerTag: "unnatural",
  },
  {
    id: "triggerOnly",
    labelKey: "DG.SanityPrompt.Preset.TriggerOnly",
    source: "general",
    onSuccess: "0",
    onFailure: "0",
    triggerTag: "stress",
  },
];

export const SANITY_TRIGGER_TAGS = [
  { id: "", labelKey: "DG.SanityPrompt.TriggerTag.None" },
  { id: "gore", labelKey: "DG.SanityPrompt.TriggerTag.Gore" },
  { id: "loud_noise", labelKey: "DG.SanityPrompt.TriggerTag.LoudNoise" },
  { id: "confinement", labelKey: "DG.SanityPrompt.TriggerTag.Confinement" },
  { id: "temptation", labelKey: "DG.SanityPrompt.TriggerTag.Temptation" },
  { id: "deprivation", labelKey: "DG.SanityPrompt.TriggerTag.Deprivation" },
  { id: "authority", labelKey: "DG.SanityPrompt.TriggerTag.Authority" },
  { id: "isolation", labelKey: "DG.SanityPrompt.TriggerTag.Isolation" },
  { id: "sleep", labelKey: "DG.SanityPrompt.TriggerTag.Sleep" },
  { id: "unnatural", labelKey: "DG.SanityPrompt.TriggerTag.Unnatural" },
  { id: "stress", labelKey: "DG.SanityPrompt.TriggerTag.Stress" },
];

/**
 * Resolve a localized label for a Sanity threat source.
 *
 * @param {string} source
 * @returns {string}
 */
export function getSanitySourceLabel(source) {
  const localize = (k) => game?.i18n?.localize?.(k) ?? k;
  if (source === "violence") return localize("DG.Mental.Violence");
  if (source === "helplessness") return localize("DG.Mental.Helplessness");
  if (source === "unnatural") return localize("DG.Skills.unnatural");
  return localize("DG.Mental.SourceGeneral");
}

/**
 * Check whether an Agent is adapted to a given Sanity threat source (Agent's Handbook p. 73).
 *
 * @param {Actor|object|null} actor
 * @param {string} source
 * @returns {boolean}
 */
export function isAgentAdaptedToSanitySource(actor, source) {
  if (!actor || actor.type !== "agent") return false;
  const adaptations = actor.system?.sanity?.adaptations;
  if (source === "violence") return Boolean(adaptations?.violence?.isAdapted);
  if (source === "helplessness") {
    return Boolean(adaptations?.helplessness?.isAdapted);
  }
  return false;
}

/**
 * Compute the mechanical result of Projecting onto a Bond (Agent's Handbook p. 74):
 * - Agent spends 1d4 WP (`projectionRoll`).
 * - Only if the Agent still has at least 1 WP remaining (`newWp >= 1`) does projection succeed:
 *   SAN loss is reduced by up to `projectionRoll` (bounded by `sanLoss` and `bondScore`),
 *   and the Bond score is reduced by that amount.
 *
 * @param {object} params
 * @param {number} params.sanLoss
 * @param {number} params.currentWp
 * @param {number} params.bondScore
 * @param {number} params.projectionRoll
 */
export function computeBondProjection({
  sanLoss,
  currentWp,
  bondScore,
  projectionRoll,
}) {
  const cleanLoss = Math.max(0, Math.trunc(Number(sanLoss) || 0));
  const cleanWp = Math.max(0, Math.trunc(Number(currentWp) || 0));
  const cleanBond = Math.max(0, Math.trunc(Number(bondScore) || 0));
  const roll = Math.max(1, Math.trunc(Number(projectionRoll) || 1));

  const newWp = Math.max(0, cleanWp - roll);
  const wpSpent = cleanWp - newWp;

  if (newWp < 1 || cleanBond <= 0 || cleanLoss <= 0) {
    return {
      succeeded: false,
      wpSpent,
      newWp,
      sanSaved: 0,
      netSanLoss: cleanLoss,
      bondDelta: 0,
      newBondScore: cleanBond,
    };
  }

  const bondDelta = Math.min(cleanBond, roll);
  const sanSaved = Math.min(cleanLoss, bondDelta);
  return {
    succeeded: sanSaved > 0,
    wpSpent,
    newWp,
    sanSaved,
    netSanLoss: cleanLoss - sanSaved,
    bondDelta,
    newBondScore: cleanBond - bondDelta,
  };
}

/**
 * Compute Sanity loss, Temporary Insanity, Breaking Point, and Adaptation track progression
 * per Agent's Handbook pp. 68–73.
 *
 * @param {object} params
 * @param {number} params.currentSan
 * @param {number} params.currentBreakingPoint
 * @param {number} params.pow
 * @param {number} params.netSanLoss
 * @param {string} [params.source]
 * @param {object} [params.adaptations]
 */
export function computeSanityLossOutcome({
  currentSan,
  currentBreakingPoint,
  pow,
  netSanLoss,
  source = "general",
  adaptations = {},
}) {
  const san = Math.max(0, Math.trunc(Number(currentSan) || 0));
  const bp = Math.trunc(Number(currentBreakingPoint) ?? 0);
  const cleanPow = Math.max(0, Math.trunc(Number(pow) || 0));
  const loss = Math.max(0, Math.trunc(Number(netSanLoss) || 0));

  const newSan = Math.max(0, san - loss);
  const actualLoss = san - newSan;
  const temporaryInsanity = actualLoss >= 5;
  const breakingPointReached =
    actualLoss > 0 && san > bp && newSan <= bp && bp >= 0;
  const nextBreakingPoint = breakingPointReached
    ? Math.max(0, newSan - cleanPow)
    : bp;
  const permanentInsanity = san > 0 && newSan === 0;

  let adaptationUpdate = null;
  let adaptationReset = false;
  let newlyAdapted = false;

  if (
    (source === "violence" || source === "helplessness") &&
    actualLoss >= 1 &&
    adaptations?.[source]
  ) {
    const track = adaptations[source];
    const alreadyAdapted =
      Boolean(track.isAdapted) ||
      Boolean(track.incident1 && track.incident2 && track.incident3);

    if (!alreadyAdapted) {
      if (temporaryInsanity || breakingPointReached) {
        adaptationReset = Boolean(
          track.incident1 || track.incident2 || track.incident3,
        );
        adaptationUpdate = {
          [`system.sanity.adaptations.${source}.incident1`]: false,
          [`system.sanity.adaptations.${source}.incident2`]: false,
          [`system.sanity.adaptations.${source}.incident3`]: false,
        };
      } else {
        const next1 = true;
        const next2 = Boolean(track.incident1);
        const next3 = Boolean(track.incident1 && track.incident2);
        newlyAdapted = next1 && next2 && next3;
        adaptationUpdate = {
          [`system.sanity.adaptations.${source}.incident1`]: next1,
          [`system.sanity.adaptations.${source}.incident2`]: next2,
          [`system.sanity.adaptations.${source}.incident3`]: next3,
        };
      }
    }
  }

  return {
    previousSan: san,
    newSan,
    actualLoss,
    temporaryInsanity,
    breakingPointReached,
    nextBreakingPoint,
    permanentInsanity,
    adaptationUpdate,
    adaptationReset,
    newlyAdapted,
  };
}

/**
 * Complete permanent Adaptation to Violence (-1d6 CHA and -1d6 to each Bond)
 * or Helplessness (-1d6 POW) per Agent's Handbook p. 73.
 *
 * @param {Actor} actor
 * @param {"violence"|"helplessness"} source
 * @returns {Promise<{ statLost: number, statKey: "cha"|"pow" }|null>}
 */
export async function applyPermanentAdaptationCost(actor, source) {
  if (!actor || actor.type !== "agent") return null;
  if (source !== "violence" && source !== "helplessness") return null;

  const roll = new Roll("1d6");
  await roll.evaluate();
  const statLost = Number(roll.total) || 1;
  const statKey = source === "violence" ? "cha" : "pow";
  const currentStat = Number(actor.system?.statistics?.[statKey]?.value) || 0;
  const newStat = Math.max(1, currentStat - statLost);
  const actualStatDelta = currentStat - newStat;

  const actorUpdate = {
    [`system.statistics.${statKey}.value`]: newStat,
    [`system.sanity.adaptations.${source}.incident1`]: true,
    [`system.sanity.adaptations.${source}.incident2`]: true,
    [`system.sanity.adaptations.${source}.incident3`]: true,
  };

  if (statKey === "pow") {
    actorUpdate["system.wp.value"] = Math.min(
      Number(actor.system?.wp?.value) || 0,
      newStat,
    );
  }

  await actor.update(actorUpdate);

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  const titleKey =
    source === "violence"
      ? "DG.Mental.AdaptationCompletedViolenceTitle"
      : "DG.Mental.AdaptationCompletedHelplessnessTitle";
  const bodyKey =
    source === "violence"
      ? "DG.Mental.AdaptationCompletedViolenceBody"
      : "DG.Mental.AdaptationCompletedHelplessnessBody";

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(titleKey)}</b>`,
    content: `<p>${game.i18n.format(bodyKey, {
      loss: actualStatDelta,
      stat: newStat,
    })}</p>`,
  });

  return { statLost: actualStatDelta, statKey };
}

/**
 * Apply Sanity loss to an Agent, with optional Bond Projection, Adaptation tracking,
 * Temporary Insanity & Breaking Point 1-click chat actions, and automatic Acute Disorder
 * Episode trigger detection.
 *
 * @param {Actor} actor
 * @param {object} options
 * @param {number} options.rawSanLoss
 * @param {string} [options.source]
 * @param {string|null} [options.bondId]
 * @param {string} [options.triggerTag]
 * @returns {Promise<object|null>}
 */
export async function applySanityLossToAgent(
  actor,
  { rawSanLoss, source = "general", bondId = null, triggerTag = "" },
) {
  if (!actor || actor.type !== "agent") return null;

  const cleanRawLoss = Math.max(0, Math.trunc(Number(rawSanLoss) || 0));
  let netSanLoss = cleanRawLoss;
  let projectionSummaryHtml = "";
  const actorUpdate = {};

  if (bondId && cleanRawLoss > 0) {
    const bond = actor.items.get(bondId);
    if (bond?.type === "bond") {
      const projRoll = new Roll("1d4");
      await projRoll.evaluate();
      const proj = computeBondProjection({
        sanLoss: cleanRawLoss,
        currentWp: actor.system.wp.value,
        bondScore: bond.system.score,
        projectionRoll: projRoll.total,
      });

      actorUpdate["system.wp.value"] = proj.newWp;
      netSanLoss = proj.netSanLoss;

      if (proj.succeeded) {
        await bond.update({
          "system.score": proj.newBondScore,
          "system.hasBeenDamagedSinceLastHomeScene": true,
        });
        projectionSummaryHtml = `<p>${game.i18n.format(
          "DG.Mental.ProjectionSuccessChat",
          {
            bond: foundry.utils.escapeHTML(bond.name),
            wp: proj.wpSpent,
            saved: proj.sanSaved,
            score: proj.newBondScore,
          },
        )}</p>`;
      } else {
        projectionSummaryHtml = `<p>${game.i18n.format(
          "DG.Mental.ProjectionFailedChat",
          { wp: proj.wpSpent },
        )}</p>`;
      }
    }
  }

  const pow =
    actor.system.statistics.pow.effectiveValue ??
    actor.system.statistics.pow.value;
  const outcome = computeSanityLossOutcome({
    currentSan: actor.system.sanity.value,
    currentBreakingPoint: actor.system.sanity.currentBreakingPoint,
    pow,
    netSanLoss,
    source,
    adaptations: actor.system.sanity.adaptations,
  });

  actorUpdate["system.sanity.value"] = outcome.newSan;
  if (outcome.breakingPointReached) {
    actorUpdate["system.sanity.currentBreakingPoint"] =
      outcome.nextBreakingPoint;
  }
  if (outcome.adaptationUpdate) {
    Object.assign(actorUpdate, outcome.adaptationUpdate);
  }

  await actor.update(actorUpdate);

  const actorUuid = actor.uuid ?? "";
  const notes = [];
  if (projectionSummaryHtml) notes.push(projectionSummaryHtml);

  notes.push(
    `<p>${game.i18n.format("DG.Mental.SanLossAppliedChat", {
      loss: outcome.actualLoss,
      san: outcome.newSan,
      max: actor.system.sanity.max,
    })}</p>`,
  );

  if (outcome.temporaryInsanity) {
    notes.push(
      `<div class="dg-sanity-alert dg-sanity-alert--insanity">
        <b>${game.i18n.localize(
          "DG.Mental.TemporaryInsanityAlertTitle",
        )}</b>: ${game.i18n.localize("DG.Mental.TemporaryInsanityAlertBody")}
        <div class="dg-damage-apply-actions">
          <button type="button" data-action="apply-insanity-reaction" data-condition-id="dg-insanity-flee" data-actor-uuid="${actorUuid}">
            <i class="fas fa-person-running"></i> ${game.i18n.localize(
              "DG.Conditions.Short.InsanityFlee",
            )}
          </button>
          <button type="button" data-action="apply-insanity-reaction" data-condition-id="dg-insanity-struggle" data-actor-uuid="${actorUuid}">
            <i class="fas fa-fist-raised"></i> ${game.i18n.localize(
              "DG.Conditions.Short.InsanityStruggle",
            )}
          </button>
          <button type="button" data-action="apply-insanity-reaction" data-condition-id="dg-insanity-submit" data-actor-uuid="${actorUuid}">
            <i class="fas fa-user-injured"></i> ${game.i18n.localize(
              "DG.Conditions.Short.InsanitySubmit",
            )}
          </button>
          <button type="button" data-action="repress-acute-episode" data-actor-uuid="${actorUuid}">
            <i class="fas fa-hand-fist"></i> ${game.i18n.localize(
              "DG.Mental.RepressInsanityShort",
            )}
          </button>
        </div>
      </div>`,
    );
  }

  if (outcome.breakingPointReached) {
    notes.push(
      `<div class="dg-sanity-alert dg-sanity-alert--bp">
        <b>${game.i18n.localize(
          "DG.Mental.BreakingPointAlertTitle",
        )}</b>: ${game.i18n.format("DG.Mental.BreakingPointAlertBody", {
          bp: outcome.nextBreakingPoint,
        })}
        <div class="dg-damage-apply-actions">
          <button type="button" data-action="browse-disorders-pack">
            <i class="fas fa-book-medical"></i> ${game.i18n.localize(
              "DG.SanityPrompt.BrowseDisordersButton",
            )}
          </button>
        </div>
      </div>`,
    );
  }

  if (outcome.permanentInsanity) {
    notes.push(
      `<div class="dg-sanity-alert dg-sanity-alert--zero"><b>${game.i18n.localize(
        "DG.Mental.PermanentInsanityAlertTitle",
      )}</b>: ${game.i18n.localize(
        "DG.Mental.PermanentInsanityAlertBody",
      )}</div>`,
    );
  }

  if (outcome.adaptationReset) {
    notes.push(
      `<p><em>${game.i18n.localize("DG.Mental.AdaptationResetChat")}</em></p>`,
    );
  }

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize("DG.Mental.SanLossReportTitle")}</b>`,
    content: notes.join(""),
  });

  if (
    outcome.newlyAdapted &&
    (source === "violence" || source === "helplessness")
  ) {
    await applyPermanentAdaptationCost(actor, source);
  }

  // Automatically detect matching dormant Mental Disorders & post Acute Episode Trigger prompt!
  await postDisorderTriggerPrompt(actor, {
    source,
    triggerTag,
    sanLoss: outcome.actualLoss,
    breakingPointReached: outcome.breakingPointReached,
    temporaryInsanity: outcome.temporaryInsanity,
  });

  return outcome;
}

/**
 * Show a compact dialog to apply SAN loss (with threat source & optional Bond Projection).
 *
 * @param {Actor} actor
 * @param {object} [defaults]
 * @param {number} [defaults.sanLoss]
 * @param {string} [defaults.source]
 * @param {string} [defaults.triggerTag]
 */
export async function showApplySanityLossDialog(
  actor,
  { sanLoss = 1, source = "general", triggerTag = "" } = {},
) {
  if (!actor || actor.type !== "agent") return null;

  const { renderTemplate } = foundry.applications.handlebars;
  const bonds = (actor.itemTypes?.bond ?? [])
    .filter((b) => (Number(b.system?.score) || 0) > 0)
    .map((b) => ({
      id: b.id,
      name: b.name,
      score: b.system.score,
    }));

  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/apply-sanity-loss.hbs`,
    {
      sanLoss,
      source,
      currentSan: actor.system.sanity.value,
      currentWp: actor.system.wp.value,
      canProject: actor.system.wp.value >= 2 && bonds.length > 0,
      bonds,
      sources: [
        { id: "general", label: game.i18n.localize("DG.Mental.SourceGeneral") },
        {
          id: "violence",
          label: game.i18n.localize("DG.Mental.Violence"),
        },
        {
          id: "helplessness",
          label: game.i18n.localize("DG.Mental.Helplessness"),
        },
        {
          id: "unnatural",
          label: game.i18n.localize("DG.Skills.unnatural"),
        },
      ],
    },
  );

  const { showDgDialog } = await import("../applications/dg-dialog.js");
  let formPayload = null;
  const confirmed = await showDgDialog({
    modifier: "apply-sanity-loss",
    content,
    window: {
      title: game.i18n.localize("DG.Mental.ApplySanLossDialogTitle"),
    },
    buttons: [
      {
        action: "apply",
        label: game.i18n.localize("DG.Skills.Apply"),
        icon: "fas fa-brain",
        default: true,
        callback: (_event, _button, dialog) => {
          const lossEl = dialog.element.querySelector('[name="sanLoss"]');
          const srcEl = dialog.element.querySelector('[name="source"]');
          const bondEl = dialog.element.querySelector('[name="bondId"]');
          formPayload = {
            rawSanLoss: Math.max(0, Number(lossEl?.value) || 0),
            source: srcEl?.value || "general",
            bondId: bondEl?.value || null,
            triggerTag,
          };
          return true;
        },
      },
    ],
  });

  if (!confirmed || !formPayload) return null;
  return applySanityLossToAgent(actor, formPayload);
}

/**
 * Repress Temporary Insanity or an Acute Disorder Episode by leaning on a Bond
 * (Agent's Handbook p. 74: spend 1d4 WP; if >= 1 WP remains, reduce Bond by same amount
 * and make a SAN check to regain control).
 *
 * @param {Actor} actor
 */
export async function showRepressInsanityDialog(actor) {
  if (!actor || actor.type !== "agent") return null;

  const bonds = (actor.itemTypes?.bond ?? []).filter(
    (b) => (Number(b.system?.score) || 0) > 0,
  );
  if (actor.system.wp.value < 2 || bonds.length === 0) {
    ui.notifications.warn(
      game.i18n.localize("DG.Mental.CannotRepressInsanityWarning"),
    );
    return null;
  }

  const { renderTemplate } = foundry.applications.handlebars;
  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/repress-insanity.hbs`,
    {
      currentWp: actor.system.wp.value,
      currentSan: actor.system.sanity.value,
      bonds: bonds.map((b) => ({
        id: b.id,
        name: b.name,
        score: b.system.score,
      })),
    },
  );

  const { showDgDialog } = await import("../applications/dg-dialog.js");
  let selectedBondId = null;
  const confirmed = await showDgDialog({
    modifier: "repress-insanity",
    content,
    window: {
      title: game.i18n.localize("DG.Mental.RepressInsanityDialogTitle"),
    },
    buttons: [
      {
        action: "repress",
        label: game.i18n.localize("DG.Mental.RepressInsanityAction"),
        icon: "fas fa-hand-fist",
        default: true,
        callback: (_event, _button, dialog) => {
          selectedBondId =
            dialog.element.querySelector('[name="bondId"]')?.value || null;
          return true;
        },
      },
    ],
  });

  if (!confirmed || !selectedBondId) return null;
  const bond = actor.items.get(selectedBondId);
  if (!bond) return null;

  const wpRoll = new Roll("1d4");
  await wpRoll.evaluate();
  const rolled = Number(wpRoll.total) || 1;
  const newWp = Math.max(0, actor.system.wp.value - rolled);
  await actor.update({ "system.wp.value": newWp });

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  if (newWp < 1) {
    await createDGChatMessage({
      actor,
      rollLabel: `<b>${game.i18n.localize(
        "DG.Mental.RepressInsanityDialogTitle",
      )}</b>`,
      content: `<p>${game.i18n.format("DG.Mental.ProjectionFailedChat", {
        wp: rolled,
      })}</p>`,
    });
    return { succeeded: false };
  }

  const bondDelta = Math.min(bond.system.score, rolled);
  const newBondScore = bond.system.score - bondDelta;
  await bond.update({
    "system.score": newBondScore,
    "system.hasBeenDamagedSinceLastHomeScene": true,
  });

  const { DGPercentileRoll } = await import("../roll/roll.js");
  const sanCheck = new DGPercentileRoll(
    "1D100",
    {},
    {
      rollType: "sanity",
      key: "sanity",
      actor,
    },
  );
  await sanCheck.evaluate();
  await sanCheck.toChat();

  const suppressed = Boolean(sanCheck.isSuccess);
  if (suppressed) {
    const activeAcute = (actor.itemTypes?.motivation ?? []).filter(
      (m) => m.system?.acuteEpisode,
    );
    await Promise.all(
      activeAcute.map((m) => m.update({ "system.acuteEpisode": false })),
    );
    // Also clear any active Temporary Insanity status effects
    for (const insanityId of INSANITY_CONDITION_IDS) {
      // eslint-disable-next-line no-await-in-loop
      await toggleActorCondition(actor, insanityId, { active: false });
    }
  }

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.Mental.RepressInsanityDialogTitle",
    )}</b>`,
    content: `<p>${game.i18n.format(
      suppressed
        ? "DG.Mental.RepressInsanitySuccessChat"
        : "DG.Mental.RepressInsanityFailureChat",
      {
        bond: foundry.utils.escapeHTML(bond.name),
        delta: bondDelta,
        score: newBondScore,
      },
    )}</p>`,
  });

  return { succeeded: suppressed };
}

/**
 * Normalize a SAN loss formula string (e.g. `""` -> `"0"`, `"1d6"` -> `"1D6"`).
 *
 * @param {string|number} raw
 * @param {string} fallback
 * @returns {string}
 */
export function normalizeSanLossFormula(raw, fallback = "0") {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return fallback;
  return trimmed.toUpperCase();
}

/**
 * Post an interactive Handler → Player Sanity Check Prompt Card to chat.
 *
 * @param {object} options
 * @param {string} [options.onSuccess]
 * @param {string} [options.onFailure]
 * @param {string} [options.source]
 * @param {string} [options.triggerTag]
 * @param {string} [options.flavor]
 * @param {Actor[]} [options.targetActors]
 * @param {boolean} [options.whisperTargets]
 * @returns {Promise<ChatMessage|object>}
 */
export async function postHandlerSanityPrompt({
  onSuccess = "0",
  onFailure = "1D6",
  source = "violence",
  triggerTag = "",
  flavor = "",
  targetActors = [],
  whisperTargets = false,
} = {}) {
  const cleanSuccess = normalizeSanLossFormula(onSuccess, "0");
  const cleanFailure = normalizeSanLossFormula(onFailure, "0");
  const cleanSource = SANITY_SOURCES.includes(source) ? source : "general";
  const cleanTag = String(triggerTag ?? "").trim();
  const cleanFlavor = String(flavor ?? "").trim();
  const isTriggerOnly = cleanSuccess === "0" && cleanFailure === "0";

  const targets = targetActors
    .filter((a) => a && a.type === "agent")
    .map((a) => ({
      actorId: a.id,
      actorUuid: a.uuid ?? `Actor.${a.id}`,
      name: a.name,
      img: a.img ?? "systems/deltagreen/assets/icons/actor-agent.svg",
      adapted: isAgentAdaptedToSanitySource(a, cleanSource),
    }));

  const promptPayload = {
    onSuccess: cleanSuccess,
    onFailure: cleanFailure,
    source: cleanSource,
    sourceLabel: getSanitySourceLabel(cleanSource),
    triggerTag: cleanTag,
    flavor: cleanFlavor,
    isTriggerOnly,
    targets,
  };

  const { renderTemplate } = foundry.applications.handlebars;
  const html = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/chat/sanity-prompt-card.hbs`,
    promptPayload,
  );

  let whisper = [];
  if (whisperTargets && typeof ChatMessage !== "undefined") {
    const gmIds = (ChatMessage.getWhisperRecipients?.("GM") ?? []).map(
      (u) => u.id,
    );
    const ownerIds = [];
    for (const actor of targetActors) {
      for (const user of game?.users ?? []) {
        if (!user.isGM && actor.testUserPermission?.(user, "OWNER")) {
          ownerIds.push(user.id);
        }
      }
    }
    whisper = [...new Set([...gmIds, ...ownerIds])];
  }

  const msgData = {
    content: html,
    flags: {
      [DG.ID]: {
        sanityPrompt: promptPayload,
      },
    },
  };
  if (whisper.length > 0) {
    msgData.whisper = whisper;
  }

  const message = await ChatMessage.create(msgData);

  // If dispatched purely as a narrative disorder trigger (0/0), surface matching disorder prompts immediately!
  if (isTriggerOnly && cleanTag) {
    for (const agent of targetActors) {
      // eslint-disable-next-line no-await-in-loop
      await postDisorderTriggerPrompt(agent, {
        source: cleanSource,
        triggerTag: cleanTag,
        sanLoss: 0,
      });
    }
  }

  return message;
}

/**
 * Evaluate a player's 1-click Sanity Check response to a Handler Sanity Prompt Card:
 * - Automatically honors Violence/Helplessness Adaptation (auto-success per Agent's Handbook p. 73).
 * - Otherwise rolls `DGPercentileRoll` (`rollType: "sanity"`) via `processDGRoll` (supporting Shift calculator & Sedatives).
 * - Immediately rolls the exact resulting SAN loss (`onSuccess` or `onFailure`) and posts 1-click
 *   "Apply −X SAN" and "Project onto Bond..." actions pre-wired with `source` & `triggerTag`!
 *
 * @param {Actor} actor
 * @param {object} promptData
 * @param {Event|object} [event]
 * @returns {Promise<{ completed: boolean, succeeded: boolean, adapted: boolean, lossTotal: number }>}
 */
export async function resolveSanityPromptForActor(
  actor,
  promptData = {},
  event = {},
) {
  if (!actor || actor.type !== "agent") {
    return { completed: false, succeeded: false, adapted: false, lossTotal: 0 };
  }

  const source = SANITY_SOURCES.includes(promptData.source)
    ? promptData.source
    : "general";
  const sourceLabel = getSanitySourceLabel(source);
  const onSuccess = normalizeSanLossFormula(promptData.onSuccess, "0");
  const onFailure = normalizeSanLossFormula(promptData.onFailure, "1D6");
  const triggerTag = String(promptData.triggerTag ?? "").trim();

  const adapted = isAgentAdaptedToSanitySource(actor, source);
  let succeeded = false;

  if (adapted) {
    succeeded = true;
  } else {
    const { DGPercentileRoll, processDGRoll } = await import("../roll/roll.js");
    const sanRoll = new DGPercentileRoll(
      "1D100",
      {},
      { rollType: "sanity", key: "sanity", actor },
    );
    const completed = await processDGRoll(event, sanRoll);
    if (!completed) {
      return {
        completed: false,
        succeeded: false,
        adapted: false,
        lossTotal: 0,
      };
    }
    succeeded = Boolean(sanRoll.isSuccess);
  }

  const activeFormula = succeeded ? onSuccess : onFailure;
  let lossTotal = 0;
  let rollObj = null;

  if (activeFormula !== "0") {
    if (/^\d+$/.test(activeFormula)) {
      lossTotal = Math.max(0, Number.parseInt(activeFormula) || 0);
    } else {
      rollObj = new Roll(activeFormula);
      await rollObj.evaluate();
      lossTotal = Math.max(0, Math.trunc(Number(rollObj.total) || 0));
    }
  }

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  const actorUuid = actor.uuid ?? "";

  if (lossTotal <= 0) {
    const zeroBody = adapted
      ? game.i18n.format("DG.SanityPrompt.AdaptedAutoSuccessZeroChat", {
          source: foundry.utils.escapeHTML(sourceLabel),
        })
      : game.i18n.format("DG.SanityPrompt.NoSanLossChat", {
          source: foundry.utils.escapeHTML(sourceLabel),
        });
    await createDGChatMessage({
      actor,
      rollLabel: `<b>${game.i18n.localize(
        "DG.Attributes.SAN",
      )} (${foundry.utils.escapeHTML(sourceLabel)})</b>`,
      content: `<p>${zeroBody}</p>`,
    });

    if (triggerTag && !succeeded) {
      await postDisorderTriggerPrompt(actor, {
        source,
        triggerTag,
        sanLoss: 0,
      });
    }

    return { completed: true, succeeded, adapted, lossTotal: 0 };
  }

  const adaptedNote = adapted
    ? `<p><em>${game.i18n.format("DG.SanityPrompt.AdaptedAutoSuccessNote", {
        source: foundry.utils.escapeHTML(sourceLabel),
      })}</em></p>`
    : "";

  const outcomeTitle = succeeded
    ? game.i18n.localize("DG.Roll.Success")
    : game.i18n.localize("DG.Roll.Failure");

  const cardHtml = `
    ${adaptedNote}
    <p>${game.i18n.format("DG.SanityPrompt.RolledLossSummary", {
      outcome: outcomeTitle,
      formula: foundry.utils.escapeHTML(activeFormula),
      loss: lossTotal,
      source: foundry.utils.escapeHTML(sourceLabel),
    })}</p>
    <div class="dg-damage-apply-actions">
      <button type="button"
              data-action="apply-san-loss-direct"
              data-san-loss="${lossTotal}"
              data-san-source="${source}"
              data-trigger-tag="${foundry.utils.escapeHTML(triggerTag)}"
              data-actor-uuid="${actorUuid}">
        <i class="fas fa-bolt"></i> ${game.i18n.format(
          "DG.SanityPrompt.ApplyLossDirectButton",
          { loss: lossTotal },
        )}
      </button>
      <button type="button"
              class="dg-damage-apply-actions__override"
              data-action="apply-san-loss"
              data-san-loss="${lossTotal}"
              data-san-source="${source}"
              data-trigger-tag="${foundry.utils.escapeHTML(triggerTag)}"
              data-actor-uuid="${actorUuid}">
        <i class="fas fa-people-arrows"></i> ${game.i18n.localize(
          "DG.SanityPrompt.ProjectBondButton",
        )}
      </button>
    </div>
  `;

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.Generic.SanDamage",
    )} (${foundry.utils.escapeHTML(sourceLabel)})</b>`,
    content: cardHtml,
    rolls: rollObj ? [rollObj] : undefined,
  });

  return { completed: true, succeeded, adapted, lossTotal };
}

/**
 * Open the Handler Sanity Check Prompt Dialog (`Куратор → Игроки`).
 *
 * @param {object} [defaults]
 * @param {string} [defaults.onSuccess]
 * @param {string} [defaults.onFailure]
 * @param {string} [defaults.source]
 * @param {string} [defaults.triggerTag]
 * @param {string} [defaults.flavor]
 * @returns {Promise<object|null>}
 */
export async function openHandlerSanityPromptDialog(defaults = {}) {
  const allAgents = (game.actors?.contents ?? []).filter(
    (a) => a.type === "agent",
  );
  const playerAgents = allAgents.filter((a) => a.hasPlayerOwner);
  const candidateAgents = playerAgents.length > 0 ? playerAgents : allAgents;

  const targetedAgentIds = new Set();
  for (const tok of game.user?.targets ?? []) {
    if (tok?.actor?.type === "agent") targetedAgentIds.add(tok.actor.id);
  }
  for (const tok of canvas?.tokens?.controlled ?? []) {
    if (tok?.actor?.type === "agent") targetedAgentIds.add(tok.actor.id);
  }

  const agents = candidateAgents.map((a) => ({
    id: a.id,
    name: a.name,
    san: a.system?.sanity?.value ?? 0,
    bp: a.system?.sanity?.currentBreakingPoint ?? 0,
    selected: targetedAgentIds.size > 0 ? targetedAgentIds.has(a.id) : true,
  }));

  const presets = SANITY_PROMPT_PRESETS.map((p) => ({
    ...p,
    label: game.i18n.localize(p.labelKey),
  }));

  const triggerTags = SANITY_TRIGGER_TAGS.map((t) => ({
    id: t.id,
    label: game.i18n.localize(t.labelKey),
  }));

  const initialSource = SANITY_SOURCES.includes(defaults.source)
    ? defaults.source
    : "violence";
  const initialSuccess = normalizeSanLossFormula(defaults.onSuccess, "0");
  const initialFailure = normalizeSanLossFormula(defaults.onFailure, "1D6");
  const initialTriggerTag = String(defaults.triggerTag ?? "").trim();
  const initialFlavor = String(defaults.flavor ?? "").trim();

  const { renderTemplate } = foundry.applications.handlebars;
  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/sanity-check-prompt.hbs`,
    {
      presets,
      sources: [
        { id: "violence", label: game.i18n.localize("DG.Mental.Violence") },
        {
          id: "helplessness",
          label: game.i18n.localize("DG.Mental.Helplessness"),
        },
        { id: "unnatural", label: game.i18n.localize("DG.Skills.unnatural") },
        { id: "general", label: game.i18n.localize("DG.Mental.SourceGeneral") },
      ],
      triggerTags,
      initialSource,
      initialSuccess,
      initialFailure,
      initialTriggerTag,
      initialFlavor,
      agents,
    },
  );

  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );
  let payload = null;

  const confirmed = await showDgDialog({
    modifier: "sanity-check-prompt",
    content,
    window: {
      title: game.i18n.localize("DG.SanityPrompt.DialogTitle"),
    },
    render: (_event, dialog) => {
      const root = getDialogContentRoot(dialog);
      const presetSelect = root?.querySelector?.('[name="presetId"]');
      if (!presetSelect) return;
      presetSelect.addEventListener("change", () => {
        const chosen = SANITY_PROMPT_PRESETS.find(
          (p) => p.id === presetSelect.value,
        );
        if (!chosen) return;
        const srcEl = root.querySelector('[name="source"]');
        const succEl = root.querySelector('[name="onSuccess"]');
        const failEl = root.querySelector('[name="onFailure"]');
        const tagEl = root.querySelector('[name="triggerTag"]');
        if (srcEl) srcEl.value = chosen.source;
        if (succEl) succEl.value = chosen.onSuccess;
        if (failEl) failEl.value = chosen.onFailure;
        if (tagEl) tagEl.value = chosen.triggerTag;
      });
    },
    buttons: [
      {
        action: "send",
        label: game.i18n.localize("DG.SanityPrompt.SendButton"),
        icon: "fas fa-bullhorn",
        default: true,
        callback: (_event, _button, dialog) => {
          const root = getDialogContentRoot(dialog);
          const selectedIds = [
            ...root.querySelectorAll('input[name="agentIds"]:checked'),
          ].map((el) => el.value);
          const targetActors = candidateAgents.filter((a) =>
            selectedIds.includes(a.id),
          );
          payload = {
            source: root.querySelector('[name="source"]')?.value || "violence",
            onSuccess: root.querySelector('[name="onSuccess"]')?.value || "0",
            onFailure: root.querySelector('[name="onFailure"]')?.value || "1D6",
            triggerTag: root.querySelector('[name="triggerTag"]')?.value || "",
            flavor: root.querySelector('[name="flavor"]')?.value || "",
            whisperTargets: Boolean(
              root.querySelector('[name="whisperTargets"]')?.checked,
            ),
            targetActors,
          };
          return true;
        },
      },
    ],
  });

  if (!confirmed || !payload) return null;
  return postHandlerSanityPrompt(payload);
}
