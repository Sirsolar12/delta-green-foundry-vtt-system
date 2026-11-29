import { BASE_TEMPLATE_PATH } from "../config/index.js";

export const EXPENSE_CATEGORIES = Object.freeze([
  "incidental",
  "standard",
  "unusual",
  "major",
  "extreme",
]);

/**
 * Compute modifier and target rating for an Official Requisition roll (Agent's Handbook pp. 86–88).
 *
 * @param {object} params
 * @param {number} params.baseSkill - Bureaucracy or Military Science rating
 * @param {"incidental"|"standard"|"unusual"|"major"|"extreme"} params.expense
 * @param {"low"|"normal"|"high"} [params.priority]
 * @returns {{ autoSuccess: boolean, modifier: number, target: number }}
 */
export function computeOfficialRequisitionTarget({
  baseSkill,
  expense,
  priority = "normal",
}) {
  if (expense === "incidental") {
    return { autoSuccess: true, modifier: 0, target: 100 };
  }

  let expenseMod = 0;
  if (expense === "major") expenseMod = -20;
  else if (expense === "extreme") expenseMod = -40;

  let priorityMod = 0;
  if (priority === "low") priorityMod = -20;
  else if (priority === "high") priorityMod = 20;

  const modifier = expenseMod + priorityMod;
  const target = Math.max(0, Math.min(99, (Number(baseSkill) || 0) + modifier));
  return { autoSuccess: false, modifier, target };
}

/**
 * Compute target rating for Black Market / Restricted Item sourcing (Criminology).
 *
 * @param {object} params
 * @param {number} params.criminology
 * @param {"incidental"|"standard"|"unusual"|"major"|"extreme"} params.expense
 * @returns {{ modifier: number, target: number }}
 */
export function computeBlackMarketTarget({ criminology, expense }) {
  let modifier = 0;
  if (expense === "unusual") modifier = -10;
  else if (expense === "major") modifier = -20;
  else if (expense === "extreme") modifier = -40;

  const target = Math.max(
    0,
    Math.min(99, (Number(criminology) || 0) + modifier),
  );
  return { modifier, target };
}

/**
 * Compute Bond strain for Spending Own Money (Agent's Handbook p. 89).
 *
 * @param {object} params
 * @param {"incidental"|"standard"|"unusual"|"major"|"extreme"} params.expense
 * @param {boolean} params.isWealthy - Wealthy profession shifts effective category / grants +20%
 * @param {boolean} params.rollPassed - Result of INTx5 or Accounting check (when applicable)
 * @param {number} [params.d4Primary] - Pre-rolled 1d4 for primary Bond on failed Major / Extreme
 * @returns {{
 *   needsRoll: boolean,
 *   rollBonus: number,
 *   acquired: boolean,
 *   primaryBondLoss: number,
 *   otherBondsLoss: number
 * }}
 */
export function computePersonalFundsOutcome({
  expense,
  isWealthy = false,
  rollPassed = true,
  d4Primary = 2,
}) {
  const safeD4 = Math.max(1, Math.trunc(Number(d4Primary) || 1));

  if (expense === "incidental") {
    return {
      needsRoll: false,
      rollBonus: 0,
      acquired: true,
      primaryBondLoss: 0,
      otherBondsLoss: 0,
    };
  }

  if (expense === "standard") {
    return {
      needsRoll: true,
      rollBonus: isWealthy ? 20 : 0,
      acquired: true,
      primaryBondLoss: rollPassed ? 0 : 1,
      otherBondsLoss: 0,
    };
  }

  if (expense === "unusual") {
    if (isWealthy) {
      return {
        needsRoll: true,
        rollBonus: 0,
        acquired: true,
        primaryBondLoss: rollPassed ? 0 : 1,
        otherBondsLoss: 0,
      };
    }
    return {
      needsRoll: false,
      rollBonus: 0,
      acquired: true,
      primaryBondLoss: 1,
      otherBondsLoss: 0,
    };
  }

  if (expense === "major") {
    return {
      needsRoll: true,
      rollBonus: isWealthy ? 20 : 0,
      acquired: true,
      primaryBondLoss: rollPassed ? 1 : safeD4,
      otherBondsLoss: 1,
    };
  }

  // Extreme
  return {
    needsRoll: false,
    rollBonus: 0,
    acquired: true,
    primaryBondLoss: safeD4,
    otherBondsLoss: safeD4,
  };
}

/**
 * Compute outcome of Calling In a Favor from a Bond (Agent's Handbook p. 89).
 *
 * @param {object} params
 * @param {"incidental"|"standard"|"unusual"|"major"|"extreme"} params.expense
 * @param {boolean} params.rollPassed - Result of CHAx5 check (-20% on Extreme)
 * @param {number} [params.d4Roll]
 * @param {number} [params.d6Roll]
 * @returns {{ rollModifier: number, acquired: boolean, bondLoss: number }}
 */
export function computeFavorOutcome({
  expense,
  rollPassed,
  d4Roll = 2,
  d6Roll = 3,
}) {
  const safeD4 = Math.max(1, Math.trunc(Number(d4Roll) || 1));
  const safeD6 = Math.max(1, Math.trunc(Number(d6Roll) || 1));

  if (expense === "incidental") {
    return { rollModifier: 0, acquired: true, bondLoss: 0 };
  }
  if (expense === "standard") {
    return {
      rollModifier: 0,
      acquired: rollPassed,
      bondLoss: rollPassed ? 0 : 1,
    };
  }
  if (expense === "unusual") {
    return {
      rollModifier: 0,
      acquired: rollPassed,
      bondLoss: 1,
    };
  }
  if (expense === "major") {
    return {
      rollModifier: 0,
      acquired: rollPassed,
      bondLoss: rollPassed ? 1 : safeD4,
    };
  }
  return {
    rollModifier: -20,
    acquired: rollPassed,
    bondLoss: rollPassed ? safeD4 : safeD6,
  };
}

/**
 * Check d100 success & critical status.
 *
 * @param {number} total
 * @param {number} target
 * @returns {{ isSuccess: boolean, isCritical: boolean }}
 */
function evalD100(total, target) {
  const roll = Math.trunc(Number(total) || 100);
  const parsedTarget = Number(target);
  const tgt = Number.isFinite(parsedTarget)
    ? Math.max(0, Math.trunc(parsedTarget))
    : 0;
  const isSuccess = roll !== 100 && roll <= tgt;
  const isCritical =
    (roll === 1 && isSuccess) ||
    roll === 100 ||
    (roll > 1 && roll < 100 && roll % 11 === 0);
  return { isSuccess, isCritical };
}

/**
 * Execute an equipment requisition / acquisition attempt and post a chat report.
 *
 * @param {Actor} actor
 * @param {object} options
 * @param {string} [options.itemName]
 * @param {"official"|"personal_funds"|"favor"|"black_market"} options.channel
 * @param {"incidental"|"standard"|"unusual"|"major"|"extreme"} options.expense
 * @param {"low"|"normal"|"high"} [options.priority]
 * @param {"bureaucracy"|"military"|"accounting"|"int"} [options.skillChoice]
 * @param {boolean} [options.isWealthy]
 * @param {boolean} [options.coverTracks]
 * @param {string} [options.bondId]
 */
export async function executeGearRequisition(
  actor,
  {
    itemName = "",
    channel = "official",
    expense = "standard",
    priority = "normal",
    skillChoice = "bureaucracy",
    isWealthy = false,
    coverTracks = false,
    bondId = "",
  } = {},
) {
  if (!actor || actor.type !== "agent") return null;

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  const lines = [];
  const rolls = [];
  const labelItem =
    itemName.trim() || game.i18n.localize("DG.Requisition.DefaultItemName");
  const escapedItem = foundry.utils.escapeHTML(labelItem);

  const nonDgBonds = actor.items.filter(
    (i) =>
      i.type === "bond" &&
      (Number(i.system?.score) || 0) > 0 &&
      !/дельта\s*грин|delta\s*green/i.test(i.name ?? ""),
  );
  const primaryBond =
    nonDgBonds.find((b) => b.id === bondId) ?? nonDgBonds[0] ?? null;

  if (channel === "official") {
    const milSkills = Object.values(actor.system?.typedSkills ?? {}).filter(
      (s) => s?.group === "MilitaryScience",
    );
    const highestMil = milSkills.reduce(
      (acc, s) => Math.max(acc, Number(s?.proficiency) || 0),
      0,
    );
    const baseSkill =
      skillChoice === "military" && highestMil > 0
        ? highestMil
        : Number(actor.system?.skills?.bureaucracy?.proficiency ?? 10);

    const { autoSuccess, target } = computeOfficialRequisitionTarget({
      baseSkill,
      expense,
      priority,
    });

    if (autoSuccess) {
      lines.push(
        game.i18n.format("DG.Requisition.Chat.OfficialAuto", {
          item: escapedItem,
        }),
      );
    } else {
      const reqRoll = await new Roll("1d100").evaluate();
      rolls.push(reqRoll);
      const { isSuccess, isCritical } = evalD100(reqRoll.total, target);
      lines.push(
        game.i18n.format(
          isSuccess
            ? "DG.Requisition.Chat.OfficialSuccess"
            : "DG.Requisition.Chat.OfficialFailure",
          {
            item: escapedItem,
            roll: reqRoll.total,
            target,
          },
        ),
      );
      if (!isSuccess && isCritical) {
        lines.push(
          `<b>${game.i18n.localize("DG.Requisition.Chat.AuditAlert")}</b>`,
        );
      }
    }

    if (coverTracks && expense !== "incidental") {
      const accTarget = Number(
        actor.system?.skills?.accounting?.proficiency ?? 10,
      );
      const coverRoll = await new Roll("1d100").evaluate();
      rolls.push(coverRoll);
      const { isSuccess: coverOk } = evalD100(coverRoll.total, accTarget);
      lines.push(
        game.i18n.format(
          coverOk
            ? "DG.Requisition.Chat.CoverTracksSuccess"
            : "DG.Requisition.Chat.CoverTracksFailure",
          { roll: coverRoll.total, target: accTarget },
        ),
      );
    }
  } else if (channel === "personal_funds") {
    const intX5 = Number(actor.system?.statistics?.int?.x5 ?? 50);
    const acc = Number(actor.system?.skills?.accounting?.proficiency ?? 10);
    const baseRating = Math.max(intX5, acc);
    const preCheck = computePersonalFundsOutcome({
      expense,
      isWealthy,
      rollPassed: true,
    });

    let rollPassed = true;
    if (preCheck.needsRoll) {
      const target = Math.min(99, baseRating + preCheck.rollBonus);
      const finRoll = await new Roll("1d100").evaluate();
      rolls.push(finRoll);
      rollPassed = finRoll.total <= target && finRoll.total !== 100;
      lines.push(
        game.i18n.format("DG.Requisition.Chat.PersonalRoll", {
          roll: finRoll.total,
          target,
        }),
      );
    }

    let d4Val = 1;
    if ((expense === "major" && !rollPassed) || expense === "extreme") {
      const d4Roll = await new Roll("1d4").evaluate();
      rolls.push(d4Roll);
      d4Val = d4Roll.total;
    }

    const outcome = computePersonalFundsOutcome({
      expense,
      isWealthy,
      rollPassed,
      d4Primary: d4Val,
    });

    lines.push(
      game.i18n.format("DG.Requisition.Chat.PersonalAcquired", {
        item: escapedItem,
      }),
    );

    if (primaryBond && outcome.primaryBondLoss > 0) {
      const nextScore = Math.max(
        0,
        (Number(primaryBond.system.score) || 0) - outcome.primaryBondLoss,
      );
      await primaryBond.update({
        "system.score": nextScore,
        "system.hasBeenDamagedSinceLastHomeScene": true,
      });
      lines.push(
        game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(primaryBond.name),
          delta: outcome.primaryBondLoss,
          score: nextScore,
        }),
      );
    }

    if (outcome.otherBondsLoss > 0) {
      const otherBonds = nonDgBonds.filter((b) => b.id !== primaryBond?.id);
      await Promise.all(
        otherBonds.map((b) => {
          const next = Math.max(
            0,
            (Number(b.system.score) || 0) - outcome.otherBondsLoss,
          );
          return b.update({
            "system.score": next,
            "system.hasBeenDamagedSinceLastHomeScene": true,
          });
        }),
      );
      if (otherBonds.length > 0) {
        lines.push(
          game.i18n.format("DG.Requisition.Chat.OtherBondsReduced", {
            delta: outcome.otherBondsLoss,
            count: otherBonds.length,
          }),
        );
      }
    }
  } else if (channel === "favor") {
    const chaX5 = Number(actor.system?.statistics?.cha?.x5 ?? 50);
    const mod = expense === "extreme" ? -20 : 0;
    const target = Math.max(0, Math.min(99, chaX5 + mod));
    const favRoll = await new Roll("1d100").evaluate();
    rolls.push(favRoll);
    const rollPassed = favRoll.total <= target && favRoll.total !== 100;

    let d4Val = 1;
    let d6Val = 1;
    if (
      (expense === "major" && !rollPassed) ||
      (expense === "extreme" && rollPassed)
    ) {
      const r4 = await new Roll("1d4").evaluate();
      rolls.push(r4);
      d4Val = r4.total;
    } else if (expense === "extreme" && !rollPassed) {
      const r6 = await new Roll("1d6").evaluate();
      rolls.push(r6);
      d6Val = r6.total;
    }

    const outcome = computeFavorOutcome({
      expense,
      rollPassed,
      d4Roll: d4Val,
      d6Roll: d6Val,
    });

    lines.push(
      game.i18n.format(
        outcome.acquired
          ? "DG.Requisition.Chat.FavorSuccess"
          : "DG.Requisition.Chat.FavorFailure",
        { item: escapedItem, roll: favRoll.total, target },
      ),
    );

    if (primaryBond && outcome.bondLoss > 0) {
      const nextScore = Math.max(
        0,
        (Number(primaryBond.system.score) || 0) - outcome.bondLoss,
      );
      await primaryBond.update({
        "system.score": nextScore,
        "system.hasBeenDamagedSinceLastHomeScene": true,
      });
      lines.push(
        game.i18n.format("DG.Home.Chat.BondReduced", {
          bond: foundry.utils.escapeHTML(primaryBond.name),
          delta: outcome.bondLoss,
          score: nextScore,
        }),
      );
    }
  } else if (channel === "black_market") {
    const crim = Number(actor.system?.skills?.criminology?.proficiency ?? 10);
    const { target } = computeBlackMarketTarget({
      criminology: crim,
      expense,
    });
    const bmRoll = await new Roll("1d100").evaluate();
    rolls.push(bmRoll);
    const { isSuccess, isCritical } = evalD100(bmRoll.total, target);
    lines.push(
      game.i18n.format(
        isSuccess
          ? "DG.Requisition.Chat.BlackMarketSuccess"
          : "DG.Requisition.Chat.BlackMarketFailure",
        { item: escapedItem, roll: bmRoll.total, target },
      ),
    );
    if (!isSuccess && isCritical) {
      lines.push(
        `<b>${game.i18n.localize("DG.Requisition.Chat.StingAlert")}</b>`,
      );
    }
  }

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize("DG.Requisition.DialogTitle")}</b>`,
    content: `<ul class="dg-applied-damage-list">${lines
      .map((l) => `<li>${l}</li>`)
      .join("")}</ul>`,
    rolls,
  });

  return true;
}

/**
 * Open the Equipment Requisition & Acquisition dialog for an Agent.
 *
 * @param {Actor} actor
 * @param {object} [defaults]
 * @param {string} [defaults.itemName]
 * @param {string} [defaults.expense]
 */
export async function showRequisitionDialog(
  actor,
  { itemName = "", expense = "standard" } = {},
) {
  if (!actor || actor.type !== "agent") return null;

  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );
  const { renderTemplate } = foundry.applications.handlebars;

  const bonds = actor.items
    .filter(
      (i) =>
        i.type === "bond" &&
        (Number(i.system?.score) || 0) > 0 &&
        !/дельта\s*грин|delta\s*green/i.test(i.name ?? ""),
    )
    .map((b) => ({
      id: b.id,
      label: `${b.name} (${b.system.score})`,
    }));

  const normalizedExpense = EXPENSE_CATEGORIES.includes(
    String(expense).toLowerCase(),
  )
    ? String(expense).toLowerCase()
    : "standard";

  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/requisition-gear.hbs`,
    {
      itemName,
      defaultExpense: normalizedExpense,
      bonds,
      hasBonds: bonds.length > 0,
    },
  );

  return showDgDialog({
    content,
    window: {
      title: game.i18n.localize("DG.Requisition.DialogTitle"),
    },
    position: { width: 470 },
    buttons: [
      {
        action: "execute",
        label: game.i18n.localize("DG.Requisition.ExecuteButton"),
        icon: "fas fa-file-signature",
        default: true,
        callback: async (_event, _button, dialog) => {
          const root = getDialogContentRoot(dialog);
          const enteredItem =
            root?.querySelector('[name="itemName"]')?.value ?? "";
          const channel =
            root?.querySelector('[name="channel"]')?.value ?? "official";
          const chosenExpense =
            root?.querySelector('[name="expense"]')?.value ?? "standard";
          const priority =
            root?.querySelector('[name="priority"]')?.value ?? "normal";
          const skillChoice =
            root?.querySelector('[name="skillChoice"]')?.value ?? "bureaucracy";
          const isWealthy = Boolean(
            root?.querySelector('[name="isWealthy"]')?.checked,
          );
          const coverTracks = Boolean(
            root?.querySelector('[name="coverTracks"]')?.checked,
          );
          const bondId = root?.querySelector('[name="bondId"]')?.value ?? "";

          await executeGearRequisition(actor, {
            itemName: enteredItem,
            channel,
            expense: chosenExpense,
            priority,
            skillChoice,
            isWealthy,
            coverTracks,
            bondId,
          });
        },
      },
      {
        action: "cancel",
        label: game.i18n.localize("DG.Attributes.Cancel"),
        icon: "fas fa-ban",
      },
    ],
  });
}
