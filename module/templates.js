/**
 * Define a set of template paths to pre-load
 * Pre-loaded templates are compiled and cached for fast access when rendering
 * @return {Promise}
 */
export default async function preloadHandlebarsTemplates() {
  return foundry.applications.handlebars.loadTemplates([
    "systems/deltagreen/templates/dialog/modify-percentile-roll.html",
    "systems/deltagreen/templates/partials/prose-mirror-host.html",
    "systems/deltagreen/templates/actor/parts/effects-tab.html",
    "systems/deltagreen/templates/actor/parts/vehicle-crew-tab.html",
    "systems/deltagreen/templates/item/parts/effects-tab.html",
    "systems/deltagreen/templates/active-effect/change-row.html",
    "systems/deltagreen/templates/actor/partials/ae-backed-input.html",
    "systems/deltagreen/templates/sidebar/settings-about.html",
    "systems/deltagreen/templates/dialog/apply-sanity-loss.hbs",
    "systems/deltagreen/templates/dialog/repress-insanity.hbs",
    "systems/deltagreen/templates/dialog/home-pursuit.hbs",
    "systems/deltagreen/templates/dialog/requisition-gear.hbs",
    "systems/deltagreen/templates/dialog/standard-loadout.hbs",
    "systems/deltagreen/templates/dialog/medical-care.hbs",
    "systems/deltagreen/templates/dialog/hazard-region-builder.hbs",
    "systems/deltagreen/templates/dialog/sanity-check-prompt.hbs",
    "systems/deltagreen/templates/dialog/entity-builder.hbs",
    "systems/deltagreen/templates/dialog/npc-pool-manager.hbs",
    "systems/deltagreen/templates/dialog/chase-tracker.hbs",
    "systems/deltagreen/templates/chat/hazard-prompt-card.hbs",
    "systems/deltagreen/templates/chat/sanity-prompt-card.hbs",
    "systems/deltagreen/templates/chat/disorder-trigger-card.hbs",
    "systems/deltagreen/templates/hud/combat-mini-hud.hbs",
  ]);
}
