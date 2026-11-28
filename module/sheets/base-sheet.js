import DG, { BASE_TEMPLATE_PATH } from "../config/index.js";
import getRichTextFieldsForPart from "../config/rich-text-fields.js";
import { prepareRichTextContext } from "../utils/rich-text.js";

const HbsAppMixin = foundry.applications.api.HandlebarsApplicationMixin;

const DGSheetMixin = (Base) => {
  return class DGDocumentSheet extends HbsAppMixin(Base) {
    /** @inheritdoc */
    static DEFAULT_OPTIONS = /** @type {const} */ ({
      window: { resizable: true },
      classes: [DG.ID, "sheet"],
      form: { submitOnChange: true },
    });

    static TEMPLATE_PATH = BASE_TEMPLATE_PATH;

    static get THEME() {
      return game.settings.get(DG.ID, "characterSheetStyle");
    }

    get THEME() {
      return this.constructor.THEME;
    }

    /** @inheritdoc */
    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      const docName = this.document.documentName.toLowerCase();

      // Add the document to the context under a descriptive name (i.e. "actor", "item")
      context[docName] = this.document;

      context.richText = {};

      return context;
    }

    /** @inheritdoc */
    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);

      const { documentName } = this.document;
      const fieldSpecs = getRichTextFieldsForPart(documentName, partId, {
        actorType: this.document.type,
        itemType: this.document.type,
        showNotesInSkills: context.showNotesInSkills,
      });

      if (fieldSpecs.length) {
        Object.assign(
          context.richText,
          await prepareRichTextContext(this.document, fieldSpecs),
        );
      }

      return context;
    }

    /** @inheritdoc */

    async _onFirstRender(context, options) {
      await super._onFirstRender(context, options);

      const html = this.element;
      html
        .querySelector(".window-content")
        .classList.add(`${this.THEME}-style`);
    }

    /** @inheritdoc */
    async _onRender(context, options) {
      await super._onRender(context, options);

      const html = this.element;

      // Double-click resize handle to reset sheet to original size.
      html
        .querySelector(".window-resize-handle")
        ?.addEventListener("dblclick", () => {
          this.resetPosition();
        });

      // Bind Foundry HTMLSecret reveal/hide buttons for GM users (#470).
      const HTMLSecretClass = foundry.applications?.ux?.HTMLSecret;
      if (game.user?.isGM && HTMLSecretClass) {
        html
          .querySelectorAll("prose-mirror[name]")
          .forEach((editorHostElement) => {
            const fieldName = editorHostElement.getAttribute("name");
            if (!fieldName) return;
            const secret = new HTMLSecretClass({
              parentSelector: `prose-mirror[name="${CSS.escape(fieldName)}"]`,
              callbacks: {
                content: () =>
                  foundry.utils.getProperty(this.document, fieldName) ?? "",
                update: (_target, content) =>
                  this.document.update({ [fieldName]: content }),
              },
            });
            secret.bind(html);
          });
      }
    }

    /** @inheritdoc */
    async close(options = {}) {
      // Ensure unblurred inputs (e.g. customSkillTarget on weapon sheets, #475) persist when closing via window [X].
      if (this.isEditable && this.element?.tagName === "FORM") {
        try {
          await this.submit({ operation: { render: false } });
        } catch {
          // Ignore validation errors when closing
        }
      }
      return super.close(options);
    }

    /**
     * Resets the window's position to its default, as specified in the Sheet's options.
     * @returns {void}
     */
    resetPosition() {
      this.setPosition(this.options.position);
    }
  };
};

export default DGSheetMixin;
