import { describe, test, expect, jest } from "@jest/globals";
import {
  openEntityBuilder,
  createEntitiesFromWizardState,
  buildEntityPayloadFromWizardState,
} from "../../module/applications/entity-builder.js";

class FakeApplication {
  render() {
    return this;
  }

  async close() {
    return undefined;
  }
}

describe("NPC builder specialization workflow", () => {
  test("adds multiple groups, validates input, survives navigation, and creates a rollable NPC skill", async () => {
    const previous = {
      game: global.game,
      foundry: global.foundry,
      ui: global.ui,
      Actor: global.Actor,
    };
    const warnings = [];
    global.game = {
      user: { isGM: true },
      i18n: { localize: (key) => key, format: (key) => key },
    };
    global.ui = {
      notifications: {
        warn: (message) => warnings.push(message),
        info: () => {},
      },
    };
    global.foundry = {
      applications: {
        api: {
          ApplicationV2: FakeApplication,
          HandlebarsApplicationMixin: (base) => base,
          DialogV2: function DialogV2() {},
        },
      },
    };
    const create = jest.fn(async (data) => ({
      ...data,
      sheet: { render() {} },
    }));
    global.Actor = { create };
    try {
      const app = await openEntityBuilder("npc");
      app.wizardState.npcTypedSkills = [];
      app.wizardState.step = 3;
      const nodes = {
        newNpcTypedGroup: { value: "Science" },
        newNpcTypedLabel: { value: " Вирусология " },
        newNpcTypedProficiency: { value: "55" },
      };
      app.element = {
        querySelector: (query) => {
          const match = /^\[name='([^']+)'\]$/.exec(query);
          return match ? nodes[match[1]] ?? null : null;
        },
      };
      const { actions } = app.constructor.DEFAULT_OPTIONS;
      const event = { preventDefault() {} };
      actions.addNpcTypedSkill.call(app, event);
      expect(app.wizardState.npcTypedSkills).toEqual([
        {
          group: "Science",
          label: "Вирусология",
          proficiency: 55,
          locked: false,
        },
      ]);
      actions.addNpcTypedSkill.call(app, event);
      expect(warnings).toContain("DG.Builder.TypedSkillDuplicate");
      nodes.newNpcTypedGroup.value = "ForeignLanguage";
      nodes.newNpcTypedLabel.value = "Фарси";
      nodes.newNpcTypedProficiency.value = "0";
      actions.addNpcTypedSkill.call(app, event);
      expect(app.wizardState.npcTypedSkills).toHaveLength(2);
      nodes.newNpcTypedLabel.value = " ";
      actions.addNpcTypedSkill.call(app, event);
      expect(warnings).toContain("DG.Builder.TypedSkillNameRequired");
      nodes.ntskill_group_0 = { value: "Science" };
      nodes.ntskill_label_0 = { value: "Эпидемиология" };
      nodes.ntskill_prof_0 = { value: "65" };
      actions.nextStep.call(app, event);
      expect(app.wizardState.step).toBe(4);
      const payload = buildEntityPayloadFromWizardState(app.wizardState);
      expect(payload.data.system.typedSkills).toEqual({
        tskill_1: {
          group: "Science",
          label: "Эпидемиология",
          proficiency: 65,
          failure: false,
        },
        tskill_2: {
          group: "ForeignLanguage",
          label: "Фарси",
          proficiency: 0,
          failure: false,
        },
      });
      const created = await createEntitiesFromWizardState(app.wizardState);
      expect(created[0].system.typedSkills).toEqual(
        payload.data.system.typedSkills,
      );
      expect(create).toHaveBeenCalledTimes(1);
      app.wizardState.locks.skills = true;
      nodes.newNpcTypedLabel.value = "Новая";
      actions.addNpcTypedSkill.call(app, event);
      expect(app.wizardState.npcTypedSkills).toHaveLength(2);
    } finally {
      Object.assign(global, previous);
    }
  });
});
