import {
  getDGRollToken,
  getTokenFromChatSpeaker,
} from "../chat/dg-chat-card.js";
import { isWeaponJammed } from "../combat/range-and-aim.js";
import { resolveWeaponFireModeState } from "../combat/selective-fire.js";
import {
  adjustWeaponAmmo,
  parseWeaponAmmoState,
} from "../combat/weapon-ammo.js";
import DG from "../config/index.js";
import * as DGRolls from "../roll/roll.js";
import { isRollableWeaponDamage } from "../utils/register-helpers.js";

const { fromUuid } = foundry.utils;

const CHECK_MACRO_ICONS = {
  sanity: "systems/deltagreen/assets/icons/cowled.svg",
  stat: "systems/deltagreen/assets/icons/person-black-bg.svg",
  "special-training": "systems/deltagreen/assets/icons/crosshair.svg",
  skill: "systems/deltagreen/assets/icons/papers.svg",
};

/* -------------------------------------------- */
/*  Hotbar Macros                               */
/* -------------------------------------------- */

/**
 * Create a Hotbar Script Macro from a dragged Skill, Stat, SAN, or Special Training check.
 *
 * @param {object} data
 * @param {number} slot
 * @returns {Promise<Macro|null>}
 */
export async function createDeltaGreenSkillMacro(data, slot) {
  if (data?.type !== "DGSkillRoll") return null;

  const rollType = String(data.rollType || "skill");
  const key = String(data.key || "");
  const specialTrainingName = String(data.specialTrainingName || "");
  const actorUuid = String(data.actorUuid || "");
  const label = String(data.label || key || rollType).trim();

  const payloadJson = JSON.stringify({
    rollType,
    key,
    specialTrainingName,
    actorUuid,
  });
  const command = `await game.deltagreen.rollActorCheckMacro({ ...${payloadJson}, event: typeof event !== "undefined" ? event : undefined });`;
  const img = CHECK_MACRO_ICONS[rollType] || CHECK_MACRO_ICONS.skill;

  let macro =
    game.macros?.find?.(
      (m) => m.name === label && m.command === command && m.isOwner,
    ) ?? null;

  if (!macro) {
    macro = await Macro.create({
      name: label,
      type: "script",
      img,
      command,
      flags: { "deltagreen.skillMacro": true },
    });
  }

  await game.user.assignHotbarMacro(macro, slot);
  return macro;
}

/**
 * Create a Macro from an Item or Skill/Check drop onto the Foundry Hotbar.
 * @param {Object} data     The dropped data
 * @param {number} slot     The hotbar slot to use
 * @returns {Promise}
 */
export async function createDeltaGreenMacro(data, slot) {
  if (data?.type === "DGSkillRoll") {
    return createDeltaGreenSkillMacro(data, slot);
  }
  if (data.type !== "Item") {
    return null;
  }

  if (!data.uuid.includes("Actor.") && !data.uuid.includes("Token.")) {
    ui.notifications.warn(game.i18n.localize("DG.Macros.OwnedItemsOnly"));
    return null;
  }

  const item = await fromUuid(data.uuid);

  if (item === null || typeof item === "undefined") {
    ui.notifications.warn(game.i18n.localize("DG.Macros.BadItem"));
    return null;
  }

  let command = "";
  if (item.type !== "weapon") {
    command = `(await fromUuid("${data.uuid}")).sheet.render({ force: true })`;
  } else {
    command =
      "// If a damage roll on a successful attack should not be automatically rolled, change the second argument from 'true' to 'false':";
    command += `\ngame.deltagreen.rollSkillTestAndDamageForOwnedItem("${data.uuid}", true, typeof event !== "undefined" ? event : undefined);`;
  }

  const macro = await Macro.create({
    name: item.name,
    type: "script",
    img: item.img,
    thumbnail: item.img,
    command,
    flags: { "deltagreen.itemMacro": true },
  });

  await game.user.assignHotbarMacro(macro, slot);
  return macro;
}

/**
 * Trigger an owned item's damage/lethality roll by ID or name.
 * @param {string} itemId
 * @return {Promise}
 */
export async function rollItemMacro(itemId) {
  const speaker = ChatMessage.getSpeaker();
  let actor;
  if (speaker.token) actor = game.actors.tokens[speaker.token];
  if (!actor) actor = game.actors.get(speaker.actor);

  if (!actor)
    return ui.notifications.warn(
      game.i18n.localize("DG.Macros.SelectActorFirst"),
    );

  let item = actor ? actor.items.find((i) => i._id === itemId) : null;
  if (!item) {
    item = actor ? actor.items.find((i) => i.name === itemId) : null;
  }

  if (!item)
    return ui.notifications.warn(
      game.i18n.format("DG.Macros.NoItemNamed", { name: itemId }),
    );

  return item.roll({
    event: typeof window !== "undefined" ? window.event ?? {} : {},
  });
}

export async function rollItemSkillCheckMacro(itemId, explicitEvent) {
  const speaker = ChatMessage.getSpeaker();
  let actor;
  if (speaker.token) actor = game.actors.tokens[speaker.token];
  if (!actor) actor = game.actors.get(speaker.actor);

  if (!actor)
    return ui.notifications.warn(
      game.i18n.localize("DG.Macros.SelectActorFirst"),
    );

  let item = actor ? actor.items.find((i) => i._id === itemId) : null;
  if (!item) {
    item = actor ? actor.items.find((i) => i.name === itemId) : null;
  }

  if (!item)
    return ui.notifications.warn(
      game.i18n.format("DG.Macros.NoItemId", { id: itemId }),
    );

  if (isWeaponJammed(item)) {
    return ui.notifications.warn(
      game.i18n.format("DG.Combat.WeaponIsJammedWarning", { name: item.name }),
    );
  }

  let shouldDeductAmmo = false;
  if (item.type === "weapon" && game.settings?.get(DG.ID, "trackWeaponAmmo")) {
    const ammoState = parseWeaponAmmoState(item);
    if (ammoState.hasAmmo) {
      if (ammoState.current <= 0) {
        return ui.notifications.warn(
          game.i18n.format("DG.Combat.OutOfAmmoWarning", { name: item.name }),
        );
      }
      shouldDeductAmmo = true;
    }
  }

  const skillName = item.system.skill.toString();
  const token = getTokenFromChatSpeaker(speaker) ?? getDGRollToken(actor);
  const roll = new DGRolls.DGPercentileRoll(
    "1D100",
    {},
    { rollType: "weapon", key: skillName, actor, item, token },
  );
  const resolvedEvent =
    explicitEvent ?? (typeof window !== "undefined" ? window.event ?? {} : {});
  const rolled = await DGRolls.processDGRoll(resolvedEvent, roll);
  if (rolled && shouldDeductAmmo) {
    await adjustWeaponAmmo(item, -1);
  }
  return rolled;
}

export function rollSkillMacro(skillName, explicitEvent) {
  const speaker = ChatMessage.getSpeaker();
  let actor;
  if (speaker.token) actor = game.actors.tokens[speaker.token];
  if (!actor) actor = game.actors.get(speaker.actor);

  if (!actor)
    return ui.notifications.warn(
      game.i18n.localize("DG.Macros.SelectActorFirst"),
    );

  const skill =
    actor.system?.skills?.[skillName] ?? actor.system?.typedSkills?.[skillName];

  if (!skill)
    return ui.notifications.warn(game.i18n.localize("DG.Macros.BadSkill"));

  const token = getTokenFromChatSpeaker(speaker) ?? getDGRollToken(actor);
  const roll = new DGRolls.DGPercentileRoll(
    "1D100",
    {},
    { rollType: "skill", key: skillName, actor, token },
  );
  const resolvedEvent =
    explicitEvent ?? (typeof window !== "undefined" ? window.event ?? {} : {});
  return DGRolls.processDGRoll(resolvedEvent, roll);
}

/**
 * Execute any dragged Actor check (skill, typedSkill, special-training, stat, sanity, luck)
 * from a Hotbar macro without needing to open the character sheet.
 * Prefers the currently controlled token's Actor when one is selected, otherwise falls back
 * to the macro's saved `actorUuid` or `game.user.character`.
 *
 * @param {object} params
 * @param {string} [params.rollType="skill"]
 * @param {string} [params.key=""]
 * @param {string} [params.specialTrainingName=""]
 * @param {string} [params.actorUuid=""]
 * @param {Event|object} [params.event]
 * @returns {Promise<boolean|void>}
 */
export async function rollActorCheckMacro({
  rollType = "skill",
  key = "",
  specialTrainingName = "",
  actorUuid = "",
  event: explicitEvent = undefined,
} = {}) {
  let actor = null;
  let token = null;

  const controlled =
    typeof canvas !== "undefined" && canvas?.ready
      ? canvas.tokens?.controlled?.[0] ?? null
      : null;
  if (controlled?.actor) {
    actor = controlled.actor;
    token = controlled.document ?? controlled;
  }

  if (!actor && actorUuid && typeof globalThis.fromUuid === "function") {
    try {
      const resolved = await globalThis.fromUuid(actorUuid);
      actor = resolved?.actor ?? resolved ?? null;
    } catch {
      actor = null;
    }
  }

  if (!actor) {
    const speaker = ChatMessage.getSpeaker();
    if (speaker.token) actor = game.actors?.tokens?.[speaker.token] ?? null;
    if (!actor && speaker.actor)
      actor = game.actors?.get?.(speaker.actor) ?? null;
    if (!actor && game.user?.character) actor = game.user.character;
    token = getTokenFromChatSpeaker(speaker) ?? getDGRollToken(actor);
  } else if (!token) {
    token = getDGRollToken(actor);
  }

  if (!actor) {
    return ui.notifications.warn(
      game.i18n.localize("DG.Macros.SelectActorFirst"),
    );
  }

  if (rollType === "skill") {
    const skillObj =
      actor.system?.skills?.[key] ?? actor.system?.typedSkills?.[key];
    if (!skillObj) {
      return ui.notifications.warn(game.i18n.localize("DG.Macros.BadSkill"));
    }
  }

  const roll = DGRolls.createDGRollFromDataset(
    {
      rolltype: rollType,
      key,
      name: specialTrainingName || undefined,
    },
    { actor, token },
  );
  const resolvedEvent =
    explicitEvent ?? (typeof window !== "undefined" ? window.event ?? {} : {});
  return DGRolls.processDGRoll(resolvedEvent, roll);
}

/**
 * Roll a weapon skill check (with full ammo tracking, hotkeys, tactical calculator,
 * range modifiers, and aiming consumption) for an owned weapon item, optionally rolling
 * damage/lethality automatically on hit.
 *
 * @param {string} itemUuId
 * @param {boolean} [rollDamageOnSuccess=true]
 * @param {Event|object} [explicitEvent]
 * @returns {Promise<null|boolean>}
 */
export async function rollSkillTestAndDamageForOwnedItem(
  itemUuId,
  rollDamageOnSuccess = true,
  explicitEvent = undefined,
) {
  let item;

  try {
    item = await fromUuid(itemUuId);

    if (item == null) {
      ui.notifications.warn(game.i18n.localize("DG.Macros.InvalidItem"));
      return null;
    }

    if (item.type !== "weapon") {
      ui.notifications.warn(game.i18n.localize("DG.Macros.WeaponsOnly"));
      return null;
    }
  } catch {
    ui.notifications.warn(game.i18n.localize("DG.Macros.InvalidItem"));
    return null;
  }

  if (isWeaponJammed(item)) {
    ui.notifications.warn(
      game.i18n.format("DG.Combat.WeaponIsJammedWarning", { name: item.name }),
    );
    return null;
  }

  const fireState = resolveWeaponFireModeState(item);
  let weaponAmmoCost = 0;
  if (game.settings?.get(DG.ID, "trackWeaponAmmo")) {
    const ammoState = parseWeaponAmmoState(item);
    if (ammoState.hasAmmo) {
      if (ammoState.current <= 0) {
        ui.notifications.warn(
          game.i18n.format("DG.Combat.OutOfAmmoWarning", { name: item.name }),
        );
        return null;
      }
      if (ammoState.current < fireState.ammoCost) {
        ui.notifications.warn(
          game.i18n.format("DG.Combat.InsufficientBurstAmmoWarning", {
            name: item.name,
            mode: fireState.fullLabel,
            needed: fireState.ammoCost,
            current: ammoState.current,
          }),
        );
        return null;
      }
      weaponAmmoCost = fireState.ammoCost;
    }
  }

  const actor = item.parent ?? null;
  const speaker = ChatMessage.getSpeaker();
  const token = getTokenFromChatSpeaker(speaker) ?? getDGRollToken(actor);
  const rollOptions = {
    rollType: "weapon",
    key: item.system.skill,
    actor,
    specialTrainingName: null,
    item,
    token,
  };

  const roll = new DGRolls.DGPercentileRoll("1D100", {}, rollOptions);
  const resolvedEvent =
    explicitEvent ?? (typeof window !== "undefined" ? window.event ?? {} : {});

  const rolled = await DGRolls.processDGRoll(resolvedEvent, roll);
  if (!rolled) return null;

  if (weaponAmmoCost > 0) {
    await adjustWeaponAmmo(item, -weaponAmmoCost);
  }

  if (roll.isSuccess && rollDamageOnSuccess) {
    const hasRegularDamage = isRollableWeaponDamage(item.system.damage);
    const hasLethality =
      Number.isFinite(Number(item.system.lethality)) &&
      Number(item.system.lethality) > 0;
    const useLethal = fireState.hasSelectiveFire
      ? fireState.isBurst
      : !hasRegularDamage && hasLethality;
    await item.roll({
      lethal: useLethal,
      lethalityOverride: fireState.isBurst
        ? fireState.effectiveLethality
        : null,
      killRadiusOverride: fireState.isBurst
        ? fireState.effectiveKillRadius
        : null,
      critical: roll.isCritical,
      ignoreArmor: roll.ignoreArmor,
      targets: roll.targets,
    });
  }

  return roll.isSuccess;
}
