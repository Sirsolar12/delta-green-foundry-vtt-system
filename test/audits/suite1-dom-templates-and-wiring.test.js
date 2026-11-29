/* eslint-disable max-classes-per-file, func-names */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "@jest/globals";
import Handlebars from "handlebars";

const ru = JSON.parse(fs.readFileSync("lang/ru.json", "utf8"));

function walkTemplates(dir = "templates", out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkTemplates(full, out);
    else if (/\.(html|hbs)$/.test(ent.name)) out.push(full);
  }
  return out;
}

function extractActionsFromJsFile(filePath) {
  const txt = fs.readFileSync(filePath, "utf8");
  const out = new Set();
  const re = /\bactions\s*:\s*\{/g;
  let match = re.exec(txt);
  while (match !== null) {
    let depth = 1;
    let i = match.index + match[0].length;
    let block = "";
    while (i < txt.length && depth > 0) {
      const ch = txt[i];
      if (ch === "{") depth += 1;
      else if (ch === "}") depth -= 1;
      if (depth > 0) block += ch;
      i += 1;
    }
    for (const line of block.split("\n")) {
      const trimmed = line.trim();
      const keyMatch = trimmed.match(
        /^(?:["']([^"']+)["']|([A-Za-z0-9_-]+))\s*:/,
      );
      if (keyMatch) out.add(keyMatch[1] || keyMatch[2]);
    }
    match = re.exec(txt);
  }
  return out;
}

describe("Suite 1: DOM Template Rendering, Sheet Actions, & Schema Wiring", () => {
  test("1A: All 89 templates render cleanly across all 4 actor types (356 DOM renders) with zero missing/leaked keys or undefined/NaN", () => {
    const hbs = Handlebars.create();
    const missingI18n = [];

    const localize = (key) => {
      if (typeof key !== "string") return "";
      if (key in ru) return ru[key];
      const coreMap = {
        Name: "Название",
        Description: "Описание",
        Delete: "Удалить",
        Edit: "Изменить",
        Cancel: "Отмена",
        Save: "Сохранить",
        Close: "Закрыть",
        Submit: "Подтвердить",
        OK: "ОК",
        Yes: "Да",
        No: "Нет",
        None: "Нет",
        Default: "По умолчанию",
        Quantity: "Количество",
        Weight: "Вес",
        Price: "Цена",
        Type: "Тип",
        Notes: "Заметки",
        Effects: "Эффекты",
        Items: "Предметы",
        Skills: "Навыки",
        Attributes: "Характеристики",
        Biography: "Биография",
      };
      if (key in coreMap) return coreMap[key];
      if (key.startsWith("DG.") || key.startsWith("TYPES.")) {
        missingI18n.push(key);
      }
      return key;
    };

    hbs.registerHelper("localize", (k, opts) => {
      let str = localize(String(k ?? ""));
      const hash = opts?.hash ?? {};
      for (const [hk, hv] of Object.entries(hash)) {
        str = str.replaceAll(`{${hk}}`, String(hv ?? ""));
      }
      return str;
    });
    hbs.registerHelper("localizeWithFallback", (k, fb) =>
      String(k ?? "") in ru ? ru[k] : String(fb ?? ""),
    );
    hbs.registerHelper("eq", (a, b) => a === b);
    hbs.registerHelper("ne", (a, b) => a !== b);
    hbs.registerHelper("lt", (a, b) => a < b);
    hbs.registerHelper("gt", (a, b) => a > b);
    hbs.registerHelper("lte", (a, b) => a <= b);
    hbs.registerHelper("gte", (a, b) => a >= b);
    hbs.registerHelper("and", (...args) => args.slice(0, -1).every(Boolean));
    hbs.registerHelper("or", (...args) => args.slice(0, -1).some(Boolean));
    hbs.registerHelper("not", (a) => !a);
    hbs.registerHelper("ifThen", (cond, a, b) => (cond ? a : b));
    hbs.registerHelper("disabled", (v) => (v ? "disabled" : ""));
    hbs.registerHelper("checked", (v) => (v ? "checked" : ""));
    hbs.registerHelper(
      "selectOptions",
      (choices = {}) =>
        new hbs.SafeString(
          Object.entries(choices)
            .map(
              ([k, v]) =>
                `<option value="${k}">${localize(String(v))}</option>`,
            )
            .join(""),
        ),
    );
    hbs.registerHelper(
      "formInput",
      (_field, opts) =>
        new hbs.SafeString(
          `<input name="${opts?.hash?.name ?? "field"}" value="" />`,
        ),
    );
    hbs.registerHelper(
      "formGroup",
      (_field, opts) =>
        new hbs.SafeString(
          `<div class="form-group"><input name="${
            opts?.hash?.name ?? "field"
          }" value="" /></div>`,
        ),
    );
    hbs.registerHelper(
      "editor",
      (content) =>
        new hbs.SafeString(`<div class="editor">${content ?? ""}</div>`),
    );
    hbs.registerHelper("numberInput", (val, opts) => {
      const name = opts?.hash?.name ?? "";
      return new hbs.SafeString(
        `<input type="number" name="${name}" value="${val ?? 0}" />`,
      );
    });
    hbs.registerHelper("numberFormat", (val) => String(Number(val ?? 0)));
    hbs.registerHelper("concat", (...args) => args.slice(0, -1).join(""));
    hbs.registerHelper("add", (a, b) => Number(a || 0) + Number(b || 0));
    hbs.registerHelper("subtract", (a, b) => Number(a || 0) - Number(b || 0));
    hbs.registerHelper("upper", (s) => String(s ?? "").toUpperCase());
    hbs.registerHelper("lower", (s) => String(s ?? "").toLowerCase());
    hbs.registerHelper("toUpperCase", (s) => String(s ?? "").toUpperCase());
    hbs.registerHelper("if_eq", function (a, b, opts) {
      return a === b ? opts.fn(this) : opts.inverse(this);
    });
    hbs.registerHelper("if_gt", (a, b, trueVal, falseVal) =>
      a > b ? trueVal : falseVal,
    );
    hbs.registerHelper("getAvailableRollModes", () => ({
      public: "Публичный",
      gm: "Куратору",
      blind: "Вслепую",
      self: "Себе",
    }));
    hbs.registerHelper("getDefaultRollMode", () => "public");
    hbs.registerHelper("localizeWeaponSkill", () => "Огнестрельное оружие");
    hbs.registerHelper("keepSanityPrivate", () => false);
    hbs.registerHelper("playerHasGamemasterPrivileges", () => true);
    hbs.registerHelper("dgDisorderLabel", (v) => String(v ?? ""));
    hbs.registerHelper("dgDisorderBadge", () => "−20% к проверкам");
    hbs.registerHelper("dgWeaponAmmoState", () => ({
      hasAmmo: true,
      current: 15,
      max: 15,
      display: "15/15",
    }));
    hbs.registerHelper("dgBlastRadiusMeters", () => null);
    hbs.registerHelper("dgIsWeaponJammed", (item) =>
      Boolean(item?.flags?.deltagreen?.jammed),
    );
    hbs.registerHelper("dgHasWeaponEffects", () => false);
    hbs.registerHelper("dgWeaponEffectsLabel", () => "");
    hbs.registerHelper("dgGearUsesState", () => ({
      hasUses: false,
      current: 0,
      max: 0,
      display: "",
    }));
    hbs.registerHelper("dgGearSkillBonusBadge", () => "");
    hbs.registerHelper("dgWeaponFireMode", () => ({
      hasSelectiveFire: true,
      isBurst: false,
      ammoCost: 1,
      effectiveLethality: 0,
      effectiveKillRadius: "",
      shortBadge: "1× ОД",
      fullLabel: "Одиночный (1 патр.)",
    }));
    hbs.registerHelper("dgWeaponDamageOutcome", () => ({
      rollType: "damage",
      display: "1D10",
      effectiveLethality: 0,
      effectiveKillRadius: "",
    }));
    hbs.registerHelper("showImpossibleLandscapesContent", () => false);
    hbs.registerHelper("hasWeaponDamage", (d) =>
      Boolean(d && d !== "—" && d !== "N/A"),
    );
    hbs.registerHelper("hasWeaponLethality", (l) => Number(l) > 0);
    hbs.registerHelper("hasWeaponDamageAndLethality", () => false);
    hbs.registerHelper("skillProficiencyTitle", (p) => `${p ?? 0}%`);
    hbs.registerHelper("weaponSkillLabel", () => "Огнестрельное оружие");
    hbs.registerHelper(
      "formatProfessionSkillLabel",
      (s) => s?.label || "Навык",
    );
    hbs.registerHelper(
      "arrayHas",
      (arr, val) => Array.isArray(arr) && arr.includes(val),
    );

    const allTemplates = walkTemplates();
    expect(allTemplates.length).toBeGreaterThanOrEqual(89);

    for (const file of allTemplates) {
      const src = fs.readFileSync(file, "utf8");
      const rel = file.replace(/\\/g, "/");
      hbs.registerPartial(`systems/deltagreen/${rel}`, src);
      hbs.registerPartial(rel, src);
    }

    const baseSkills = {
      accounting: {
        label: "Бухгалтерия",
        proficiency: 10,
        targetProficiency: 10,
        failure: false,
        cannotBeImprovedByFailure: false,
      },
      alertness: {
        label: "Бдительность",
        proficiency: 20,
        targetProficiency: 20,
        failure: true,
        cannotBeImprovedByFailure: false,
      },
      firearms: {
        label: "Огнестрельное оружие",
        proficiency: 40,
        targetProficiency: 40,
        failure: false,
        cannotBeImprovedByFailure: false,
      },
      unnatural: {
        label: "Сверхъестественное",
        proficiency: 0,
        targetProficiency: 0,
        failure: false,
        cannotBeImprovedByFailure: true,
      },
    };
    const baseStats = {
      str: {
        value: 12,
        effectiveValue: 12,
        x5: 60,
        distinguishing_feature: "",
      },
      con: {
        value: 12,
        effectiveValue: 12,
        x5: 60,
        distinguishing_feature: "",
      },
      dex: {
        value: 11,
        effectiveValue: 11,
        x5: 55,
        distinguishing_feature: "",
      },
      int: {
        value: 13,
        effectiveValue: 13,
        x5: 65,
        distinguishing_feature: "",
      },
      pow: {
        value: 12,
        effectiveValue: 12,
        x5: 60,
        distinguishing_feature: "",
      },
      cha: {
        value: 10,
        effectiveValue: 10,
        x5: 50,
        distinguishing_feature: "",
      },
    };

    const makeContext = (actorType) => {
      const system = {
        health: { value: 12, max: 12, protection: 3 },
        wp: { value: 12, max: 12 },
        sanity: {
          value: 60,
          max: 99,
          currentBreakingPoint: 48,
          ritual: 39,
          adaptations: {
            violence: {
              incident1: true,
              incident2: false,
              incident3: false,
              isAdapted: false,
            },
            helplessness: {
              incident1: false,
              incident2: false,
              incident3: false,
              isAdapted: false,
            },
          },
        },
        statistics: baseStats,
        skills: baseSkills,
        typedSkills: {
          ts1: {
            label: "Биология",
            group: "Science",
            proficiency: 40,
            targetProficiency: 40,
            failure: false,
          },
        },
        physical: {
          description: "Описание",
          wounds: "Шрам",
          firstAidAttempted: false,
          exhausted: false,
          exhaustionPenalty: -20,
        },
        biography: {
          profession: "Специальный агент ФБР",
          employer: "ФБР",
          nationality: "США",
          sex: "М",
          age: "34",
          education: "Академия ФБР",
          activeAlias: "",
          coverIdentities: "Джон Доу",
        },
        corruption: { value: 0, gift: "", insight: "" },
        settings: {
          sorting: {
            weaponSortAlphabetical: false,
            armorSortAlphabetical: false,
            gearSortAlphabetical: false,
            tomeSortAlphabetical: false,
            ritualSortAlphabetical: false,
          },
          rolling: { defaultPercentileModifier: 20 },
        },
        notes: "",
        shortDescription: "Краткое описание",
        showUntrainedSkills: true,
        speed: "Быстрая",
        armor: 3,
        name: "Предмет",
        description: "<p>Описание</p>",
        skill: "firearms",
        skillModifier: 0,
        customSkillTarget: 40,
        range: "50 м",
        damage: "1d10",
        armorPiercing: 3,
        lethality: 0,
        isLethal: false,
        killRadius: "—",
        ammo: "15",
        InternalAmmoMax: 15,
        expense: "Standard",
        equipped: true,
        protection: 3,
        score: 10,
        relationship: "Супруга",
        hasBeenDamagedSinceLastHomeScene: false,
        disorder: "Паранойя",
        crossedOut: false,
        disorderCured: false,
        acuteEpisode: false,
        language: "Латынь",
        studyTime: "2 недели",
        unnaturalGain: "1d4",
        sanityLoss: "1/1d6",
        occultGain: 5,
        studyProgress: 0,
        activationTime: "1 час",
        wpCost: "1D6",
        hpCost: "0",
        powCost: "0",
        sanCostCaster: "1D8",
        sanCostWitness: "1/1D6",
        complexity: "Сложный",
        flawed: false,
        forcePay: false,
        learned: false,
        bonds: 3,
        optionPicks: 2,
      };

      const sampleWeapon = {
        id: "w1",
        _id: "w1",
        uuid: "Actor.a1.Item.w1",
        name: "Средний пистолет",
        type: "weapon",
        img: "icons/svg/sword.svg",
        system: {
          skill: "firearms",
          skillModifier: 0,
          damage: "1d10",
          lethality: 0,
          armorPiercing: 0,
          range: "15 м",
          ammo: "15",
          expense: "Standard",
          equipped: true,
        },
      };

      return {
        actor: {
          id: "a1",
          _id: "a1",
          name: "Агент Смит",
          type: actorType,
          img: "icons/svg/mystery-man.svg",
          isOwner: true,
          system,
          items: [sampleWeapon],
        },
        item: {
          id: "i1",
          _id: "i1",
          name: "Предмет",
          type: "weapon",
          img: "icons/svg/item-bag.svg",
          system,
        },
        document: {
          id: "d1",
          _id: "d1",
          name: "Документ",
          type: actorType,
          img: "icons/svg/mystery-man.svg",
          system,
        },
        system,
        data: system,
        isGM: true,
        editable: true,
        owner: true,
        cssClass: "",
        activeTab: "skills",
        tab: { id: "skills", cssClass: "active", active: true },
        tabs: {
          skills: { id: "skills", cssClass: "active", label: "Навыки" },
          gear: { id: "gear", cssClass: "", label: "Снаряжение" },
          bio: { id: "bio", cssClass: "", label: "Личное дело" },
          bonds: { id: "bonds", cssClass: "", label: "Связи" },
          about: { id: "about", cssClass: "", label: "О системе" },
        },
        weapons: [sampleWeapon],
        armor: [],
        gear: [],
        tomes: [],
        rituals: [],
        bonds: [],
        motivations: [],
        disorders: [],
        effects: [],
        enrichedDescription: "<p>Описание</p>",
        enrichedNotes: "<p>Заметки</p>",
        enrichedWounds: "",
        hideUnnatural: false,
        title: "Заголовок",
        subtitle: "Подзаголовок",
        rollLabel: "<b>Бдительность</b>: 40%",
        portraitSrc: "icons/svg/mystery-man.svg",
        speakerName: "Агент Смит",
        content: "<p>Результат</p>",
        formula: "1d100",
        total: 35,
        target: 40,
        resultString: "УСПЕХ",
        styleOverride: "",
        lethalityResult: { isInstantKill: false, damage: 12, die1: 3, die2: 9 },
        targets: [{ uuid: "Actor.a2", name: "Культист", armor: 2 }],
        hasTargets: true,
        sanLossSuccess: "0",
        sanLossFailure: "1d6",
        pursuits: [{ id: "fulfill_responsibilities", label: "Обязанности" }],
        loadouts: [
          {
            id: "federal_agent",
            label: "Федеральный агент",
            description: "Описание",
          },
        ],
        expenseOptions: [{ value: "Standard", label: "Стандартная" }],
        channelOptions: [{ value: "official", label: "Официальный запрос" }],
        priorityOptions: [{ value: "normal", label: "Обычный" }],
        modeOptions: [{ value: "first_aid", label: "Первая помощь" }],
        skillOptions: [{ value: "first_aid", label: "Первая помощь (30%)" }],
        modifierButtons: [{ label: "-20%", value: -20, action: "applyMod" }],
        modifier: 0,
        originalTarget: 40,
        modifiedTarget: 40,
        currentHp: 8,
        maxHp: 12,
        currentSan: 55,
        currentWp: 10,
      };
    };

    const renderIssues = [];
    for (const file of allTemplates) {
      const src = fs.readFileSync(file, "utf8");
      const compiled = hbs.compile(src);
      for (const actorType of ["agent", "npc", "unnatural", "vehicle"]) {
        const html = compiled(makeContext(actorType));
        const bodyText = html.replace(/<[^>]+>/g, " ");
        const attrValues = [
          ...html.matchAll(
            /\b(?:title|placeholder|data-tooltip|aria-label|value)="([^"]*)"/g,
          ),
        ]
          .map((m) => m[1])
          .join(" ");
        const combined = `${bodyText} ${attrValues}`;

        const leaked = combined.match(/\b(?:DG|TYPES)\.[A-Za-z0-9_.-]+/g);
        if (leaked) {
          renderIssues.push(
            `${file} [${actorType}]: leaked keys ${leaked.join(", ")}`,
          );
        }
        if (/\b(?:undefined|NaN)\b|\[object Object\]/.test(combined)) {
          renderIssues.push(
            `${file} [${actorType}]: undefined/NaN/[object Object] in output`,
          );
        }
      }
    }

    expect(missingI18n).toEqual([]);
    expect(renderIssues).toEqual([]);
  });

  test("1B: Every sheet and roll-card data-action has a registered handler", () => {
    const mixinActions = fs
      .readdirSync("module/sheets/mixins")
      .filter((f) => f.endsWith(".js"))
      .flatMap((f) => [
        ...extractActionsFromJsFile(path.join("module/sheets/mixins", f)),
      ]);

    const baseActions = new Set([
      "changeTab",
      "tab",
      "editImage",
      "close",
      "configureSheet",
      "copyUuid",
      "toggleHeader",
      ...extractActionsFromJsFile("module/sheets/base-actor-sheet.js"),
      ...mixinActions,
    ]);

    const sheetActions = {
      agent: new Set([
        ...baseActions,
        ...extractActionsFromJsFile("module/sheets/agent-sheet.js"),
      ]),
      npc: new Set([
        ...baseActions,
        ...extractActionsFromJsFile("module/sheets/npc-sheet.js"),
      ]),
      unnatural: new Set([
        ...baseActions,
        ...extractActionsFromJsFile("module/sheets/unnatural-sheet.js"),
      ]),
      vehicle: new Set([
        ...baseActions,
        ...extractActionsFromJsFile("module/sheets/vehicle-sheet.js"),
      ]),
      item: new Set([
        "changeTab",
        "tab",
        "editImage",
        "close",
        "configureSheet",
        "copyUuid",
        ...extractActionsFromJsFile("module/sheets/base-item-sheet.js"),
        ...mixinActions,
      ]),
    };

    const deadActions = [];
    for (const file of walkTemplates("templates/actor")) {
      const txt = fs.readFileSync(file, "utf8");
      const actions = [...txt.matchAll(/data-action="([^"]+)"/g)].map(
        (m) => m[1],
      );
      const rel = file.replace(/\\/g, "/");

      let sheetKey = "agent";
      if (rel.includes("/npc-")) sheetKey = "npc";
      else if (rel.includes("/unnatural-")) sheetKey = "unnatural";
      else if (rel.includes("/vehicle-")) sheetKey = "vehicle";

      for (const action of actions) {
        if (!action.includes("{{") && !sheetActions[sheetKey].has(action)) {
          deadActions.push(`${rel} [${sheetKey}] -> ${action}`);
        }
      }
    }

    for (const file of walkTemplates("templates/item")) {
      const txt = fs.readFileSync(file, "utf8");
      const actions = [...txt.matchAll(/data-action="([^"]+)"/g)].map(
        (m) => m[1],
      );
      for (const action of actions) {
        if (!action.includes("{{") && !sheetActions.item.has(action)) {
          deadActions.push(`${file} [item] -> ${action}`);
        }
      }
    }

    // Verify chat roll-card actions
    const inlineJs = fs.readFileSync("module/chat/inline.js", "utf8");
    const dgChatCardJs = fs.readFileSync("module/chat/dg-chat-card.js", "utf8");
    for (const file of walkTemplates("templates/roll")) {
      const txt = fs.readFileSync(file, "utf8");
      const actions = [...txt.matchAll(/data-action="([^"]+)"/g)].map(
        (m) => m[1],
      );
      for (const action of actions) {
        if (
          action !== "expandRoll" &&
          !inlineJs.includes(action) &&
          !dgChatCardJs.includes(action)
        ) {
          deadActions.push(`${file} [roll] -> ${action}`);
        }
      }
    }

    expect(deadActions).toEqual([]);
  });

  test("1C: Every static name='system.*' form input resolves against TypeDataModel schemas", async () => {
    class BaseField {
      constructor(options = {}, context = {}) {
        this.options = options;
        this.name = context.name;
      }
    }
    class SchemaField extends BaseField {
      constructor(fields = {}, options = {}, context = {}) {
        super(options, context);
        this.fields = fields;
      }
    }
    class TypedObjectField extends BaseField {
      constructor(element, options = {}, context = {}) {
        super(options, context);
        this.element = element;
      }
    }

    class ObjectField extends BaseField {}
    const prevFoundry = global.foundry;
    global.foundry = {
      ...(prevFoundry || {}),
      abstract: { TypeDataModel: class {} },
      data: {
        fields: {
          SchemaField,
          BooleanField: class extends BaseField {},
          NumberField: class extends BaseField {},
          StringField: class extends BaseField {},
          HTMLField: class extends BaseField {},
          ArrayField: class extends BaseField {},
          ObjectField,
          TypedObjectField,
          FilePathField: class extends BaseField {},
        },
      },
    };

    try {
      const AgentData = (await import("../../module/data/actor/agent.js"))
        .default;
      const NPCData = (await import("../../module/data/actor/npc.js")).default;
      const UnnaturalData = (
        await import("../../module/data/actor/unnatural.js")
      ).default;
      const VehicleData = (await import("../../module/data/actor/vehicle.js"))
        .default;
      const WeaponData = (await import("../../module/data/item/weapon.js"))
        .default;
      const ArmorData = (await import("../../module/data/item/armor.js"))
        .default;
      const GearData = (await import("../../module/data/item/gear.js")).default;
      const BondData = (await import("../../module/data/item/bond.js")).default;
      const MotivationData = (
        await import("../../module/data/item/motivation.js")
      ).default;
      const TomeData = (await import("../../module/data/item/tome.js")).default;
      const RitualData = (await import("../../module/data/item/ritual.js"))
        .default;
      const ProfessionData = (
        await import("../../module/data/item/profession.js")
      ).default;

      const schemas = [
        AgentData.defineSchema(),
        NPCData.defineSchema(),
        UnnaturalData.defineSchema(),
        VehicleData.defineSchema(),
        WeaponData.defineSchema(),
        ArmorData.defineSchema(),
        GearData.defineSchema(),
        BondData.defineSchema(),
        MotivationData.defineSchema(),
        TomeData.defineSchema(),
        RitualData.defineSchema(),
        ProfessionData.defineSchema(),
      ];

      const hasSchemaPath = (schemaObj, dotPath) => {
        const parts = dotPath.split(".");
        let cur = schemaObj;
        for (let i = 0; i < parts.length; i += 1) {
          const p = parts[i];
          if (!cur) return false;
          if (cur instanceof ObjectField) return true;
          if (cur instanceof SchemaField) cur = cur.fields;
          if (cur instanceof TypedObjectField) cur = cur.element;
          if (cur instanceof SchemaField) cur = cur.fields;
          if (!(p in cur)) return false;
          cur = cur[p];
        }
        return true;
      };

      const invalidPaths = [];
      for (const file of walkTemplates()) {
        const txt = fs.readFileSync(file, "utf8");
        for (const m of txt.matchAll(/\bname="(system\.[^"]+)"/g)) {
          const raw = m[1];
          if (!raw.includes("{{")) {
            const sub = raw.slice("system.".length);
            if (!schemas.some((s) => hasSchemaPath(s, sub))) {
              invalidPaths.push(`${file} -> ${raw}`);
            }
          }
        }
      }

      expect(invalidPaths).toEqual([]);
    } finally {
      global.foundry = prevFoundry;
    }
  });
});
