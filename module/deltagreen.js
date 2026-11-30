// Import Modules
import DG from "./config/index.js";
import DeltaGreenActor from "./actor/actor.js";
import DGAgentSheet from "./sheets/agent-sheet.js";
import DeltaGreenItem from "./item/item.js";
import DGItemSheet from "./sheets/base-item-sheet.js";
import {
  DGRoll,
  DGPercentileRoll,
  DGLethalityRoll,
  DGDamageRoll,
  DGSanityDamageRoll,
} from "./roll/roll.js";
import registerSystemSettings from "./settings.js";
import preloadHandlebarsTemplates from "./templates.js";
import registerHandlebarsHelpers from "./utils/register-helpers.js";
import ParseDeltaGreenStatBlock from "./macros/stat-parser-macro.js";
import {
  createDeltaGreenMacro,
  rollActorCheckMacro,
  rollItemMacro,
  rollItemSkillCheckMacro,
  rollSkillMacro,
  rollSkillTestAndDamageForOwnedItem,
} from "./macros/macro-functions.js";
import {
  generateCoverLegendChat,
  openCellGroupRollDialog,
  openChaseResolutionDialog,
  postCellStatusSummary,
} from "./macros/handler-tools.js";
import { handleInlineActions } from "./chat/inline.js";
import { enrichDGChatCardMessage } from "./chat/dg-chat-card.js";
import runWorldMigration from "./utils/world-migration.js";
import injectSettingsAboutSection from "./utils/settings-sidebar-about.js";
import DGNPCSheet from "./sheets/npc-sheet.js";
import DGUnnaturalSheet from "./sheets/unnatural-sheet.js";
import DGVehicleSheet from "./sheets/vehicle-sheet.js";
import AgentData from "./data/actor/agent.js";
import UnnaturalData from "./data/actor/unnatural.js";
import NPCData from "./data/actor/npc.js";
import VehicleData from "./data/actor/vehicle.js";
import WeaponItemData from "./data/item/weapon.js";
import ArmorItemData from "./data/item/armor.js";
import MotivationItemData from "./data/item/motivation.js";
import BondItemData from "./data/item/bond.js";
import GearItemData from "./data/item/gear.js";
import TomeItemData from "./data/item/tome.js";
import RitualItemData from "./data/item/ritual.js";
import ProfessionItemData from "./data/item/profession.js";
import DGActiveEffect from "./active-effect/documents/dg-active-effect.js";
import DGActiveEffectConfig from "./applications/dg-active-effect-config.js";
import DGActiveEffectTypeDataModel from "./active-effect/data/dg-active-effect-data.js";
import { syncExhaustionEffect } from "./active-effect/runtime/exhaustion-effect.js";
import {
  pruneAllAgentsExpiredStimulants,
  pruneExpiredStimulantEffects,
} from "./active-effect/runtime/stimulant-effect.js";
import {
  applyCombatantAutoDexInitiative,
  createDGCombatClass,
} from "./combat/dg-combat.js";
import {
  handleConditionCanvasDrop,
  registerDGStatusEffects,
  toggleActorCondition,
} from "./combat/conditions.js";
import { processTurnStartRegeneration } from "./combat/actor-traits.js";
import {
  openHazardRegionBuilder,
  syncActorRespiratoryHazardEffects,
  triggerHazardRegionPrompt,
} from "./combat/hazard-regions.js";
import {
  openActorTraitsDialog,
  openEntityBuilder,
} from "./applications/entity-builder.js";
import { openNpcPoolManager } from "./applications/npc-pool-manager.js";
import { openChaseTracker } from "./applications/chase-tracker.js";
import {
  refreshCombatMiniHud,
  registerCombatMiniHudHooks,
} from "./applications/combat-mini-hud.js";
import {
  openHandlerSanityPromptDialog,
  postHandlerSanityPrompt,
} from "./sanity/sanity-automation.js";

const { DocumentSheetConfig } = foundry.applications.apps;

Hooks.once("init", async () => {
  Object.assign(CONFIG.Actor.dataModels, {
    // The keys are the types defined in system.json documentTypes.Actor
    agent: AgentData,
    unnatural: UnnaturalData,
    npc: NPCData,
    vehicle: VehicleData,
  });

  Object.assign(CONFIG.Item.dataModels, {
    weapon: WeaponItemData,
    armor: ArmorItemData,
    motivation: MotivationItemData,
    bond: BondItemData,
    gear: GearItemData,
    tome: TomeItemData,
    ritual: RitualItemData,
    profession: ProfessionItemData,
  });

  CONFIG.ActiveEffect.documentClass = DGActiveEffect;
  registerDGStatusEffects();
  CONFIG.ActiveEffect.dataModels.base = DGActiveEffectTypeDataModel;

  DocumentSheetConfig.registerSheet(
    DGActiveEffect,
    DG.ID,
    DGActiveEffectConfig,
    {
      makeDefault: true,
      label: "DG.ActiveEffects.SheetLabel",
    },
  );

  game.deltagreen = {
    DeltaGreenActor,
    DeltaGreenItem,
    DGActiveEffect,
    rollActorCheckMacro,
    rollItemMacro,
    rollItemSkillCheckMacro,
    rollSkillMacro,
    ParseDeltaGreenStatBlock,
    rollSkillTestAndDamageForOwnedItem,
    postCellStatusSummary,
    openCellGroupRollDialog,
    openChaseResolutionDialog,
    generateCoverLegendChat,
    openHazardRegionBuilder,
    syncActorRespiratoryHazardEffects,
    triggerHazardRegionPrompt,
    openEntityBuilder,
    openNpcPoolManager,
    openActorTraitsDialog,
    openChaseTracker,
    refreshCombatMiniHud,
    toggleActorCondition,
    openHandlerSanityPromptDialog,
    postHandlerSanityPrompt,
  };

  /**
   * Set an initiative formula and custom Combat document for the system
   */
  CONFIG.Combat.initiative = {
    formula: "@statistics.dex.value",
    decimals: 0,
  };
  CONFIG.Combat.documentClass = createDGCombatClass(Combat);

  // Register custom dice rolls
  [
    DGRoll,
    DGPercentileRoll,
    DGLethalityRoll,
    DGDamageRoll,
    DGSanityDamageRoll,
  ].forEach((cls) => CONFIG.Dice.rolls.push(cls));

  // Register System Settings
  registerSystemSettings();

  // Define custom Entity classes
  CONFIG.Actor.documentClass = DeltaGreenActor;
  CONFIG.Item.documentClass = DeltaGreenItem;

  // Unregister core v1 sheets if present, then register ApplicationV2 sheets.
  if (foundry.appv1?.sheets?.ActorSheet) {
    DocumentSheetConfig.unregisterSheet(
      Actor,
      "core",
      foundry.appv1.sheets.ActorSheet,
    );
  }
  if (foundry.appv1?.sheets?.ItemSheet) {
    DocumentSheetConfig.unregisterSheet(
      Item,
      "core",
      foundry.appv1.sheets.ItemSheet,
    );
  }

  // Register all actor sheets.
  const sheetClassMap = {
    agent: DGAgentSheet,
    npc: DGNPCSheet,
    unnatural: DGUnnaturalSheet,
    vehicle: DGVehicleSheet,
  };
  Object.entries(sheetClassMap).forEach(([actorType, SheetClass]) => {
    DocumentSheetConfig.registerSheet(Actor, DG.ID, SheetClass, {
      makeDefault: true,
      themes: null,
      label: `DG.Sheet.class.${actorType}`,
      types: [actorType],
    });
  });

  // Register item sheet.
  DocumentSheetConfig.registerSheet(Item, DG.ID, DGItemSheet, {
    makeDefault: true,
    label: "DG.Sheet.class.item",
    themes: null,
  });

  // Preload Handlebars Templates
  preloadHandlebarsTemplates();

  // Add Handlebars helpers
  registerHandlebarsHelpers();
});

/**
 * @param {ActiveEffect} effect
 * @returns {Actor|undefined}
 */
function getCharacterFromEffect(effect) {
  const { parent } = effect;
  if (
    parent?.documentName === "Actor" &&
    ["agent", "npc", "unnatural", "vehicle"].includes(parent.type)
  ) {
    return parent;
  }
  if (parent?.documentName === "Item") {
    const { actor } = parent;
    if (["agent", "npc", "unnatural", "vehicle"].includes(actor?.type)) {
      return actor;
    }
  }
  return undefined;
}

/**
 * @param {ActiveEffect} effect
 * @returns {Promise<void>}
 */
async function onAgentActiveEffectChange(effect) {
  const actor = getCharacterFromEffect(effect);
  if (!actor) return;
  actor.reset();
  if (actor.type !== "agent") return;
  if (game.user.isActiveGM) await pruneExpiredStimulantEffects(actor);
  await syncExhaustionEffect(actor);
}

registerCombatMiniHudHooks();

Hooks.on("createActiveEffect", (effect) => {
  onAgentActiveEffectChange(effect);
});

Hooks.on("updateActiveEffect", (effect) => {
  onAgentActiveEffectChange(effect);
});

Hooks.on("deleteActiveEffect", (effect) => {
  onAgentActiveEffectChange(effect);
});

Hooks.on("updateWorldTime", () => {
  if (!game.user.isActiveGM) return;
  pruneAllAgentsExpiredStimulants();
});

Hooks.on("updateItem", (item, changes) => {
  const flat = foundry.utils.flattenObject(changes);
  const transferStateKeys = [
    "system.equipped",
    "system.acuteEpisode",
    "system.crossedOut",
    "system.disorderCured",
  ];
  if (transferStateKeys.some((key) => key in flat)) {
    const { actor } = item;
    if (actor) {
      actor.reset();
      if (actor.sheet?.rendered) actor.sheet.render();
    }
  }

  // Dynamically apply or clear environmental respiratory hazard penalties when PPE / Hazmat is toggled
  if (
    item.actor &&
    ("system.equipped" in flat ||
      "system.respiratoryProtection" in flat ||
      "flags.deltagreen.grantedTraits" in flat)
  ) {
    const hasActiveGM = Boolean(game.users?.activeGM);
    if (hasActiveGM ? game.user?.isActiveGM : item.actor.isOwner) {
      syncActorRespiratoryHazardEffects(item.actor);
    }
  }

  if (
    item.type === "profession" &&
    "name" in flat &&
    item.actor?.type === "agent"
  ) {
    item.actor.update({ "system.biography.profession": item.name });
  }
});

Hooks.on("createItem", (item) => {
  if (!item?.actor) return;
  if (
    item.system?.respiratoryProtection ||
    item.flags?.deltagreen?.grantedTraits?.gasImmunity
  ) {
    const hasActiveGM = Boolean(game.users?.activeGM);
    if (hasActiveGM ? game.user?.isActiveGM : item.actor.isOwner) {
      syncActorRespiratoryHazardEffects(item.actor);
    }
  }
});

Hooks.on("deleteItem", (item) => {
  if (!item?.actor) return;
  if (
    item.system?.respiratoryProtection ||
    item.flags?.deltagreen?.grantedTraits?.gasImmunity
  ) {
    const hasActiveGM = Boolean(game.users?.activeGM);
    if (hasActiveGM ? game.user?.isActiveGM : item.actor.isOwner) {
      syncActorRespiratoryHazardEffects(item.actor);
    }
  }
});

Hooks.on("updateCombat", (combat, changed) => {
  if ("round" in changed || "turn" in changed) {
    processTurnStartRegeneration(combat);
  }
});

Hooks.once("ready", async () => {
  await runWorldMigration();

  // Wait to register hotbar drop hook on ready so that modules could register earlier if they want to
  // eslint-disable-next-line consistent-return
  Hooks.on("hotbarDrop", (bar, data, slot) => {
    // Intercept owned Items and dragged Actor Skills / Stats / SAN checks without breaking Macro reordering
    if (data?.type === "Item" || data?.type === "DGSkillRoll") {
      createDeltaGreenMacro(data, slot);
      return false;
    }
  });
});

Hooks.on("preCreateItem", (item) => {
  if (item.img === "icons/svg/item-bag.svg") {
    if (item.type === "bond") {
      item.updateSource({
        img: "systems/deltagreen/assets/icons/person-black-bg.svg",
      });
    } else if (item.type === "tome") {
      item.updateSource({
        img: "systems/deltagreen/assets/icons/book-cover.svg",
      });
    } else if (item.type === "ritual") {
      item.updateSource({
        img: "systems/deltagreen/assets/icons/bookmarklet.svg",
      });
    } else {
      item.updateSource({
        img: "systems/deltagreen/assets/icons/swap-bag-black-bg.svg",
      });
    }
  }
});

// Hook into the render call for the Actors Directory to add Stat Parser & Step-by-Step Entity Builder buttons
Hooks.on("renderActorDirectory", (app, element) => {
  if (!game.user.isGM) return;

  const footer = element?.querySelector?.(".directory-footer");
  if (!footer) return;

  if (!footer.querySelector("#statParserButton")) {
    const button = document.createElement("button");
    button.id = "statParserButton";
    button.type = "button";

    const icon = document.createElement("i");
    icon.classList.add("fas", "fa-file-import");
    button.appendChild(icon);
    button.append(game.i18n.localize("DG.StatParser.Button"));

    footer.appendChild(button);
    button.addEventListener("click", () => {
      ParseDeltaGreenStatBlock();
    });
  }

  if (!footer.querySelector("#dgEntityBuilderButton")) {
    const builderBtn = document.createElement("button");
    builderBtn.id = "dgEntityBuilderButton";
    builderBtn.type = "button";

    const bIcon = document.createElement("i");
    bIcon.classList.add("fas", "fa-compass-drafting");
    builderBtn.appendChild(bIcon);
    builderBtn.append(game.i18n.localize("DG.Builder.ActorDirButton"));

    footer.appendChild(builderBtn);
    builderBtn.addEventListener("click", () => {
      openEntityBuilder("unnatural");
    });
  }

  if (!footer.querySelector("#dgChaseTrackerButton")) {
    const chaseBtn = document.createElement("button");
    chaseBtn.id = "dgChaseTrackerButton";
    chaseBtn.type = "button";

    const cIcon = document.createElement("i");
    cIcon.classList.add("fas", "fa-person-running");
    chaseBtn.appendChild(cIcon);
    chaseBtn.append(game.i18n.localize("DG.Chase.ActorDirButton"));

    footer.appendChild(chaseBtn);
    chaseBtn.addEventListener("click", () => {
      openChaseTracker();
    });
  }
});

// Hook into the Items Directory to add the Step-by-Step Item Constructor button
Hooks.on("renderItemDirectory", (app, element) => {
  if (!game.user.isGM) return;

  const footer = element?.querySelector?.(".directory-footer");
  if (!footer || footer.querySelector("#dgItemBuilderButton")) return;

  const builderBtn = document.createElement("button");
  builderBtn.id = "dgItemBuilderButton";
  builderBtn.type = "button";

  const bIcon = document.createElement("i");
  bIcon.classList.add("fas", "fa-compass-drafting");
  builderBtn.appendChild(bIcon);
  builderBtn.append(game.i18n.localize("DG.Builder.ItemDirButton"));

  footer.appendChild(builderBtn);
  builderBtn.addEventListener("click", () => {
    openEntityBuilder("item");
  });
});

// Add documentation, support, and changelog links to the Settings sidebar.
Hooks.on("renderSettings", (app, element) => {
  injectSettingsAboutSection(element);
});

// Note - this event is fired on ALL connected clients...
Hooks.on("createActor", async (actor, options, userId) => {
  try {
    // use this to trap on if this hook is firing for the same user that triggered the create
    // can put logic specific to a particular user session below
    if (userId !== game.user.id) return;
    if (actor === null) return;

    if (actor.type === "agent") {
      // throw on an unarmed strike item for convenience
      actor.AddUnarmedAttackItemIfMissing();
    } else if (actor.type === "vehicle") {
      actor.AddBaseVehicleItemsIfMissing();
    }
  } catch (ex) {
    console.log(ex);
  }
});

Hooks.on("preCreateCombatant", (combatant, data) => {
  applyCombatantAutoDexInitiative(combatant, data);
});

Hooks.on("dropCanvasData", (canvasInstance, data) => {
  handleConditionCanvasDrop(canvasInstance, data);
});

Hooks.on("renderGamePause", function (_, html, context, options) {
  const isPaused = context?.paused ?? options?.cssClass === "paused";
  if (!isPaused) return;

  try {
    if (!game.settings.get(DG.ID, "customPauseIcon")) return;

    const gamePausedOverrideText = game.i18n.has("DG.MissionPaused")
      ? game.i18n.localize("DG.MissionPaused")
      : undefined;

    if (typeof gamePausedOverrideText === "undefined") {
      return;
    }

    const caption = html?.querySelector?.("figcaption");
    if (caption) caption.textContent = gamePausedOverrideText;
    html?.querySelector?.("img")?.classList?.remove("fa-spin"); // I don't like the logo spinning personally
  } catch {
    // noop
  }
});

function addEventListenerToChatMessage(element) {
  element.addEventListener("click", (event) => {
    const btnWithAction = event.target.closest("button[data-action]");
    const message = event.target.closest("li[data-message-id]");

    const { messageId } = message?.dataset || {};
    if (btnWithAction && messageId) {
      if (
        btnWithAction.dataset.action === "roll-damage" ||
        btnWithAction.dataset.action === "roll-lethality"
      ) {
        event.stopPropagation();
        return;
      }
      event.stopPropagation();
      handleInlineActions(btnWithAction, messageId);
    }
  });
}

Hooks.on("renderChatLog", async (app, element) => {
  addEventListenerToChatMessage(element);
});

Hooks.on("renderChatMessageHTML", async (message, element, context) => {
  if (message.getFlag(DG.ID, "chatCard")) {
    element.classList.add("dg-chat-card-message");
    enrichDGChatCardMessage(message, element);
  }

  // ignore non chat card notifications
  if (!context.canClose) return;

  addEventListenerToChatMessage(element);
});
