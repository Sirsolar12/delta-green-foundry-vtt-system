import { showDgDialog } from "../applications/dg-dialog.js";
import { ParseStatBlock } from "./stat-block-parser.js";

const NPC_ATTRIBUTES = ["hp", "san", "wp"];
const NPC = "npc";
const UNNATURAL = "unnatural";
const NPCLIKE = [NPC, UNNATURAL];

const SKILL_MAP = {
  Accounting: {
    key: "accounting",
    alternativeSpellings: ["бухгалтерия"],
  },
  Alertness: {
    key: "alertness",
    alternativeSpellings: ["бдительность", "внимательность"],
  },
  Anthropology: {
    key: "anthropology",
    alternativeSpellings: ["антропология"],
  },
  Archeology: {
    key: "archeology",
    alternativeSpellings: ["archaeology", "археология"],
  },
  Art: {
    key: "art",
    group: "Art",
    alternativeSpellings: ["искусство"],
    typed: true,
  },
  Artillery: {
    key: "artillery",
    alternativeSpellings: ["артиллерия"],
  },
  Athletics: {
    key: "athletics",
    alternativeSpellings: ["атлетика"],
  },
  Bureaucracy: {
    key: "bureaucracy",
    alternativeSpellings: ["бюрократия"],
  },
  Craft: {
    key: "craft",
    group: "Craft",
    alternativeSpellings: ["ремесло"],
    typed: true,
  },
  "Computer Science": {
    key: "computer_science",
    alternativeSpellings: [
      "computer science",
      "информатика",
      "компьютеры",
      "хакерство",
    ],
  },
  Criminology: {
    key: "criminology",
    alternativeSpellings: ["криминология"],
  },
  Demolitions: {
    key: "demolitions",
    alternativeSpellings: ["подрывное дело", "взрывное дело"],
  },
  Disguise: {
    key: "disguise",
    alternativeSpellings: ["маскировка"],
  },
  Dodge: {
    key: "dodge",
    alternativeSpellings: ["уклонение"],
  },
  Drive: {
    key: "drive",
    alternativeSpellings: ["driving", "вождение", "автовождение"],
  },
  Firearms: {
    key: "firearms",
    alternativeSpellings: ["огнестрельное оружие", "стрельба"],
  },
  "First Aid": {
    key: "first_aid",
    alternativeSpellings: ["first aid", "первая помощь"],
  },
  Flight: {
    key: "flight",
    alternativeSpellings: ["полёт", "полет"],
    npcOnly: true,
  },
  "Foreign Language": {
    key: "foreign_language",
    group: "ForeignLanguage",
    alternativeSpellings: [
      "foreign language",
      "foreign_langauge",
      "иностранный язык",
      "язык",
    ],
    typed: true,
  },
  Forensics: {
    key: "forensics",
    alternativeSpellings: ["криминалистика", "судмедэкспертиза"],
  },
  "Heavy Machinery": {
    key: "heavy_machiner",
    alternativeSpellings: [
      "heavy machinery",
      "тяжёлая техника",
      "тяжелая техника",
    ],
  },
  "Heavy Weapons": {
    key: "heavy_weapons",
    alternativeSpellings: ["heavy weapons", "тяжёлое оружие", "тяжелое оружие"],
  },
  History: {
    key: "history",
    alternativeSpellings: ["история"],
  },
  HUMINT: {
    key: "humint",
    alternativeSpellings: ["агентурная разведка", "проницательность"],
  },
  Law: {
    key: "law",
    alternativeSpellings: ["юриспруденция", "право"],
  },
  Medicine: {
    key: "medicine",
    alternativeSpellings: ["медицина"],
  },
  "Melee Weapons": {
    key: "melee_weapons",
    alternativeSpellings: [
      "melee weapons",
      "оружие ближнего боя",
      "холодное оружие",
      "ближний бой",
    ],
  },
  "Military Science": {
    key: "military_science",
    group: "MilitaryScience",
    alternativeSpellings: ["military science", "военная наука"],
    typed: true,
  },
  "Native Language": {
    key: "native_language",
    group: "Other",
    alternativeSpellings: ["native language", "родной язык"],
    typed: true,
  },
  Navigate: {
    key: "navigate",
    alternativeSpellings: ["навигация", "ориентирование"],
  },
  Occult: {
    key: "occult",
    alternativeSpellings: ["оккультизм"],
  },
  Persuade: {
    key: "persuade",
    alternativeSpellings: ["убеждение"],
  },
  Pilot: {
    key: "pilot",
    group: "Pilot",
    alternativeSpellings: ["пилотирование"],
    typed: true,
  },
  Pharmacy: {
    key: "pharmacy",
    alternativeSpellings: ["фармацевтика"],
  },
  Psychotherapy: {
    key: "psychotherapy",
    alternativeSpellings: ["psychotheraphy", "психотерапия"],
  },
  Ride: {
    key: "ride",
    alternativeSpellings: ["верховая езда"],
  },
  Science: {
    key: "science",
    group: "Science",
    alternativeSpellings: ["наука"],
    typed: true,
  },
  Search: {
    key: "search",
    alternativeSpellings: ["поиск", "обыск"],
  },
  SIGINT: {
    key: "sigint",
    alternativeSpellings: ["радиоэлектронная разведка", "рэр"],
  },
  Stealth: {
    key: "stealth",
    alternativeSpellings: ["скрытность"],
  },
  Surgery: {
    key: "surgery",
    alternativeSpellings: ["хирургия"],
  },
  Survival: {
    key: "survival",
    alternativeSpellings: ["выживание"],
  },
  Swim: {
    key: "swim",
    alternativeSpellings: ["плавание"],
  },
  "Unarmed Combat": {
    key: "unarmed_combat",
    alternativeSpellings: ["unarmed combat", "рукопашный бой"],
  },
  Unnatural: {
    key: "unnatural",
    alternativeSpellings: ["сверхъестественное", "неестественное"],
  },
};

function findSkillScore({ key, alternativeSpellings }, skills) {
  if (skills[key] != null) return skills[key];
  if (!alternativeSpellings) return null;

  for (let i = 0; i < alternativeSpellings.length; i++) {
    const alternateName = alternativeSpellings[i];
    if (skills[alternateName] != null) return skills[alternateName];
  }

  return null;
}

function findRelevantTypedSkills({ key, alternativeSpellings }, skills) {
  const prefixes = [key, ...(alternativeSpellings || [])];
  return Object.keys(skills).filter((skill) =>
    prefixes.some(
      (prefix) =>
        skill === prefix ||
        skill.startsWith(`${prefix} `) ||
        skill.startsWith(`${prefix}(`),
    ),
  );
}

function extractTypedSubLabel(rawSkillName, { key, alternativeSpellings }) {
  const parenMatch = rawSkillName.match(/\(([^)]+)\)/);
  if (parenMatch) return parenMatch[1].trim();
  const prefixes = [key, ...(alternativeSpellings || [])];
  for (const prefix of prefixes) {
    if (rawSkillName.startsWith(`${prefix} `)) {
      return rawSkillName.slice(prefix.length).trim();
    }
  }
  return rawSkillName.trim();
}

function normalizeTypedSkill(name, index = 0) {
  const cleaned = String(name || "")
    .trim()
    .replace(/[()]/g, "")
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_а-яА-ЯёЁ]/g, "");
  return cleaned || `typed_${index}`;
}

export function GetNotesFromInput(inputText) {
  const re = /(?:ATTACKS:|АТАКИ:)[\S\s]*?\.\r?\n([\S\s]*)/i;
  const match = String(inputText || "").match(re);
  if (!match || !match[1]) return "";

  return match[1]
    .trim()
    .split(/\r?\n/)
    .map((line) => `${line}<br>`)
    .join("");
}

/**
 * Extract SAN Loss (`0/1D6`, `1/1D8`, `1D4/1D20`, `1/1к8`) from EN or RU stat blocks.
 *
 * @param {string} inputText
 * @returns {{ successLoss: string, failedLoss: string }|null}
 */
export function extractSanLossFromText(inputText = "") {
  const txt = String(inputText || "");
  const re =
    /(?:san(?:ity)?\s*loss|(?:потеря|утрата)\s*(?:рассудка|ор)|(?:\bор))\s*:?\s*([0-9]+(?:[dк][0-9]+(?:\+[0-9]+)?)?)\s*\/\s*([0-9]+(?:[dк][0-9]+(?:\+[0-9]+)?)?)/iu;
  const m = txt.match(re);
  if (!m) return null;
  const norm = (s) =>
    String(s || "")
      .replace(/к/giu, "D")
      .toUpperCase();
  return {
    successLoss: norm(m[1]),
    failedLoss: norm(m[2]),
  };
}

/**
 * Extract mechanical Delta Green traits & regeneration (`flags.deltagreen.traits`)
 * from RU/EN stat block notes, armor descriptions, and abilities.
 *
 * @param {string} inputText
 * @returns {Record<string, boolean|number>}
 */
export function extractTraitsFromText(inputText = "") {
  const txt = String(inputText || "");
  const traits = {};

  if (
    /огромн(?:ая|ый)?\s+цель|гигантск|колоссальн|huge\s+target|giant\s+scale/iu.test(
      txt,
    )
  ) {
    traits.hugeTarget = true;
  }
  if (
    /(?:иммунитет|неуязвим\S*)\s+к\s+[^.!;]*?летальн|immune\s+to\s+[^.!;]*?lethality|no\s+lethality/iu.test(
      txt,
    )
  ) {
    traits.lethalityImmunity = true;
  }
  if (
    /(?:неуязвим\S*|иммунитет)\s+(?:к|для)\s+[^.!;]*?(?:пуль|пулям|огнестрел)|immune\s+to\s+[^.!;]*?(?:bullets|firearms|gunfire)/iu.test(
      txt,
    )
  ) {
    traits.bulletImmunity = true;
  }
  if (
    /пули\s+наносят\s+(?:минимум\s+|не\s+более\s+)?1|minimum\s+1\s+damage\s+from\s+(?:bullets|gunfire)|transdimensional|трансмерн/iu.test(
      txt,
    )
  ) {
    traits.bulletResistanceMin1 = true;
  }
  if (
    /половин\S*\s+урон\S*\s+от\s+обычн|обычное\s+оружие\s+наносит\s+половин|half\s+damage\s+from\s+mundane/iu.test(
      txt,
    )
  ) {
    traits.mundaneHalfDamage = true;
  }
  if (
    /(?:иммунитет|неуязвим\S*)\s+к\s+[^.!;]*?огн|огнестойк|immune\s+to\s+[^.!;]*?fire/iu.test(
      txt,
    )
  ) {
    traits.fireImmunity = true;
  }
  if (
    /(?:иммунитет|неуязвим\S*)\s+к\s+[^.!;]*?газ|не\s+дышит|не\s+нуждается\s+в\s+дыхани|герметичн|immune\s+to\s+[^.!;]*?gas|does\s+not\s+breathe/iu.test(
      txt,
    )
  ) {
    traits.gasImmunity = true;
  }
  if (
    /(?:иммунитет|неуязвим\S*)\s+к\s+[^.!;]*?(?:яд|токсин|болезн)|immune\s+to\s+[^.!;]*?(?:poison|toxins|disease)/iu.test(
      txt,
    )
  ) {
    traits.poisonImmunity = true;
  }
  if (
    /(?:иммунитет|неуязвим\S*)\s+к\s+[^.!;]*?(?:шоку|страху|подавлен|оглушен|паник)|бесстрашн|immune\s+to\s+[^.!;]*?(?:stun|fear|pinning)/iu.test(
      txt,
    )
  ) {
    traits.stunFearImmunity = true;
  }
  if (
    /(?:иммунитет|неуязвим\S*)\s+к\s+[^.!;]*?ослеплен|не\s+полагается\s+на\s+зрени|эхолокац|immune\s+to\s+[^.!;]*?blindness|echolocation/iu.test(
      txt,
    )
  ) {
    traits.blindImmunity = true;
  }

  const regenMatch = txt.match(
    /(?:регенераци\S*\s*\+?(\d+)|восстанавливает\s+(\d+)\s*(?:оз|хп|hp)|regenerat\S*\s*\+?(\d+))/iu,
  );
  if (regenMatch) {
    const regenVal =
      Number(regenMatch[1] || regenMatch[2] || regenMatch[3]) || 0;
    if (regenVal > 0) {
      traits.regeneration = regenVal;
    }
  }

  return traits;
}

/**
 * Infer selective-fire profile (`fireModes`, `activeFireMode`, `killRadius`, `ammo`)
 * for an imported weapon attack from its name, lethality, and notes.
 *
 * @param {object} attack
 * @returns {{ fireModes: string, activeFireMode: string, killRadius: string, ammo: string }}
 */
export function inferAttackSelectiveFireProfile(attack = {}) {
  const label = `${attack.name || ""} ${attack.notes || ""}`;
  const hasLeth = Number(attack.lethality) > 0;

  if (
    /пулем[её]т|machine\s*gun|minigun|autocannon|автопушк|пкм|кпвт|дшк|m240|m249|m2hb/iu.test(
      label,
    )
  ) {
    return {
      fireModes: "heavy_auto",
      activeFireMode: hasLeth ? "burst10" : "single",
      killRadius: hasLeth ? "2 м" : "",
      ammo: "100/100",
    };
  }

  if (
    /автомат|карабин|штурмов|пистолет-пулем|assault\s*rifle|carbine|submachine|\bsmg\b|\bak-?\d*|\bак-?\d*|\bm4a?1?\b|\bmp5\b|\bhk416\b/iu.test(
      label,
    )
  ) {
    return {
      fireModes: "auto",
      activeFireMode: hasLeth ? "burst3" : "single",
      killRadius: hasLeth ? "1 м" : "",
      ammo: "30/30",
    };
  }

  if (
    /гранат|рпг|ракет|взрыв|мином[её]т|grenade|rocket|launcher|mortar|\bied\b/iu.test(
      label,
    )
  ) {
    return {
      fireModes: "single",
      activeFireMode: "single",
      killRadius: "10 м",
      ammo: "1/1",
    };
  }

  if (/очеред|burst/iu.test(label)) {
    return {
      fireModes: "burst",
      activeFireMode: "burst3",
      killRadius: hasLeth ? "1 м" : "",
      ammo: "30/30",
    };
  }

  return {
    fireModes: "single",
    activeFireMode: "single",
    killRadius: "",
    ammo: "",
  };
}

/**
 * Pure builder converting a raw English or Russian Delta Green stat block into
 * Foundry v14 TypeDataModel-compliant actor + embedded item payloads.
 *
 * @param {string} inputStr
 * @param {"npc"|"unnatural"|"agent"} [actorType]
 */
export function buildActorDataFromStatBlock(inputStr, actorType = "npc") {
  const actorData = {};
  const isNpcLike = NPCLIKE.includes(actorType);
  const statBlock = ParseStatBlock(String(inputStr || ""));

  const rawName = Array.isArray(statBlock.name)
    ? statBlock.name.join(" ")
    : String(statBlock.name || "").trim();

  actorData.name = rawName || "NPC";
  actorData.type = actorType;
  actorData.system = {
    statistics: {},
    skills: {},
    typedSkills: {},
    physical: isNpcLike
      ? { description: "" }
      : { description: "", wounds: "", firstAidAttempted: false },
    health: { value: 10, min: 0, max: 10 },
    wp: { value: 10, min: 0, max: 10 },
  };

  const attributes = statBlock.attributes || {};
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === "incomplete" || key === "breaking_point") return;

    if (!NPC_ATTRIBUTES.includes(key)) {
      actorData.system.statistics[key] = {
        value,
        distinguishing_feature: "",
      };
      return;
    }

    if (key === "hp") {
      actorData.system.health = {
        value,
        min: 0,
        max: value,
      };
      return;
    }

    if (key === "san") {
      const powVal = Number(attributes.pow) || 10;
      const defaultBp = Math.max(0, value - powVal);
      actorData.system.sanity = {
        value,
        currentBreakingPoint: attributes.breaking_point ?? defaultBp,
        max: Math.max(value, powVal * 5),
      };
      return;
    }

    if (key === "wp") {
      actorData.system.wp = {
        value,
        min: 0,
        max: Number(attributes.pow) || value,
      };
    }
  });

  if (Array.isArray(statBlock.adaptations) && actorData.system.sanity) {
    actorData.system.sanity.adaptations = {
      violence: {
        incident1: statBlock.adaptations.includes("violence"),
        incident2: statBlock.adaptations.includes("violence"),
        incident3: statBlock.adaptations.includes("violence"),
      },
      helplessness: {
        incident1: statBlock.adaptations.includes("helplessness"),
        incident2: statBlock.adaptations.includes("helplessness"),
        incident3: statBlock.adaptations.includes("helplessness"),
      },
    };
  }

  const skills = statBlock.skills || {};
  const matchedRawKeys = new Set();
  let typedIdx = 0;

  Object.entries(SKILL_MAP).forEach(([label, skillInfo]) => {
    if (skillInfo.npcOnly && !isNpcLike) return;

    if (skillInfo.typed) {
      findRelevantTypedSkills(skillInfo, skills).forEach((skillName) => {
        matchedRawKeys.add(skillName);
        const typedSkillKey = normalizeTypedSkill(skillName, typedIdx);
        typedIdx += 1;
        const subLabel = extractTypedSubLabel(skillName, skillInfo);
        actorData.system.typedSkills[typedSkillKey] = {
          label: subLabel,
          group: skillInfo.group || "Other",
          proficiency: skills[skillName],
          failure: false,
        };
      });
      return;
    }

    const proficiency = findSkillScore(skillInfo, skills);
    if (proficiency == null) return;
    matchedRawKeys.add(skillInfo.key);
    for (const alt of skillInfo.alternativeSpellings || []) {
      matchedRawKeys.add(alt);
    }

    actorData.system.skills[skillInfo.key] = {
      label,
      proficiency,
      failure: false,
    };
  });

  // Preserve any custom/creature skills as typedSkills under "Other"
  for (const [rawKey, score] of Object.entries(skills)) {
    if (!matchedRawKeys.has(rawKey) && typeof score === "number") {
      const typedSkillKey = normalizeTypedSkill(rawKey, typedIdx);
      typedIdx += 1;
      actorData.system.typedSkills[typedSkillKey] = {
        label: rawKey,
        group: "Other",
        proficiency: score,
        failure: false,
      };
    }
  }

  if (actorType === "npc" || actorType === "unnatural") {
    actorData.system.notes = GetNotesFromInput(inputStr);
  }

  const parsedSanLoss = extractSanLossFromText(inputStr);
  if (parsedSanLoss && actorType === "unnatural") {
    actorData.system.sanity = {
      ...(actorData.system.sanity || {}),
      successLoss: parsedSanLoss.successLoss,
      failedLoss: parsedSanLoss.failedLoss,
      notes: `${parsedSanLoss.successLoss}/${parsedSanLoss.failedLoss}`,
    };
  }

  const parsedTraits = extractTraitsFromText(inputStr);
  if (Object.keys(parsedTraits).length > 0) {
    actorData.flags = {
      deltagreen: {
        traits: parsedTraits,
      },
    };
  }

  const attackProfiles = (statBlock.attacks || []).map((atk) => ({
    ...atk,
    ...inferAttackSelectiveFireProfile(atk),
  }));

  return { actorData, statBlock, attackProfiles };
}

export async function RegexParseNpcStatBlock(inputStr, actorType) {
  const { actorData, statBlock, attackProfiles } = buildActorDataFromStatBlock(
    inputStr,
    actorType,
  );

  const [newActor] = await Actor.createDocuments([actorData]);
  const { armor } = statBlock;

  if (armor) {
    await newActor.AddArmorItemToSheet(
      armor.name || "Armor",
      "",
      Number(armor.value) || 0,
      true,
      "Standard",
    );
  }

  for (const attack of attackProfiles || []) {
    const {
      name,
      skillModifier = 50,
      damage = "",
      armorPiercing = 0,
      lethality = 0,
      notes = "",
      fireModes = "single",
      activeFireMode = "single",
      killRadius = "",
      ammo = "",
    } = attack;
    const isLethal = !damage && Boolean(lethality);
    // eslint-disable-next-line no-await-in-loop
    const createdWpn = await newActor.AddWeaponItemToSheet(
      name || "Attack",
      notes,
      damage,
      "custom",
      0,
      skillModifier,
      armorPiercing,
      lethality,
      isLethal,
      "10M",
      killRadius || "N/A",
      ammo,
      "Standard",
      true,
    );
    if (createdWpn?.update && fireModes !== "single") {
      // eslint-disable-next-line no-await-in-loop
      await createdWpn.update({
        "system.fireModes": fireModes,
        "system.activeFireMode": activeFireMode,
      });
    }
  }

  newActor.sheet.render(true);
  return newActor;
}

async function GetUserInput() {
  const actorTypeLabel = game.i18n.localize("DG.StatParser.ActorType");
  const npcLabel = game.i18n.localize("TYPES.Actor.npc");
  const unnaturalLabel = game.i18n.localize("TYPES.Actor.unnatural");
  const agentLabel = game.i18n.localize("TYPES.Actor.agent");
  const inputLabel = game.i18n.localize("DG.StatParser.InputLabel");
  const content = `<form>
            <div class="form-group">
                <label>${actorTypeLabel} </label>
                <div class="form-fields">
                    <select name="actor-type">
                        <option value="npc" selected>${npcLabel}</option>
                        <option value="unnatural">${unnaturalLabel}</option>
                        <option value="agent">${agentLabel}</option>
                    </select>
                </div>
            </div>
            <br>
            <label>${inputLabel} </label>
            <div class="form-group">
                <div class="form-fields">
                    <textarea class="stat-block-input" name="parse-input"></textarea>
                </div>
            </div>
    </form>`;

  await showDgDialog({
    modifier: "stat-parser",
    content,
    window: { title: game.i18n.localize("DG.StatParser.Title") },
    buttons: [
      {
        label: game.i18n.localize("DG.StatParser.ParseButton"),
        action: "roll",
        default: true,
        callback: (_event, _button, dialog) => {
          const textInput =
            dialog.element.querySelector("[name=parse-input]")?.value;

          const actorType =
            dialog.element.querySelector("[name=actor-type]")?.value;

          RegexParseNpcStatBlock(textInput, actorType);
        },
      },
    ],
  });
}

export default async function ParseDeltaGreenStatBlock() {
  await GetUserInput();
}
