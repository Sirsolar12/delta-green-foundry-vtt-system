import {
  assignActorToVehicleCrew,
  computeVehicleRamLethality,
  getVehicleCrew,
  openVehicleCrashDialog,
  removeVehicleCrewMember,
  rollVehicleDriverManeuver,
  rollVehicleRamAttack,
  setVehicleCrewRole,
  VEHICLE_CREW_ROLES,
} from "../combat/vehicle-mechanics.js";
import DGActorSheet from "./base-actor-sheet.js";

/** @extends {DGActorSheet} */
export default class DGVehicleSheet extends DGActorSheet {
  /** @override */
  static DEFAULT_OPTIONS = /** @type {const} */ ({
    actions: {
      rollVehicleManeuver: DGVehicleSheet._rollVehicleManeuver,
      rollVehicleRam: DGVehicleSheet._rollVehicleRam,
      openVehicleCrash: DGVehicleSheet._openVehicleCrash,
      addSelectedToCrew: DGVehicleSheet._addSelectedToCrew,
      cycleCrewRole: DGVehicleSheet._cycleCrewRole,
      openCrewSheet: DGVehicleSheet._openCrewSheet,
      removeCrewMember: DGVehicleSheet._removeCrewMember,
    },
  });

  /** @override */
  static TABS = /** @type {const} */ ({
    primary: {
      initial: "gear",
      labelPrefix: "DG.Navigation.Vehicle",
      tabs: [
        { id: "gear" },
        { id: "crew" },
        { id: "effects" },
        { id: "notes" },
      ],
    },
  });

  /** @override */
  static PARTS = /** @type {const} */ ({
    header: this.BASE_PARTS.header,
    tabs: this.BASE_PARTS.tabs,
    gear: this.BASE_PARTS.gear,
    crew: {
      template: `${this.TEMPLATE_PATH}/parts/vehicle-crew-tab.html`,
      scrollable: [""],
    },
    effects: this.BASE_PARTS.effects,
    notes: {
      template: `${this.TEMPLATE_PATH}/parts/notes-tab.html`,
      templates: [`${this.TEMPLATE_PATH}/partials/notes-partial.html`],
    },
  });

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const crew = getVehicleCrew(this.actor).map((entry) => ({
      ...entry,
      roleLabel: game.i18n.localize(`DG.Vehicle.Role.${entry.role}`),
    }));
    context.vehicleCrew = crew;
    context.ramLethality = computeVehicleRamLethality(this.actor);
    return context;
  }

  /**
   * Dragging an Agent / NPC Actor onto a Vehicle sheet assigns them directly to Crew.
   *
   * @override
   */
  async _onDropActor(event, actor) {
    event?.preventDefault?.();
    if (!actor || actor.type === "vehicle") return null;
    await assignActorToVehicleCrew(this.actor, actor);
    return actor;
  }

  static async _rollVehicleManeuver(event) {
    event?.preventDefault?.();
    await rollVehicleDriverManeuver(this.actor);
  }

  static async _rollVehicleRam(event) {
    event?.preventDefault?.();
    await rollVehicleRamAttack(this.actor);
  }

  static async _openVehicleCrash(event) {
    event?.preventDefault?.();
    await openVehicleCrashDialog(this.actor);
  }

  static async _addSelectedToCrew(event) {
    event?.preventDefault?.();
    const controlled = canvas?.tokens?.controlled ?? [];
    let added = 0;
    for (const tok of controlled) {
      if (tok?.actor && tok.actor.type !== "vehicle") {
        await assignActorToVehicleCrew(this.actor, tok.actor);
        added += 1;
      }
    }
    if (added === 0 && game?.user?.character) {
      await assignActorToVehicleCrew(this.actor, game.user.character);
      added += 1;
    }
    if (added === 0) {
      ui?.notifications?.warn?.(
        game.i18n.localize("DG.Vehicle.SelectTokenForCrewHint"),
      );
    }
  }

  static async _cycleCrewRole(event, target) {
    event?.preventDefault?.();
    const actorId = target?.dataset?.crewActorId;
    const currentRole = target?.dataset?.crewRole || "passenger";
    const idx = VEHICLE_CREW_ROLES.indexOf(currentRole);
    const nextRole =
      VEHICLE_CREW_ROLES[(idx + 1) % VEHICLE_CREW_ROLES.length] || "passenger";
    await setVehicleCrewRole(this.actor, actorId, nextRole);
  }

  static _openCrewSheet(event, target) {
    event?.preventDefault?.();
    const actorId = target?.dataset?.crewActorId;
    const member = getVehicleCrew(this.actor).find(
      (c) => c.actorId === actorId,
    );
    member?.actor?.sheet?.render?.(true);
  }

  static async _removeCrewMember(event, target) {
    event?.preventDefault?.();
    const actorId = target?.dataset?.crewActorId;
    await removeVehicleCrewMember(this.actor, actorId);
  }
}
