import { createDGChatMessage } from "../chat/dg-chat-card.js";
import DG from "../config/index.js";
import { computeLethalityOutcome } from "./targeting.js";

export const VEHICLE_CREW_ROLES = /** @type {const} */ ([
  "driver",
  "gunner",
  "passenger",
]);

export const CRASH_SEVERITY_FORMULAS = /** @type {const} */ ({
  low: "1D6",
  moderate: "2D6",
  severe: "2D10",
});

/**
 * Compute Vehicle Ramming Lethality % per Agent's Handbook p. 95:
 * Base Lethality equals Vehicle Max HP + Armor Protection (clamped `10..99%`).
 *
 * @param {Actor|object} vehicleActor
 * @returns {number}
 */
export function computeVehicleRamLethality(vehicleActor) {
  const maxHp = Math.max(
    1,
    Math.trunc(Number(vehicleActor?.system?.health?.max ?? 20) || 20),
  );
  const armor = Math.max(
    0,
    Math.trunc(Number(vehicleActor?.system?.health?.protection ?? 0) || 0),
  );
  return Math.max(10, Math.min(99, maxHp + armor));
}

function resolveActorRef(entry) {
  if (!entry) return null;
  if (entry.uuid && typeof fromUuidSync === "function") {
    try {
      const doc = fromUuidSync(entry.uuid);
      if (doc?.documentName === "Actor") return doc;
    } catch (_err) {
      // Fall back to game.actors lookup
    }
  }
  if (entry.actorId && globalThis.game?.actors) {
    return game.actors.get(entry.actorId) ?? null;
  }
  return null;
}

/**
 * Read and enrich the crew roster stored on a `vehicle` Actor (`flags.deltagreen.crew`).
 *
 * @param {Actor|object} vehicleActor
 * @returns {Array<{
 *   actorId: string,
 *   uuid: string,
 *   name: string,
 *   img: string,
 *   role: "driver"|"gunner"|"passenger",
 *   hpValue: number|null,
 *   hpMax: number|null,
 *   driveProficiency: number,
 *   gunneryProficiency: number,
 *   actor: Actor|null
 * }>}
 */
export function getVehicleCrew(vehicleActor) {
  const raw =
    vehicleActor?.getFlag?.(DG.ID, "crew") ??
    vehicleActor?.flags?.[DG.ID]?.crew ??
    [];
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((entry) => entry && (entry.actorId || entry.uuid || entry.name))
    .map((entry) => {
      const resolved = resolveActorRef(entry);
      const role = VEHICLE_CREW_ROLES.includes(entry.role)
        ? entry.role
        : "passenger";
      const sys = resolved?.system ?? {};
      const driveProf = Number(sys.skills?.drive?.proficiency ?? 0) || 0;
      const heavyMachProf =
        Number(sys.skills?.heavy_machinery?.proficiency ?? 0) || 0;
      let typedPilotProf = 0;
      for (const sk of Object.values(sys.typedSkills ?? {})) {
        if (/pilot|пилот/iu.test(String(sk?.label ?? ""))) {
          typedPilotProf = Math.max(
            typedPilotProf,
            Number(sk?.proficiency) || 0,
          );
        }
      }
      const bestDrive = Math.max(driveProf, heavyMachProf, typedPilotProf, 20);
      const heavyWpn = Number(sys.skills?.heavy_weapons?.proficiency ?? 0) || 0;
      const firearms = Number(sys.skills?.firearms?.proficiency ?? 0) || 0;
      const bestGunnery = Math.max(heavyWpn, firearms, 20);

      return {
        actorId: String(entry.actorId || resolved?.id || ""),
        uuid: String(entry.uuid || resolved?.uuid || ""),
        name: String(resolved?.name || entry.name || "—"),
        img: String(
          resolved?.img ||
            entry.img ||
            "systems/deltagreen/assets/icons/actor-agent.svg",
        ),
        role,
        hpValue:
          resolved?.system?.health?.value !== undefined
            ? Number(resolved.system.health.value)
            : null,
        hpMax:
          resolved?.system?.health?.max !== undefined
            ? Number(resolved.system.health.max)
            : null,
        driveProficiency: bestDrive,
        gunneryProficiency: bestGunnery,
        actor: resolved,
      };
    });
}

async function persistCrewRoster(vehicleActor, nextCrew) {
  const clean = nextCrew.map((c) => ({
    actorId: String(c.actorId || ""),
    uuid: String(c.uuid || ""),
    name: String(c.name || ""),
    img: String(c.img || ""),
    role: VEHICLE_CREW_ROLES.includes(c.role) ? c.role : "passenger",
  }));
  const passengerNames = clean.map((c) => `${c.name} (${c.role})`);
  await vehicleActor.update({
    [`flags.${DG.ID}.crew`]: clean,
    "system.passengers": passengerNames,
  });
  return clean;
}

/**
 * Assign or update a crew member on a `vehicle` Actor.
 * If no driver is assigned yet and `preferredRole` is omitted, auto-assigns `"driver"`.
 *
 * @param {Actor} vehicleActor
 * @param {Actor|object} memberActor
 * @param {"driver"|"gunner"|"passenger"} [preferredRole]
 */
export async function assignActorToVehicleCrew(
  vehicleActor,
  memberActor,
  preferredRole = undefined,
) {
  if (!vehicleActor || !memberActor || memberActor.type === "vehicle") {
    return null;
  }

  const current = getVehicleCrew(vehicleActor).map((c) => ({
    actorId: c.actorId,
    uuid: c.uuid,
    name: c.name,
    img: c.img,
    role: c.role,
  }));

  const hasDriver = current.some((c) => c.role === "driver");
  const role =
    preferredRole && VEHICLE_CREW_ROLES.includes(preferredRole)
      ? preferredRole
      : hasDriver
      ? "passenger"
      : "driver";

  if (role === "driver") {
    for (const c of current) {
      if (c.role === "driver") c.role = "passenger";
    }
  }

  const memberId = String(memberActor.id || memberActor._id || "");
  const existingIdx = current.findIndex(
    (c) =>
      (memberId && c.actorId === memberId) ||
      (memberActor.uuid && c.uuid === memberActor.uuid),
  );

  const record = {
    actorId: memberId,
    uuid: String(memberActor.uuid || ""),
    name: String(memberActor.name || "Оперативник"),
    img: String(
      memberActor.img || "systems/deltagreen/assets/icons/actor-agent.svg",
    ),
    role,
  };

  if (existingIdx >= 0) {
    current[existingIdx] = record;
  } else {
    current.push(record);
  }

  return persistCrewRoster(vehicleActor, current);
}

/**
 * Change a crew member's role (`driver`, `gunner`, `passenger`).
 * Ensuring at most one active `"driver"` at a time.
 */
export async function setVehicleCrewRole(vehicleActor, actorId, nextRole) {
  if (!vehicleActor || !actorId || !VEHICLE_CREW_ROLES.includes(nextRole)) {
    return null;
  }
  const current = getVehicleCrew(vehicleActor).map((c) => ({
    actorId: c.actorId,
    uuid: c.uuid,
    name: c.name,
    img: c.img,
    role: c.role,
  }));

  if (nextRole === "driver") {
    for (const c of current) {
      if (c.role === "driver") c.role = "passenger";
    }
  }
  const target = current.find((c) => c.actorId === actorId);
  if (!target) return null;
  target.role = nextRole;
  return persistCrewRoster(vehicleActor, current);
}

/**
 * Remove a crew member from a `vehicle` Actor.
 */
export async function removeVehicleCrewMember(vehicleActor, actorId) {
  if (!vehicleActor || !actorId) return null;
  const filtered = getVehicleCrew(vehicleActor)
    .filter((c) => c.actorId !== actorId)
    .map((c) => ({
      actorId: c.actorId,
      uuid: c.uuid,
      name: c.name,
      img: c.img,
      role: c.role,
    }));
  return persistCrewRoster(vehicleActor, filtered);
}

/**
 * Roll a Driving / Piloting maneuver check for the Vehicle's assigned Driver
 * (or fallback 40% if unmanned).
 *
 * @param {Actor} vehicleActor
 * @param {object} [options]
 * @param {number} [options.modifier=0]
 */
export async function rollVehicleDriverManeuver(
  vehicleActor,
  { modifier = 0 } = {},
) {
  if (!vehicleActor) return null;
  const crew = getVehicleCrew(vehicleActor);
  const driver = crew.find((c) => c.role === "driver") ?? crew[0] ?? null;
  const baseSkill = driver ? driver.driveProficiency : 40;
  const target = Math.max(1, Math.min(99, baseSkill + (Number(modifier) || 0)));

  const r = await new Roll("1D100").evaluate();
  const total = Number(r.total) || 100;
  const isSuccess = total === 1 || (total !== 100 && total <= target);
  const isCritical =
    total === 1 ||
    total === 100 ||
    (total > 1 && total < 100 && total % 11 === 0);

  const driverName = driver
    ? driver.name
    : game.i18n.localize("DG.Vehicle.NoDriverAssigned");

  const content = `
    <div class="dg-vehicle-maneuver-card">
      <p><b>${foundry.utils.escapeHTML(
        vehicleActor.name,
      )}</b> — ${game.i18n.localize(
        "DG.Vehicle.DriverLabel",
      )}: <b>${foundry.utils.escapeHTML(driverName)}</b></p>
      <p>${game.i18n.localize(
        "DG.Vehicle.ManeuverRoll",
      )}: <b>${total} / ${target}%</b> — <strong>${
        isSuccess
          ? isCritical
            ? game.i18n.localize("DG.Roll.CriticalSuccess")
            : game.i18n.localize("DG.Roll.Success")
          : isCritical
          ? game.i18n.localize("DG.Roll.CriticalFailure")
          : game.i18n.localize("DG.Roll.Failure")
      }</strong></p>
    </div>
  `;

  await createDGChatMessage({
    actor: driver?.actor ?? vehicleActor,
    rollLabel: `<b>${game.i18n.localize("DG.Vehicle.ManeuverBtn")}</b>`,
    content,
  });

  return { total, target, isSuccess, isCritical, driver };
}

/**
 * Execute a Vehicle Ramming Attack:
 * 1. Rolls Driver's maneuver check (`1D100 <= driveProficiency`).
 * 2. On hit, evaluates Ramming Lethality (`computeVehicleRamLethality(vehicleActor)`)
 *    and applies Lethality / HP damage to selected targets (`game.user.targets`), if any!
 *
 * @param {Actor} vehicleActor
 */
export async function rollVehicleRamAttack(vehicleActor) {
  if (!vehicleActor) return null;
  const maneuver = await rollVehicleDriverManeuver(vehicleActor);
  if (!maneuver) return null;

  const ramLethality = computeVehicleRamLethality(vehicleActor);
  if (!maneuver.isSuccess) {
    return { ...maneuver, ramHit: false, ramLethality };
  }

  const lethRoll = await new Roll("1D100").evaluate();
  const d100 = Number(lethRoll.total) || 100;
  const outcome = computeLethalityOutcome({
    rollTotal: d100,
    baseLethality: ramLethality,
    isCritical: maneuver.isCritical,
    targetArmor: 0,
    armorPiercing: 3,
  });

  const selfImpactRoll = await new Roll("1D6").evaluate();
  const rawSelfImpact = Number(selfImpactRoll.total) || 1;
  const hullArmor = Math.max(
    0,
    Number(vehicleActor.system?.health?.protection ?? 0) || 0,
  );
  const selfHullDamage = Math.max(0, rawSelfImpact - hullArmor);
  if (selfHullDamage > 0 && vehicleActor.system?.health) {
    const curHull = Number(vehicleActor.system.health.value) || 0;
    await vehicleActor.update({
      "system.health.value": Math.max(0, curHull - selfHullDamage),
    });
  }

  const content = `
    <div class="dg-vehicle-ram-card">
      <p><b>${foundry.utils.escapeHTML(
        vehicleActor.name,
      )}</b> — <strong>${game.i18n.localize(
        "DG.Vehicle.RamHitTitle",
      )}</strong></p>
      <ul>
        <li>${game.i18n.localize(
          "DG.Roll.Lethality",
        )} (${ramLethality}%): <b>${d100}</b> → ${
          outcome.isLethalSuccess
            ? `<strong>${game.i18n.localize(
                "DG.Roll.LethalKill",
              )}</strong> (${ramLethality} ${game.i18n.localize(
                "DG.Attributes.HP",
              )} vs ${game.i18n.localize("DG.Traits.HugeTarget.Label")})`
            : `<b>${outcome.coverFallbackNetDamage} ${game.i18n.localize(
                "DG.Attributes.HP",
              )}</b> (${outcome.die1} + ${outcome.die2})`
        }</li>
        <li>${game.i18n.localize(
          "DG.Vehicle.RamHullRecoil",
        )}: <b>${selfHullDamage} ${game.i18n.localize(
          "DG.Attributes.HP",
        )}</b> (${rawSelfImpact} − ${hullArmor})</li>
      </ul>
    </div>
  `;

  await createDGChatMessage({
    actor: vehicleActor,
    rollLabel: `<b>${game.i18n.localize("DG.Vehicle.RamBtn")}</b>`,
    content,
  });

  return {
    ...maneuver,
    ramHit: true,
    ramLethality,
    d100,
    instantKill: outcome.isLethalSuccess,
    hpDamage: outcome.coverFallbackNetDamage,
    selfHullDamage,
  };
}

/**
 * Roll and apply Crash / Wreck collision damage (`1D6` / `2D6` / `2D10`) to every
 * crew member and passenger currently aboard the Vehicle.
 *
 * @param {Actor} vehicleActor
 * @param {object} [options]
 * @param {"low"|"moderate"|"severe"} [options.severity="moderate"]
 * @param {string} [options.customFormula]
 */
export async function applyVehicleCrashToCrew(
  vehicleActor,
  { severity = "moderate", customFormula = "" } = {},
) {
  if (!vehicleActor) return null;
  const formula =
    String(customFormula || "").trim() ||
    CRASH_SEVERITY_FORMULAS[severity] ||
    "2D6";
  const crew = getVehicleCrew(vehicleActor);

  const results = [];
  for (const member of crew) {
    const r = await new Roll(formula).evaluate();
    const dmg = Math.max(0, Math.trunc(Number(r.total) || 0));
    if (member.actor?.system?.health) {
      const curHp = Number(member.actor.system.health.value) || 0;
      const nextHp = Math.max(0, curHp - dmg);
      await member.actor.update({ "system.health.value": nextHp });
      results.push({
        name: member.name,
        role: member.role,
        damage: dmg,
        nextHp,
      });
    } else {
      results.push({
        name: member.name,
        role: member.role,
        damage: dmg,
        nextHp: null,
      });
    }
  }

  const rowsHtml = results.length
    ? results
        .map(
          (row) =>
            `<li><b>${foundry.utils.escapeHTML(row.name)}</b>: −<b>${
              row.damage
            } ${game.i18n.localize("DG.Attributes.HP")}</b>${
              row.nextHp !== null
                ? ` (${row.nextHp} ${game.i18n.localize("DG.Attributes.HP")})`
                : ""
            }</li>`,
        )
        .join("")
    : `<li><em>${game.i18n.localize("DG.Vehicle.CrewEmptyHint")}</em></li>`;

  await createDGChatMessage({
    actor: vehicleActor,
    rollLabel: `<b>${game.i18n.localize(
      "DG.Vehicle.CrashChatTitle",
    )} (${foundry.utils.escapeHTML(formula)})</b>`,
    content: `<p><b>${foundry.utils.escapeHTML(
      vehicleActor.name,
    )}</b> — ${game.i18n.localize(
      "DG.Vehicle.CrashChatIntro",
    )}</p><ul>${rowsHtml}</ul>`,
  });

  return { formula, results };
}

/**
 * Open a dialog allowing the Handler to pick Crash / Wreck collision severity
 * (`1D6`, `2D6`, `2D10`) and apply it to all aboard crew & passengers.
 *
 * @param {Actor} vehicleActor
 */
export async function openVehicleCrashDialog(vehicleActor) {
  if (!vehicleActor) return null;
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );

  const content = `
    <div class="dg-dialog-content">
      <p class="notes">${game.i18n.localize("DG.Vehicle.CrashDialogHint")}</p>
      <div class="form-group">
        <label>${game.i18n.localize("DG.Vehicle.CrashSeverityLabel")}</label>
        <select name="severity">
          <option value="low">${game.i18n.localize(
            "DG.Vehicle.CrashSeverity.low",
          )} (1D6)</option>
          <option value="moderate" selected>${game.i18n.localize(
            "DG.Vehicle.CrashSeverity.moderate",
          )} (2D6)</option>
          <option value="severe">${game.i18n.localize(
            "DG.Vehicle.CrashSeverity.severe",
          )} (2D10)</option>
        </select>
      </div>
    </div>
  `;

  return showDgDialog({
    content,
    window: {
      title: game.i18n.localize("DG.Vehicle.CrashDialogTitle"),
    },
    position: { width: 410 },
    buttons: [
      {
        action: "crash",
        label: game.i18n.localize("DG.Vehicle.CrashBtn"),
        icon: "fas fa-car-burst",
        default: true,
        callback: async (_e, _b, dialog) => {
          const root = getDialogContentRoot(dialog);
          const severity =
            root?.querySelector('[name="severity"]')?.value || "moderate";
          return applyVehicleCrashToCrew(vehicleActor, { severity });
        },
      },
    ],
  });
}
