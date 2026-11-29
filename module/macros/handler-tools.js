/**
 * Pure opposed d100 & Chase resolver implementing Agent's Handbook pp. 45–46:
 * - Critical success beats regular success; regular success beats failure; regular failure beats fumble.
 * - Tie-breaker when both succeed at the same tier: HIGHER roll wins (per Agent's Handbook p. 45)!
 * - In a Chase (p. 45), a regular success scores 1 margin point; a critical success scores 2 margin points!
 *
 * @param {object} params
 * @param {number} params.rollA
 * @param {number} params.targetA
 * @param {number} params.rollB
 * @param {number} params.targetB
 * @returns {{
 *   outcomeA: { isSuccess: boolean, isCritical: boolean, tier: number },
 *   outcomeB: { isSuccess: boolean, isCritical: boolean, tier: number },
 *   winner: "A"|"B"|"tie",
 *   chasePoints: number
 * }}
 */
export function resolveOpposedD100({ rollA, targetA, rollB, targetB }) {
  function classify(roll, target) {
    const parsedTarget = Number(target);
    const tgt = Number.isFinite(parsedTarget)
      ? Math.max(0, Math.trunc(parsedTarget))
      : 0;
    if (roll === 100) return { isSuccess: false, isCritical: true, tier: 0 };
    const isSuccess = roll <= tgt;
    const isCritical =
      (roll === 1 && isSuccess) || (roll > 1 && roll < 100 && roll % 11 === 0);
    let tier = 1;
    if (isSuccess && isCritical) tier = 3;
    else if (isSuccess) tier = 2;
    else if (isCritical) tier = 0;
    return { isSuccess, isCritical, tier };
  }

  const outcomeA = classify(rollA, targetA);
  const outcomeB = classify(rollB, targetB);

  let winner = "tie";
  if (outcomeA.tier > outcomeB.tier) {
    winner = "A";
  } else if (outcomeB.tier > outcomeA.tier) {
    winner = "B";
  } else if (outcomeA.isSuccess && outcomeB.isSuccess) {
    if (rollA > rollB) winner = "A";
    else if (rollB > rollA) winner = "B";
  }

  let chasePoints = 0;
  if (winner === "A" && outcomeA.isSuccess) {
    chasePoints = outcomeA.isCritical ? 2 : 1;
  } else if (winner === "B" && outcomeB.isSuccess) {
    chasePoints = outcomeB.isCritical ? 2 : 1;
  }

  return { outcomeA, outcomeB, winner, chasePoints };
}

const COVER_SURNAMES = [
  "Колдуэлл (Caldwell)",
  "Мерсер (Mercer)",
  "Вэнс (Vance)",
  "Хэллоран (Halloran)",
  "Ковальски (Kowalski)",
  "Саттон (Sutton)",
  "Келлер (Keller)",
  "Донован (Donovan)",
  "Морено (Moreno)",
  "Линч (Lynch)",
];

const COVER_FIRST_NAMES = [
  "Маркус (Marcus)",
  "Рэйчел (Rachel)",
  "Дэниел (Daniel)",
  "Клэр (Claire)",
  "Томас (Thomas)",
  "Эвелин (Evelyn)",
  "Нейтан (Nathan)",
  "Ханна (Hannah)",
];

const COVER_COVERS = [
  "Межведомственная рабочая группа Минюста США (DOJ Task Force)",
  "Инспекция Агентства по охране окружающей среды (EPA CID)",
  "Отдел эпидемиологического надзора CDC (EIS)",
  "Служба почтовой инспекции США (USPIS)",
  "Внешний финансовый аудит Главного контрольного управления (GAO)",
  "Страховой следователь частного холдинга «Вердант Риск»",
  "Следственная группа Национального совета по безопасности на транспорте (NTSB)",
];

const GREEN_BOX_SITES = [
  "Бокс самообслуживания № 418 («U-Store-It», промзона у шоссе I-95, оплачен через траст)",
  "Заброшенный лодочный гараж у водохранилища (замок с кодом, ржавый навесной цилиндр)",
  "Арендованный за наличные подвальный склад за прачечной самообслуживания",
  "Старый трейлер Airstream на закрытой стоянке грузовиков на окраине округа",
  "Опечатанный архивный контейнер на ведомственном складе вещдоков (сектор G-12)",
];

/**
 * Deterministically or randomly generate a cover identity & Green Box cache entry.
 *
 * @param {() => number} [rng]
 * @returns {{ fullName: string, agencyCover: string, badgeId: string, greenBox: string }}
 */
export function generateCoverIdentity(rng = Math.random) {
  const pick = (arr) =>
    arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
  const digits = Math.floor(100000 + rng() * 900000);
  return {
    fullName: `${pick(COVER_FIRST_NAMES)} ${pick(COVER_SURNAMES)}`,
    agencyCover: pick(COVER_COVERS),
    badgeId: `US-${digits}`,
    greenBox: pick(GREEN_BOX_SITES),
  };
}

/**
 * Post a GM-whispered summary table of all Agent actors in the world.
 */
export async function postCellStatusSummary() {
  const agents = (game.actors?.contents ?? []).filter(
    (a) => a.type === "agent" && (a.hasPlayerOwner || game.actors.size <= 12),
  );
  if (!agents.length) {
    ui.notifications.warn(
      game.i18n.localize("DG.HandlerTools.NoAgentsWarning"),
    );
    return;
  }

  const rows = agents.map((a) => {
    const hp = `${a.system?.health?.value ?? 0}/${a.system?.health?.max ?? 0}`;
    const wp = `${a.system?.wp?.value ?? 0}/${a.system?.wp?.max ?? 0}`;
    const san = `${a.system?.sanity?.value ?? 0} (${game.i18n.localize(
      "DG.Mental.BreakingPoint",
    )}: ${a.system?.sanity?.currentBreakingPoint ?? 0})`;
    const flags = [];
    if (a.system?.physical?.exhausted) {
      flags.push(game.i18n.localize("DG.Physical.Exhausted"));
    }
    if (a.system?.sanity?.adaptations?.violence?.isAdapted) {
      flags.push(game.i18n.localize("DG.Mental.Violence"));
    }
    if (a.system?.sanity?.adaptations?.helplessness?.isAdapted) {
      flags.push(game.i18n.localize("DG.Mental.Helplessness"));
    }
    const acute = a.items.filter(
      (i) => i.type === "motivation" && i.system?.acuteEpisode,
    );
    if (acute.length) flags.push("⚠");
    return `<tr>
      <td><b>${foundry.utils.escapeHTML(a.name)}</b></td>
      <td style="text-align:center">${hp}</td>
      <td style="text-align:center">${wp}</td>
      <td style="text-align:center">${san}</td>
      <td>${flags.join(", ") || "—"}</td>
    </tr>`;
  });

  const html = `
    <h3>${game.i18n.localize("DG.HandlerTools.CellSummaryTitle")}</h3>
    <table>
      <thead>
        <tr>
          <th>${game.i18n.localize("DG.Gear.Name")}</th>
          <th>${game.i18n.localize("DG.Attributes.HP")}</th>
          <th>${game.i18n.localize("DG.Attributes.WP")}</th>
          <th>${game.i18n.localize("DG.Attributes.SAN")}</th>
          <th>${game.i18n.localize("DG.HandlerTools.StatusColumn")}</th>
        </tr>
      </thead>
      <tbody>${rows.join("")}</tbody>
    </table>
  `;

  const gmIds = ChatMessage.getWhisperRecipients("GM").map((u) => u.id);
  await ChatMessage.create({
    content: html,
    whisper: gmIds,
  });
}

/**
 * Open a dialog for the Handler to roll a synchronized group check (hidden or public) across all Agents.
 */
export async function openCellGroupRollDialog() {
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );

  const agents = (game.actors?.contents ?? []).filter(
    (a) => a.type === "agent" && a.hasPlayerOwner,
  );
  const pool =
    agents.length > 0
      ? agents
      : (game.actors?.contents ?? []).filter((a) => a.type === "agent");

  if (!pool.length) {
    ui.notifications.warn(
      game.i18n.localize("DG.HandlerTools.NoAgentsWarning"),
    );
    return null;
  }

  const content = `
    <div class="dg-dialog-content">
      <div class="form-group">
        <label>${game.i18n.localize("DG.HandlerTools.GroupCheckLabel")}</label>
        <select name="checkKey">
          <option value="skill:alertness">${game.i18n.localize(
            "DG.Skills.alertness",
          )}</option>
          <option value="skill:search">${game.i18n.localize(
            "DG.Skills.search",
          )}</option>
          <option value="skill:stealth">${game.i18n.localize(
            "DG.Skills.stealth",
          )}</option>
          <option value="skill:humint">${game.i18n.localize(
            "DG.Skills.humint",
          )}</option>
          <option value="luck">${game.i18n.localize("DG.RollLuck")}</option>
          <option value="stat:int">${game.i18n.localize(
            "DG.Attributes.int",
          )} × 5</option>
          <option value="stat:con">${game.i18n.localize(
            "DG.Attributes.con",
          )} × 5</option>
          <option value="sanity">${game.i18n.localize(
            "DG.Attributes.SAN",
          )}</option>
        </select>
      </div>
      <div class="form-group">
        <label>
          <input type="checkbox" name="secret" checked />
          ${game.i18n.localize("DG.HandlerTools.WhisperToGM")}
        </label>
      </div>
    </div>
  `;

  return showDgDialog({
    content,
    window: { title: game.i18n.localize("DG.HandlerTools.GroupRollTitle") },
    position: { width: 400 },
    buttons: [
      {
        action: "roll",
        label: game.i18n.localize("DG.Roll.Roll"),
        icon: "fas fa-dice-d20",
        default: true,
        callback: async (_e, _b, dialog) => {
          const root = getDialogContentRoot(dialog);
          const checkKey =
            root?.querySelector('[name="checkKey"]')?.value ??
            "skill:alertness";
          const secret = Boolean(
            root?.querySelector('[name="secret"]')?.checked,
          );

          const resultLines = [];
          for (const agent of pool) {
            let target = 50;
            if (checkKey.startsWith("skill:")) {
              const sk = checkKey.slice(6);
              target = Number(agent.system?.skills?.[sk]?.proficiency ?? 0);
            } else if (checkKey.startsWith("stat:")) {
              const st = checkKey.slice(5);
              target = Number(agent.system?.statistics?.[st]?.x5 ?? 50);
            } else if (checkKey === "sanity") {
              target = Number(agent.system?.sanity?.value ?? 50);
            }
            // eslint-disable-next-line no-await-in-loop
            const r = await new Roll("1d100").evaluate();
            const ok = r.total === 1 || (r.total <= target && r.total !== 100);
            const crit = r.total === 1 || r.total === 100 || r.total % 11 === 0;
            let badge = ok ? "✓" : "✗";
            if (crit) badge = ok ? "★★" : "☠";
            resultLines.push(
              `<li><b>${foundry.utils.escapeHTML(agent.name)}:</b> ${
                r.total
              } / ${target}% — <b>${badge}</b></li>`,
            );
          }

          const whisper = secret
            ? ChatMessage.getWhisperRecipients("GM").map((u) => u.id)
            : [];
          await ChatMessage.create({
            content: `<h3>${game.i18n.localize(
              "DG.HandlerTools.GroupRollTitle",
            )}</h3><ul>${resultLines.join("")}</ul>`,
            whisper,
          });
        },
      },
    ],
  });
}

/**
 * Interactive Opposed Check & Chase Resolver dialog (`Agent's Handbook` pp. 45–46).
 */
export async function openChaseResolutionDialog() {
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );

  const content = `
    <div class="dg-dialog-content">
      <p class="notes">${game.i18n.localize("DG.HandlerTools.ChaseHint")}</p>
      <div class="form-group">
        <label>${game.i18n.localize("DG.HandlerTools.SideALabel")} (%)</label>
        <input type="number" name="targetA" value="50" min="1" max="99" />
      </div>
      <div class="form-group">
        <label>${game.i18n.localize("DG.HandlerTools.SideBLabel")} (%)</label>
        <input type="number" name="targetB" value="50" min="1" max="99" />
      </div>
    </div>
  `;

  return showDgDialog({
    content,
    window: { title: game.i18n.localize("DG.HandlerTools.ChaseDialogTitle") },
    position: { width: 410 },
    buttons: [
      {
        action: "roll",
        label: game.i18n.localize("DG.Roll.Roll"),
        icon: "fas fa-person-running",
        default: true,
        callback: async (_e, _b, dialog) => {
          const root = getDialogContentRoot(dialog);
          const targetA =
            Number(root?.querySelector('[name="targetA"]')?.value) || 50;
          const targetB =
            Number(root?.querySelector('[name="targetB"]')?.value) || 50;

          const rollA = await new Roll("1d100").evaluate();
          const rollB = await new Roll("1d100").evaluate();
          const res = resolveOpposedD100({
            rollA: rollA.total,
            targetA,
            rollB: rollB.total,
            targetB,
          });

          let summary = game.i18n.localize("DG.HandlerTools.ChaseTie");
          if (res.winner === "A") {
            summary = game.i18n.format("DG.HandlerTools.ChaseWinnerA", {
              points: res.chasePoints,
            });
          } else if (res.winner === "B") {
            summary = game.i18n.format("DG.HandlerTools.ChaseWinnerB", {
              points: res.chasePoints,
            });
          }

          await ChatMessage.create({
            content: `<h3>${game.i18n.localize(
              "DG.HandlerTools.ChaseDialogTitle",
            )}</h3>
            <p><b>${game.i18n.localize("DG.HandlerTools.SideALabel")}:</b> ${
              rollA.total
            } / ${targetA}%<br/>
            <b>${game.i18n.localize("DG.HandlerTools.SideBLabel")}:</b> ${
              rollB.total
            } / ${targetB}%</p>
            <p><b>${summary}</b></p>`,
          });
        },
      },
      {
        action: "tracker",
        label: game.i18n.localize("DG.Chase.OpenTrackerBtn"),
        icon: "fas fa-flag-checkered",
        callback: async () => game.deltagreen?.openChaseTracker?.(),
      },
    ],
  });
}

/**
 * Generate a cover legend + Green Box cache in chat (whispered to GM if run by GM).
 */
export async function generateCoverLegendChat() {
  const generated = generateCoverIdentity();
  const whisper = game.user?.isGM
    ? ChatMessage.getWhisperRecipients("GM").map((u) => u.id)
    : [];

  await ChatMessage.create({
    content: `<h3>${game.i18n.localize("DG.HandlerTools.CoverLegendTitle")}</h3>
      <ul>
        <li><b>${game.i18n.localize("DG.HandlerTools.CoverAliasLabel")}:</b> ${
          generated.fullName
        }</li>
        <li><b>${game.i18n.localize("DG.HandlerTools.CoverAgencyLabel")}:</b> ${
          generated.agencyCover
        }</li>
        <li><b>${game.i18n.localize(
          "DG.HandlerTools.CoverBadgeLabel",
        )}:</b> <code>${generated.badgeId}</code></li>
        <li><b>${game.i18n.localize(
          "DG.HandlerTools.CoverGreenBoxLabel",
        )}:</b> ${generated.greenBox}</li>
      </ul>`,
    whisper,
  });
}
