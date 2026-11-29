import { BASE_TEMPLATE_PATH } from "../config/index.js";

/**
 * Canonical Agent's Handbook p. 84 standard field loadouts.
 * Matches items by substring across system compendia so real localized items are added.
 */
export const STANDARD_LOADOUTS = Object.freeze([
  {
    id: "federal_agent",
    labelKey: "DG.Loadouts.FederalAgent",
    descriptionKey: "DG.Loadouts.FederalAgentDesc",
    queries: [
      { pack: "deltagreen.firearms", match: /средний пистолет|glock|p229/i },
      { pack: "deltagreen.armor", match: /кевларовый жилет|kevlar vest/i },
      { pack: "deltagreen.equipment", match: /наручники/i },
      { pack: "deltagreen.equipment", match: /тактический фонарь|фонар/i },
      {
        pack: "deltagreen.equipment",
        match: /зашифрованная тактическая рация|спутниковый телефон/i,
      },
      {
        pack: "deltagreen.equipment",
        match: /аптечка первой помощи|индивидуальная аптечка/i,
      },
    ],
  },
  {
    id: "swat_tactical",
    labelKey: "DG.Loadouts.SwatTactical",
    descriptionKey: "DG.Loadouts.SwatTacticalDesc",
    queries: [
      { pack: "deltagreen.firearms", match: /лёгкая винтовка|карабин|m4/i },
      { pack: "deltagreen.firearms", match: /дробовик \(дробь\)/i },
      { pack: "deltagreen.firearms", match: /средний пистолет|glock/i },
      {
        pack: "deltagreen.hand-to-hand-weapons",
        match: /боевой кинжал|большой нож|боевой нож/i,
      },
      { pack: "deltagreen.heavy-weapons", match: /светошумовая|слезоточивый/i },
      { pack: "deltagreen.armor", match: /тактический бронежилет/i },
      { pack: "deltagreen.armor", match: /кевларовый шлем/i },
      { pack: "deltagreen.equipment", match: /таран|инструмент взлома|фомка/i },
      { pack: "deltagreen.equipment", match: /пластиковые стяжки|наручники/i },
      {
        pack: "deltagreen.equipment",
        match: /аптечка первой помощи|индивидуальная аптечка/i,
      },
    ],
  },
  {
    id: "special_operator",
    labelKey: "DG.Loadouts.SpecialOperator",
    descriptionKey: "DG.Loadouts.SpecialOperatorDesc",
    queries: [
      { pack: "deltagreen.firearms", match: /лёгкая винтовка|карабин|m4/i },
      { pack: "deltagreen.firearms", match: /средний пистолет|glock/i },
      {
        pack: "deltagreen.hand-to-hand-weapons",
        match: /боевой кинжал|большой нож|боевой нож/i,
      },
      {
        pack: "deltagreen.heavy-weapons",
        match: /осколочная ручная граната|m67/i,
      },
      { pack: "deltagreen.heavy-weapons", match: /светошумовая/i },
      { pack: "deltagreen.armor", match: /тактический бронежилет/i },
      { pack: "deltagreen.armor", match: /кевларовый шлем/i },
      {
        pack: "deltagreen.equipment",
        match: /очки ночного видения|прибор ночного видения|пнв|pvs-14/i,
      },
      { pack: "deltagreen.equipment", match: /отмыч|набор взлома/i },
      { pack: "deltagreen.equipment", match: /gps-навигатор|компас/i },
      {
        pack: "deltagreen.equipment",
        match: /аптечка первой помощи|индивидуальная аптечка/i,
      },
    ],
  },
  {
    id: "police_officer",
    labelKey: "DG.Loadouts.PoliceOfficer",
    descriptionKey: "DG.Loadouts.PoliceOfficerDesc",
    queries: [
      { pack: "deltagreen.firearms", match: /средний пистолет|glock/i },
      {
        pack: "deltagreen.hand-to-hand-weapons",
        match: /дубинка|электрошокер|перцов/i,
      },
      { pack: "deltagreen.hand-to-hand-weapons", match: /нож/i },
      { pack: "deltagreen.armor", match: /усиленный кевларовый жилет/i },
      { pack: "deltagreen.equipment", match: /наручники/i },
      { pack: "deltagreen.equipment", match: /тактический фонарь|фонар/i },
      {
        pack: "deltagreen.equipment",
        match: /аптечка|кровоостанавливающ|жгут/i,
      },
    ],
  },
]);

/**
 * Issue a standard field loadout onto an Actor by pulling matching items from system compendia.
 *
 * @param {Actor} actor
 * @param {string} loadoutId
 * @returns {Promise<number>} Number of items added
 */
export async function applyStandardLoadout(actor, loadoutId) {
  const def = STANDARD_LOADOUTS.find((l) => l.id === loadoutId);
  if (!actor || !def) return 0;

  const packCache = new Map();
  const toCreate = [];

  for (const q of def.queries) {
    const pack = game.packs?.get(q.pack);
    if (pack) {
      if (!packCache.has(q.pack)) {
        // eslint-disable-next-line no-await-in-loop
        const docs = await pack.getDocuments();
        packCache.set(q.pack, docs);
      }
      const docs = packCache.get(q.pack) ?? [];
      const found = docs.find((d) => q.match.test(d.name ?? ""));
      if (found) {
        toCreate.push(found.toObject());
      }
    }
  }

  if (toCreate.length > 0) {
    await actor.createEmbeddedDocuments("Item", toCreate);
    ui.notifications.info(
      game.i18n.format("DG.Loadouts.AppliedNotification", {
        loadout: game.i18n.localize(def.labelKey),
        count: toCreate.length,
      }),
    );
  }
  return toCreate.length;
}

/**
 * Show the Standard Field Loadout dialog (`Agent's Handbook` p. 84).
 *
 * @param {Actor} actor
 */
export async function showStandardLoadoutDialog(actor) {
  if (!actor) return null;
  const { getDialogContentRoot, showDgDialog } = await import(
    "../applications/dg-dialog.js"
  );
  const { renderTemplate } = foundry.applications.handlebars;

  const loadouts = STANDARD_LOADOUTS.map((l) => ({
    id: l.id,
    label: game.i18n.localize(l.labelKey),
    description: game.i18n.localize(l.descriptionKey),
  }));

  const content = await renderTemplate(
    `${BASE_TEMPLATE_PATH}/dialog/standard-loadout.hbs`,
    { loadouts },
  );

  return showDgDialog({
    content,
    window: {
      title: game.i18n.localize("DG.Loadouts.DialogTitle"),
    },
    position: { width: 450 },
    buttons: [
      {
        action: "apply",
        label: game.i18n.localize("DG.Loadouts.ApplyButton"),
        icon: "fas fa-briefcase",
        default: true,
        callback: async (_event, _button, dialog) => {
          const root = getDialogContentRoot(dialog);
          const loadoutId =
            root?.querySelector('[name="loadoutId"]')?.value ?? "federal_agent";
          await applyStandardLoadout(actor, loadoutId);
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
