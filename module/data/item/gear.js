import defineBaseItemSystemFields from "./base-fields.js";

const { SchemaField, NumberField, StringField, BooleanField } =
  foundry.data.fields;

export default class GearItemData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...defineBaseItemSystemFields(),
      equipped: new BooleanField({ initial: true }),
      expense: new StringField({ initial: "Standard" }),
      uses: new SchemaField({
        value: new NumberField({ initial: 0, min: 0, integer: true }),
        max: new NumberField({ initial: 0, min: 0, integer: true }),
      }),
      skillBonus: new SchemaField({
        skill: new StringField({ initial: "" }),
        bonus: new NumberField({ initial: 0, integer: true }),
        consumeUse: new BooleanField({ initial: false }),
      }),
      respiratoryProtection: new BooleanField({ initial: false }),
    };
  }
}
