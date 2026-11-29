import { createDGChatMessage } from "../chat/dg-chat-card.js";
import DG from "../config/index.js";
import { applySanityLossToAgent } from "./sanity-automation.js";

export const RITUAL_COMPLEXITY_MODIFIERS = /** @type {const} */ ({
  Simple: 0,
  Complex: -20,
  Elaborate: -40,
});

function normalizeDiceFormula(raw, fallback = "0") {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/(\d+)\s*[кК]\s*(\d+)/gu, "$1d$2");
  return cleaned || fallback;
}

/**
 * Parse numeric WP (`ПВ` / `ОВ` / `WP`) and HP (`ОЗ` / `ХП` / `HP`) activation costs
 * from a free-text `activationCosts` string such as `"4 ПВ, 2 ОЗ, 1D6 ОР"`.
 *
 * @param {string} rawCosts
 * @returns {{ wpCost: number, hpCost: number }}
 */
export function parseRitualCostNumbers(rawCosts = "") {
  const txt = String(rawCosts ?? "");
  const wpMatch = txt.match(/(\d+)\s*(?:пв|ов|wp)(?![a-zа-яё])/iu);
  const hpMatch = txt.match(/(\d+)\s*(?:оз|хп|hp)(?![a-zа-яё])/iu);
  return {
    wpCost: wpMatch ? Math.max(0, Math.trunc(Number(wpMatch[1]) || 0)) : 2,
    hpCost: hpMatch ? Math.max(0, Math.trunc(Number(hpMatch[1]) || 0)) : 0,
  };
}

/**
 * Compute Hypergeometry Ritual activation target (`1..99`) per Handler's Guide pp. 170–172:
 * Base = `99 - currentSan`, adjusted by complexity (`Simple: 0`, `Complex: -20`, `Elaborate: -40`)
 * and `+20%` per extra Willpower Point sacrificed.
 *
 * @param {object} params
 * @param {number} params.currentSan
 * @param {string} [params.complexity="Simple"]
 * @param {number} [params.extraWp=0]
 * @returns {number}
 */
export function computeRitualActivationTarget({
  currentSan = 50,
  complexity = "Simple",
  extraWp = 0,
} = {}) {
  const san = Math.max(0, Math.min(99, Math.trunc(Number(currentSan) || 0)));
  const base = 99 - san;
  const compMod = RITUAL_COMPLEXITY_MODIFIERS[complexity] ?? 0;
  const wpBonus = Math.max(0, Math.trunc(Number(extraWp) || 0)) * 20;
  return Math.max(1, Math.min(99, base + compMod + wpBonus));
}

async function evaluateDiceTotal(formula) {
  const norm = normalizeDiceFormula(formula, "0");
  if (norm === "0") return 0;
  if (/^\d+$/.test(norm)) return Math.max(0, Number(norm));
  const r = await new Roll(norm).evaluate();
  return Math.max(0, Math.trunc(Number(r.total) || 0));
}

/**
 * Execute Tome Study mechanics on an Actor:
 * 1. Rolls `1D100` Sanity check against current SAN.
 * 2. Evaluates `successLoss` or `failedLoss` SAN formula & applies SAN loss (`source: "unnatural"`).
 * 3. Increases `unnatural` (`+unnaturalGain%`) and `occult` (`+occultGain%`), clamping SAN <= `99 - unnatural`.
 * 4. Reveals Tome if `revealTome` is true, and posts a dossier summary card to Chat.
 *
 * @param {Actor|object} actor
 * @param {Item|object} tomeItem
 * @param {object} [options]
 * @param {boolean} [options.revealTome=true]
 * @param {number} [options.unnaturalGain]
 * @param {number} [options.occultGain]
 * @returns {Promise<{
 *   sanRollTotal: number,
 *   sanSucceeded: boolean,
 *   sanLoss: number,
 *   newUnnatural: number,
 *   newOccult: number
 * }|null>}
 */
export async function executeTomeStudy(
  actor,
  tomeItem,
  { revealTome = true, unnaturalGain, occultGain } = {},
) {
  if (!actor || !tomeItem) return null;

  const sys = actor.system ?? {};
  const tomeSys = tomeItem.system ?? {};

  const currentSan = Math.max(0, Number(sys.sanity?.value ?? 50) || 0);
  const checkRoll = await new Roll("1D100").evaluate();
  const sanRollTotal = Number(checkRoll.total) || 100;
  const sanSucceeded =
    sanRollTotal === 1 || (sanRollTotal !== 100 && sanRollTotal <= currentSan);

  const lossFormula = sanSucceeded
    ? tomeSys.sanity?.successLoss || "1D4"
    : tomeSys.sanity?.failedLoss || "1D6";
  const sanLoss = await evaluateDiceTotal(lossFormula);

  if (actor.type === "agent" && sanLoss > 0) {
    await applySanityLossToAgent(actor, {
      rawSanLoss: sanLoss,
      source: "unnatural",
      triggerTag: "unnatural",
    });
  } else if (sanLoss > 0 && sys.sanity) {
    await actor.update({
      "system.sanity.value": Math.max(0, currentSan - sanLoss),
    });
  }

  const uDelta = Math.max(
    0,
    Math.trunc(
      Number(unnaturalGain ?? tomeSys.unnaturalSkillIncrease ?? 0) || 0,
    ),
  );
  const oDelta = Math.max(
    0,
    Math.trunc(Number(occultGain ?? tomeSys.occultSkillIncrease ?? 0) || 0),
  );

  const curUnnatural = Number(sys.skills?.unnatural?.proficiency ?? 0) || 0;
  const curOccult = Number(sys.skills?.occult?.proficiency ?? 0) || 0;
  const newUnnatural = Math.min(99, curUnnatural + uDelta);
  const newOccult = Math.min(99, curOccult + oDelta);

  const skillPatch = {};
  if (sys.skills?.unnatural && newUnnatural !== curUnnatural) {
    skillPatch["system.skills.unnatural.proficiency"] = newUnnatural;
    const maxSanAfterStudy = Math.max(0, 99 - newUnnatural);
    const latestSan = Number(actor.system?.sanity?.value ?? currentSan) || 0;
    if (latestSan > maxSanAfterStudy) {
      skillPatch["system.sanity.value"] = maxSanAfterStudy;
    }
  }
  if (sys.skills?.occult && newOccult !== curOccult) {
    skillPatch["system.skills.occult.proficiency"] = newOccult;
  }
  if (Object.keys(skillPatch).length > 0) {
    await actor.update(skillPatch);
  }

  if (revealTome && typeof tomeItem.update === "function") {
    await tomeItem.update({
      "system.revealed": true,
      [`flags.${DG.ID}.studied`]: true,
    });
  }

  const content = `
    <div class="dg-hypergeometry-card">
      <p><b>${foundry.utils.escapeHTML(actor.name)}</b> — ${game.i18n.format(
        "DG.Hypergeometry.TomeStudiedIntro",
        {
          tome: foundry.utils.escapeHTML(tomeItem.name),
        },
      )}</p>
      <ul>
        <li>${game.i18n.localize(
          "DG.Attributes.SAN",
        )}: <b>${sanRollTotal} / ${currentSan}%</b> (${
          sanSucceeded
            ? game.i18n.localize("DG.Roll.Success")
            : game.i18n.localize("DG.Roll.Failure")
        }) → <b>−${sanLoss} ${game.i18n.localize("DG.Attributes.SAN")}</b></li>
        ${
          uDelta > 0
            ? `<li>${game.i18n.localize(
                "DG.Skills.unnatural",
              )}: <b>+${uDelta}%</b> (${curUnnatural}% → ${newUnnatural}%)</li>`
            : ""
        }
        ${
          oDelta > 0
            ? `<li>${game.i18n.localize(
                "DG.Skills.occult",
              )}: <b>+${oDelta}%</b> (${curOccult}% → ${newOccult}%)</li>`
            : ""
        }
      </ul>
    </div>
  `;

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.Hypergeometry.StudyTomeChatTitle",
    )}</b>`,
    content,
  });

  return {
    sanRollTotal,
    sanSucceeded,
    sanLoss,
    newUnnatural,
    newOccult,
  };
}

/**
 * Open an interactive confirmation dialog to study an occult/hypergeometric Tome.
 *
 * @param {Actor} actor
 * @param {Item} tomeItem
 */
export async function openStudyTomeDialog(actor, tomeItem) {
  if (!actor || !tomeItem) return null;
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );

  const ts = tomeItem.system ?? {};
  const isRevealedOrGM = Boolean(ts.revealed || game?.user?.isGM);
  const displayTitle = isRevealedOrGM ? tomeItem.name : "???";
  const sanFormula = `${ts.sanity?.successLoss || "1D4"} / ${
    ts.sanity?.failedLoss || "1D6"
  }`;

  const content = `
    <div class="dg-dialog-content">
      <p class="notes">${game.i18n.localize(
        "DG.Hypergeometry.StudyTomeDialogHint",
      )}</p>
      <div class="form-group">
        <label>${game.i18n.localize("DG.Tome.Name")}</label>
        <span><b>${foundry.utils.escapeHTML(displayTitle)}</b></span>
      </div>
      ${
        isRevealedOrGM && ts.language
          ? `<div class="form-group"><label>${game.i18n.localize(
              "DG.Tome.Language",
            )}</label><span>${foundry.utils.escapeHTML(
              ts.language,
            )}</span></div>`
          : ""
      }
      ${
        isRevealedOrGM && ts.studyTime
          ? `<div class="form-group"><label>${game.i18n.localize(
              "DG.Tome.StudyTime",
            )}</label><span>${foundry.utils.escapeHTML(
              ts.studyTime,
            )}</span></div>`
          : ""
      }
      <div class="form-group">
        <label>${game.i18n.localize("DG.Attributes.SAN")}</label>
        <span><b>${foundry.utils.escapeHTML(sanFormula)}</b></span>
      </div>
      <div class="form-group">
        <label>${game.i18n.localize(
          "DG.Skills.unnatural",
        )} / ${game.i18n.localize("DG.Skills.occult")}</label>
        <span>+${Number(ts.unnaturalSkillIncrease) || 0}% / +${
          Number(ts.occultSkillIncrease) || 0
        }%</span>
      </div>
      <div class="form-group">
        <label>
          <input type="checkbox" name="revealTome" checked />
          ${game.i18n.localize("DG.Hypergeometry.RevealTomeOnStudy")}
        </label>
      </div>
    </div>
  `;

  return showDgDialog({
    content,
    window: {
      title: game.i18n.localize("DG.Hypergeometry.StudyTomeDialogTitle"),
    },
    position: { width: 430 },
    buttons: [
      {
        action: "study",
        label: game.i18n.localize("DG.Hypergeometry.StudyTomeBtn"),
        icon: "fas fa-book-open",
        default: true,
        callback: async (_e, _b, dialog) => {
          const root = getDialogContentRoot(dialog);
          const revealTome = Boolean(
            root?.querySelector('[name="revealTome"]')?.checked,
          );
          return executeTomeStudy(actor, tomeItem, { revealTome });
        },
      },
    ],
  });
}

/**
 * Execute Hypergeometry Ritual activation on an Actor:
 * 1. Deducts `wpCost + extraWp` from WP and `hpCost` from HP (or sacrifices `1 POW` for forced connection).
 * 2. Rolls `1D100` against `computeRitualActivationTarget(...)` (or auto-succeeds on POW sacrifice).
 * 3. Evaluates ritual SAN cost (`successLoss` on success, `failedLoss` on failure/backlash) and applies it.
 * 4. Increases `unnatural` on first activation if `unnaturalSkillIncrease > 0` and posts a Chat summary.
 *
 * @param {Actor|object} actor
 * @param {Item|object} ritualItem
 * @param {object} [options]
 * @param {number} [options.wpCost]
 * @param {number} [options.hpCost]
 * @param {number} [options.extraWp=0]
 * @param {boolean} [options.sacrificePow=false]
 */
export async function executeRitualActivation(
  actor,
  ritualItem,
  { wpCost, hpCost, extraWp = 0, sacrificePow = false } = {},
) {
  if (!actor || !ritualItem) return null;

  const sys = actor.system ?? {};
  const rSys = ritualItem.system ?? {};
  const parsedCosts = parseRitualCostNumbers(rSys.activationCosts);
  const baseWpCost = Math.max(
    0,
    Math.trunc(Number(wpCost ?? parsedCosts.wpCost) || 0),
  );
  const cleanExtraWp = Math.max(0, Math.trunc(Number(extraWp) || 0));
  const totalWpSpent = baseWpCost + cleanExtraWp;
  const totalHpSpent = Math.max(
    0,
    Math.trunc(Number(hpCost ?? parsedCosts.hpCost) || 0),
  );

  const curWp = Number(sys.wp?.value ?? 0) || 0;
  const curHp = Number(sys.health?.value ?? 10) || 0;
  const curSan = Number(sys.sanity?.value ?? 50) || 0;

  if (!sacrificePow && curWp < totalWpSpent) {
    ui?.notifications?.warn?.(
      game.i18n.format("DG.Hypergeometry.NotEnoughWpWarning", {
        needed: totalWpSpent,
        current: curWp,
      }),
    );
    return null;
  }

  const target = computeRitualActivationTarget({
    currentSan: curSan,
    complexity: rSys.complexity || "Simple",
    extraWp: cleanExtraWp,
  });

  let rollTotal = 1;
  let isActivated = true;
  let isCritical = false;

  if (!sacrificePow) {
    const r = await new Roll("1D100").evaluate();
    rollTotal = Number(r.total) || 100;
    isActivated = rollTotal === 1 || (rollTotal !== 100 && rollTotal <= target);
    isCritical =
      rollTotal === 1 ||
      rollTotal === 100 ||
      (rollTotal > 1 && rollTotal < 100 && rollTotal % 11 === 0);
  }

  const resourcePatch = {};
  if (sys.wp) {
    resourcePatch["system.wp.value"] = Math.max(0, curWp - totalWpSpent);
  }
  if (totalHpSpent > 0 && sys.health) {
    resourcePatch["system.health.value"] = Math.max(0, curHp - totalHpSpent);
  }
  if (sacrificePow && sys.statistics?.pow) {
    const curPow = Number(sys.statistics.pow.value) || 10;
    resourcePatch["system.statistics.pow.value"] = Math.max(1, curPow - 1);
  }

  const alreadyCast = Boolean(
    ritualItem.getFlag?.(DG.ID, "castOnce") ??
      ritualItem.flags?.[DG.ID]?.castOnce,
  );
  const uGain = !alreadyCast
    ? Math.max(0, Math.trunc(Number(rSys.unnaturalSkillIncrease) || 0))
    : 0;
  if (uGain > 0 && sys.skills?.unnatural) {
    const curU = Number(sys.skills.unnatural.proficiency) || 0;
    resourcePatch["system.skills.unnatural.proficiency"] = Math.min(
      99,
      curU + uGain,
    );
  }

  if (Object.keys(resourcePatch).length > 0) {
    await actor.update(resourcePatch);
  }

  if (typeof ritualItem.update === "function") {
    await ritualItem.update({
      "system.revealed": true,
      [`flags.${DG.ID}.castOnce`]: true,
    });
  }

  const sanSchema =
    rSys.learnedSanity?.failedLoss || rSys.learnedSanity?.successLoss
      ? rSys.learnedSanity
      : rSys.sanity ?? {};
  const sanFormula = isActivated
    ? sanSchema.successLoss || "0"
    : sanSchema.failedLoss || "1D6";
  const sanLoss = await evaluateDiceTotal(sanFormula);

  if (actor.type === "agent" && sanLoss > 0) {
    await applySanityLossToAgent(actor, {
      rawSanLoss: sanLoss,
      source: "unnatural",
      triggerTag: "unnatural",
    });
  } else if (sanLoss > 0 && sys.sanity) {
    const latestSan = Number(actor.system?.sanity?.value ?? curSan) || 0;
    await actor.update({
      "system.sanity.value": Math.max(0, latestSan - sanLoss),
    });
  }

  const statusHeading = sacrificePow
    ? game.i18n.localize("DG.Hypergeometry.RitualForcedConnection")
    : isActivated
    ? game.i18n.localize("DG.Hypergeometry.RitualSuccess")
    : game.i18n.localize("DG.Hypergeometry.RitualBacklash");

  const content = `
    <div class="dg-hypergeometry-card">
      <p><b>${foundry.utils.escapeHTML(
        actor.name,
      )}</b> — <b>${foundry.utils.escapeHTML(ritualItem.name)}</b></p>
      <ul>
        <li>${game.i18n.localize("DG.Hypergeometry.ActivationCheck")}: <b>${
          sacrificePow ? "POW −1" : `${rollTotal} / ${target}%`
        }</b> — <strong>${statusHeading}</strong></li>
        <li>${game.i18n.localize(
          "DG.Hypergeometry.ResourcesSpent",
        )}: <b>−${totalWpSpent} ${game.i18n.localize("DG.Attributes.WP")}</b>${
          totalHpSpent > 0
            ? `, <b>−${totalHpSpent} ${game.i18n.localize(
                "DG.Attributes.HP",
              )}</b>`
            : ""
        }${
          sanLoss > 0
            ? `, <b>−${sanLoss} ${game.i18n.localize("DG.Attributes.SAN")}</b>`
            : ""
        }</li>
        ${
          !isActivated
            ? `<li><em>${game.i18n.localize(
                "DG.Hypergeometry.RitualBacklashHint",
              )}</em></li>`
            : ""
        }
      </ul>
    </div>
  `;

  await createDGChatMessage({
    actor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.Hypergeometry.CastRitualChatTitle",
    )}</b>`,
    content,
  });

  return {
    rollTotal,
    target,
    isActivated,
    isCritical,
    totalWpSpent,
    totalHpSpent,
    sanLoss,
  };
}

/**
 * Open an interactive dialog to perform a Hypergeometric Ritual.
 *
 * @param {Actor} actor
 * @param {Item} ritualItem
 */
export async function openActivateRitualDialog(actor, ritualItem) {
  if (!actor || !ritualItem) return null;
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );

  const rSys = ritualItem.system ?? {};
  const parsed = parseRitualCostNumbers(rSys.activationCosts);
  const curSan = Number(actor.system?.sanity?.value ?? 50) || 50;
  const baseTarget = computeRitualActivationTarget({
    currentSan: curSan,
    complexity: rSys.complexity || "Simple",
    extraWp: 0,
  });

  const content = `
    <div class="dg-dialog-content">
      <p class="notes">${game.i18n.localize(
        "DG.Hypergeometry.CastRitualDialogHint",
      )}</p>
      <div class="form-group">
        <label>${game.i18n.localize("DG.Ritual.Name")}</label>
        <span><b>${foundry.utils.escapeHTML(ritualItem.name)}</b> (${
          rSys.complexity || "Simple"
        })</span>
      </div>
      <div class="form-group">
        <label>${game.i18n.localize("DG.Hypergeometry.BaseChanceLabel")}</label>
        <span><b>${baseTarget}%</b> (99 − ${curSan} ${game.i18n.localize(
          "DG.Attributes.SAN",
        )})</span>
      </div>
      <div class="form-group">
        <label>${game.i18n.localize("DG.Attributes.WP")}</label>
        <input type="number" name="wpCost" value="${
          parsed.wpCost
        }" min="0" max="50" />
      </div>
      <div class="form-group">
        <label>${game.i18n.localize(
          "DG.Hypergeometry.ExtraWpBoostLabel",
        )}</label>
        <input type="number" name="extraWp" value="0" min="0" max="10" />
      </div>
      <div class="form-group">
        <label>${game.i18n.localize("DG.Attributes.HP")}</label>
        <input type="number" name="hpCost" value="${
          parsed.hpCost
        }" min="0" max="50" />
      </div>
      <div class="form-group">
        <label>
          <input type="checkbox" name="sacrificePow" />
          ${game.i18n.localize("DG.Hypergeometry.SacrificePowLabel")}
        </label>
      </div>
    </div>
  `;

  return showDgDialog({
    content,
    window: {
      title: game.i18n.localize("DG.Hypergeometry.CastRitualDialogTitle"),
    },
    position: { width: 450 },
    buttons: [
      {
        action: "cast",
        label: game.i18n.localize("DG.Hypergeometry.CastRitualBtn"),
        icon: "fas fa-dharmachakra",
        default: true,
        callback: async (_e, _b, dialog) => {
          const root = getDialogContentRoot(dialog);
          const wpCost = Number(
            root?.querySelector('[name="wpCost"]')?.value ?? parsed.wpCost,
          );
          const extraWp = Number(
            root?.querySelector('[name="extraWp"]')?.value ?? 0,
          );
          const hpCost = Number(
            root?.querySelector('[name="hpCost"]')?.value ?? parsed.hpCost,
          );
          const sacrificePow = Boolean(
            root?.querySelector('[name="sacrificePow"]')?.checked,
          );
          return executeRitualActivation(actor, ritualItem, {
            wpCost,
            hpCost,
            extraWp,
            sacrificePow,
          });
        },
      },
    ],
  });
}
