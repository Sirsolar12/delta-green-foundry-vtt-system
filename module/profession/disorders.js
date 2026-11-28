/** @typedef {typeof ALL_DISORDER_OPTIONS[number]["id"]} DisorderId */

/**
 * Unnatural disorders selectable during Damaged Veterans: "Things Man Was Not Meant to Know" (p. 38).
 */
export const DISORDER_OPTIONS = /** @type {const} */ ([
  {
    id: "amnesia",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.Amnesia",
  },
  {
    id: "depersonalizationDisorder",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.DepersonalizationDisorder",
  },
  {
    id: "depression",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.Depression",
  },
  {
    id: "dissociativeIdentityDisorder",
    labelKey:
      "DG.DamagedVeterans.ThingsMan.Disorder.DissociativeIdentityDisorder",
  },
  {
    id: "fugues",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.Fugues",
  },
  {
    id: "megalomania",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.Megalomania",
  },
  {
    id: "paranoia",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.Paranoia",
  },
  {
    id: "sleepDisorder",
    labelKey: "DG.DamagedVeterans.ThingsMan.Disorder.SleepDisorder",
  },
]);

/**
 * Full canonical disorder catalog across Violence, Helplessness, Unnatural, and Permanent Insanity
 * (Agent's Handbook pp. 70–73).
 */
export const ALL_DISORDER_OPTIONS = /** @type {const} */ ([
  ...DISORDER_OPTIONS,
  {
    id: "addiction",
    labelKey: "DG.Mental.DisorderCatalog.Addiction",
  },
  {
    id: "intermittentExplosiveDisorder",
    labelKey: "DG.Mental.DisorderCatalog.IntermittentExplosiveDisorder",
  },
  {
    id: "ligyrophobia",
    labelKey: "DG.Mental.DisorderCatalog.Ligyrophobia",
  },
  {
    id: "ptsd",
    labelKey: "DG.Mental.DisorderCatalog.PTSD",
  },
  {
    id: "totemicCompulsion",
    labelKey: "DG.Mental.DisorderCatalog.TotemicCompulsion",
  },
  {
    id: "anxietyDisorder",
    labelKey: "DG.Mental.DisorderCatalog.AnxietyDisorder",
  },
  {
    id: "conversionDisorder",
    labelKey: "DG.Mental.DisorderCatalog.ConversionDisorder",
  },
  {
    id: "enclosureOrOpenSpacePhobia",
    labelKey: "DG.Mental.DisorderCatalog.EnclosureOrOpenSpacePhobia",
  },
  {
    id: "obsession",
    labelKey: "DG.Mental.DisorderCatalog.Obsession",
  },
  {
    id: "obsessiveCompulsiveDisorder",
    labelKey: "DG.Mental.DisorderCatalog.ObsessiveCompulsiveDisorder",
  },
  {
    id: "psychopathy",
    labelKey: "DG.Mental.DisorderCatalog.Psychopathy",
  },
  {
    id: "catatonia",
    labelKey: "DG.Mental.DisorderCatalog.Catatonia",
  },
  {
    id: "amentia",
    labelKey: "DG.Mental.DisorderCatalog.Amentia",
  },
]);

/** @type {Map<string, string>} */
const LABEL_KEY_BY_ID = new Map(
  ALL_DISORDER_OPTIONS.map((entry) => [entry.id, entry.labelKey]),
);

/** Legacy English display strings from earlier builds. */
/** @type {Map<string, string>} */
const LEGACY_LABEL_TO_ID = new Map([
  ["Amnesia", "amnesia"],
  ["Depersonalization Disorder", "depersonalizationDisorder"],
  ["Depression", "depression"],
  ["Dissociative Identity Disorder", "dissociativeIdentityDisorder"],
  ["Fugues", "fugues"],
  ["Megalomania", "megalomania"],
  ["Paranoia", "paranoia"],
  ["Sleep Disorder", "sleepDisorder"],
  ["Addiction", "addiction"],
  ["Intermittent Explosive Disorder", "intermittentExplosiveDisorder"],
  ["Ligyrophobia", "ligyrophobia"],
  ["PTSD", "ptsd"],
  ["Totemic Compulsion", "totemicCompulsion"],
  ["Anxiety Disorder", "anxietyDisorder"],
  ["Conversion Disorder", "conversionDisorder"],
  ["Enclosure/Open-Space Phobia", "enclosureOrOpenSpacePhobia"],
  ["Obsession", "obsession"],
  ["Obsessive-Compulsive Disorder", "obsessiveCompulsiveDisorder"],
]);

/**
 * @param {string} value
 * @returns {string|null}
 */
export function resolveDisorderId(value) {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (LABEL_KEY_BY_ID.has(trimmed)) return trimmed;
  return LEGACY_LABEL_TO_ID.get(trimmed) ?? null;
}

/**
 * @param {string} value
 * @returns {boolean}
 */
export function isKnownDisorderId(value) {
  return resolveDisorderId(value) !== null;
}

/**
 * @param {string} value Stored disorder id or legacy display string.
 * @returns {string}
 */
export function getDisorderLabel(value) {
  const trimmed = value?.trim();
  if (!trimmed) return "";

  const id = resolveDisorderId(trimmed) ?? trimmed;
  const labelKey = LABEL_KEY_BY_ID.get(id);
  if (labelKey) return game.i18n.localize(labelKey);

  return trimmed;
}
