import DG from "../config/index.js";
import { findActiveRespiratoryProtectionGear } from "../gear/gear-automation.js";
import { hasActorTrait, isActorImmuneToHazard } from "./actor-traits.js";

/**
 * Built-in environmental hazard presets (Agent's Handbook pp. 61–64).
 */
export const HAZARD_PRESETS = Object.freeze({
  fire: {
    id: "fire",
    labelKey: "DG.HazardRegion.Presets.Fire",
    color: "#d84315",
    radiusMeters: 6,
    saveStat: "dex",
    damageFormula: "2D6",
    lethality: 0,
    effectPenalty: 0,
    sanLoss: "",
    statusId: "dg-burning",
  },
  smoke: {
    id: "smoke",
    labelKey: "DG.HazardRegion.Presets.Smoke",
    color: "#546e7a",
    radiusMeters: 10,
    saveStat: "con",
    damageFormula: "1D6",
    lethality: 0,
    effectPenalty: -20,
    sanLoss: "",
    statusId: "",
  },
  chemical: {
    id: "chemical",
    labelKey: "DG.HazardRegion.Presets.Chemical",
    color: "#9e9d24",
    radiusMeters: 10,
    saveStat: "con",
    damageFormula: "",
    lethality: 0,
    effectPenalty: -40,
    sanLoss: "",
    statusId: "",
  },
  radiation: {
    id: "radiation",
    labelKey: "DG.HazardRegion.Presets.Radiation",
    color: "#fbc02d",
    radiusMeters: 15,
    saveStat: "con",
    damageFormula: "",
    lethality: 10,
    effectPenalty: -20,
    sanLoss: "",
    statusId: "",
  },
  acid: {
    id: "acid",
    labelKey: "DG.HazardRegion.Presets.Acid",
    color: "#43a047",
    radiusMeters: 4,
    saveStat: "dex",
    damageFormula: "1D10",
    lethality: 0,
    effectPenalty: 0,
    sanLoss: "",
    statusId: "",
  },
  unnatural_terror: {
    id: "unnatural_terror",
    labelKey: "DG.HazardRegion.Presets.UnnaturalTerror",
    color: "#6a1b9a",
    radiusMeters: 10,
    saveStat: "",
    damageFormula: "",
    lethality: 0,
    effectPenalty: 0,
    sanLoss: "1/1D6",
    statusId: "",
  },
});

const recentHazardTriggerMap = new Map();
const DEBOUNCE_MS = 1200;

/**
 * Reset internal trigger debounce cache (primarily for tests).
 */
export function clearHazardTriggerCache() {
  recentHazardTriggerMap.clear();
}

/**
 * Build Foundry v14 Scene Region document data for an environmental hazard zone,
 * including an `executeScript` RegionBehavior subscribed to `tokenEnter` and `tokenTurnStart`.
 *
 * @param {object} params
 * @param {string} params.name
 * @param {string} [params.presetId="fire"]
 * @param {string} [params.color="#d84315"]
 * @param {number} params.radiusMeters
 * @param {number} params.x
 * @param {number} params.y
 * @param {number} params.distancePixels
 * @param {string} [params.saveStat=""]
 * @param {string} [params.damageFormula=""]
 * @param {number} [params.lethality=0]
 * @param {number} [params.effectPenalty=0]
 * @param {string} [params.sanLoss=""]
 * @param {string} [params.statusId=""]
 * @param {string|null} [params.levelId=null]
 * @returns {object}
 */
export function buildHazardRegionData({
  name,
  presetId = "fire",
  color = "#d84315",
  radiusMeters,
  x,
  y,
  distancePixels,
  saveStat = "",
  damageFormula = "",
  lethality = 0,
  effectPenalty = 0,
  sanLoss = "",
  statusId = "",
  levelId = null,
}) {
  const radius = Math.max(1, Number(radiusMeters) || 6);
  const radiusPx = radius * distancePixels;
  const visibility =
    typeof CONST !== "undefined" &&
    CONST.REGION_VISIBILITY?.ALWAYS !== undefined
      ? CONST.REGION_VISIBILITY.ALWAYS
      : 2;

  const hazardConfig = {
    presetId,
    name: String(name || "Hazard Zone").trim(),
    color,
    radiusMeters: radius,
    saveStat: String(saveStat || "").trim(),
    damageFormula: String(damageFormula || "").trim(),
    lethality: Math.max(0, Math.min(100, Number(lethality) || 0)),
    effectPenalty: Number(effectPenalty) || 0,
    sanLoss: String(sanLoss || "").trim(),
    statusId: String(statusId || "").trim(),
  };

  const regionData = {
    name: `${hazardConfig.name} (${radius}m)`,
    color: hazardConfig.color,
    shapes: [
      {
        type: "circle",
        x,
        y,
        radius: radiusPx,
        gridBased: true,
      },
    ],
    restriction: { enabled: false },
    highlightMode: "coverage",
    displayMeasurements: true,
    visibility,
    behaviors: [
      {
        name: hazardConfig.name,
        type: "executeScript",
        system: {
          events: ["tokenEnter", "tokenTurnStart"],
          source:
            "game.deltagreen?.triggerHazardRegionPrompt?.(region, event);",
        },
      },
    ],
    flags: {
      [DG.ID]: {
        hazardRegion: true,
        hazardConfig,
      },
    },
  };

  if (levelId) {
    regionData.levels = [levelId];
  }
  return regionData;
}

/**
 * Place an environmental hazard Scene Region on the active Foundry v14 canvas.
 *
 * @param {object} config
 * @returns {Promise<Document|null>}
 */
export async function placeHazardSceneRegion(config = {}) {
  if (typeof canvas === "undefined" || !canvas?.ready || !canvas?.scene) {
    ui?.notifications?.warn(
      game.i18n.localize("DG.Combat.NoActiveSceneWarning"),
    );
    return null;
  }

  const preset = HAZARD_PRESETS[config.presetId] ?? HAZARD_PRESETS.fire;
  const resolvedName =
    String(config.name ?? "").trim() || game.i18n.localize(preset.labelKey);
  const distancePixels =
    canvas.dimensions?.distancePixels ??
    (canvas.dimensions?.size ?? 100) / (canvas.dimensions?.distance ?? 1);

  let x = canvas.stage?.pivot?.x ?? 1000;
  let y = canvas.stage?.pivot?.y ?? 1000;

  const firstTarget = game?.user?.targets
    ? Array.from(game.user.targets)[0]
    : null;
  const hasTargetCenter = Boolean(firstTarget?.center);
  if (hasTargetCenter) {
    x = firstTarget.center.x;
    y = firstTarget.center.y;
  }

  const regionData = buildHazardRegionData({
    presetId: config.presetId ?? preset.id,
    name: resolvedName,
    color: config.color ?? preset.color,
    radiusMeters: Number(config.radiusMeters) || preset.radiusMeters,
    x,
    y,
    distancePixels,
    saveStat: config.saveStat ?? preset.saveStat,
    damageFormula: config.damageFormula ?? preset.damageFormula,
    lethality:
      config.lethality !== undefined ? config.lethality : preset.lethality,
    effectPenalty:
      config.effectPenalty !== undefined
        ? config.effectPenalty
        : preset.effectPenalty,
    sanLoss: config.sanLoss ?? preset.sanLoss,
    statusId: config.statusId ?? preset.statusId,
    levelId: canvas.level?.id ?? null,
  });

  let createdRegion = null;
  if (!hasTargetCenter && typeof canvas.regions?.placeRegion === "function") {
    createdRegion = await canvas.regions.placeRegion(regionData, {
      create: true,
      attachToToken: false,
    });
  } else {
    const created = await canvas.scene.createEmbeddedDocuments("Region", [
      regionData,
    ]);
    createdRegion = created?.[0] ?? null;
  }

  if (createdRegion) {
    ui?.notifications?.info(
      game.i18n.format("DG.HazardRegion.PlacedNotification", {
        name: resolvedName,
        radius: regionData.flags[DG.ID].hazardConfig.radiusMeters,
      }),
    );
  }
  return createdRegion;
}

/**
 * Post an interactive Hazard Zone prompt card to Chat when a token enters or starts its turn
 * inside a Delta Green hazard Scene Region.
 *
 * @param {RegionDocument|object} region
 * @param {object} event
 * @returns {Promise<ChatMessage|null>}
 */
export async function triggerHazardRegionPrompt(region, event) {
  const hazardConfig = region?.flags?.[DG.ID]?.hazardConfig;
  if (!hazardConfig) return null;

  // Prevent duplicate messages across multiple connected clients: active GM posts the card
  const hasActiveGM = Boolean(
    game?.users?.activeGM ||
      Array.from(game?.users ?? []).some((u) => u?.isGM && u?.active),
  );
  if (hasActiveGM && !game?.user?.isGM) return null;

  const tokenDoc = event?.data?.token ?? event?.token ?? null;
  const actor = tokenDoc?.actor ?? null;
  if (!actor || !["agent", "npc", "unnatural"].includes(actor.type)) {
    return null;
  }

  const dedupeKey = `${region.id ?? region._id ?? region.name}:${
    tokenDoc.id ?? tokenDoc._id ?? actor.id
  }:${event?.name ?? "enter"}`;
  const now = Date.now();
  const prev = recentHazardTriggerMap.get(dedupeKey) ?? 0;
  if (now - prev < DEBOUNCE_MS) return null;
  recentHazardTriggerMap.set(dedupeKey, now);

  const isTurnStart =
    event?.name === "tokenTurnStart" || event?.type === "tokenTurnStart";
  const triggerLabel = game.i18n.localize(
    isTurnStart
      ? "DG.HazardRegion.TriggerTurnStart"
      : "DG.HazardRegion.TriggerEnter",
  );

  const saveLabel = hazardConfig.saveStat
    ? `${game.i18n.localize("DG.HazardRegion.RollSave")}: ${game.i18n.localize(
        `DG.Attributes.${hazardConfig.saveStat}`,
      )}×5`
    : "";

  const hasLethality = Number(hazardConfig.lethality) > 0;
  const hasDamage = Boolean(hazardConfig.damageFormula);
  const hasDamageOrLethality = hasLethality || hasDamage;
  let damageButtonLabel = "";
  if (hasLethality) {
    damageButtonLabel = `${game.i18n.localize("DG.Messages.RollLethality")}: ${
      hazardConfig.lethality
    }%`;
  } else if (hasDamage) {
    damageButtonLabel = `${game.i18n.localize("DG.Messages.RollDamage")}: ${
      hazardConfig.damageFormula
    }`;
  }

  const renderFn = foundry.applications.handlebars.renderTemplate;
  const content = await renderFn(
    "systems/deltagreen/templates/chat/hazard-prompt-card.hbs",
    {
      hazardName: hazardConfig.name,
      triggerLabel,
      actorName: tokenDoc?.name || actor.name,
      actorUuid: actor.uuid ?? "",
      description: game.i18n.localize("DG.HazardRegion.CardDescription"),
      saveStat: hazardConfig.saveStat,
      saveLabel,
      hasDamageOrLethality,
      damageButtonLabel,
      hasEffectPenalty: Number(hazardConfig.effectPenalty) !== 0,
      effectPenalty: hazardConfig.effectPenalty,
      sanLoss: hazardConfig.sanLoss,
    },
  );

  const ChatMessageCls = foundry.utils.getDocumentClass("ChatMessage");
  const createdMsg = await ChatMessageCls.create({
    speaker: ChatMessageCls.getSpeaker?.({ actor }) ?? {},
    content,
    flags: {
      [DG.ID]: {
        hazardPrompt: {
          ...hazardConfig,
          regionId: region.id ?? region._id ?? null,
          actorUuid: actor.uuid ?? "",
          tokenUuid: tokenDoc?.uuid ?? "",
          actorName: tokenDoc?.name || actor.name,
        },
      },
    },
  });

  // For airborne/respiratory hazard zones (`smoke`, `chemical`, `dg-suffocating`),
  // automatically apply the zone penalty on entry unless protected by PPE or gas immunity.
  // eslint-disable-next-line no-use-before-define
  if (isRespiratoryHazardConfig(hazardConfig)) {
    // eslint-disable-next-line no-use-before-define
    await applyHazardEffectToActor(actor, hazardConfig, {
      regionId: region.id ?? region._id ?? null,
    });
  }

  return createdMsg;
}

/**
 * Determine whether a hazard zone configuration represents an airborne / respiratory hazard
 * mitigated by PPE (`respiratoryProtection: true`) or `gasImmunity`.
 *
 * @param {object|null|undefined} hazardConfig
 * @returns {boolean}
 */
export function isRespiratoryHazardConfig(hazardConfig) {
  if (!hazardConfig) return false;
  const presetId = String(hazardConfig.presetId || "").trim();
  const statusId = String(hazardConfig.statusId || "").trim();
  return (
    presetId === "smoke" ||
    presetId === "chemical" ||
    statusId === "dg-suffocating" ||
    Boolean(hazardConfig.requiresRespiratoryPPE)
  );
}

/**
 * Check whether a Token / TokenDocument currently resides inside a Foundry v14 Hazard Scene Region.
 * Supports `region.tokens`, `tokenDoc.regions`, `region.testPoint`, and circle geometry fallback.
 *
 * @param {Token|TokenDocument|object} tokenLike
 * @param {RegionDocument|object} region
 * @param {object} [sceneDims]
 * @returns {boolean}
 */
export function isTokenInsideHazardRegion(tokenLike, region, sceneDims = null) {
  if (!tokenLike || !region) return false;
  const doc = tokenLike.document ?? tokenLike;
  const tokenId = doc.id ?? doc._id ?? tokenLike.id ?? null;
  const regionId = region.id ?? region._id ?? null;

  if (region.tokens) {
    if (typeof region.tokens.has === "function" && region.tokens.has(doc)) {
      return true;
    }
    const tokenArr = Array.from(region.tokens);
    if (tokenId && tokenArr.some((t) => (t?.id ?? t?._id ?? t) === tokenId)) {
      return true;
    }
  }

  if (doc.regions) {
    if (typeof doc.regions.has === "function" && doc.regions.has(region)) {
      return true;
    }
    const regArr = Array.from(doc.regions);
    if (regionId && regArr.some((r) => (r?.id ?? r?._id ?? r) === regionId)) {
      return true;
    }
  }

  const gridPx =
    sceneDims?.size ??
    (typeof canvas !== "undefined" ? canvas?.dimensions?.size : null) ??
    100;
  const widthSquares = Number(doc.width ?? 1) || 1;
  const heightSquares = Number(doc.height ?? 1) || 1;
  const cx =
    tokenLike.center?.x ?? (Number(doc.x) || 0) + (widthSquares * gridPx) / 2;
  const cy =
    tokenLike.center?.y ?? (Number(doc.y) || 0) + (heightSquares * gridPx) / 2;

  if (typeof region.testPoint === "function") {
    return Boolean(
      region.testPoint({ x: cx, y: cy, elevation: Number(doc.elevation) || 0 }),
    );
  }

  const shapes = Array.isArray(region.shapes)
    ? region.shapes
    : Array.from(region.shapes ?? []);
  for (const shape of shapes) {
    if (shape?.type === "circle" && Number(shape.radius) > 0) {
      const dx = cx - (Number(shape.x) || 0);
      const dy = cy - (Number(shape.y) || 0);
      if (dx * dx + dy * dy <= shape.radius * shape.radius) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Apply an environmental hazard zone penalty ActiveEffect (`allSkills` & `statistics`) to an Actor.
 *
 * @param {Actor} actor
 * @param {object} hazardConfig
 * @param {object} [options]
 * @param {string|null} [options.regionId=null]
 * @returns {Promise<boolean>}
 */
export async function applyHazardEffectToActor(
  actor,
  hazardConfig,
  { regionId = null } = {},
) {
  if (!actor || !["agent", "npc", "unnatural"].includes(actor.type)) {
    return false;
  }
  const penalty = Number(hazardConfig?.effectPenalty) || 0;
  const statusId = String(hazardConfig?.statusId || "").trim();
  if (!penalty && !statusId) return false;

  const isRespiratory = isRespiratoryHazardConfig(hazardConfig);

  if (isActorImmuneToHazard(actor, hazardConfig)) {
    ui?.notifications?.info(
      game.i18n.format("DG.Traits.ConditionImmuneNotification", {
        target: actor.name,
        effect: hazardConfig.name,
      }),
    );
    return false;
  }

  if (isRespiratory) {
    const ppeItem = findActiveRespiratoryProtectionGear(actor);
    if (ppeItem) {
      ui?.notifications?.info(
        game.i18n.format("DG.Gear.RespiratoryProtectedNotification", {
          target: actor.name,
          gear: ppeItem.name,
          effect: hazardConfig.name,
        }),
      );
      return false;
    }
  }

  const effectName = `${hazardConfig.name} (${
    penalty ? `${penalty}%` : statusId
  })`;
  const changes = penalty
    ? [
        {
          key: "system.rollTarget.allSkills",
          type: "add",
          value: String(penalty),
          phase: "final",
        },
        {
          key: "system.rollTarget.statistics",
          type: "add",
          value: String(penalty),
          phase: "final",
        },
      ]
    : [];

  const statuses = statusId ? [statusId] : [];
  const existingList = Array.isArray(actor.effects)
    ? actor.effects
    : Array.from(actor.effects?.contents ?? actor.effects?.values?.() ?? []);
  const existing = existingList.find((e) => e.name === effectName);

  const dgFlags = {
    fromHazardRegion: true,
    hazardRegionId: regionId || hazardConfig?.regionId || null,
    hazardPresetId: hazardConfig?.presetId || "",
    respiratoryHazard: isRespiratory,
  };

  if (existing && typeof existing.update === "function") {
    await existing.update({
      disabled: false,
      statuses,
      "system.changes": changes,
      [`flags.${DG.ID}`]: dgFlags,
    });
  } else if (typeof actor.createEmbeddedDocuments === "function") {
    await actor.createEmbeddedDocuments("ActiveEffect", [
      {
        name: effectName,
        img: "icons/svg/hazard.svg",
        transfer: false,
        disabled: false,
        duration: { value: 10, units: "rounds" },
        statuses,
        system: { changes },
        flags: { [DG.ID]: dgFlags },
      },
    ]);
  }

  ui?.notifications?.info(
    game.i18n.format("DG.HazardRegion.EffectAppliedNotification", {
      effect: effectName,
      target: actor.name,
    }),
  );
  return true;
}

/**
 * Dynamically synchronize respiratory hazard effects on an Actor whenever PPE (`СИЗ`) or
 * `gasImmunity` gear is equipped/unequipped:
 * - If the Actor NOW HAS active respiratory protection: immediately removes any active
 *   respiratory hazard penalties (`smoke`, `chemical`, tear gas, pepper spray).
 * - If the Actor LOST respiratory protection while standing inside a respiratory Hazard
 *   Scene Region on the active scene: immediately applies that region's hazard penalty.
 *
 * @param {Actor|null|undefined} actor
 * @param {object} [options]
 * @param {Scene|object|null} [options.scene]
 * @returns {Promise<{ removedCount: number, appliedCount: number }>}
 */
export async function syncActorRespiratoryHazardEffects(
  actor,
  { scene = undefined } = {},
) {
  if (!actor || !["agent", "npc", "unnatural"].includes(actor.type)) {
    return { removedCount: 0, appliedCount: 0 };
  }

  const ppeItem = findActiveRespiratoryProtectionGear(actor);
  const hasProtection = Boolean(ppeItem) || hasActorTrait(actor, "gasImmunity");

  if (hasProtection) {
    const existingList = Array.isArray(actor.effects)
      ? actor.effects
      : Array.from(actor.effects?.contents ?? actor.effects?.values?.() ?? []);

    const toRemove = existingList.filter((eff) => {
      if (!eff || eff.transfer) return false;
      const fl = eff.flags?.[DG.ID] ?? eff.getFlag?.(DG.ID) ?? {};
      if (fl.respiratoryHazard) return true;
      if (
        fl.fromHazardRegion &&
        (fl.hazardPresetId === "smoke" || fl.hazardPresetId === "chemical")
      ) {
        return true;
      }
      return false;
    });

    if (!toRemove.length) {
      return { removedCount: 0, appliedCount: 0 };
    }

    const ids = toRemove.map((e) => e.id ?? e._id).filter(Boolean);
    if (ids.length > 0 && typeof actor.deleteEmbeddedDocuments === "function") {
      await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
    } else {
      for (const eff of toRemove) {
        if (typeof eff.delete === "function") {
          // eslint-disable-next-line no-await-in-loop
          await eff.delete();
        } else if (Array.isArray(actor.effects)) {
          const idx = actor.effects.indexOf(eff);
          if (idx >= 0) actor.effects.splice(idx, 1);
        }
      }
    }

    ui?.notifications?.info(
      game.i18n.format("DG.HazardRegion.PPERemovedPenaltyNotification", {
        target: actor.name,
        gear:
          ppeItem?.name ?? game.i18n.localize("DG.Traits.GasImmunity.Label"),
      }),
    );
    return { removedCount: toRemove.length, appliedCount: 0 };
  }

  // Actor has NO respiratory protection -> check if any of its tokens stand inside a respiratory hazard region
  const resolvedScene =
    scene ?? (typeof canvas !== "undefined" ? canvas?.scene : null);
  if (!resolvedScene?.regions) {
    return { removedCount: 0, appliedCount: 0 };
  }

  const rawSceneTokens = Array.isArray(resolvedScene.tokens)
    ? resolvedScene.tokens
    : Array.from(
        resolvedScene.tokens?.contents ??
          resolvedScene.tokens?.values?.() ??
          (typeof canvas !== "undefined"
            ? canvas?.tokens?.placeables ?? []
            : []),
      );

  const actorTokens = rawSceneTokens.filter((t) => {
    const tActor = t?.actor ?? null;
    const tActorId = t?.actorId ?? t?.document?.actorId ?? tActor?.id ?? null;
    if (actor.uuid && tActor?.uuid) return tActor.uuid === actor.uuid;
    return Boolean(actor.id && tActorId === actor.id);
  });

  if (!actorTokens.length) {
    return { removedCount: 0, appliedCount: 0 };
  }

  const regions = Array.isArray(resolvedScene.regions)
    ? resolvedScene.regions
    : Array.from(
        resolvedScene.regions?.contents ??
          resolvedScene.regions?.values?.() ??
          [],
      );

  let appliedCount = 0;
  for (const region of regions) {
    const dgFlags = region?.flags?.[DG.ID] ?? {};
    const cfg = dgFlags.hazardConfig;
    if (
      dgFlags.hazardRegion &&
      cfg &&
      isRespiratoryHazardConfig(cfg) &&
      actorTokens.some((tok) =>
        isTokenInsideHazardRegion(tok, region, resolvedScene.dimensions),
      )
    ) {
      // eslint-disable-next-line no-await-in-loop
      const applied = await applyHazardEffectToActor(actor, cfg, {
        regionId: region.id ?? region._id ?? null,
      });
      if (applied) appliedCount += 1;
    }
  }

  return { removedCount: 0, appliedCount };
}

/**
 * Open the interactive Environmental Hazard Scene Region builder dialog for the Handler.
 *
 * @returns {Promise<Document|null>}
 */
export async function openHazardRegionBuilder() {
  if (!game?.user?.isGM) {
    ui?.notifications?.warn(
      game.i18n.localize("DG.HazardRegion.GMOnlyWarning"),
    );
    return null;
  }

  const presets = Object.values(HAZARD_PRESETS).map((p, idx) => ({
    ...p,
    label: game.i18n.localize(p.labelKey),
    selected: idx === 0,
  }));
  const initialPreset = presets[0];
  const initial = {
    ...initialPreset,
    name: initialPreset.label,
  };

  const renderFn = foundry.applications.handlebars.renderTemplate;
  const content = await renderFn(
    "systems/deltagreen/templates/dialog/hazard-region-builder.hbs",
    { presets, initial },
  );

  const { DialogV2 } = foundry.applications.api;
  const formValues = await DialogV2.wait({
    window: {
      title: game.i18n.localize("DG.HazardRegion.DialogTitle"),
      icon: "fa-solid fa-biohazard",
    },
    position: { width: 440 },
    content,
    render: (_event, dialog) => {
      const root = dialog.element ?? dialog;
      const selectEl = root?.querySelector?.("[data-hazard-preset-select]");
      if (!selectEl) return;
      selectEl.addEventListener("change", () => {
        const chosen = HAZARD_PRESETS[selectEl.value];
        if (!chosen) return;
        const setField = (fieldName, val) => {
          const el = root.querySelector(`[name="${fieldName}"]`);
          if (el) el.value = String(val ?? "");
        };
        setField("name", game.i18n.localize(chosen.labelKey));
        setField("radiusMeters", chosen.radiusMeters);
        setField("saveStat", chosen.saveStat);
        setField("damageFormula", chosen.damageFormula);
        setField("lethality", chosen.lethality);
        setField("effectPenalty", chosen.effectPenalty);
        setField("sanLoss", chosen.sanLoss);
      });
    },
    buttons: [
      {
        action: "place",
        label: game.i18n.localize("DG.HazardRegion.PlaceButton"),
        icon: "fa-solid fa-circle-radiation",
        default: true,
        callback: (_event, button, dialog) => {
          const form = button.form ?? dialog.element?.querySelector("form");
          const read = (fieldName) =>
            form?.elements?.[fieldName]?.value ??
            dialog.element?.querySelector(`[name="${fieldName}"]`)?.value ??
            "";
          const presetId = read("presetId") || "fire";
          const preset = HAZARD_PRESETS[presetId] ?? HAZARD_PRESETS.fire;
          return {
            presetId,
            color: preset.color,
            statusId: preset.statusId,
            name: read("name"),
            radiusMeters: Number(read("radiusMeters")) || preset.radiusMeters,
            saveStat: read("saveStat"),
            damageFormula: read("damageFormula"),
            lethality: Number(read("lethality")) || 0,
            effectPenalty: Number(read("effectPenalty")) || 0,
            sanLoss: read("sanLoss"),
          };
        },
      },
      {
        action: "cancel",
        label: game.i18n.localize("DG.Generic.Cancel"),
        callback: () => null,
      },
    ],
    rejectClose: false,
  });

  if (!formValues || typeof formValues !== "object") return null;
  return placeHazardSceneRegion(formValues);
}
