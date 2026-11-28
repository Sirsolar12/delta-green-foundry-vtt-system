import { BASE_TEMPLATE_PATH } from "../config/index.js";

export const SANITY_SOURCES = /** @type {const} */ ([
  "general",
  "violence",
  "helplessness",
  "unnatural",
]);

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

  // Note: DeltaGreenActor._onUpdate shifts Bonds automatically when CHA changes (#285),
  // so updating CHA by -actualStatDelta automatically reduces every Bond by that same amount!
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
 * Temporary Insanity & Breaking Point detection, and chat report.
 *
 * @param {Actor} actor
 * @param {object} options
 * @param {number} options.rawSanLoss
 * @param {string} [options.source]
 * @param {string|null} [options.bondId]
 * @returns {Promise<object|null>}
 */
export async function applySanityLossToAgent(
  actor,
  { rawSanLoss, source = "general", bondId = null },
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
      `<div class="dg-sanity-alert dg-sanity-alert--insanity"><b>${game.i18n.localize(
        "DG.Mental.TemporaryInsanityAlertTitle",
      )}</b>: ${game.i18n.localize(
        "DG.Mental.TemporaryInsanityAlertBody",
      )}</div>`,
    );
  }

  if (outcome.breakingPointReached) {
    notes.push(
      `<div class="dg-sanity-alert dg-sanity-alert--bp"><b>${game.i18n.localize(
        "DG.Mental.BreakingPointAlertTitle",
      )}</b>: ${game.i18n.format("DG.Mental.BreakingPointAlertBody", {
        bp: outcome.nextBreakingPoint,
      })}</div>`,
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

  return outcome;
}

/**
 * Show a compact dialog to apply SAN loss (with threat source & optional Bond Projection).
 *
 * @param {Actor} actor
 * @param {object} [defaults]
 * @param {number} [defaults.sanLoss]
 * @param {string} [defaults.source]
 */
export async function showApplySanityLossDialog(
  actor,
  { sanLoss = 1, source = "general" } = {},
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
