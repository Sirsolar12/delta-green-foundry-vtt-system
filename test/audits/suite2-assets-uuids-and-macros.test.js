/* eslint-disable max-classes-per-file, func-names, no-empty-function, lines-between-class-members */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "@jest/globals";

function walkFiles(dir, filterFn, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, filterFn, out);
    else if (filterFn(full)) out.push(full);
  }
  return out;
}

describe("Suite 2: Assets, CSS url(...), @UUID Compendium Links, & Handler Macros", () => {
  test("2A: Every local asset, icon, font, template, and CSS url(...) path exists on disk", () => {
    const missing = [];

    const checkLocalPath = (raw, source) => {
      if (!raw || typeof raw !== "string") return;
      if (
        raw.startsWith("http://") ||
        raw.startsWith("https://") ||
        raw.startsWith("data:") ||
        raw.includes("{{") ||
        raw.includes("${")
      ) {
        return;
      }
      // Foundry core built-in assets
      if (/^(?:icons|sounds|ui|fonts)\//.test(raw)) return;

      let localPath = raw;
      if (raw.startsWith("systems/deltagreen/")) {
        localPath = raw.slice("systems/deltagreen/".length);
      } else if (raw.startsWith("/systems/deltagreen/")) {
        localPath = raw.slice("/systems/deltagreen/".length);
      }
      [localPath] = localPath.split(/[?#]/);
      if (!localPath) return;

      if (!fs.existsSync(localPath)) {
        missing.push(`${source} -> "${raw}" (expected "${localPath}")`);
      }
    };

    // 1. system.json & release/system.json
    for (const sysFile of ["system.json", "release/system.json"]) {
      const sys = JSON.parse(fs.readFileSync(sysFile, "utf8"));
      for (const m of sys.esmodules || []) checkLocalPath(m, sysFile);
      for (const s of sys.styles || []) {
        checkLocalPath(typeof s === "string" ? s : s.src, sysFile);
      }
      for (const l of sys.languages || []) checkLocalPath(l.path, sysFile);
    }

    // 2. CSS url(...) references
    for (const cssFile of walkFiles("css", (f) => f.endsWith(".css"))) {
      const css = fs.readFileSync(cssFile, "utf8");
      for (const m of css.matchAll(/url\((['"]?)([^'")]+)\1\)/g)) {
        const ref = m[2].trim();
        if (
          !ref.startsWith("data:") &&
          !ref.startsWith("http") &&
          !ref.startsWith("#") &&
          !/^\/?(?:icons|sounds|ui|fonts)\//.test(ref)
        ) {
          const resolved = ref.startsWith("/")
            ? ref.replace(/^\/?systems\/deltagreen\//, "")
            : path.normalize(
                path.join(path.dirname(cssFile), ref.split(/[?#]/)[0]),
              );
          if (!fs.existsSync(resolved)) {
            missing.push(`${cssFile} -> url(${ref})`);
          }
        }
      }
    }

    // 3. All 1,256+ packs/source/**/*.json asset references
    for (const jf of walkFiles("packs/source", (f) => f.endsWith(".json"))) {
      const doc = JSON.parse(fs.readFileSync(jf, "utf8"));
      if (doc.img) checkLocalPath(doc.img, `${jf}.img`);
      if (doc.prototypeToken?.texture?.src) {
        checkLocalPath(doc.prototypeToken.texture.src, `${jf}.prototypeToken`);
      }
      for (const it of doc.items || []) {
        if (it.img) checkLocalPath(it.img, `${jf}.items[${it.name}].img`);
      }
      for (const r of doc.results || []) {
        if (r.img) checkLocalPath(r.img, `${jf}.results.img`);
      }
      for (const p of doc.pages || []) {
        if (p.src) checkLocalPath(p.src, `${jf}.pages.src`);
      }
    }

    // 4. All systems/deltagreen/... literals in module/**/*.js and templates/**/*
    const codeAndTemplates = [
      ...walkFiles("module", (f) => f.endsWith(".js")),
      ...walkFiles("templates", (f) => /\.(html|hbs)$/.test(f)),
    ];
    for (const f of codeAndTemplates) {
      const txt = fs.readFileSync(f, "utf8");
      for (const m of txt.matchAll(/systems\/deltagreen\/[A-Za-z0-9_./-]+/g)) {
        checkLocalPath(m[0], f);
      }
    }

    expect(missing).toEqual([]);
  });

  test("2B: Every @UUID[Compendium.deltagreen...] reference in packs/source resolves to a valid pack and _id", () => {
    const packDocs = new Map();
    for (const packDir of fs.readdirSync("packs/source")) {
      const ids = new Set();
      for (const jf of walkFiles(path.join("packs/source", packDir), (f) =>
        f.endsWith(".json"),
      )) {
        const doc = JSON.parse(fs.readFileSync(jf, "utf8"));
        if (doc._id) ids.add(doc._id);
      }
      packDocs.set(packDir, ids);
    }

    const brokenUuids = [];
    for (const jf of walkFiles("packs/source", (f) => f.endsWith(".json"))) {
      const raw = fs.readFileSync(jf, "utf8");
      for (const m of raw.matchAll(
        /@UUID\[Compendium\.deltagreen\.([A-Za-z0-9_-]+)\.(?:[A-Za-z]+\.)?([A-Za-z0-9]+)\]/g,
      )) {
        const [, packName, docId] = m;
        const ids = packDocs.get(packName);
        if (!ids) {
          brokenUuids.push(`${jf} -> unknown pack "${packName}" (${m[0]})`);
        } else if (!ids.has(docId)) {
          brokenUuids.push(
            `${jf} -> missing _id "${docId}" in pack "${packName}" (${m[0]})`,
          );
        }
      }
    }

    expect(brokenUuids).toEqual([]);
  });

  test("2C: All 6 Handler Macros in packs/source/operation-code-name-generator-macro compile and execute cleanly", async () => {
    const macroDir = "packs/source/operation-code-name-generator-macro";
    const macroFiles = fs
      .readdirSync(macroDir)
      .filter((f) => f.endsWith(".json"));
    expect(macroFiles.length).toBeGreaterThanOrEqual(6);

    const AsyncFunction = Object.getPrototypeOf(
      async function () {},
    ).constructor;
    const prevGame = global.game;
    const prevUi = global.ui;
    const prevChatMessage = global.ChatMessage;
    const prevRoll = global.Roll;

    const createdMessages = [];
    global.game = {
      deltagreen: {
        openCellGroupRollDialog: async () =>
          createdMessages.push({ tool: "groupRoll" }),
        openHandlerSanityPromptDialog: async () =>
          createdMessages.push({ tool: "sanityPrompt" }),
        openEntityBuilder: async () =>
          createdMessages.push({ tool: "entityBuilder" }),
        postCellStatusSummary: async () =>
          createdMessages.push({ tool: "cell" }),
        openChaseTracker: async () =>
          createdMessages.push({ tool: "chaseTracker" }),
        openChaseResolutionDialog: async () =>
          createdMessages.push({ tool: "chase" }),
        generateCoverLegendChat: async () =>
          createdMessages.push({ tool: "cover" }),
        ParseDeltaGreenStatBlock: async () =>
          createdMessages.push({ tool: "statParser" }),
      },
      packs: {
        get: () => {
          const mockTable = (id, name, resultName = "Чёрный") => ({
            id,
            _id: id,
            name,
            results: [{ text: resultName, name: resultName }],
            roll: async () => ({
              results: [{ text: resultName, name: resultName }],
            }),
            draw: async () => ({
              results: [{ text: resultName, name: resultName }],
            }),
          });
          const tables = [
            mockTable(
              "i2KHsJlagC3QpcsW",
              "Схемы кодовых названий",
              "Цвет-Существительное",
            ),
            mockTable(
              "E5pMC6z88h7oJb9n",
              "Генератор кодовых названий — Прилагательное",
              "Тихий",
            ),
            mockTable(
              "z1U4mer6RZi2XE9J",
              "Генератор кодовых названий — Цвет",
              "Чёрный",
            ),
            mockTable(
              "uSLhMbKn4GRvCcPd",
              "Генератор кодовых названий — Существительное",
              "Одиссея",
            ),
            mockTable(
              "hHTKKvSi4BJzBw25",
              "Генератор кодовых названий — Фонетический код",
              "Альфа",
            ),
          ];
          return {
            getIndex: async () => tables,
            getDocuments: async () => tables,
            getDocument: async (id) =>
              tables.find((t) => t.id === id) || tables[0],
          };
        },
      },
      user: { id: "gm1", isGM: true },
      users: [{ id: "gm1", isGM: true }],
    };
    global.ui = {
      notifications: { warn: () => {}, info: () => {}, error: () => {} },
    };
    global.ChatMessage = {
      create: async (d) => {
        createdMessages.push(d);
        return d;
      },
      getWhisperRecipients: () => [{ id: "gm1" }],
    };
    global.Roll = class {
      constructor(formula) {
        this.formula = formula;
        this.total = 1;
      }
      async evaluate() {
        return this;
      }
    };

    try {
      for (const mf of macroFiles) {
        const doc = JSON.parse(
          fs.readFileSync(path.join(macroDir, mf), "utf8"),
        );
        if (doc.command) {
          const fn = new AsyncFunction(doc.command);
          // eslint-disable-next-line no-await-in-loop
          await fn();
        }
      }
      expect(createdMessages.length).toBeGreaterThanOrEqual(6);
    } finally {
      global.game = prevGame;
      global.ui = prevUi;
      global.ChatMessage = prevChatMessage;
      global.Roll = prevRoll;
    }
  });
});
