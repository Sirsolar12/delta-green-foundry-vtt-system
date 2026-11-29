import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";

/**
 * Clamp Sanity recovery/loss during a Home Scene Personal Pursuit (Agent's Handbook pp. 77–79).
 * Positive recovery from Home pursuits caps at `Math.min(powX5, sanityMax)` (unless already higher,
 * in which case current SAN is preserved). Losses clamp at 0.
 *
 * @param {object} params
 * @param {number} params.currentSan
 * @param {number} params.powX5
 * @param {number} params.sanityMax
 * @param {number} params.delta
 * @returns {{ newSan: number, appliedDelta: number }}
 */
export function computeHomeSanityChange({
  currentSan,
  powX5,
  sanityMax,
  delta,
}) {
  const san = Math.max(0, Math.trunc(Number(currentSan) || 0));
  const cap = Math.min(
    Math.max(0, Math.trunc(Number(powX5) || 0)),
    Math.max(0, Math.trunc(Number(sanityMax) || 99)),
  );
  const change = Math.trunc(Number(delta) || 0);

  if (change === 0) {
    return { newSan: san, appliedDelta: 0 };
  }
  if (change < 0) {
    const newSan = Math.max(0, san + change);
    return { newSan, appliedDelta: newSan - san };
  }
  if (san >= cap) {
    return { newSan: san, appliedDelta: 0 };
  }
  const newSan = Math.min(cap, san + change);
  return { newSan, appliedDelta: newSan - san };
}

/**
 * Evaluate standard Delta Green d100 success/critical status.
 *
 * @param {number} total
 * @param {number} target
 * @returns {{ isSuccess: boolean, isCritical: boolean }}
 */
export function evaluateHomeD100(total, target) {
  const roll = Math.trunc(Number(total) || 100);
  const parsedTarget = Number(target);
  const tgt = Number.isFinite(parsedTarget)
    ? Math.max(0, Math.trunc(parsedTarget))
    : 0;
  const isSuccess = roll !== 100 && roll <= tgt;
  const isDoubles = roll > 1 && roll < 100 && roll % 11 === 0;
  const isCritical = (roll === 1 && isSuccess) || roll === 100 || isDoubles;
  return { isSuccess, isCritical };
}

async function rollFormulaTotal(formula) {
  const r = new Roll(String(formula));
  await r.evaluate();
  return Number(r.total) || 0;
}

/**
 * Execute a selected Home Scene Personal Pursuit for an Agent and post a full summary to chat.
 *
 * @param {Actor} actor
 * @param {object} form
 */
export async function executeHomePursuit(actor, form) {
  if (!actor || actor.type !== "agent") return null;

  const pursuit = form.pursuit || "fulfill_responsibilities";
  const bond = form.bondId ? actor.items.get(form.bondId) : null;
  const maxBond =
    actor.system.statistics.cha.effectiveValue ??
    actor.system.statistics.cha.value;
  const powX5 = actor.system.statistics.pow.x5;
  const sanityMax = actor.system.sanity.max;
  const lines = [];

  const damageBondBy = async (targetBond, amount) => {
    if (!targetBond || amount <= 0) return 0;
    const before = Number(targetBond.system.score) || 0;
    const after = Math.max(0, before - amount);
    await targetBond.update({ "system.score": after });
    return before - after;
  };

  if (pursuit === "fulfill_responsibilities") {
    const check = await rollFormulaTotal("1d100");
    const target = actor.system.sanity.value;
    const { isSuccess, isCritical } = evaluateHomeD100(check, target);

    lines.push(
      `<p><b>${game.i18n.localize(
        "DG.Home.Pursuits.FulfillResponsibilities",
      )}</b> (d100: <b>${check}</b> / ${target}%)</p>`,
    );

    if (isSuccess) {
      const gain = await rollFormulaTotal("1d6");
      if (bond) {
        const prevScore = Number(bond.system.score) || 0;
        const nextScore = Math.min(maxBond, prevScore + gain);
        const appliedGain = Math.max(0, nextScore - prevScore);
        await bond.update({ "system.score": nextScore });
        lines.push(
          `<p>${game.i18n.format("DG.Home.Chat.BondImproved", {
            bond: foundry.utils.escapeHTML(bond.name),
            delta: appliedGain,
            score: nextScore,
          })}</p>`,
        );
      }
      if (isCritical) {
        const sanRes = computeHomeSanityChange({
          currentSan: actor.system.sanity.value,
          powX5,
          sanityMax,
          delta: 1,
        });
        await actor.update({ "system.sanity.value": sanRes.newSan });
        lines.push(
          `<p>${game.i18n.format("DG.Home.Chat.SanAdjusted", {
            delta: `+${sanRes.appliedDelta}`,
            san: sanRes.newSan,
          })}</p>`,
        );
      }
    } else if (isCritical) {
      const loss = await rollFormulaTotal("1d4");
      if (bond) {
        const lost = await damageBondBy(bond, loss);
        lines.push(
          `<p>${game.i18n.format("DG.Home.Chat.BondReduced", {
            bond: foundry.utils.escapeHTML(bond.name),
            delta: lost,
            score: bond.system.score,
          })}</p>`,
        );
      }
      const sanRes = computeHomeSanityChange({
        currentSan: actor.system.sanity.value,
        powX5,
        sanityMax,
        delta: -1,
      });
      await actor.update({ "system.sanity.value": sanRes.newSan });
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.SanAdjusted", {
          delta: `${sanRes.appliedDelta}`,
          san: sanRes.newSan,
        })}</p>`,
      );
    } else if (bond) {
      const prevScore = Number(bond.system.score) || 0;
      const nextScore = Math.min(maxBond, prevScore + 1);
      const appliedGain = Math.max(0, nextScore - prevScore);
      await bond.update({ "system.score": nextScore });
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.BondImproved", {
          bond: foundry.utils.escapeHTML(bond.name),
          delta: appliedGain,
          score: nextScore,
        })}</p>`,
      );
    }
  } else if (
    pursuit === "back_to_nature" ||
    pursuit === "personal_motivation"
  ) {
    if (bond) {
      const lost = await damageBondBy(bond, 1);
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(bond.name),
          delta: lost,
          score: bond.system.score,
        })}</p>`,
      );
    }
    const check = await rollFormulaTotal("1d100");
    const target = actor.system.sanity.value;
    const { isSuccess, isCritical } = evaluateHomeD100(check, target);

    let sanDelta = 0;
    if (pursuit === "back_to_nature") {
      if (isSuccess) {
        sanDelta = isCritical ? 4 : await rollFormulaTotal("1d4");
      } else {
        sanDelta = isCritical ? -(await rollFormulaTotal("1d4")) : 1;
      }
    } else if (isSuccess) {
      sanDelta = isCritical ? await rollFormulaTotal("1d4") : 1;
    } else {
      sanDelta = isCritical ? -1 : 0;
    }

    const sanRes = computeHomeSanityChange({
      currentSan: actor.system.sanity.value,
      powX5,
      sanityMax,
      delta: sanDelta,
    });
    await actor.update({ "system.sanity.value": sanRes.newSan });
    const titleKey =
      pursuit === "back_to_nature"
        ? "DG.Home.Pursuits.BackToNature"
        : "DG.Home.Pursuits.PersonalMotivation";
    lines.push(
      `<p><b>${game.i18n.localize(
        titleKey,
      )}</b> (d100: <b>${check}</b> / ${target}%) — ${game.i18n.format(
        "DG.Home.Chat.SanAdjusted",
        {
          delta:
            sanRes.appliedDelta >= 0
              ? `+${sanRes.appliedDelta}`
              : `${sanRes.appliedDelta}`,
          san: sanRes.newSan,
        },
      )}</p>`,
    );
  } else if (pursuit === "establish_bond") {
    if (bond) {
      const penalty = await rollFormulaTotal("1d4");
      const lost = await damageBondBy(bond, penalty);
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(bond.name),
          delta: lost,
          score: bond.system.score,
        })}</p>`,
      );
    }
    const target = actor.system.statistics.cha.x5;
    const check = await rollFormulaTotal("1d100");
    const { isSuccess } = evaluateHomeD100(check, target);
    const newBondName =
      String(form.newBondName || "").trim() ||
      game.i18n.localize("DG.Home.DefaultNewBondName");

    if (isSuccess) {
      const score = Math.ceil(maxBond / 2);
      await actor.createEmbeddedDocuments("Item", [
        {
          name: newBondName,
          type: "bond",
          system: {
            score,
            relationship: String(form.newBondRelationship || "").trim(),
          },
        },
      ]);
      lines.push(
        `<p><b>${game.i18n.localize(
          "DG.Home.Pursuits.EstablishBond",
        )}</b> (d100: <b>${check}</b> / ${target}%): ${game.i18n.format(
          "DG.Home.Chat.NewBondCreated",
          {
            bond: foundry.utils.escapeHTML(newBondName),
            score,
          },
        )}</p>`,
      );
    } else {
      lines.push(
        `<p><b>${game.i18n.localize(
          "DG.Home.Pursuits.EstablishBond",
        )}</b> (d100: <b>${check}</b> / ${target}%): ${game.i18n.localize(
          "DG.Roll.Failure",
        )}</p>`,
      );
    }
  } else if (pursuit === "therapy_lie" || pursuit === "therapy_truth") {
    if (bond) {
      const lost = await damageBondBy(bond, 1);
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(bond.name),
          delta: lost,
          score: bond.system.score,
        })}</p>`,
      );
    }
    const isTruth = pursuit === "therapy_truth";
    const target = isTruth ? Math.max(1, actor.system.sanity.value) : 50;
    const check = await rollFormulaTotal("1d100");
    const { isSuccess, isCritical } = evaluateHomeD100(check, target);

    let sanDelta = 0;
    if (isSuccess) {
      if (isTruth) {
        sanDelta = isCritical ? 6 : await rollFormulaTotal("1d6");
      } else {
        sanDelta = isCritical ? 4 : await rollFormulaTotal("1d4");
      }
    } else {
      sanDelta = isCritical ? -1 : 1;
    }

    const sanRes = computeHomeSanityChange({
      currentSan: actor.system.sanity.value,
      powX5,
      sanityMax,
      delta: sanDelta,
    });
    await actor.update({ "system.sanity.value": sanRes.newSan });

    const labelKey = isTruth
      ? "DG.Home.Pursuits.TherapyTruth"
      : "DG.Home.Pursuits.TherapyLie";
    lines.push(
      `<p><b>${game.i18n.localize(
        labelKey,
      )}</b> (d100: <b>${check}</b> / ${target}%) — ${game.i18n.format(
        "DG.Home.Chat.SanAdjusted",
        {
          delta:
            sanRes.appliedDelta >= 0
              ? `+${sanRes.appliedDelta}`
              : `${sanRes.appliedDelta}`,
          san: sanRes.newSan,
        },
      )}</p>`,
    );

    if (isSuccess && isCritical) {
      const uncured = (actor.itemTypes?.motivation ?? []).find(
        (m) =>
          m.system?.crossedOut &&
          m.system?.disorder &&
          !m.system?.disorderCured,
      );
      if (uncured) {
        await uncured.update({
          "system.disorderCured": true,
          "system.acuteEpisode": false,
        });
        lines.push(
          `<p><b>${game.i18n.format("DG.Home.Chat.DisorderCured", {
            disorder: foundry.utils.escapeHTML(uncured.system.disorder),
          })}</b></p>`,
        );
      }
    }
  } else if (pursuit === "improve_skill_or_stat") {
    if (bond) {
      const lost = await damageBondBy(bond, 1);
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(bond.name),
          delta: lost,
          score: bond.system.score,
        })}</p>`,
      );
    }

    const targetId = form.improveTarget || "stat:int";
    const check = await rollFormulaTotal("1d100");
    if (targetId.startsWith("stat:")) {
      const statKey = targetId.slice(5);
      const stat = actor.system.statistics[statKey];
      const target = stat?.x5 ?? 50;
      const { isSuccess } = evaluateHomeD100(check, target);
      if (!isSuccess) {
        const nextVal = Math.min(18, (Number(stat?.value) || 10) + 1);
        await actor.update({ [`system.statistics.${statKey}.value`]: nextVal });
        lines.push(
          `<p><b>${game.i18n.localize(
            "DG.Home.Pursuits.ImproveSkillOrStat",
          )}</b> (${game.i18n.localize(
            `DG.Attributes.${statKey}`,
          )} d100: <b>${check}</b> > ${target}%): <b>+1 → ${nextVal}</b></p>`,
        );
      } else {
        lines.push(
          `<p><b>${game.i18n.localize(
            "DG.Home.Pursuits.ImproveSkillOrStat",
          )}</b> (${game.i18n.localize(
            `DG.Attributes.${statKey}`,
          )} d100: <b>${check}</b> ≤ ${target}%): ${game.i18n.localize(
            "DG.Home.Chat.ImprovementNoGain",
          )}</p>`,
        );
      }
    } else if (targetId.startsWith("skill:")) {
      const skillKey = targetId.slice(6);
      const skill = actor.system.skills[skillKey];
      const target = skill?.proficiency ?? 0;
      const { isSuccess } = evaluateHomeD100(check, target);
      if (!isSuccess) {
        const gain = await rollFormulaTotal("1d10");
        const nextVal = Math.min(99, target + gain);
        await actor.update({
          [`system.skills.${skillKey}.proficiency`]: nextVal,
        });
        lines.push(
          `<p><b>${game.i18n.localize(
            "DG.Home.Pursuits.ImproveSkillOrStat",
          )}</b> (${game.i18n.localize(
            `DG.Skills.${skillKey}`,
          )} d100: <b>${check}</b> > ${target}%): <b>+${gain}% → ${nextVal}%</b></p>`,
        );
      } else {
        lines.push(
          `<p><b>${game.i18n.localize(
            "DG.Home.Pursuits.ImproveSkillOrStat",
          )}</b> (${game.i18n.localize(
            `DG.Skills.${skillKey}`,
          )} d100: <b>${check}</b> ≤ ${target}%): ${game.i18n.localize(
            "DG.Home.Chat.ImprovementNoGain",
          )}</p>`,
        );
      }
    }
  } else if (pursuit === "stay_on_case") {
    if (bond) {
      const lost = await damageBondBy(bond, 1);
      lines.push(
        `<p>${game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(bond.name),
          delta: lost,
          score: bond.system.score,
        })}</p>`,
      );
    }
    const sanShift = await rollFormulaTotal("1d6 - 3");
    const sanRes = computeHomeSanityChange({
      currentSan: actor.system.sanity.value,
      powX5,
      sanityMax,
      delta: sanShift,
    });
    await actor.update({ "system.sanity.value": sanRes.newSan });
    lines.push(
      `<p><b>${game.i18n.localize(
        "DG.Home.Pursuits.StayOnCase",
      )}</b>: ${game.i18n.format("DG.Home.Chat.StayOnCaseResult", {
        delta:
          sanRes.appliedDelta >= 0
            ? `+${sanRes.appliedDelta}`
            : `${sanRes.appliedDelta}`,
        san: sanRes.newSan,
      })}</p>`,
    );
  }

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize("DG.Home.DialogTitle")}</b>`,
    content: lines.join(""),
  });
  return true;
}

/**
 * Open the interactive Between-Missions "Home" Personal Pursuit dialog.
 *
 * @param {Actor} actor
 */
export async function showHomePursuitDialog(actor) {
  if (!actor || actor.type !== "agent") return null;

  const { renderTemplate } = foundry.applications.handlebars;
  const { showDgDialog } = await import("../applications/dg-dialog.js");

  const bonds = (actor.itemTypes?.bond ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    score: b.system.score,
  }));

  const improveTargets = [
    ...DG.statistics.map((stat) => ({
      id: `stat:${stat}`,
      label: `${game.i18n.localize(`DG.Attributes.${stat}`)} (${
        actor.system.statistics[stat]?.value ?? 10
      })`,
    })),
    ...DG.skills
      .filter((k) => k !== "unnatural")
      .map((k) => ({
        id: `skill:${k}`,
        label: `${game.i18n.localize(`DG.Skills.${k}`)} (${
          actor.system.skills[k]?.proficiency ?? 0
        }%)`,
      })),
  ];

  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/home-pursuit.hbs`,
    {
      bonds,
      improveTargets,
      pursuits: [
        {
          id: "fulfill_responsibilities",
          label: game.i18n.localize("DG.Home.Pursuits.FulfillResponsibilities"),
        },
        {
          id: "back_to_nature",
          label: game.i18n.localize("DG.Home.Pursuits.BackToNature"),
        },
        {
          id: "establish_bond",
          label: game.i18n.localize("DG.Home.Pursuits.EstablishBond"),
        },
        {
          id: "therapy_lie",
          label: game.i18n.localize("DG.Home.Pursuits.TherapyLie"),
        },
        {
          id: "therapy_truth",
          label: game.i18n.localize("DG.Home.Pursuits.TherapyTruth"),
        },
        {
          id: "improve_skill_or_stat",
          label: game.i18n.localize("DG.Home.Pursuits.ImproveSkillOrStat"),
        },
        {
          id: "personal_motivation",
          label: game.i18n.localize("DG.Home.Pursuits.PersonalMotivation"),
        },
        {
          id: "stay_on_case",
          label: game.i18n.localize("DG.Home.Pursuits.StayOnCase"),
        },
      ],
    },
  );

  let formPayload = null;
  const confirmed = await showDgDialog({
    modifier: "home-pursuit",
    content,
    window: {
      title: game.i18n.localize("DG.Home.DialogTitle"),
    },
    position: { width: 520 },
    buttons: [
      {
        action: "execute",
        label: game.i18n.localize("DG.Home.ExecuteButton"),
        icon: "fas fa-house",
        default: true,
        callback: (_event, _button, dialog) => {
          const el = dialog.element;
          formPayload = {
            pursuit: el.querySelector('[name="pursuit"]')?.value,
            bondId: el.querySelector('[name="bondId"]')?.value || null,
            newBondName: el.querySelector('[name="newBondName"]')?.value || "",
            newBondRelationship:
              el.querySelector('[name="newBondRelationship"]')?.value || "",
            improveTarget:
              el.querySelector('[name="improveTarget"]')?.value || "stat:int",
          };
          return true;
        },
      },
    ],
  });

  if (!confirmed || !formPayload) return null;
  return executeHomePursuit(actor, formPayload);
}
