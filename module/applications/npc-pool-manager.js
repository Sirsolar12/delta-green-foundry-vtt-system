import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import {
  CUSTOM_POOL_CATEGORIES,
  getCustomGeneratorPools,
  getBuiltInPoolForKey,
  setCustomPoolBucketFromText,
  exportCustomPoolsJson,
  importCustomPoolsJson,
  scopedPoolKey,
  getAllNpcArchetypeProfiles,
  createCustomNpcArchetype,
  renameCustomNpcArchetype,
  deleteCustomNpcArchetype,
} from "./npc-generator-tables.js";

/**
 * Count total custom entries across all GM-extended generator pools.
 */
export function countTotalCustomPoolEntries() {
  const custom = getCustomGeneratorPools();
  return Object.values(custom).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0,
  );
}

/**
 * Open the interactive Custom Pool Manager (`ApplicationV2`) allowing the GM to view built-in pools,
 * add/edit custom lines for Dossier, Distinguishing Features, Names/Callsigns, and Specializations,
 * and import/export JSON pool packs.
 *
 * @param {object} [options]
 * @param {string} [options.initialGroup="dossier"]
 * @param {string} [options.initialPoolKey="dossier_hooks"]
 * @param {() => void} [options.onSaved]
 * @returns {Promise<ApplicationV2|null>}
 */
export async function openNpcPoolManager({
  initialGroup = "dossier",
  initialPoolKey = "dossier_hooks",
  initialArchetypeId = "",
  onSaved = undefined,
} = {}) {
  if (!game?.user?.isGM) {
    ui?.notifications?.warn(game.i18n.localize("DG.Builder.GMOnlyWarning"));
    return null;
  }
  if (typeof foundry === "undefined" || !foundry.applications?.api) {
    return null;
  }

  const { applyDialogTheme, showDgDialog } = await import("./dg-dialog.js");
  const { ApplicationV2, HandlebarsApplicationMixin } =
    foundry.applications.api;

  class DGNpcPoolManagerApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor() {
      super();
      const firstCat =
        CUSTOM_POOL_CATEGORIES.find((c) => c.key === initialPoolKey) ??
        CUSTOM_POOL_CATEGORIES[0];
      this.activeGroup = firstCat.group || initialGroup;
      this.activePoolKey = firstCat.key;
      this.activeArchetypeId = initialArchetypeId;
    }

    static DEFAULT_OPTIONS = {
      id: "dg-npc-pool-manager-app",
      tag: "form",
      classes: [DG.ID, "dg-npc-pool-manager-app", "dg-dialog-app"],
      window: {
        title: "DG.Builder.PoolManager.WindowTitle",
        resizable: true,
        contentClasses: ["standard-form"],
      },
      position: { width: 720, height: 760 },
      actions: {
        selectPoolGroup: DGNpcPoolManagerApp._onSelectPoolGroup,
        createArchetype: DGNpcPoolManagerApp._onCreateArchetype,
        renameArchetype: DGNpcPoolManagerApp._onRenameArchetype,
        deleteArchetype: DGNpcPoolManagerApp._onDeleteArchetype,
        savePoolBucket: DGNpcPoolManagerApp._onSavePoolBucket,
        clearPoolBucket: DGNpcPoolManagerApp._onClearPoolBucket,
        exportPoolsJson: DGNpcPoolManagerApp._onExportPoolsJson,
        importPoolsJson: DGNpcPoolManagerApp._onImportPoolsJson,
      },
      form: {
        submitOnChange: false,
        closeOnSubmit: false,
      },
    };

    static PARTS = {
      manager: {
        template: `${BASE_TEMPLATE_PATH}/dialog/npc-pool-manager.hbs`,
        scrollable: [".dg-pool-mgr__builtin-list"],
      },
    };

    async _onRender(context, options) {
      await super._onRender(context, options);
      applyDialogTheme(this);
      const sel = this.element?.querySelector("[name='poolKey']");
      if (sel && !sel.dataset.dgBound) {
        sel.dataset.dgBound = "true";
        sel.addEventListener("change", () => {
          if (!this._confirmDiscard()) {
            sel.value = this.activePoolKey;
            return;
          }
          this.activePoolKey = sel.value;
          this.render();
        });
      }
      const archetypeSelect = this.element?.querySelector(
        "[name='archetypeScope']",
      );
      if (archetypeSelect && !archetypeSelect.dataset.dgBound) {
        archetypeSelect.dataset.dgBound = "true";
        archetypeSelect.addEventListener("change", () => {
          if (!this._confirmDiscard()) {
            archetypeSelect.value = this.activeArchetypeId;
            return;
          }
          this.activeArchetypeId = archetypeSelect.value;
          this.render();
        });
      }
    }

    async close(options) {
      if (this.element && !this._confirmDiscard()) return undefined;
      return super.close(options);
    }

    _confirmDiscard() {
      const text =
        this.element?.querySelector("[name='customLines']")?.value ?? "";
      const original = (
        getCustomGeneratorPools()[
          scopedPoolKey(this.activePoolKey, this.activeArchetypeId)
        ] ?? []
      ).join("\n");
      return (
        text === original ||
        globalThis.confirm(
          game.i18n.localize("DG.Builder.PoolManager.DiscardChanges"),
        )
      );
    }

    async _prepareContext(options) {
      const base = await super._prepareContext(options);
      const customAll = getCustomGeneratorPools();
      const locOrFallback = (key, fb) =>
        game.i18n.localize(key) !== key ? game.i18n.localize(key) : fb;

      const profiles = getAllNpcArchetypeProfiles();
      if (
        this.activeArchetypeId &&
        !profiles.some((p) => p.id === this.activeArchetypeId)
      )
        this.activeArchetypeId = "";
      const activeProfile = profiles.find(
        (p) => p.id === this.activeArchetypeId,
      );
      const profileOptions = profiles.map((profile) => ({
        id: profile.id,
        label: profile.labelKey
          ? locOrFallback(profile.labelKey, profile.fallbackLabel)
          : profile.fallbackLabel,
        selected: profile.id === this.activeArchetypeId,
        isCustom: Boolean(profile.baseId),
        baseSelected:
          profile.id === (activeProfile?.baseId ?? this.activeArchetypeId),
      }));

      const groups = [
        {
          id: "dossier",
          label: locOrFallback(
            "DG.Builder.PoolGroup.dossier",
            "Досье и зацепки",
          ),
        },
        {
          id: "features",
          label: locOrFallback(
            "DG.Builder.PoolGroup.features",
            "Отличительные черты",
          ),
        },
        {
          id: "names",
          label: locOrFallback(
            "DG.Builder.PoolGroup.names",
            "Имена и позывные",
          ),
        },
        {
          id: "skills",
          label: locOrFallback("DG.Builder.PoolGroup.skills", "Специализации"),
        },
      ].map((g) => ({
        ...g,
        active: g.id === this.activeGroup,
      }));

      const filteredCats = CUSTOM_POOL_CATEGORIES.filter(
        (c) => c.group === this.activeGroup,
      );
      if (!filteredCats.some((c) => c.key === this.activePoolKey)) {
        this.activePoolKey = filteredCats[0]?.key ?? "dossier_hooks";
      }

      const categoryOptions = filteredCats.map((cat) => {
        const builtInLen = getBuiltInPoolForKey(
          cat.key,
          this.activeArchetypeId,
        ).length;
        const customLen = (
          customAll[scopedPoolKey(cat.key, this.activeArchetypeId)] ?? []
        ).length;
        const baseLabel = locOrFallback(cat.labelKey, cat.fallbackLabel);
        return {
          key: cat.key,
          label:
            customLen > 0
              ? `${baseLabel} (${builtInLen} + ${customLen})`
              : `${baseLabel} (${builtInLen})`,
          selected: cat.key === this.activePoolKey,
        };
      });

      const builtInEntries = getBuiltInPoolForKey(
        this.activePoolKey,
        this.activeArchetypeId,
      );
      const customEntries =
        customAll[scopedPoolKey(this.activePoolKey, this.activeArchetypeId)] ??
        [];

      return {
        ...base,
        groups,
        profileOptions,
        isGlobalScope: !this.activeArchetypeId,
        isCustomArchetype: Boolean(activeProfile?.baseId),
        selectedArchetypeName: activeProfile?.baseId
          ? activeProfile.fallbackLabel
          : "",
        categoryOptions,
        activePoolKey: this.activePoolKey,
        isTypedSkillsPool: this.activePoolKey === "typed_skills",
        builtInEntries,
        builtInCount: builtInEntries.length,
        customCount: customEntries.length,
        totalCount: builtInEntries.length + customEntries.length,
        totalCustomAllBuckets: countTotalCustomPoolEntries(),
        customLinesText: customEntries.join("\n"),
      };
    }

    static _onSelectPoolGroup(event, target) {
      event.preventDefault();
      if (!this._confirmDiscard()) return;
      const { group } = target.dataset;
      if (!group) return;
      this.activeGroup = group;
      const first = CUSTOM_POOL_CATEGORIES.find((c) => c.group === group);
      if (first) this.activePoolKey = first.key;
      this.render();
    }

    static async _onCreateArchetype(event) {
      event.preventDefault();
      if (!this._confirmDiscard()) return;
      const name = this.element.querySelector("[name='archetypeName']")?.value;
      const baseId = this.element.querySelector(
        "[name='archetypeBase']",
      )?.value;
      try {
        const entry = await createCustomNpcArchetype(name, baseId);
        this.activeArchetypeId = entry.id;
        onSaved?.();
        this.render();
      } catch (_error) {
        ui.notifications.warn(
          game.i18n.localize("DG.Builder.PoolManager.InvalidArchetype"),
        );
      }
    }

    static async _onRenameArchetype(event) {
      event.preventDefault();
      if (!this._confirmDiscard()) return;
      const name = this.element.querySelector("[name='archetypeName']")?.value;
      try {
        await renameCustomNpcArchetype(this.activeArchetypeId, name);
        onSaved?.();
        this.render();
      } catch (_error) {
        ui.notifications.warn(
          game.i18n.localize("DG.Builder.PoolManager.InvalidArchetype"),
        );
      }
    }

    static async _onDeleteArchetype(event) {
      event.preventDefault();
      if (
        !this._confirmDiscard() ||
        !globalThis.confirm(
          game.i18n.localize("DG.Builder.PoolManager.ConfirmDeleteArchetype"),
        )
      )
        return;
      await deleteCustomNpcArchetype(this.activeArchetypeId);
      this.activeArchetypeId = "";
      onSaved?.();
      this.render();
    }

    static async _onSavePoolBucket(event) {
      event.preventDefault();
      const textarea = this.element?.querySelector("[name='customLines']");
      const text = textarea ? textarea.value : "";
      await setCustomPoolBucketFromText(
        scopedPoolKey(this.activePoolKey, this.activeArchetypeId),
        text,
      );
      ui?.notifications?.info(
        game.i18n.localize("DG.Builder.PoolManager.SavedToast"),
      );
      onSaved?.();
      this.render();
    }

    static async _onClearPoolBucket(event) {
      event.preventDefault();
      await setCustomPoolBucketFromText(
        scopedPoolKey(this.activePoolKey, this.activeArchetypeId),
        "",
      );
      ui?.notifications?.info(
        game.i18n.localize("DG.Builder.PoolManager.ClearedToast"),
      );
      onSaved?.();
      this.render();
    }

    static async _onExportPoolsJson(event) {
      event.preventDefault();
      const jsonStr = exportCustomPoolsJson();
      if (foundry?.utils?.saveDataToFile) {
        foundry.utils.saveDataToFile(
          jsonStr,
          "application/json",
          "deltagreen-npc-custom-pools.json",
        );
      } else if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonStr);
        ui?.notifications?.info(
          game.i18n.localize("DG.Builder.PoolManager.CopiedToast"),
        );
      }
    }

    static async _onImportPoolsJson(event) {
      event.preventDefault();
      const content = `<div class="dg-pool-import-dialog">
        <p style="margin-top:0;">${game.i18n.localize(
          "DG.Builder.PoolManager.ImportPromptHint",
        )}</p>
        <textarea name="importJson" rows="9" style="width:100%;font-family:monospace;" placeholder='{"dossier_hooks": ["Моя зацепка..."]}'></textarea>
      </div>`;

      const jsonInput = await showDgDialog({
        title: game.i18n.localize("DG.Builder.PoolManager.ImportBtn"),
        content,
        buttons: [
          {
            action: "import",
            label: game.i18n.localize("DG.Builder.PoolManager.ImportBtn"),
            default: true,
            callback: (_ev, button) =>
              button.form.elements.importJson?.value ?? "",
          },
          {
            action: "cancel",
            label: game.i18n.localize("DG.Generic.Cancel"),
          },
        ],
      });

      if (!this._confirmDiscard()) return;
      if (!jsonInput || typeof jsonInput !== "string" || !jsonInput.trim()) {
        return;
      }

      try {
        await importCustomPoolsJson(jsonInput, { merge: true });
        ui?.notifications?.info(
          game.i18n.localize("DG.Builder.PoolManager.ImportedToast"),
        );
        onSaved?.();
        this.render();
      } catch (_err) {
        ui?.notifications?.error(
          game.i18n.localize("DG.Builder.PoolManager.ImportErrorToast"),
        );
      }
    }
  }

  const app = new DGNpcPoolManagerApp();
  app.render(true);
  return app;
}
