import { createDGChatMessage } from "../chat/dg-chat-card.js";
import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import { resolveOpposedD100 } from "../macros/handler-tools.js";

export const CHASE_MODES = /** @type {const} */ ([
  {
    id: "foot",
    labelKey: "DG.Chase.Mode.foot",
    pursuerSkill: "athletics",
    quarrySkill: "athletics",
  },
  {
    id: "vehicle",
    labelKey: "DG.Chase.Mode.vehicle",
    pursuerSkill: "drive",
    quarrySkill: "drive",
  },
  {
    id: "aerial",
    labelKey: "DG.Chase.Mode.aerial",
    pursuerSkill: "pilot",
    quarrySkill: "pilot",
  },
  {
    id: "stealth",
    labelKey: "DG.Chase.Mode.stealth",
    pursuerSkill: "alertness",
    quarrySkill: "stealth",
  },
]);

export const CHASE_COMPLICATIONS = /** @type {const} */ ([
  { id: "clear", mod: 0, key: "DG.Chase.Complication.clear" },
  { id: "crowd", mod: -20, key: "DG.Chase.Complication.crowd" },
  { id: "barrier", mod: -20, key: "DG.Chase.Complication.barrier" },
  { id: "slick", mod: -20, key: "DG.Chase.Complication.slick" },
  { id: "shortcut", mod: 20, key: "DG.Chase.Complication.shortcut" },
  { id: "blind_corner", mod: -40, key: "DG.Chase.Complication.blind_corner" },
  { id: "bystanders", mod: -20, key: "DG.Chase.Complication.bystanders" },
  { id: "hazard_impact", mod: -20, key: "DG.Chase.Complication.hazard_impact" },
]);

/**
 * Resolve an Actor's effective target % for a given Chase skill key (`athletics`, `drive`, `pilot`, `alertness`, `stealth`).
 * Also handles `vehicle` Actors by checking their assigned Driver's `driveProficiency`!
 *
 * @param {Actor|object|null} actor
 * @param {string} skillKey
 * @returns {number}
 */
export function resolveActorChaseSkillTarget(actor, skillKey = "athletics") {
  if (!actor) return 50;
  const sys = actor.system ?? {};

  if (actor.type === "vehicle") {
    const rawCrew =
      actor.getFlag?.(DG.ID, "crew") ?? actor.flags?.[DG.ID]?.crew ?? [];
    const driverEntry =
      (Array.isArray(rawCrew) &&
        (rawCrew.find((c) => c.role === "driver") ?? rawCrew[0])) ||
      null;
    if (driverEntry?.actorId && globalThis.game?.actors) {
      const driverActor = game.actors.get(driverEntry.actorId);
      if (driverActor) {
        return resolveActorChaseSkillTarget(driverActor, "drive");
      }
    }
    return 50;
  }

  if (skillKey === "pilot") {
    for (const sk of Object.values(sys.typedSkills ?? {})) {
      if (/pilot|пилот/iu.test(String(sk?.label ?? ""))) {
        return Math.max(1, Math.min(99, Number(sk.proficiency) || 40));
      }
    }
    const drive = Number(sys.skills?.drive?.proficiency ?? 0) || 0;
    const hm = Number(sys.skills?.heavy_machinery?.proficiency ?? 0) || 0;
    if (drive > 0 || hm > 0) return Math.max(drive, hm);
  }

  const stdProf = Number(sys.skills?.[skillKey]?.proficiency ?? 0) || 0;
  if (stdProf > 0) return Math.max(1, Math.min(99, stdProf));

  // Unnatural / custom skill fallback or CON×5 / DEX×5 fallback
  for (const sk of Object.values(sys.typedSkills ?? {})) {
    if (Number(sk?.proficiency) > stdProf) {
      if (
        skillKey === "athletics" &&
        /бег|полёт|погон|преслед|атлет|chase|flight|run/iu.test(
          String(sk.label ?? ""),
        )
      ) {
        return Math.max(1, Math.min(99, Number(sk.proficiency)));
      }
    }
  }

  const dexX5 = (Number(sys.statistics?.dex?.value ?? 10) || 10) * 5;
  const conX5 = (Number(sys.statistics?.con?.value ?? 10) || 10) * 5;
  return Math.max(20, Math.min(99, skillKey === "athletics" ? conX5 : dexX5));
}

/**
 * Create a fresh Chase Tracker state object.
 */
export function createInitialChaseState({
  mode = "foot",
  threshold = 5,
  margin = 0,
  pursuerName = "",
  pursuerTarget = 50,
  quarryName = "",
  quarryTarget = 50,
} = {}) {
  const cleanThresh = [3, 5, 10].includes(Number(threshold))
    ? Number(threshold)
    : 5;
  return {
    mode: CHASE_MODES.some((m) => m.id === mode) ? mode : "foot",
    threshold: cleanThresh,
    margin: Math.max(-cleanThresh, Math.min(cleanThresh, Number(margin) || 0)),
    round: 0,
    status: "active", // "active" | "pursuer_caught" | "quarry_escaped"
    pursuer: {
      actorId: "",
      name: pursuerName || "Преследователь",
      target: Math.max(1, Math.min(99, Number(pursuerTarget) || 50)),
      modifier: 0,
    },
    quarry: {
      actorId: "",
      name: quarryName || "Уходящая цель",
      target: Math.max(1, Math.min(99, Number(quarryTarget) || 50)),
      modifier: 0,
    },
    activeComplication: null,
    history: [],
  };
}

/**
 * Pure resolution of a single Chase round per Agent's Handbook p. 45:
 * - Pursuer (`A`) win shifts `margin` by `+chasePoints` (`+1` normal, `+2` critical).
 * - Quarry (`B`) win shifts `margin` by `-chasePoints` (`-1` normal, `-2` critical).
 * - Reaching `+threshold` => `"pursuer_caught"`; reaching `-threshold` => `"quarry_escaped"`.
 *
 * @param {object} state
 * @param {object} rolls
 * @param {number} rolls.pursuerRoll
 * @param {number} rolls.quarryRoll
 * @returns {object} Updated shallow copy of `state` + `lastOutcome`
 */
export function resolveChaseExchange(state, { pursuerRoll, quarryRoll }) {
  const effPursuerTarget = Math.max(
    1,
    Math.min(
      99,
      (Number(state.pursuer?.target) || 50) +
        (Number(state.pursuer?.modifier) || 0),
    ),
  );
  const effQuarryTarget = Math.max(
    1,
    Math.min(
      99,
      (Number(state.quarry?.target) || 50) +
        (Number(state.quarry?.modifier) || 0),
    ),
  );

  const opposed = resolveOpposedD100({
    rollA: pursuerRoll,
    targetA: effPursuerTarget,
    rollB: quarryRoll,
    targetB: effQuarryTarget,
  });

  let delta = 0;
  if (opposed.winner === "A") {
    delta = opposed.chasePoints;
  } else if (opposed.winner === "B") {
    delta = -opposed.chasePoints;
  }

  const threshold = Math.max(1, Number(state.threshold) || 5);
  const nextRound = (Number(state.round) || 0) + 1;
  const nextMargin = Math.max(
    -threshold,
    Math.min(threshold, (Number(state.margin) || 0) + delta),
  );

  let nextStatus = "active";
  if (nextMargin >= threshold) {
    nextStatus = "pursuer_caught";
  } else if (nextMargin <= -threshold) {
    nextStatus = "quarry_escaped";
  }

  const roundEntry = {
    round: nextRound,
    pursuerRoll,
    pursuerTarget: effPursuerTarget,
    quarryRoll,
    quarryTarget: effQuarryTarget,
    winner: opposed.winner,
    delta,
    marginAfter: nextMargin,
    statusAfter: nextStatus,
  };

  return {
    ...state,
    round: nextRound,
    margin: nextMargin,
    status: nextStatus,
    activeComplication: null,
    history: [roundEntry, ...(state.history ?? [])].slice(0, 12),
    lastOutcome: roundEntry,
  };
}

let activeChaseTrackerApp = null;

/**
 * Open (or focus) the Interactive Chase Tracker (`ApplicationV2`).
 */
export async function openChaseTracker(initialOptions = {}) {
  if (activeChaseTrackerApp?.rendered) {
    activeChaseTrackerApp.bringToFront?.();
    return activeChaseTrackerApp;
  }

  const { applyDialogTheme } = await import("./dg-dialog.js");
  const { ApplicationV2, HandlebarsApplicationMixin } =
    foundry.applications.api;

  class DGChaseTrackerApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(opts) {
      super();
      this.chaseState = createInitialChaseState(opts);
      this._seedDefaultParticipants();
    }

    static DEFAULT_OPTIONS = {
      id: "dg-chase-tracker-app",
      tag: "form",
      classes: [DG.ID, "dg-chase-tracker-app", "dg-dialog-app"],
      window: {
        title: "DG.Chase.WindowTitle",
        resizable: true,
        contentClasses: ["standard-form"],
      },
      position: { width: 580, height: 590 },
      actions: {
        rollChaseRound: DGChaseTrackerApp._onRollChaseRound,
        rollChaseObstacle: DGChaseTrackerApp._onRollChaseObstacle,
        adjustChaseMargin: DGChaseTrackerApp._onAdjustChaseMargin,
        resetChaseTracker: DGChaseTrackerApp._onResetChaseTracker,
      },
      form: {
        submitOnChange: false,
        closeOnSubmit: false,
      },
    };

    static PARTS = {
      tracker: {
        template: `${BASE_TEMPLATE_PATH}/dialog/chase-tracker.hbs`,
        scrollable: [".dg-chase__history"],
      },
    };

    _seedDefaultParticipants() {
      const controlled = canvas?.tokens?.controlled ?? [];
      if (controlled[0]?.actor) {
        const a1 = controlled[0].actor;
        this.chaseState.pursuer.actorId = a1.id;
        this.chaseState.pursuer.name = a1.name;
        this.chaseState.pursuer.target = resolveActorChaseSkillTarget(
          a1,
          "athletics",
        );
      }
      const targets = Array.from(game?.user?.targets ?? []);
      const secondActor = targets[0]?.actor ?? controlled[1]?.actor ?? null;
      if (secondActor) {
        this.chaseState.quarry.actorId = secondActor.id;
        this.chaseState.quarry.name = secondActor.name;
        this.chaseState.quarry.target = resolveActorChaseSkillTarget(
          secondActor,
          "athletics",
        );
      }
    }

    async _onRender(context, options) {
      await super._onRender(context, options);
      applyDialogTheme(this);

      const bindChange = (selector, fn) => {
        const el = this.element?.querySelector(selector);
        if (el && !el.dataset.dgBound) {
          el.dataset.dgBound = "true";
          el.addEventListener("change", fn);
        }
      };

      bindChange("[name='chaseMode']", () => {
        this._syncInputs(true);
        this.render();
      });
      bindChange("[name='pursuerActorId']", () => {
        this._syncInputs(false, true, false);
        this.render();
      });
      bindChange("[name='quarryActorId']", () => {
        this._syncInputs(false, false, true);
        this.render();
      });
      bindChange("[name='threshold']", () => {
        this._syncInputs();
        this.render();
      });
    }

    _syncInputs(
      modeChanged = false,
      pursuerChanged = false,
      quarryChanged = false,
    ) {
      const form = this.element;
      if (!form) return;
      const st = this.chaseState;
      const val = (name) => form.querySelector(`[name='${name}']`)?.value;

      const nextMode = val("chaseMode");
      if (nextMode && CHASE_MODES.some((m) => m.id === nextMode)) {
        st.mode = nextMode;
      }
      const modeDef =
        CHASE_MODES.find((m) => m.id === st.mode) ?? CHASE_MODES[0];

      const nextThresh = Number(val("threshold"));
      if ([3, 5, 10].includes(nextThresh)) {
        st.threshold = nextThresh;
        st.margin = Math.max(-nextThresh, Math.min(nextThresh, st.margin));
      }

      const pActorId = val("pursuerActorId") ?? st.pursuer.actorId;
      st.pursuer.actorId = pActorId;
      if ((pursuerChanged || modeChanged) && pActorId && game?.actors) {
        const pActor = game.actors.get(pActorId);
        if (pActor) {
          st.pursuer.name = pActor.name;
          st.pursuer.target = resolveActorChaseSkillTarget(
            pActor,
            modeDef.pursuerSkill,
          );
        }
      } else {
        st.pursuer.name = val("pursuerName") || st.pursuer.name;
        st.pursuer.target = Math.max(
          1,
          Math.min(99, Number(val("pursuerTarget")) || st.pursuer.target),
        );
      }
      st.pursuer.modifier = Number(val("pursuerMod")) || 0;

      const qActorId = val("quarryActorId") ?? st.quarry.actorId;
      st.quarry.actorId = qActorId;
      if ((quarryChanged || modeChanged) && qActorId && game?.actors) {
        const qActor = game.actors.get(qActorId);
        if (qActor) {
          st.quarry.name = qActor.name;
          st.quarry.target = resolveActorChaseSkillTarget(
            qActor,
            modeDef.quarrySkill,
          );
        }
      } else {
        st.quarry.name = val("quarryName") || st.quarry.name;
        st.quarry.target = Math.max(
          1,
          Math.min(99, Number(val("quarryTarget")) || st.quarry.target),
        );
      }
      st.quarry.modifier = Number(val("quarryMod")) || 0;
    }

    async _prepareContext(options) {
      const base = await super._prepareContext(options);
      const st = this.chaseState;
      const actors = Array.from(game?.actors ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        selectedPursuer: a.id === st.pursuer.actorId,
        selectedQuarry: a.id === st.quarry.actorId,
      }));

      const modes = CHASE_MODES.map((m) => ({
        id: m.id,
        label: game.i18n.localize(m.labelKey),
        selected: m.id === st.mode,
      }));

      const pips = [];
      for (let i = -st.threshold; i <= st.threshold; i += 1) {
        pips.push({
          value: i,
          label: i > 0 ? `+${i}` : String(i),
          isCurrent: i === st.margin,
          isZero: i === 0,
          isEscapeGoal: i === -st.threshold,
          isCatchGoal: i === st.threshold,
        });
      }

      const statusBanner =
        st.status === "pursuer_caught"
          ? game.i18n.format("DG.Chase.BannerCaught", {
              pursuer: st.pursuer.name,
              quarry: st.quarry.name,
            })
          : st.status === "quarry_escaped"
          ? game.i18n.format("DG.Chase.BannerEscaped", {
              quarry: st.quarry.name,
            })
          : game.i18n.format("DG.Chase.BannerActive", {
              round: st.round,
              margin: st.margin > 0 ? `+${st.margin}` : String(st.margin),
              threshold: st.threshold,
            });

      return {
        ...base,
        state: st,
        actors,
        modes,
        pips,
        statusBanner,
        isFinished: st.status !== "active",
      };
    }

    static async _onRollChaseRound(event) {
      event.preventDefault();
      this._syncInputs();
      const rA = await new Roll("1D100").evaluate();
      const rB = await new Roll("1D100").evaluate();
      const pursuerRoll = Number(rA.total) || 100;
      const quarryRoll = Number(rB.total) || 100;

      this.chaseState = resolveChaseExchange(this.chaseState, {
        pursuerRoll,
        quarryRoll,
      });
      const out = this.chaseState.lastOutcome;

      const summaryLine =
        out.winner === "A"
          ? game.i18n.format("DG.Chase.RoundPursuerGain", {
              name: foundry.utils.escapeHTML(this.chaseState.pursuer.name),
              pts: out.delta,
            })
          : out.winner === "B"
          ? game.i18n.format("DG.Chase.RoundQuarryGain", {
              name: foundry.utils.escapeHTML(this.chaseState.quarry.name),
              pts: Math.abs(out.delta),
            })
          : game.i18n.localize("DG.Chase.RoundTie");

      const finishHtml =
        this.chaseState.status === "pursuer_caught"
          ? `<p><strong>${game.i18n.format("DG.Chase.BannerCaught", {
              pursuer: foundry.utils.escapeHTML(this.chaseState.pursuer.name),
              quarry: foundry.utils.escapeHTML(this.chaseState.quarry.name),
            })}</strong></p>`
          : this.chaseState.status === "quarry_escaped"
          ? `<p><strong>${game.i18n.format("DG.Chase.BannerEscaped", {
              quarry: foundry.utils.escapeHTML(this.chaseState.quarry.name),
            })}</strong></p>`
          : "";

      await createDGChatMessage({
        rollLabel: `<b>${game.i18n.localize("DG.Chase.ChatRoundTitle")} #${
          out.round
        }</b>`,
        content: `
          <div class="dg-chase-chat-card">
            <ul>
              <li><b>${foundry.utils.escapeHTML(
                this.chaseState.pursuer.name,
              )}</b>: ${out.pursuerRoll} / ${out.pursuerTarget}%</li>
              <li><b>${foundry.utils.escapeHTML(
                this.chaseState.quarry.name,
              )}</b>: ${out.quarryRoll} / ${out.quarryTarget}%</li>
            </ul>
            <p>${summaryLine} (${
              out.marginAfter > 0 ? `+${out.marginAfter}` : out.marginAfter
            } / ±${this.chaseState.threshold})</p>
            ${finishHtml}
          </div>
        `,
      });

      this.render();
    }

    static async _onRollChaseObstacle(event) {
      event.preventDefault();
      this._syncInputs();
      const idxRoll = await new Roll(
        `1D${CHASE_COMPLICATIONS.length}`,
      ).evaluate();
      const idx = Math.max(
        0,
        Math.min(
          CHASE_COMPLICATIONS.length - 1,
          (Number(idxRoll.total) || 1) - 1,
        ),
      );
      const comp = CHASE_COMPLICATIONS[idx];
      const text = game.i18n.localize(comp.key);
      this.chaseState.activeComplication = text;
      this.chaseState.pursuer.modifier = comp.mod;
      this.chaseState.quarry.modifier = comp.mod;

      await createDGChatMessage({
        rollLabel: `<b>${game.i18n.localize("DG.Chase.ObstacleBtn")}</b>`,
        content: `<p>${foundry.utils.escapeHTML(text)}</p>`,
      });
      this.render();
    }

    static _onAdjustChaseMargin(event, target) {
      event.preventDefault();
      this._syncInputs();
      const step = Number(target?.dataset?.delta) || 0;
      const th = this.chaseState.threshold;
      this.chaseState.margin = Math.max(
        -th,
        Math.min(th, this.chaseState.margin + step),
      );
      if (this.chaseState.margin >= th) {
        this.chaseState.status = "pursuer_caught";
      } else if (this.chaseState.margin <= -th) {
        this.chaseState.status = "quarry_escaped";
      } else {
        this.chaseState.status = "active";
      }
      this.render();
    }

    static _onResetChaseTracker(event) {
      event.preventDefault();
      this.chaseState = createInitialChaseState({
        mode: this.chaseState.mode,
        threshold: this.chaseState.threshold,
        pursuerName: this.chaseState.pursuer.name,
        pursuerTarget: this.chaseState.pursuer.target,
        quarryName: this.chaseState.quarry.name,
        quarryTarget: this.chaseState.quarry.target,
      });
      this.render();
    }

    async close(options) {
      activeChaseTrackerApp = null;
      return super.close(options);
    }
  }

  activeChaseTrackerApp = new DGChaseTrackerApp(initialOptions);
  activeChaseTrackerApp.render(true);
  return activeChaseTrackerApp;
}
