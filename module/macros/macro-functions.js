import {
  getDGRollToken,
  getTokenFromChatSpeaker,
} from "../chat/dg-chat-card.js";
import { isWeaponJammed } from "../combat/range-and-aim.js";
import {
  adjustWeaponAmmo,
  parseWeaponAmmoState,
} from "../combat/weapon-ammo.js";
import DG from "../config/index.js";
import * as DGRolls from "../roll/roll.js";
import { isRollableWeaponDamage } from "../utils/register-helpers.js";

const { fromUuid } = foundry.utils;

/* -------------------------------------------- */
/*  Hotbar Macros                               */
/* -------------------------------------------- */

/**
 * Create a Macro from an Item drop.
 * Get an existing item macro if one exists, otherwise create a new one.
 * @param {Object} data     The dropped data
 * @param {number} slot     The hotbar slot to use
 * @returns {Promise}
 */
export async function createDeltaGreenMacro(data, slot) {
  if (data.type !== "Item") {
    return;
  }

  if (!data.uuid.includes("Actor.") && !data.uuid.includes("Token.")) {
    ui.notifications.warn(game.i18n.localize("DG.Macros.OwnedItemsOnly"));
    return;
  }

  const item = await fromUuid(data.uuid);

  if (item === null || typeof item === "undefined") {
    ui.notifications.warn(game.i18n.localize("DG.Macros.BadItem"));
    return;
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

  const skill = actor.system.skills[skillName];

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

  let shouldDeductAmmo = false;
  if (game.settings?.get(DG.ID, "trackWeaponAmmo")) {
    const ammoState = parseWeaponAmmoState(item);
    if (ammoState.hasAmmo) {
      if (ammoState.current <= 0) {
        ui.notifications.warn(
          game.i18n.format("DG.Combat.OutOfAmmoWarning", { name: item.name }),
        );
        return null;
      }
      shouldDeductAmmo = true;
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

  if (shouldDeductAmmo) {
    await adjustWeaponAmmo(item, -1);
  }

  if (roll.isSuccess && rollDamageOnSuccess) {
    const hasRegularDamage = isRollableWeaponDamage(item.system.damage);
    const hasLethality =
      Number.isFinite(Number(item.system.lethality)) &&
      Number(item.system.lethality) > 0;
    await item.roll({
      lethal: !hasRegularDamage && hasLethality,
      critical: roll.isCritical,
      ignoreArmor: roll.ignoreArmor,
      targets: roll.targets,
    });
  }

  return roll.isSuccess;
}
