import BaseActorData from "./base-actor.js";
import SheetSettingsActorData from "./sheet-settings.js";

const { SchemaField, NumberField } = foundry.data.fields;

export default class CharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...BaseActorData.defineSchema(),
      ...SheetSettingsActorData.defineSchema(),
      rollTarget: new SchemaField({
        allSkills: new NumberField({ initial: 0, integer: true }),
        sanity: new NumberField({ initial: 0, integer: true }),
        statistics: new NumberField({ initial: 0, integer: true }),
      }),
    };
  }

  /** @inheritdoc */
  prepareBaseData() {
    // rollTarget and protectionBonus are modified by add-type Active Effects each prepare cycle.
    this.rollTarget.allSkills = 0;
    this.rollTarget.sanity = 0;
    this.rollTarget.statistics = 0;
    if (this.health) {
      this.health.protectionBonus = 0;
    }
  }
}
