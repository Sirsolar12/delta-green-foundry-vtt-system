import { BONUS_SKILL_COUNT } from "./constants.js";

/**
 * @typedef {object} BonusPackageSlotSpec
 * @property {string} catalogId - e.g. `"fixed:alertness"` or `"typed:Craft"` or `""` (free pick)
 * @property {string} [typedLabelI18n] - Optional localization key for a pre-named typed skill
 */

/**
 * @typedef {object} BonusSkillPackageDef
 * @property {string} id
 * @property {string} labelKey
 * @property {string} [hintKey]
 * @property {BonusPackageSlotSpec[]} slots - Up to 8 slots
 */

/** @type {readonly BonusSkillPackageDef[]} */
export const BONUS_SKILL_PACKAGES = Object.freeze([
  {
    id: "artist_actor_musician",
    labelKey: "DG.Profession.BonusPackages.ArtistActorMusician",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "typed:Craft" },
      { catalogId: "fixed:disguise" },
      { catalogId: "fixed:persuade" },
      { catalogId: "typed:Art" },
      { catalogId: "typed:Art" },
      { catalogId: "typed:Art" },
      { catalogId: "fixed:humint" },
    ],
  },
  {
    id: "athlete",
    labelKey: "DG.Profession.BonusPackages.Athlete",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:athletics" },
      { catalogId: "fixed:dodge" },
      { catalogId: "fixed:first_aid" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:swim" },
      { catalogId: "fixed:unarmed_combat" },
    ],
  },
  {
    id: "author_editor_journalist",
    labelKey: "DG.Profession.BonusPackages.AuthorEditorJournalist",
    slots: [
      { catalogId: "fixed:anthropology" },
      {
        catalogId: "typed:Art",
        typedLabelI18n: "DG.Profession.TypedDefaults.Journalism",
      },
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:history" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:occult" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:humint" },
    ],
  },
  {
    id: "black_bag_training",
    labelKey: "DG.Profession.BonusPackages.BlackBagTraining",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:athletics" },
      {
        catalogId: "typed:Craft",
        typedLabelI18n: "DG.Profession.TypedDefaults.Electrician",
      },
      {
        catalogId: "typed:Craft",
        typedLabelI18n: "DG.Profession.TypedDefaults.Locksmithing",
      },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:disguise" },
      { catalogId: "fixed:search" },
      { catalogId: "fixed:stealth" },
    ],
  },
  {
    id: "blue_collar",
    labelKey: "DG.Profession.BonusPackages.BlueCollar",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "typed:Craft" },
      { catalogId: "typed:Craft" },
      { catalogId: "fixed:drive" },
      { catalogId: "fixed:first_aid" },
      { catalogId: "fixed:heavy_machiner" },
      { catalogId: "fixed:navigate" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "bureaucrat",
    labelKey: "DG.Profession.BonusPackages.Bureaucrat",
    slots: [
      { catalogId: "fixed:accounting" },
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:computer_science" },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:persuade" },
      { catalogId: "" },
    ],
  },
  {
    id: "clergy",
    labelKey: "DG.Profession.BonusPackages.Clergy",
    slots: [
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:history" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:occult" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:psychotherapy" },
    ],
  },
  {
    id: "combat_veteran",
    labelKey: "DG.Profession.BonusPackages.CombatVeteran",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:dodge" },
      { catalogId: "fixed:firearms" },
      { catalogId: "fixed:first_aid" },
      { catalogId: "fixed:heavy_weapons" },
      { catalogId: "fixed:melee_weapons" },
      { catalogId: "fixed:stealth" },
      { catalogId: "fixed:unarmed_combat" },
    ],
  },
  {
    id: "computer_enthusiast",
    labelKey: "DG.Profession.BonusPackages.ComputerEnthusiast",
    slots: [
      { catalogId: "fixed:computer_science" },
      {
        catalogId: "typed:Craft",
        typedLabelI18n: "DG.Profession.TypedDefaults.Microelectronics",
      },
      {
        catalogId: "typed:Science",
        typedLabelI18n: "DG.Profession.TypedDefaults.Mathematics",
      },
      { catalogId: "fixed:sigint" },
      { catalogId: "" },
      { catalogId: "" },
      { catalogId: "" },
      { catalogId: "" },
    ],
  },
  {
    id: "counselor",
    labelKey: "DG.Profession.BonusPackages.Counselor",
    slots: [
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:first_aid" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:psychotherapy" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "criminalist",
    labelKey: "DG.Profession.BonusPackages.Criminalist",
    slots: [
      { catalogId: "fixed:accounting" },
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:computer_science" },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:forensics" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:pharmacy" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "firefighter",
    labelKey: "DG.Profession.BonusPackages.Firefighter",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:demolitions" },
      { catalogId: "fixed:drive" },
      { catalogId: "fixed:first_aid" },
      { catalogId: "fixed:forensics" },
      { catalogId: "fixed:heavy_machiner" },
      { catalogId: "fixed:navigate" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "gangster_deep_cover",
    labelKey: "DG.Profession.BonusPackages.GangsterDeepCover",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:dodge" },
      { catalogId: "fixed:drive" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:stealth" },
      { catalogId: "" },
      { catalogId: "" },
    ],
  },
  {
    id: "investigator",
    labelKey: "DG.Profession.BonusPackages.Investigator",
    slots: [
      { catalogId: "fixed:criminology" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:pharmacy" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "liberal_arts_degree",
    labelKey: "DG.Profession.BonusPackages.LiberalArtsDegree",
    slots: [
      { catalogId: "fixed:anthropology" },
      { catalogId: "typed:Art" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:history" },
      { catalogId: "fixed:persuade" },
      { catalogId: "" },
      { catalogId: "" },
      { catalogId: "" },
    ],
  },
  {
    id: "military_officer",
    labelKey: "DG.Profession.BonusPackages.MilitaryOfficer",
    slots: [
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:firearms" },
      { catalogId: "fixed:history" },
      {
        catalogId: "typed:MilitaryScience",
        typedLabelI18n: "DG.Profession.TypedDefaults.Land",
      },
      { catalogId: "fixed:navigate" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:unarmed_combat" },
      { catalogId: "" },
    ],
  },
  {
    id: "mba",
    labelKey: "DG.Profession.BonusPackages.MBA",
    slots: [
      { catalogId: "fixed:accounting" },
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:persuade" },
      { catalogId: "" },
      { catalogId: "" },
      { catalogId: "" },
    ],
  },
  {
    id: "nurse_paramedic_premed",
    labelKey: "DG.Profession.BonusPackages.NurseParamedicPremed",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:first_aid" },
      { catalogId: "fixed:medicine" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:pharmacy" },
      { catalogId: "fixed:psychotherapy" },
      {
        catalogId: "typed:Science",
        typedLabelI18n: "DG.Profession.TypedDefaults.Biology",
      },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "occult_investigator",
    labelKey: "DG.Profession.BonusPackages.OccultInvestigator",
    slots: [
      { catalogId: "fixed:anthropology" },
      { catalogId: "fixed:archeology" },
      { catalogId: "fixed:computer_science" },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:history" },
      { catalogId: "fixed:occult" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "outdoorsman",
    labelKey: "DG.Profession.BonusPackages.Outdoorsman",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:athletics" },
      { catalogId: "fixed:firearms" },
      { catalogId: "fixed:navigate" },
      { catalogId: "fixed:ride" },
      { catalogId: "fixed:search" },
      { catalogId: "fixed:stealth" },
      { catalogId: "fixed:survival" },
    ],
  },
  {
    id: "photographer",
    labelKey: "DG.Profession.BonusPackages.Photographer",
    slots: [
      { catalogId: "fixed:alertness" },
      {
        catalogId: "typed:Art",
        typedLabelI18n: "DG.Profession.TypedDefaults.Photography",
      },
      { catalogId: "fixed:computer_science" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:search" },
      { catalogId: "fixed:stealth" },
      { catalogId: "" },
      { catalogId: "" },
    ],
  },
  {
    id: "pilot_sailor",
    labelKey: "DG.Profession.BonusPackages.PilotSailor",
    slots: [
      { catalogId: "fixed:alertness" },
      {
        catalogId: "typed:Craft",
        typedLabelI18n: "DG.Profession.TypedDefaults.Mechanic",
      },
      { catalogId: "fixed:first_aid" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:navigate" },
      { catalogId: "typed:Pilot" },
      { catalogId: "fixed:survival" },
      { catalogId: "fixed:swim" },
    ],
  },
  {
    id: "police_officer",
    labelKey: "DG.Profession.BonusPackages.PoliceOfficer",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:drive" },
      { catalogId: "fixed:firearms" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:melee_weapons" },
      { catalogId: "fixed:unarmed_combat" },
    ],
  },
  {
    id: "science_grad_student",
    labelKey: "DG.Profession.BonusPackages.ScienceGradStudent",
    slots: [
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:computer_science" },
      { catalogId: "typed:Craft" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "typed:Science" },
      { catalogId: "typed:Science" },
      { catalogId: "typed:Science" },
      { catalogId: "" },
    ],
  },
  {
    id: "social_worker",
    labelKey: "DG.Profession.BonusPackages.SocialWorker",
    slots: [
      { catalogId: "fixed:bureaucracy" },
      { catalogId: "fixed:criminology" },
      { catalogId: "fixed:forensics" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:search" },
    ],
  },
  {
    id: "soldier_marine",
    labelKey: "DG.Profession.BonusPackages.SoldierMarine",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:artillery" },
      { catalogId: "fixed:athletics" },
      { catalogId: "fixed:drive" },
      { catalogId: "fixed:firearms" },
      { catalogId: "fixed:heavy_weapons" },
      {
        catalogId: "typed:MilitaryScience",
        typedLabelI18n: "DG.Profession.TypedDefaults.Land",
      },
      { catalogId: "fixed:unarmed_combat" },
    ],
  },
  {
    id: "translator",
    labelKey: "DG.Profession.BonusPackages.Translator",
    slots: [
      { catalogId: "fixed:anthropology" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "typed:ForeignLanguage" },
      { catalogId: "fixed:history" },
      { catalogId: "fixed:humint" },
      { catalogId: "fixed:persuade" },
      { catalogId: "" },
    ],
  },
  {
    id: "urban_explorer",
    labelKey: "DG.Profession.BonusPackages.UrbanExplorer",
    slots: [
      { catalogId: "fixed:alertness" },
      { catalogId: "fixed:athletics" },
      { catalogId: "typed:Craft" },
      { catalogId: "fixed:law" },
      { catalogId: "fixed:navigate" },
      { catalogId: "fixed:persuade" },
      { catalogId: "fixed:search" },
      { catalogId: "fixed:stealth" },
    ],
  },
]);

/**
 * Build localized options for the Character Creation Bonus Skill Package selector.
 *
 * @param {(key: string) => string} [localize]
 * @returns {Array<{ id: string, label: string }>}
 */
export function buildBonusPackageOptions(
  localize = (key) =>
    typeof game !== "undefined" && game?.i18n ? game.i18n.localize(key) : key,
) {
  return BONUS_SKILL_PACKAGES.map((pkg) => ({
    id: pkg.id,
    label: localize(pkg.labelKey),
  })).sort((a, b) =>
    a.label.localeCompare(
      b.label,
      typeof game !== "undefined" ? game?.i18n?.lang : "ru",
    ),
  );
}

/**
 * Resolve a Bonus Skill Package into 8 `{ bonusCatalogIds, bonusTypedLabels }` arrays.
 *
 * @param {string} packageId
 * @param {(key: string) => string} [localize]
 * @returns {{ bonusCatalogIds: string[], bonusTypedLabels: string[] } | null}
 */
export function resolveBonusPackageSelection(
  packageId,
  localize = (key) =>
    typeof game !== "undefined" && game?.i18n ? game.i18n.localize(key) : key,
) {
  const pkg = BONUS_SKILL_PACKAGES.find((entry) => entry.id === packageId);
  if (!pkg) return null;

  const bonusCatalogIds = Array(BONUS_SKILL_COUNT).fill("");
  const bonusTypedLabels = Array(BONUS_SKILL_COUNT).fill("");

  pkg.slots.slice(0, BONUS_SKILL_COUNT).forEach((slot, idx) => {
    bonusCatalogIds[idx] = slot.catalogId || "";
    if (slot.typedLabelI18n) {
      bonusTypedLabels[idx] = localize(slot.typedLabelI18n);
    }
  });

  return { bonusCatalogIds, bonusTypedLabels };
}
