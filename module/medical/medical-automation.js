import { BASE_TEMPLATE_PATH } from "../config/index.js";
import {
  consumeGearUseAfterRoll,
  findAvailableMedicalGear,
} from "../gear/gear-automation.js";
import { syncActorHealthStatuses } from "./health-status-sync.js";

/**
 * Pure helper evaluating physical trauma alerts when an Agent or NPC loses HP (pp. 54–55).
 *
 * @param {object} params
 * @param {number} params.previousHp
 * @param {number} params.newHp
 * @param {number} [params.conScore]
 * @returns {{
 *   hpLost: number,
 *   resetFirstAid: boolean,
 *   isDead: boolean,
 *   resuscitationMinutes: number,
 *   isUnconscious: boolean,
 *   needsPermanentInjuryCheck: boolean,
 *   isAutoStunned: boolean
 * }}
 */
export function evaluatePhysicalDamageAlerts({
  previousHp,
  newHp,
  conScore = 10,
}) {
  const prev = Math.max(0, Number(previousHp) || 0);
  const next = Math.max(0, Number(newHp) || 0);
  const hpLost = Math.max(0, prev - next);
  const resetFirstAid = hpLost > 0;
  const isDead = prev > 0 && next === 0;
  const resuscitationMinutes = Math.max(1, Math.trunc(Number(conScore) || 10));
  const isUnconscious = next > 0 && next <= 2;
  const needsPermanentInjuryCheck = hpLost > 0 && next > 0 && next <= 2;
  const isAutoStunned = prev > 0 && next > 2 && hpLost >= Math.ceil(prev / 2);

  return {
    hpLost,
    resetFirstAid,
    isDead,
    resuscitationMinutes,
    isUnconscious,
    needsPermanentInjuryCheck,
    isAutoStunned,
  };
}

/**
 * Pure helper computing HP delta from a medical procedure roll (Agent's Handbook p. 55).
 *
 * @param {object} params
 * @param {"first_aid"|"resuscitation"|"hospital"|"convalescence"} params.mode
 * @param {boolean} params.isSuccess
 * @param {boolean} params.isCritical
 * @param {number} [params.d4Roll] - Result of 1d4 roll
 * @param {number} [params.critD4Roll] - Result of 2d4 roll on critical First Aid / Hospital / Resuscitation
 * @returns {{ hpDelta: number, markFirstAidAttempted: boolean }}
 */
export function computeMedicalHealingOutcome({
  mode,
  isSuccess,
  isCritical,
  d4Roll = 2,
  critD4Roll = 5,
}) {
  const safeD4 = Math.max(1, Math.trunc(Number(d4Roll) || 1));
  const safeCrit = Math.max(2, Math.trunc(Number(critD4Roll) || safeD4 * 2));

  if (mode === "first_aid") {
    if (isSuccess) {
      return {
        hpDelta: isCritical ? safeCrit : safeD4,
        markFirstAidAttempted: true,
      };
    }
    return {
      hpDelta: isCritical ? -safeD4 : 0,
      markFirstAidAttempted: true,
    };
  }

  if (mode === "resuscitation") {
    if (isSuccess) {
      return {
        hpDelta: isCritical ? safeCrit : safeD4,
        markFirstAidAttempted: true,
      };
    }
    return { hpDelta: 0, markFirstAidAttempted: true };
  }

  if (mode === "hospital") {
    if (isSuccess) {
      return {
        hpDelta: isCritical ? safeCrit : safeD4,
        markFirstAidAttempted: false,
      };
    }
    return {
      hpDelta: isCritical ? -safeD4 : 0,
      markFirstAidAttempted: false,
    };
  }

  // convalescence (daily CONx5)
  if (isSuccess) {
    return {
      hpDelta: isCritical ? safeD4 : 1,
      markFirstAidAttempted: false,
    };
  }
  return {
    hpDelta: isCritical ? -1 : 0,
    markFirstAidAttempted: false,
  };
}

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
 * Execute a Medical / Trauma procedure on an Agent (`first_aid`, `resuscitation`, `hospital`, `convalescence`, `permanent_injury`).
 *
 * @param {Actor} actor
 * @param {object} options
 * @param {"first_aid"|"resuscitation"|"hospital"|"convalescence"|"permanent_injury"} options.mode
 * @param {"first_aid"|"surgery"|"medicine"} [options.skillKey]
 * @param {number} [options.modifier]
 */
export async function executeMedicalProcedure(
  actor,
  {
    mode = "first_aid",
    skillKey = "first_aid",
    modifier = 0,
    useMedicalKit = true,
  } = {},
) {
  if (!actor) return null;

  if (mode === "first_aid" && actor.system?.physical?.firstAidAttempted) {
    ui.notifications.warn(
      game.i18n.localize("DG.Medical.AlreadyAttemptedWarning"),
    );
    return null;
  }

  const { createDGChatMessage } = await import("../chat/dg-chat-card.js");
  const rolls = [];
  const lines = [];
  let mod = Number(modifier) || 0;

  const matchedKit = useMedicalKit
    ? findAvailableMedicalGear(actor, mode, skillKey)
    : null;
  if (matchedKit?.bonus) {
    mod += matchedKit.bonus;
  }

  if (mode === "permanent_injury") {
    const conX5 = Number(actor.system?.statistics?.con?.x5 ?? 50);
    const target = Math.max(0, Math.min(99, conX5 + mod));
    const checkRoll = await new Roll("1d100").evaluate();
    rolls.push(checkRoll);
    const { isSuccess } = evalD100(checkRoll.total, target);

    if (isSuccess) {
      lines.push(
        game.i18n.format("DG.Medical.Chat.PermanentInjuryAvoided", {
          roll: checkRoll.total,
          target,
        }),
      );
    } else {
      const traumaNote = game.i18n.localize("DG.Medical.WoundTagPermanent");
      const existingWounds = String(
        actor.system?.physical?.wounds ?? "",
      ).trim();
      const nextWounds = existingWounds
        ? `${existingWounds}\n• ${traumaNote}`
        : `• ${traumaNote}`;
      await actor.update({ "system.physical.wounds": nextWounds });
      lines.push(
        game.i18n.format("DG.Medical.Chat.PermanentInjurySuffered", {
          roll: checkRoll.total,
          target,
        }),
      );
    }

    await createDGChatMessage({
      actor,
      rollLabel: `<b>${game.i18n.localize("DG.Medical.DialogTitle")}</b>`,
      content: `<ul class="dg-applied-damage-list">${lines
        .map((l) => `<li>${l}</li>`)
        .join("")}</ul>`,
      rolls,
    });
    return true;
  }

  let baseTarget = 30;
  if (mode === "convalescence") {
    baseTarget = Number(actor.system?.statistics?.con?.x5 ?? 50);
  } else if (mode === "hospital") {
    const chosen = skillKey === "surgery" ? "surgery" : "medicine";
    baseTarget = Number(actor.system?.skills?.[chosen]?.proficiency ?? 10);
  } else {
    baseTarget = Number(actor.system?.skills?.first_aid?.proficiency ?? 30);
  }

  const target = Math.max(0, Math.min(99, baseTarget + mod));
  const d100 = await new Roll("1d100").evaluate();
  rolls.push(d100);
  const { isSuccess, isCritical } = evalD100(d100.total, target);

  let d4Val = 1;
  let critD4Val = 2;
  if (mode === "first_aid" || mode === "resuscitation" || mode === "hospital") {
    if (isSuccess && isCritical) {
      const r2d4 = await new Roll("2d4").evaluate();
      rolls.push(r2d4);
      critD4Val = r2d4.total;
    } else if (isSuccess || (isCritical && mode !== "resuscitation")) {
      const r1d4 = await new Roll("1d4").evaluate();
      rolls.push(r1d4);
      d4Val = r1d4.total;
    }
  } else if (mode === "convalescence" && isSuccess && isCritical) {
    const r1d4 = await new Roll("1d4").evaluate();
    rolls.push(r1d4);
    d4Val = r1d4.total;
  }

  const outcome = computeMedicalHealingOutcome({
    mode,
    isSuccess,
    isCritical,
    d4Roll: d4Val,
    critD4Roll: critD4Val,
  });

  const currentHp = Number(actor.system?.health?.value ?? 0) || 0;
  const maxHp = Number(actor.system?.health?.max ?? 10) || 10;
  const newHp = Math.max(0, Math.min(maxHp, currentHp + outcome.hpDelta));

  const updateData = { "system.health.value": newHp };
  if (outcome.markFirstAidAttempted) {
    updateData["system.physical.firstAidAttempted"] = true;
  }
  await actor.update(updateData);
  await syncActorHealthStatuses(actor, currentHp);

  if (matchedKit) {
    const remaining = await consumeGearUseAfterRoll(matchedKit);
    lines.push(
      game.i18n.format("DG.Medical.Chat.UsedMedicalKit", {
        kit: matchedKit.itemName,
        bonus:
          matchedKit.bonus > 0
            ? `+${matchedKit.bonus}%`
            : `${matchedKit.bonus}%`,
        uses: remaining
          ? `${remaining.current}/${remaining.max}`
          : matchedKit.usesState?.display || "∞",
      }),
    );
  }

  if (mode === "resuscitation" && !isSuccess) {
    lines.push(
      game.i18n.format("DG.Medical.Chat.ResuscitationFailed", {
        roll: d100.total,
        target,
      }),
    );
  } else if (outcome.hpDelta > 0) {
    lines.push(
      game.i18n.format("DG.Medical.Chat.Healed", {
        roll: d100.total,
        target,
        delta: `+${outcome.hpDelta}`,
        hp: newHp,
        maxHp,
      }),
    );
  } else if (outcome.hpDelta < 0) {
    lines.push(
      game.i18n.format("DG.Medical.Chat.ComplicationDamage", {
        roll: d100.total,
        target,
        delta: outcome.hpDelta,
        hp: newHp,
        maxHp,
      }),
    );
  } else {
    lines.push(
      game.i18n.format("DG.Medical.Chat.NoChange", {
        roll: d100.total,
        target,
        hp: newHp,
        maxHp,
      }),
    );
  }

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize("DG.Medical.DialogTitle")}</b>`,
    content: `<ul class="dg-applied-damage-list">${lines
      .map((l) => `<li>${l}</li>`)
      .join("")}</ul>`,
    rolls,
  });
  return true;
}

/**
 * Show the Medical & Trauma Automation dialog (`Agent's Handbook` pp. 54–56).
 *
 * @param {Actor} actor
 */
export async function showMedicalCareDialog(actor) {
  if (!actor) return null;
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );
  const { renderTemplate } = foundry.applications.handlebars;

  const currentHp = Number(actor.system?.health?.value ?? 0) || 0;
  const maxHp = Number(actor.system?.health?.max ?? 10) || 10;
  const firstAidAttempted = Boolean(actor.system?.physical?.firstAidAttempted);
  const defaultMode =
    currentHp === 0
      ? "resuscitation"
      : currentHp > 0 && currentHp <= 2
      ? "permanent_injury"
      : "first_aid";
  const initialKit =
    findAvailableMedicalGear(actor, defaultMode, "first_aid") ??
    findAvailableMedicalGear(actor, "first_aid", "first_aid") ??
    findAvailableMedicalGear(actor, "hospital", "surgery");

  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/medical-care.hbs`,
    {
      currentHp,
      maxHp,
      firstAidAttempted,
      defaultResuscitate: currentHp === 0,
      defaultPermanentInjury: currentHp > 0 && currentHp <= 2,
      hasMedicalKit: Boolean(initialKit),
      medicalKitName: initialKit?.itemName ?? "",
      medicalKitBonus: initialKit?.bonus ?? 20,
      medicalKitUses: initialKit?.usesState?.display ?? "",
    },
  );

  return showDgDialog({
    content,
    window: {
      title: game.i18n.localize("DG.Medical.DialogTitle"),
    },
    position: { width: 450 },
    buttons: [
      {
        action: "execute",
        label: game.i18n.localize("DG.Medical.ExecuteButton"),
        icon: "fas fa-kit-medical",
        default: true,
        callback: async (_event, _button, dialog) => {
          const root = getDialogContentRoot(dialog);
          const mode =
            root?.querySelector('[name="mode"]')?.value ?? "first_aid";
          const skillKey =
            root?.querySelector('[name="skillKey"]')?.value ?? "first_aid";
          const modifier =
            Number(root?.querySelector('[name="modifier"]')?.value) || 0;
          const kitCheckbox = root?.querySelector('[name="useMedicalKit"]');
          const useMedicalKit = kitCheckbox
            ? Boolean(kitCheckbox.checked)
            : true;
          await executeMedicalProcedure(actor, {
            mode,
            skillKey,
            modifier,
            useMedicalKit,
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
