# Release/Patch Notes

## Version 2.1.0-ru.17 - 2026-11-28

- Fixed NPC constructor button sizing, overflowing text, and responsive layouts.
- Added an explicit specialized skill picker with validation and preserved zero-percent specializations in created NPCs.

## Version 2.1.0-ru.16 - 2026-11-28

- Added global and per-archetype NPC generator pools, including scoped quick saves and legacy pool compatibility.
- Added custom NPC archetypes based on existing roles, with create, rename, delete, and JSON import/export.

## Version 2.1.0-ru.15 - 2026-11-28

### **NPC Constructor Follow-Up — Granular Individual Locks & Rerolls, Massively Expanded Built-In Pools & Self-Service Custom Pool Manager:**

- **Granular Individual Locks (`🔒`), Individual Rerolls (`🎲`) & Strict Section Lock Enforcement (`module/applications/{entity-builder.js,npc-generator-tables.js,builder-item-catalog.js}`, `templates/dialog/entity-builder.hbs`):**
  - Added individual `🔒` lock toggles and `🎲` single-item rerolls on every Dossier field (`name`, `profession`, `shortDescription`, `npcHook`), every Attribute (`str..cha`), every Distinguishing Feature (`str..cha`), every Standard Skill & Specialization row, and every Inventory Cart item (`row.locked`).
  - Fixed section-level locks (`dossier`, `stats`, `skills`, `loadout`) and wired both section and individual locks across **every** generator/allocator action: `rollFullRandomNpc` (archetype & chaos), `rollRandomDossier`, `rollStatsSmart4d6`, `rollStatsStrict4d6`, `applyStandardStatArray`, `shuffleNpcStats`, `rollStatFeatures`, `rollArchetypeSkills`, `rollRandomNpcLoadout`, `clearNpcInventory`, Step 1 `selectPreset`, and Step 4 squad variation (`createVariedSquadMemberState`).
- **Massively Expanded Built-In Random Pools (`module/applications/npc-generator-tables.js`):**
  - Expanded Dossier & Feature tables across the board: **60** Handler secret hooks, **40** physical/behavioral appearance details, **228** Distinguishing Features (`16` high, `16` low, and `6` neutral traits per attribute across `STR–CHA`), **10–14** cover occupations and **8** role concepts per archetype (`12` archetypes), and **50–65** names/surnames/callsigns per bucket across `"ru"` (default), `"en"`, and `"intl"` pools.
- **Self-Service Custom Pool Manager & 1-Click Quick Add (`module/applications/npc-pool-manager.js`, `templates/dialog/npc-pool-manager.hbs`, `module/settings.js`, `module/deltagreen.js`):**
  - Added world setting `deltagreen.npcCustomGeneratorPools` and interactive `openNpcPoolManager()` (`📚 Свои пулы` in the NPC Constructor toolbar + `game.deltagreen.openNpcPoolManager()`) allowing GMs to browse all **34** pool categories, inspect built-in entries, add/edit multi-line custom entries, and import/export JSON pool packs.
  - Added 1-click `+` quick-save buttons directly on Occupation, Concept/Appearance, Handler Hook, Distinguishing Feature, and Specialization inputs inside the NPC Constructor.

## Version 2.1.0-ru.14 - 2026-11-28

### **Upgraded NPC Constructor — Random Tables, Smart Stat/Skill Allocators, Full Item Catalog & Batch Squad Spawning:**

- **12 Archetypes, 4 Threat Tiers & Random Dossier Generator (`module/applications/{npc-generator-tables.js,entity-builder.js}`, `templates/dialog/entity-builder.hbs`):**
  - Expanded NPC archetypes in `openEntityBuilder("npc")` from 5 to **12 roles** (`specops`, `patrol_guard`, `criminal`, `investigator`, `scientist`, `analyst_hacker`, `bureaucrat_diplomat`, `driver_pilot`, `journalist_informant`, `cultist`, `cult_priest`, `civilian`) across **4 threat tiers** (`civilian`, `regular`, `veteran`, `elite`).
  - Added 1-click **Random by Role** and **Full Chaos** generators with per-section lock toggles (`🔒` on Dossier, Stats, Skills, and Loadout), gender-consistent cultural name pools (**Russian/CIS `"ru"` by default**, plus `"en"` and `"intl"`), optional tactical callsigns, cover occupations, and Handler secret/hook notes written directly to `system.notes`.
- **Rapid Attribute Allocators, Distinguishing Features & Full 37-Skill + Specialization Support (`module/applications/{npc-generator-tables.js,entity-builder.js}`):**
  - Added role-weighted **Smart `4D6kh3`**, sequential **Strict `4D6kh3`**, 72-point standard arrays (`13/13/12/12/11/11`, `15/14/13/12/10/8`, `17/15/12/10/10/8`), `⇄` stat shuffle, auto-generated **Distinguishing Features** (`≤ 8` / `≥ 13` written to `system.statistics.<stat>.distinguishing_feature`), and live `HP / WP / SAN / BP / Total` preview.
  - Enabled adding/removing any of the **37 canonical Delta Green skills** plus typed specializations (`ForeignLanguage`, `Science`, `Pilot`, `MilitaryScience`, `Craft`, `Art`, `Other`).
- **Unified Compendium + World Item Browser, Disorders, Hypergeometry & Batch Squad Spawning (`module/applications/builder-item-catalog.js`, `scss/deltagreen/_entity-builder.scss`):**
  - Replaced hardcoded loadout checkboxes with a searchable, filterable two-column Item Catalog indexing all **6 system compendiums** (`firearms`, `hand-to-hand-weapons`, `heavy-weapons`, `armor`, `equipment`, `disorders`), built-in **Hypergeometry** (`tome` & `ritual`), and all **World Items** (`game.items`), complete with Foundry `Item` drag-and-drop, equipped toggles, stacked quantities (`×1..20`), and quick custom pocket clues/gear.
  - Added Step 4 **Batch Squad Spawning (`1–5` NPCs)** (`createEntitiesFromWizardState`) with optional individual member variation (unique names, `±1..2` stats, `±5%` skills).

## Version 2.1.0-ru.13 - 2026-11-28

### **Compendium Preset Immunities, Suppressive Fire, Hypergeometry Automation, Vehicle Crew & Ramming Overhaul, Tactical Combat Maneuvers, Interactive Chase Tracker & Upgraded Stat Block Parser:**

- **Preset Mechanical Immunities & Huge Target Rule Across Compendiums (`module/combat/{actor-traits.js,targeting.js}`, `packs/source/{equipment,armor,vehicles}/*.json`):**
  - Added the `hugeTarget` capability (_Agent's Handbook_ pp. 60/95 — successful Lethality rolls deal doubled `2×2D10` fixed HP damage minus Armor rather than instant destruction) and defaulted `vehicle` Actors to `hugeTarget: true`.
  - Pre-configured `flags.deltagreen.grantedTraits` across protective compendium gear & armor (`gas_mask_cbrn`, `hazmat_suit_level_a`, `scuba_rebreather`, `kit_epidemiologist_cdc`, `eod_bomb_suit`, `Bomb_Suit`, `nvg_goggles_pvs14`, `thermal_imager_flir`) and `flags.deltagreen.traits` + mounted machine-gun `fireModes` across all **15** compendium vehicles.
- **Suppressive Fire & Burst Template Zone Actions (`module/combat/tactical-actions.js`, `module/roll/classes/dg-percentile-roll.js`, `templates/roll/percentile-roll.hbs`, `module/chat/inline.js`):**
  - Burst (`burst3`/`burst5`/`burst10`), full-auto (`auto20`/`auto30`), and explosive attacks now expose **Place Blast Zone** and 1-click **Suppressive Pin (`−20%`, `dg-pinned`)** buttons on both hit and missed non-fumbled attack cards, automatically pinning unprotected tokens inside the Scene Region while respecting `stunFearImmunity`.
- **Hypergeometry Automation (`tome` & `ritual`) & Constructor Expansion (`module/sanity/hypergeometry.js`, `module/applications/entity-builder.js`, `templates/dialog/entity-builder.hbs`, `module/sheets/{base-actor-sheet.js,base-item-sheet.js}`):**
  - Added **Tome** (`occult_tome`) and **Ritual** (`hyper_ritual`) item archetypes to the 4-step Constructor Wizard (`openEntityBuilder`).
  - Added 1-click **Study Tome** (`studyTome`: `1D100` Unnatural SAN check & loss, `+Unnatural%`, `+Occult%`, `99 − Unnatural` SAN cap, `revealed: true`) and **Perform Ritual** (`castRitual`: `99 − SAN` target modified by complexity & extra WP sacrifice, Forced Connection `−1 POW` option, WP/HP/SAN deduction, and rejection backlash) actions on Actor and Item sheets.
- **Vehicle Sheet Overhaul — Crew, Effects, Maneuver, Ramming Lethality & Crash Trauma (`module/combat/vehicle-mechanics.js`, `module/sheets/vehicle-sheet.js`, `templates/actor/parts/vehicle-crew-tab.html`, `module/data/actor/vehicle.js`, `module/active-effect/effect-fields.js`):**
  - Upgraded `DGVehicleSheet` with **Crew** (`driver` / `gunner` / `passenger` drag-and-drop & 1-click boarding synced with `flags.deltagreen.crew` and `system.passengers`) and **Effects** (`ActiveEffect`s, quick conditions, and mechanical traits) tabs, plus 1-click **Driver Maneuver**, auto-calculated **Ram (`Max HP + Armor %` Lethality)**, and **Crew Crash (`1D6` / `2D6` / `2D10`)** actions.
- **Tactical Combat Maneuvers — Mini-HUD Called Shot & Opposed Melee Reactions (`module/applications/combat-mini-hud.js`, `templates/hud/combat-mini-hud.hbs`, `module/combat/tactical-actions.js`):**
  - Added a 1-click cycling **Called Shot** toggle (`none` → `−20%` → `−40%`, `ignoreArmor: true`, auto-reset after firing) directly on weapon cards in the Combat Mini-HUD.
  - Added 1-click **Dodge** (`melee-react-dodge`, tie-to-defender per _Agent's Handbook_ p. 53) and **Fight Back** (`melee-react-fight-back` + 1-click counter-damage roll) opposed `1D100` reaction buttons on melee attack chat cards.
- **Interactive Chase Tracker (`module/applications/chase-tracker.js`, `templates/dialog/chase-tracker.hbs`, `module/deltagreen.js`, `module/macros/handler-tools.js`):**
  - Built an interactive `ApplicationV2` Chase Tracker (`game.deltagreen.openChaseTracker()`) supporting Foot, Vehicle, Aerial/Watercraft, and Evade/Shadow modes, Actor auto-skill resolution, bidirectional progress bar (`±3 / ±5 / ±10` with `+1` normal and `+2` critical shifts), random pursuit complications, and Chat round logs.
- **Upgraded Stat Block Parser (`module/macros/stat-parser-macro.js`):**
  - Extended `buildActorDataFromStatBlock` and `RegexParseNpcStatBlock` to recognize EN/RU SAN Loss (`SAN LOSS: 1/1D8`, `ПОТЕРЯ РАССУДКА: 1/1к8`), infer weapon selective-fire profiles (`auto` / `heavy_auto` / `burst` + `killRadius` & `ammo`), and extract mechanical immunities, `hugeTarget`, and `regeneration` into `flags.deltagreen.traits`.

## Version 2.1.0-ru.12 - 2026-11-28

### **Live-Playtest Bugfixes & Tactical Enhancements (HUD Right-Click, Sleep Disorder, PPE Hazard Sync, Hotbar Skills, Selective Fire & Step-by-Step Constructors):**

- **Fixed Combat Mini-HUD Right-Click Duplicate Dialogs (`module/applications/combat-mini-hud.js`, `module/sheets/mixins/roll-sheet-mixin.js`):**
  - Bound delegated `click` (capture) and `contextmenu` roll listeners strictly once per persistent `ApplicationV2` element (`_onFirstRender` + `dgHudEventsBound` guard), eliminating stacked modifier dialogs when right-clicking weapons after multiple HUD re-renders.
- **Fixed Sleep Disorder (`Расстройство сна`) Mechanics & Rest SAN Check (`module/sanity/{disorder-mechanics.js,disorder-automation.js}`, `packs/source/disorders/*`, `module/sheets/agent-sheet.js`):**
  - Removed erroneous `-20%` roll penalties and `dg-acute-episode` status from `sleepDisorder` (and updated all 19 disorder compendium items to Foundry v14 `{ key, type: "add", value, phase: "final" }` schema with self-healing migration `sanitizeSleepDisorderEffectsOnActor` for existing worlds).
  - Updated `_restAgent` (`evaluateSleepDisorderBeforeRest`) so Agents with an uncured Sleep Disorder automatically roll a `1D100` Sanity check before resting — blocking WP recovery and Exhaustion clearing on failure.
- **Fixed Environmental Hazard Scene Regions & Dynamic PPE (`СИЗ`) Synchronization (`module/combat/hazard-regions.js`, `module/deltagreen.js`):**
  - Added `syncActorRespiratoryHazardEffects` hooked into `updateItem` / `createItem` / `deleteItem` so unequipping or removing PPE while inside a respiratory hazard zone (`smoke` / `chemical`) immediately applies the zone's penalty, and equipping PPE (or `gasImmunity` gear) automatically clears active respiratory hazard penalties.
- **Hotbar Skill Macros & Quick Skills Drawer in Combat Mini-HUD (`module/macros/macro-functions.js`, `module/sheets/mixins/item-list-mixin.js`, `module/applications/combat-mini-hud.js`, `templates/hud/combat-mini-hud.hbs`):**
  - Enabled dragging any Skill, Typed Skill, Special Training, Statistic (`STR`–`CHA`), or `SAN` check from Actor sheets or the Mini-HUD onto the Foundry Macro Hotbar (`rollActorCheckMacro`).
  - Added an expandable **Quick Skills & Stats Drawer** (`toggleSkillsDrawer`) with live search inside the Combat Mini-HUD for rolling any skill or stat without opening the character sheet.
- **Weapon Selective Fire — Burst & Full-Auto Modes with Exact Ammo Deduction (`module/combat/selective-fire.js`, `module/data/item/weapon.js`, `templates/item/parts/weapon-header.html`, `templates/actor/partials/weapons-section-partial.html`, `packs/source/{firearms,heavy-weapons}/*`):**
  - Added selective-fire profiles (`single`, `burst`, `auto`, `heavy_auto`, `full_spectrum`) and 1-click mode cycling (`single` `1×`, `burst3` `3× / 10% / 1 м`, `burst5` `5× / 10% / 1 м`, `burst10` `10× / 10% / 2 м`, `auto20` `20× / 15% / 3 м`, `auto30` `30× / 20% / 4 м`) across Weapon sheets, Actor sheets, Combat Mini-HUD, and Weapon Macros with exact magazine round checks and `-ammoCost` deduction.
- **Built-In Step-by-Step Constructors & Mechanical Capabilities/Immunities (`module/applications/entity-builder.js`, `module/combat/actor-traits.js`, `templates/dialog/entity-builder.hbs`, `templates/actor/parts/effects-tab.html`):**
  - Added a 4-step Constructor Wizard (`openEntityBuilder`) accessible from the Actors Directory, Items Directory, and Handler Macros for building **Unnatural Entities**, **NPCs**, **Vehicles**, and **Items** (`weapon`, `armor`, `gear`) from customizable archetypes.
  - Added real mechanical capabilities & immunities (`gasImmunity`, `poisonImmunity`, `fireImmunity`, `bulletImmunity`, `bulletResistanceMin1`, `mundaneHalfDamage`, `lethalityImmunity`, `stunFearImmunity`, `blindImmunity`, and per-turn `regeneration`) enforced automatically across combat damage/Lethality (`targeting.js`), weapon effects (`weapon-effects.js`), conditions (`conditions.js`), hazard zones (`hazard-regions.js`), and equipped protective gear/armor.

## Version 2.1.0-ru.11 - 2026-11-28

### **Section 6 — Streamlined Handler → Player Sanity Check Flow & Mental Disorder Compendium Active Effects:**

- **1-Click Handler → Player Sanity Check Prompt (`module/sanity/sanity-automation.js`, `module/chat/inline.js`, `templates/dialog/sanity-check-prompt.hbs`, `templates/chat/sanity-prompt-card.hbs`):**
  - Added `openHandlerSanityPromptDialog()` and `postHandlerSanityPrompt()` accessible from the Token Scene Controls (`fa-brain`), Unnatural entity sheet SAN header (`promptSanityCheck`), `game.deltagreen.openHandlerSanityPromptDialog()`, and the Handler Macros compendium (`deltagreen.operation-code-name-generator-macro`).
  - Includes 9 _Agent's Handbook_ threat presets (`0 / 1D4` Corpse, `0 / 1D6` Firefight, `1 / 1D8` Atrocity, `1 / 1D6` Ally Down, `1 / 1D8` Catastrophe, `0 / 1D6` Minor Unnatural, `1 / 1D8` Manifestation, `1D4 / 1D20` Cosmic Horror, and `0 / 0` Disorder Trigger), threat source (`violence` / `helplessness` / `unnatural` / `general`), situational disorder trigger tags, target Agent selection, and optional whisper delivery.
  - Clicking **Roll SAN** (`sanity-prompt-roll`) automatically honors Violence/Helplessness Adaptation (auto-success per _Agent's Handbook_ p. 73), evaluates the `1D100` Sanity check when unadapted, immediately rolls the matching `onSuccess` or `onFailure` SAN loss formula, and posts 1-click **Apply −X SAN** (`apply-san-loss-direct`) and **Project onto Bond…** (`apply-san-loss`) buttons pre-wired with the threat source and trigger tag.
  - Enhanced `DGSanityDamageRoll` (`templates/roll/sanity-damage-roll.hbs`) to pass `data-san-source="unnatural"` automatically for Unnatural entities, and enriched `applySanityLossToAgent()` with 1-click Temporary Insanity reaction buttons (`Flee`, `Struggle`, `Submit`, `Repress Insanity`) and a 1-click **Open Disorders Compendium** button on Breaking Point.
- **Ready-to-Use Mental Disorder Active Effects & Automatic Acute Episode Triggers (`module/sanity/disorder-automation.js`, `packs/source/disorders/*`, `module/active-effect/documents/dg-active-effect.js`, `module/sheets/agent-sheet.js`, `templates/actor/parts/motivations-tab-agent.html`, `templates/chat/disorder-trigger-card.hbs`):**
  - Enriched all **19 Mental Disorder items** in `deltagreen.disorders` (plus Damaged Veteran `thingsMan` disorders and manually configured sheet disorders) with canonical `transfer: true` `ActiveEffect`s (`statuses: ["dg-acute-episode"]`, tailored skill/stat penalties per _Agent's Handbook_ pp. 71–73) and `disorderMeta` trigger definitions.
  - Updated `DGActiveEffect.getTransferSuppressionState` so `motivation` transfer effects activate exclusively when `crossedOut && !disorderCured && acuteEpisode === true` (and automatically suppress when cured or dormant).
  - Added automatic dormant-disorder trigger detection (`postDisorderTriggerPrompt`) after SAN loss, situational Handler prompts, and Agent rest (`sleepDisorder`), posting 1-click **Roll SAN Trigger Check** (`disorder-trigger-roll`) and **Trigger Episode Now** (`disorder-activate-episode`) chat actions alongside a 1-click trigger check button and penalty badge on the Agent Psychological tab.

## Version 2.1.0-ru.10 - 2026-11-28

### **Section 5 — Compendium `deltagreen.conditions` & 1-Click Condition Toggles on Actor Effects Tab:**

- **Expanded Delta Green Condition Catalog & Smart Status Synchronization (`module/combat/conditions.js`):**
  - Expanded the canonical status & condition catalog to **18 tactical, physical, hazard, and psychological conditions** across 3 groups:
    - _Combat & Tactical:_ Aiming (`+20%`), Pinned (`−20%`), Prone, Grappled (`−20%`), Stunned, Blinded / Darkness (`−40%`).
    - _Wounds, Exhaustion & Hazards:_ Severe Injury / Bleeding (`−20%`), Exhausted (`−20%`), Stimulants (suppress exhaustion), Burning (`−20%`), Poisoned / Diseased / Irradiated (`−20%`), Suffocating / Drowning (`−20%`), Unconscious.
    - _Sanity & Pharmaceuticals:_ Acute Disorder Episode (`−20%`), Sedatives (`+20%` SAN / `−20%` skills & stats), and mutually exclusive Temporary Insanity reactions (`Flee`, `Struggle`, `Submit`).
  - Synchronized `dg-exhausted` and `dg-stimulants` bi-directionally with Agent physiology (`system.physical.exhausted` & `applyStimulantEffect` / `clearStimulantEffects`) so Agent sheets never double-apply penalties, while applying status effects directly on `npc` and `unnatural` actors.
- **1-Click Quick Condition Toggles & Effects Tab on Agent, NPC & Unnatural Sheets (`module/sheets/mixins/effects-tab-mixin.js`, `module/sheets/{base-actor-sheet.js,npc-sheet.js,agent-sheet.js}`, `templates/actor/parts/effects-tab.html`, `scss/deltagreen/_effects-tab.scss`):**
  - Promoted `EffectsTabMixin` to `DGActorSheet` and added the **Effects** tab to `DGNPCSheet` and `DGUnnaturalSheet` so Handlers can manage Active Effects and toggle conditions in 1 click across Agents, NPCs, and Unnatural entities alike.
  - Added the grouped **Quick Condition Toggles** chip grid (`toggleQuickCondition`) with active olive-green indicators, modifier badges, rules tooltips, and a 1-click **Conditions Library** (`deltagreen.conditions`) button.
- **New Compendium `deltagreen.conditions` & Drag-and-Drop onto Sheets/Tokens (`packs/source/conditions/*`, `system.json`, `release/system.json`, `module/deltagreen.js`):**
  - Added the `deltagreen.conditions` ("Состояния и тактические эффекты") compendium with 3 folders and 18 condition presets containing _Agent's Handbook_ rule references and embedded `ActiveEffect` definitions.
  - Dragging any condition preset from `deltagreen.conditions` onto an Actor sheet (`_onDropItem`) or directly onto a Canvas Token (`dropCanvasData`) applies the condition immediately as an active status effect without cluttering gear inventory.

## Version 2.1.0-ru.9 - 2026-11-28

### **Section 4 — Medical Kits & Gear Charges (`uses`), Automatic `+20%` Equipment Bonuses, Respiratory PPE & Compendium Gear Active Effects:**

- **Gear Charges (`uses`), Skill Bonuses (`skillBonus`) & Sheet Controls (`module/data/item/gear.js`, `module/gear/gear-automation.js`, `templates/item/parts/gear-header.html`, `templates/actor/partials/other-gear-section-partial.html`):**
  - Extended `GearItemData` with `uses: { value, max }`, `skillBonus: { skill, bonus, consumeUse }`, and `respiratoryProtection`, editable directly on the Gear item sheet.
  - Added live `−` / `+` / `↻` charge controls and `+20%` skill-bonus badges on the Actor sheet's Other Gear list.
- **Automatic `+20%` Equipment Bonus & Charge Consumption in Rolls & Medical Care (`module/roll/*`, `module/medical/medical-automation.js`, `templates/dialog/medical-care.hbs`):**
  - Equipped gear items (such as the **Tactical First Aid Kit IFAK** `4/4`, **Field Surgical Kit** `6/6`, **CSI Forensic Kit** `10/10`, **Halligan Breaching Kit**, **Military GPS**, **FLIR Thermal Imager**, **Lockpicks**, **EOD Kit**, **Encrypted Laptop**, etc.) automatically apply their `+20%` bonus to matching skill, typed-skill, and statistic rolls, pre-populate a toggleable equipment chip in the Tactical Roll Calculator, and spend `1` charge only when the roll is executed.
  - Integrated equipped medical kits directly into `showMedicalCareDialog` and `executeMedicalProcedure` (with automatic health-status synchronization after healing/resuscitation).
- **Compendium Wearable Active Effects, `protectionBonus` & Respiratory PPE (`packs/source/{equipment,armor,heavy-weapons}`, `module/active-effect/*`, `module/combat/*`):**
  - Added `system.health.protectionBonus` Active Effect support and equipped `transfer: true` Active Effects on **CBRN Gas Mask M50** (`−10%`), **Level A BSL-4 Hazmat Suit** (`−20%`), **EOD-9 Bomb Suit** (`+6` Armor, `−20%`), and **EOD Armor Suit** (`−20%`).
  - Equipped respiratory PPE (`respiratoryProtection: true` — Gas Mask, Rebreather, BSL-4 Suit, CDC Epi Kit) automatically blocks respiratory penalties from **CS Tear Gas**, **OC Pepper Spray**, and **Smoke / Chemical Hazard Scene Regions**.

## Version 2.1.0-ru.8 - 2026-11-28

### **Section 3 — Compact Combat Mini-HUD, Blast Region Deduplication, Weapon On-Hit/AoE Effects & Hazard Scene Regions:**

- **Compact Tactical Combat Mini-HUD (`module/applications/combat-mini-hud.js`, `templates/hud/combat-mini-hud.hbs`, `scss/deltagreen/_combat-mini-hud.scss`, `module/settings.js`):**
  - Added a draggable, collapsible Foundry v14 `ApplicationV2` Combat Mini-HUD (`enableCombatMiniHud` client setting + Scene Control toggle) bound to the controlled character token or assigned character.
  - Displays live HP / WP / SAN / Armor badges, 1-click Aiming (`+20%`) and Pinned (`−20%`) toggles, Dodge, Unarmed, SAN, and Luck checks, plus an equipped weapons strip with instant attacks, Tactical Calculator (`fa-sliders`), Damage/Lethality rolls, live ammo + 1-click reload, jam clearing, blast template placement, and 1-click weapon effect application.
- **Blast Region Deduplication & AoE Token Auto-Targeting (`module/combat/blast-template.js`, `templates/roll/*.hbs`, `module/chat/inline.js`, `module/sheets/mixins/item-list-mixin.js`):**
  - Placing a circular blast `Region` now removes any previously placed blast `Region` from the same weapon (`sourceItemUuid` / `weaponName`), ensuring at most 1 active blast template per weapon on the scene without deleting templates if placement is canceled.
  - Automatically detects and targets tokens inside the blast radius (`getTokensInBlastRegion`) and reports the number of caught targets.
- **Weapon On-Hit / AoE Non-Transfer Active Effects & NPC/Unnatural `rollTarget` Support (`module/combat/weapon-effects.js`, `module/data/actor/base/character.js`, `module/active-effect/*`, `packs/source/{firearms,heavy-weapons}`):**
  - Promoted `rollTarget` (`allSkills`, `sanity`, `statistics`) to `CharacterData` so Active Effect roll modifiers apply across `agent`, `npc`, and `unnatural` actors.
  - Added non-transfer (`transfer: false`) Active Effects to compendium special/less-lethal weapons (Nonlethal Shotgun, CED Taser, OC Pepper Spray, M84 Flashbang, CS Tear Gas Grenade, M18 Smoke Grenade) and wired 1-click `apply-weapon-effects` buttons on weapon rows, Mini-HUD, and attack chat cards (resolving targeted tokens or blast-caught tokens and refreshing existing effects without duplicate stacking).
- **Environmental Hazard Scene Region Builder (`module/combat/hazard-regions.js`, `templates/dialog/hazard-region-builder.hbs`, `templates/chat/hazard-prompt-card.hbs`, `module/chat/inline.js`):**
  - Added an interactive Handler builder (via Scene Controls and Mini-HUD) for Foundry v14 `Scene Region` environmental hazards (Fire, Thick Smoke, CS Chemical Cloud, Ionizing Radiation, Corrosive Acid, and Unnatural Terror SAN Zones) with `executeScript` behaviors on `tokenEnter` and `tokenTurnStart` that post 1-click resistance, damage/lethality, zone-penalty, and Sanity check cards to chat.

## Version 2.1.0-ru.7 - 2026-11-28

### **Release Packaging Fix & Playtest Hotfixes (Sections 1, 2 & 7):**

- **Synchronized Release Manifest, Compiled CSS & `release/deltagreen.zip` (`release/system.json`, `release/deltagreen.zip`, `build/build-release.sh`, `.gitignore`):**
  - Tracked compiled `css/*.css` in Git and added `npm run build:release` (`build/build-release.sh`) so `release/deltagreen.zip` is always rebuilt with compiled CSS, LevelDB compendium `packs/`, and `release/system.json` copied to root `system.json` inside the archive.
  - Added automated release parity verification in Jest so `release/system.json` and `release/deltagreen.zip` can never drift out of sync when installing via the GitHub raw manifest URL.
- **Section 1 — UI, Weapon Row Controls, Hotbar Ammo & Fast-Roll Fixes (`templates/actor/partials/*`, `module/sheets/mixins/*`, `module/macros/macro-functions.js`, `module/settings.js`, `scss/deltagreen/_agent-sheet.scss`):**
  - Scoped `.weapons-items-list` to a dedicated 6-column CSS grid (preserving Armor's 5-column grid), fixed Handlebars `data-item-id` resolution and `||` fallback in `item-list-mixin.js`, updated item sheet opening to Foundry v14 `render({ force: true })`, and made weapon icons clickable to edit alongside the `✏` control.
  - Routed Hotbar weapon macros (`rollSkillTestAndDamageForOwnedItem`, `rollItemSkillCheckMacro`) through `processDGRoll`, jam/empty-ammo checks, `-1` ammo deduction (`adjustWeaponAmmo`), and `{ critical, ignoreArmor, targets }` forwarding.
  - Bound modifier-click (`Ctrl/Cmd+Click`, `Alt+Click`, `Shift+Click`) listeners in capture phase so Foundry v14 `ApplicationV2` / canvas `Alt` highlight never swallows fast roll hotkeys, added visible 1-click `fa-sliders` Tactical Calculator triggers on weapon and skill rows, and added client setting `alwaysShowRollDialog`.
  - Enabled `skillFailure` automatic skill-failure checkmark by default (`default: true`, _Agent's Handbook_ p. 29) while preventing untrained `0%` skills from earning experience checkmarks, and aligned left-bar Sanity buttons (`left-bar-sanity-tab.html`) with `.left-bar-action-stack`.
- **Section 2 — Combat Automation: Aiming, Target Distance, Health Statuses & Fumble Complications (`module/combat/range-and-aim.js`, `module/medical/health-status-sync.js`, `module/roll/*`, `module/chat/inline.js`, `templates/roll/percentile-roll.hbs`):**
  - Automatically consumes active `dg-aiming` (`+20%`) after firing/attacking with a weapon.
  - Measures token-to-target distance against `weapon.system.range` (_Agent's Handbook_ p. 54: `≤ 3 m` `+20%`, `≤ 1×` `0%`, `≤ 2×` `−20%`, `≤ 5×` `−40%`, `> 5×` out-of-range alert), preselecting the matching chip in the Tactical Calculator and applying it automatically on direct attacks.
  - Automatically toggles `dead` (`overlay: true`) at `HP <= 0` and `unconscious` at `1..2 HP` for `agent` and `npc` actors on sheet edits and damage application.
  - Added 1-click Handler complication buttons on critical weapon fumbles (`Jam Weapon` with sheet `Clear Jam` badge, `Empty Magazine`, and `Exposed / Pinned −20%`).
- **Section 7 — Distinct Default Actor Icons (`assets/icons/actor-*.svg`, `module/actor/actor.js`, `module/medical/health-status-sync.js`):**
  - Added distinct thematic default SVG icons for newly created `agent`, `npc`, `unnatural`, and `vehicle` actors and their prototype tokens when Foundry's generic mystery-man icon is used.

## Version 2.1.0-ru.6 - 2026-11-28

### **QoL Enhancements & Combat Automation:**

- **Interactive Tactical Roll Calculator (`module/roll/tactical-modifiers.js`, `module/roll/roll-dialogs.js`, `templates/dialog/modify-percentile-roll.html`):**
  - Added context-aware situational modifier chips (_Agent's Handbook_ pp. 43, 52–59) for ranged combat, melee combat, Sanity checks, Lethality rolls, and general skill/stat checks, with automatic mutual exclusion for competing tiers (range, cover, called shots, difficulty).
  - Added live effective target `%` preview, automatic double-counting protection when the `dg-aiming` condition effect is already active on an Agent, a one-click `0%` reset button, a `0` instant-roll preset button, and tactical factor badges + breakdown tooltips on chat cards.
- **End-to-End Called Shot Bypass Armor (`ignoreArmor`, p. 59) (`module/roll/classes/*`, `module/chat/dg-chat-card.js`, `module/item/item.js`, `module/combat/targeting.js`):**
  - Selecting a Called Shot chip (`−20%` partial armor / `−40%` heavy armor gap) propagates `ignoreArmor: true` from the attack chat card's `attackContext` into Damage and Lethality rolls, bypassing target armor (`effectiveArmor = 0`) in both target preview strips and `applyDamagePayloadToTargets`.
- **Fast Roll Modifier Hotkeys & Ammo-on-Cancel Fix (`module/roll/roll.js`, `module/sheets/mixins/roll-sheet-mixin.js`, `module/chat/dg-chat-card.js`):**
  - Added `Ctrl/Cmd + Click` (`+20%`) and `Alt + Click` (`−20%`) instant roll hotkeys while preserving `Left-Click` (`0%`) and `Shift + Click` / `Right-Click` (Tactical Roll Calculator).
  - Deferred weapon ammo deduction until `processDGRoll` completes so canceling a roll dialog never wastes ammunition, and guarded `getDGRollToken` when rolling without an active canvas scene.

## Version 2.1.0-ru.5 - 2026-11-28

### **Bug Fixes, Rules Accuracy & Automated Verification Suites:**

- **Fixed `0%` skill clamping & d100 critical/fumble edge cases (`module/active-effect/runtime/derived.js`, `module/roll/classes/dg-percentile-roll.js`, `module/roll/classes/dg-lethality-roll.js`, `module/combat/targeting.js`, `module/sanity/home-pursuits.js`, `module/medical/medical-automation.js`, `module/gear/requisition.js`, `module/macros/handler-tools.js`):**
  - Prevented negative roll-target Active Effects (e.g., Exhaustion `-20%`) from raising untrained `0%` skills up to `1%` (`clampPercentileRollTarget(0, -20)` now stays `0%` while trained `>0%` skills still clamp at `1%`).
  - Switched `DGPercentileRoll#getRollInfoFromKey` from `||` to `??` so `targetProficiency === 0` overrides are respected, and prevented a roll of `01` on a `0%` target from being displayed as a Critical Failure (Fumble).
  - Unified `0%` target handling across Home Pursuits (`improve_skill_or_stat`), Medical procedures (`Surgery 0%`), Requisition, and Opposed d100 checks so `0%` skills cannot succeed on `01`, and ensured roll `100` (`00`) always fails Lethality even on critical `100%` Lethality ratings (_Agent's Handbook_ pp. 28, 43–44, 57).
- **Fixed 6 item-matching queries in Standard Field Loadouts (`module/gear/loadouts.js`):** Resolved missing _Боевой кинжал_ and _Очки ночного видения_ in SWAT / Special Operator loadouts, and fixed pack-order collisions that previously issued beanbag shotguns instead of buckshot (_Дробовик (дробь)_), magnetic car trackers instead of handheld GPS (_Военный / туристический GPS-навигатор_), burner phones instead of encrypted radios (_Зашифрованная тактическая рация_), and standard Kevlar instead of reinforced Kevlar (_Усиленный кевларовый жилет_).
- **Fixed Damaged Veterans _Captivity_ Breaking Point & low-stat clamping (`module/data/derived/actor-derived.js`, `module/profession/damaged-veteran-modifiers.js`) and Home Bond gain display (`module/sanity/home-pursuits.js`):** Reconstructed pre-captivity `POW` when setting initial Breaking Point after `-3 POW` (_Agent's Handbook_ p. 38), clamped `CHA`/`POW` penalties at `1`, and reported actual CHA-capped Bond deltas in _Fulfill Responsibilities_.
- **Fixed Foundry VTT v14 runtime bugs in Vehicle creation, Chat cards, Game Pause & Stat Block Importer (`module/actor/actor.js`, `module/chat/dg-chat-card.js`, `module/chat/inline.js`, `module/deltagreen.js`, `module/macros/`):**
  - Fixed inverted `DefaultVehicleArmorAdded` guard and eliminated stray world-level `Item.create` sidebar pollution on Vehicle creation.
  - Forwarded `rolls` array in `createDGChatMessage` for Dice So Nice / audio integration on Medical & Requisition cards, added canvas-disabled optional chaining, fixed flat-key toggling on `rollback-skill-failure-state`, and updated `renderGamePause` to v14 `ApplicationV2` signature.
  - Fixed 8 `TypeDataModel` & parameter bugs in `stat-parser-macro.js` and added full bilingual **Russian + English** stat-block parsing (`СИЛ/ТЕЛ/ЛОВ/ИНТ/ВОЛ/ХАР`, `ОЗ/СВ/ОР`, `Точка надлома`, `Навыки:`, `Атаки:`, `1к10` dice normalization, `Снаряжение:`, `Адаптации:`).
- Added 3 permanent automated audit suites (`test/audits/suite1-dom-templates-and-wiring.test.js`, `suite2-assets-uuids-and-macros.test.js`, `suite3-rules-fuzz-and-regressions.test.js`).

## Version 2.1.0-ru.4 - 2026-11-28

### **Bug Fixes & Foundry VTT v14 Modernization:**

- **Fixed missing translations / raw `DG.*` technical keys across sheets & dialogs (`lang/ru.json`, `lang/en.json`):** Flattened nested `"DG": { ... }` objects that previously clobbered 579 flat `"DG.*"` translation keys during `foundry.utils.expandObject()`, resolved the `"DG.Gear.Expense"` string-vs-object path collision (`templates/dialog/requisition-gear.hbs`), localized remaining Handler tool chat strings, and achieved 100% 841-key parity between `ru.json` and `en.json`.
- **Fixed premature `game.i18n.localize()` calls inside `Hooks.once("init")` (`module/settings.js`):** Registered settings and setting menus with localization keys rather than pre-localizing before `i18nInit`.
- **Migrated legacy Foundry v9 compendium schemas to Foundry v14 (`packs/source/*`):** Migrated 33 `armor`, `firearms`, and `hand-to-hand-weapons` items from legacy `data`/`permission` to `system`/`ownership` (fixing empty `system.skill` / `"DG.Skills."` on default weapons including _Безоружная атака_), migrated 5 Operation Codename `RollTable` documents + macro to Foundry v14 `TableResult` (`type: "text"`, `name`), and normalized non-dice weapon `system.damage` strings.
- **Upgraded Active Effects & Blast Templates to Foundry v14 APIs (`module/combat/conditions.js`, `module/combat/blast-template.js`, `module/deltagreen.js`):** Updated Token HUD status effects and exhaustion/stimulant effects to Foundry v14 `ActiveEffect` V2 `system.changes` (`type: "add"`, `phase: "final"`), replaced removed `MeasuredTemplate` placement with Foundry v14 Scene `Region` (`canvas.regions.placeRegion` / `RegionDocument` circle shapes), and replaced deprecated `Actors.registerSheet`/`Items.registerSheet` with `DocumentSheetConfig.registerSheet`.
- Added automated Jest regression suite (`test/v14-localization-and-packs.test.js`) simulating Foundry `expandObject` across all 12 `lang/*.json` files, template localization coverage, and Foundry v14 compendium schema validation.

## Version 2.1.0-ru.3 - 2026-11-28

### **Features:**

- Added **25 Optional Bonus Skill Packages («Опциональные наборы бонусных навыков», стр. 26–27)** directly inside the Character Creation dialog (`module/profession/bonus-packages.js`), pre-populating all 8 `+20%` bonus skill slots (including pre-labeled typed subskills such as _Тренировка «Чёрная сумка»_, _Компьютерный энтузиаст или хакер_, _Автор/журналист_, _Фотограф_, etc.) in 1 click.
- Added **Equipment Requisition & Acquisition Automation** (`module/gear/requisition.js`, `templates/dialog/requisition-gear.hbs`) covering Official Requisitions (Bureaucracy / Military Science with Expense & Operation Priority modifiers + Accounting paper-trail cover-up), Personal Funds / Debt, Calling In a Favor from a Bond, and Black Market sourcing, plus **1-Click Standard Field Loadouts** (`module/gear/loadouts.js`, _Agent's Handbook_ p. 84).
- Added **Medical, Stabilization, Resuscitation, Hospital Care & Permanent Injury Automation** (`module/medical/medical-automation.js`, `templates/dialog/medical-care.hbs`) + automatic reset of `firstAidAttempted` on new HP damage and automatic chat alerts for **Auto-Stun** (`≥ 50%` current HP), **Unconsciousness / Permanent Injury Risk** (`≤ 2` HP), and **Death / Resuscitation Window** (`0` HP, `CON` minutes).
- Expanded **Макросы и генераторы Куратора (`deltagreen.operation-code-name-generator-macro`)** to 6 ready-to-use Handler macros (`Сводка состояния ячейки`, `Групповая / скрытая проверка ячейки`, `Встречная проверка и Погоня`, `Генератор легенды прикрытия и «Зелёного ящика»`, `Импорт статблока NPC`, `Генератор кодового названия операции`) and completed **`deltagreen.handbook-rules`** to 10 comprehensive Russian reference journals covering Tradecraft, Chases, Medicine, Security Clearances (`TS/SCI/SAP`), and Biosafety Levels (`BSL-1..4`).

## Version 2.1.0-ru.2 - 2026-11-28

### **Features:**

- Added **Психические расстройства (`deltagreen.disorders`)** compendium with all 19 canonical _Agent's Handbook_ disorders across 4 folders (Violence, Helplessness, Unnatural, Permanent Insanity 0 SAN) + expanded `ALL_DISORDER_OPTIONS` registry and 2 new reference journals in `deltagreen.handbook-rules` (Sanity/Adaptation/Projection & Home Scenes/Therapy).
- Added interactive **Sanity Loss, Adaptation & Bond Projection** workflow (`applySanityLossToAgent`, `showApplySanityLossDialog`) on `DGSanityDamageRoll` chat cards and Agent sheets (tracks Violence/Helplessness incidents, resets on Temporary Insanity ≥ 5 SAN or Breaking Point, rolls permanent `-1d6 CHA & Bonds` / `-1d6 POW` adaptation cost, and automates `1d4` WP Bond Projection).
- Added **Repress Insanity / Acute Episode** (`showRepressInsanityDialog`) and interactive **Between-Missions Home Scene («Этап „Дом“»)** Personal Pursuits dialog (`showHomePursuitDialog`) covering all 8 canonical pursuits from _Agent's Handbook_ pp. 76–80.
- Added **Weapon Magazine / Ammo Counter & 1-Click Reload** (`trackWeaponAmmo` automation setting, `- X/Y + ↻` controls on weapon rows) and **1-Click Blast Radius (`killRadius`) MeasuredTemplate** placement from weapon rows and chat cards.
- Registered 8 canonical Delta Green combat & psychological **Token HUD Status Effects** (`Pinned -20%`, `Aiming +20%`, `Stunned`, `Acute Episode -20%`, `Sedatives +20% SAN / -20% Skills`, `Temporary Insanity: Flee / Struggle / Submit`) backed by `system.rollTarget.*` ActiveEffect modifiers.

## Version 2.1.0-ru.1 - 2026-11-28

### **Features:**

- Added 6 new Russian compendia based on the _Agent's Handbook_: **Федеральные агентства США** (42 agency/SOCOM department professions), **Тяжёлое вооружение и взрывчатка** (30 items), **Снаряжение, спецтехника и комплекты** (37 items & standard loadouts), **Транспортные средства и техника** (15 vehicles & UAVs), **Яды, болезни и факторы риска** (10 rollable hazards), and **Памятки правил («Справочник агента»)** (5 quick-reference rule journals).
- [#461](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/461) - Deterministic DEX-based combat initiative (`autoDexInitiative` world setting).
- [#446](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/446) & [#447](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/447) - Critical attack `2x` Damage / `2x` Lethality propagation, target snapshotting, RAW Armor/Armor Piercing & Vehicle ("Huge" target) Lethality calculation, and chat card **Apply Damage** / **Apply to Selected** buttons.
- [#238](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/238) - Added **Hide Unnatural Skill Value** (`hideUnnaturalFromPlayers`) Handler setting across sheets, tooltips, roll dialogs, and chat cards.
- [#164](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/164) - Operational cover aliases (`aliases`, `activeAlias`) on Agent sheets with 1-click header token synchronization.
- [#457](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/457) & [#435](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/435) - Added `customPauseIcon` setting and item sort mode tooltips.

### **Bug Fixes:**

- [#475](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/475) - Flush pending form edits when closing item/actor sheets so unsaved weapon stat edits are never lost.
- [#470](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/470) - Restrict `@Secret` blocks in rich-text editors to the Handler (GM) and bind `HTMLSecret` reveal/hide actions.

## Unreleased

### **Bug Fixes:**

- [#456](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/456) - Hide breaking point from players if "Hide Sanity" setting is enabled

### **Features:**

- [#436](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/436) Add professions compendia (props to @Vogliadicone for doing the hard part!)
- [#440](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/440) - Remove "Is Lethal" checkbox from attack form
- [#439](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/439) - Remove effects tab from Bond items

## Version 2.0.1 - 2026-08-10

### **Bug Fixes:**

- [#445](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/445) - Limit 2.0.x versions to Foundry v14 or later

## Version 2.0.0 - 2026-08-09

### **Features:**

- [#400](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/400) - Added [Character Generation Wizard](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/wiki/Agent-creation)
- [#123](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/123) - Support Active Effects
- [#346](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/346) - Allow handlers to change max permitted values on sheets
- [#365](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/365) - Add Rest Button
- [#209](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/209) - Droppable profession items
- [#284](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/284) - Add +/- buttons to bond tracking
- [#285](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/285) - Bond scores now follow the agent's CHA: changing CHA shifts every Bond by the same amount (floored at 0), keeping each Bond's accumulated damage intact.
- [#443](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/136) - Enable rolling for damage from attack chat card
- [#409](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/409) - Move the system documentation, support, and changelog links from the "?" tab on the actor sheets to a Delta Green section in the Game Settings sidebar. Documentation now links to the project Wiki, licensing and copyright notices moved to a dedicated Legal window, and a new Support window directs system issues to the GitHub tracker and premium module questions to Arc Dream Publishing.

### **Bug Fixes:**

- [#223](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/223) - Convert Item sheets to V2 for Foundry v14 compatibility
- [#231](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/231) - Improve Statblock Parser
- [#396](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/396) - Fixed typed skill dialog when editing existing skill
- [#420](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/420) - Fixed Actor Stats assignment bug

## Version 1.7.0 - 2026-06-20

> Thanks to [hknmtt](https://github.com/hknmtt) for updating the Brazilian translation.
> Thanks to [Sobran](https://github.com/SobranDM) for updating Delta Green for Foundry V14.

### **Features:**

- Update the system for basic Foundry v14 compatibility.
- [#296](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/296) - Remove adaptation checks if not adapted.
- [#281](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/281) - Add tooltips to checkboxes in adaptation area.
- [#211](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/211) - Move macros to System macros folder in compendium.
- [#283](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/283) - Added new actor sheet with left hand Sidebar RFC
- [#291](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/291) - Moving Luck button from three dots to left hand panel
- [#297](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/297) - Move adaption ticks to left hand panel
- [#374](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/374) - Moving Age to Bio tab
- [#393](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/393) - Updated to support Foundry v14
- [#223](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/223) - Migrated item sheets to Foundry ApplicationV2 (`ItemSheetV2`)
- [#123](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/123) - Added Active Effect support
- [#346](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/346) - Maximum resources modifiable through AE
- [#365](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/365) - Added buttons to trigger exhaustion, rest, and use stimulants
- [#209](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/209) - Added **Profession** item type with partial chargen automation

### **Bug Fixes:**

- [#392](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/392) - Fixed sheet rolls
- [#394](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/394) - Unified actor and item description fields on schema with shared ProseMirror preparatio

### **Under the Hood:**

- [#323](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/323) - Refactored roll logic and split into util functions
- [#233](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/233) - Refactored CSS to Sass

## Version 1.6.6 - 2026-04-15

### **Bug Fixes:**

- [#382](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/382) - Fix rituals not respecting damage from learning.
- [#355](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/355) - Save the physical description of an agent.
- [#359](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/359) - Save the profession of an NPC.
- [#363](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/363) - First Aid misspelled in stat-parser-macro.js

## Version 1.6.5 - 2026-02-17

### **Features:**

- French translation updated by [Hrunh](https://github.com/hrunh)
- Spanish translation updated by [lozanoje](https://github.com/lozanoje)

## Version 1.6.4 - 2026-02-12

> Thanks to [666f78](https://github.com/666f78) for adding the Ukrainian translation.

### **Features:**

- [#312](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/312) - Add tooltip to Breaking point.
- [#328](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/328) - Exclude Unnatural from Marked Failed Checks.
- [#338](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/338) - Remove checkbox for unnatural skill.

### **Bug Fixes:**

- [#316](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/316) - Remove the custom border from pressed, toggle and action buttons.
- [#340](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/340) - Allows to open a vehicle sheet without opening an agent first.

## Version 1.6.3 - 2025-12-12

> Skips v1.6.2 due to a mistake in the release process. Oops.

\---

> Thanks to [delgar89](https://github.com/delgar89) for updating the Polish translation.

### **Features:**

- [#258](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/258) - Added a keybind option for hovering tooltips and option to hide all.
- [#245](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/245) - Automate damage from STR score to melee and unarmed attacks for NPCs. Agents were already doing it.

### **Bug Fixes:**

- [#269](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/269) - Added calculation for max HP and max WP for unnatural and allow to edit them.
- [#274](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/274) - Automated fail marking now works after dice so nice resolve roll.
- [#268](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/268) - Removed unnecessary tooltips.
- [#278](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/278) - It shows the tooltip only once for skills without proficiency.
- [#281](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/281) - Add tooltips to adaptation area.
- [#298](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/298) - Don't add art skill in actor creation.
- [#301](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/301) - SAN doesn't zero out when player updates sheet and the sanity is private.
- [#272](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/272) - Fixed auto-marked skill failure rollbacks in chat bubbles.

## Version 1.6.1 - 2025-09-09

> Thanks to the following new contributor: [Tobifroe](https://github.com/tobifroe).

### **Features:**

- [#255](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/255) - Added option to toggle display of tooltips per client.

### **Bug Fixes:**

- [#252](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/252) - Removed redundant lines in skill tooltip text.
- [#253](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/253) - Close "Automation Menu" & "Handler Settings" when settings are saved.
- [#259](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/259) - Fixed "Keep Sanity Private" setting in agent sheets.
- [#263](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/263) - Fixed inability to edit item descriptions.

## Version 1.6.0 - 2025-09-04

> Thanks to the following new contributors: [reyzor](https://github.com/reyzor1991), [lozanoje](https://github.com/lozanoje), [dairefinn](https://github.com/dairefinn), [MrTheBino](https://github.com/MrTheBino), & [vonv](https://github.com/vonv).

### **Features:**

- [#194](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/194) - Created an unofficial and fan-made community development Discord server.
- [#204](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/204) - Organized system compendia into single Folder.
- [#206](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/206) - Clarified language regarding who can see Impossible Landscapes and Hypergeometry content.
- [#207](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/207) - Added option to automatically check skills upon a failed roll.
- [#216](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/216) - Added a new sheet template for NPCs who are set to limited visibility.
- [#219](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/219) - Organized some settings into new menus: Automation Settings and Handler Settings.
- [#230](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/230) - Added tooltips for each skill, keeping in the spirit of their descriptions in the book.
- [#247](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/247) - Lightly organized and updated the system's documentation; more documentation improvements to come.

### **Bug Fixes:**

- [#203](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/203) - Fixed default "Art (Painting)" custom skill from persisting despite deletion.
- [#229](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/229) - Fixed deprecation warning related to gridDistance and gridUnits.

### **Localization:**

- [#193](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/193) - Fixed various French translations.
- [#199](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/199) - Fixed various German translations.
- [#204](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/204) - Fixed several miscellaneous language issues.

### **Backend Changes:**

- [#217](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/217) - Converted Actor Sheets to Foundry's ApplicationV2 framework.
- [#224](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/issues/224) - Converted all prompts/dialogs to Foundry's ApplicationV2 framework.
- [#228](https://github.com/deltagreen-foundryvtt/delta-green-foundry-vtt-system/pull/228) - Added contribution guidelines, issue templates, pull request templates, and tests.

## Version 1.5.0 - 2025-05-17 (FOUNDRY V13 COMPATIBLE ONLY)

- Fix/Enhancement [GitHub #186] - A bunch of adjustments to try to better work in Foundry v13. Some of these changes break compatibility with v12.
- Thanks to Achoobert for tweaking how the default actor vision and disposition are.
- Thanks to hknmtt for updating the Portuguese (BR) translation with some fixes.
- Thanks to vonv for updating the French translation with some fixes.

## Version 1.4.13 - 2025-04-20 (FOUNDRY V12 COMPATIBLE ONLY)

- Thanks to [delgar89](https://github.com/delgar89) for updating the Polish translation to match what is being sold in Poland at the moment.
- Thanks to [Hrunh](https://github.com/Hrunh) for updating the French translation to add some fixes.
- Thanks to [ryotai-trpg](https://github.com/ryotai-trpg) for creating a fix for sorting by column for the Japanese localization.

## Version 1.4.12 - 2025-02-22 (FOUNDRY V12 COMPATIBLE ONLY)

- Fix [GitHub #175] - Bug in column based sorting logic implemented in last update, hopefully fixed now. Also fixed the missed scrollbar color on the Agent's sheet.

## Version 1.4.11 - 2025-02-16 (FOUNDRY V12 COMPATIBLE ONLY)

- Enhancement [GitHub #153] - Have added some enhancements to the default Foundry UI to make it feel more Delta Green themed. Have left journal entries alone for now.
- Fix [GitHub #172] - Skills are now sorted according the locale/language selected by the GM for the world.
- Fix [GitHub #129] - Type/Custom Skills and Special Trainings are now sorted rather than being laid out as they are added.
- Fix [GitHub #118] - The Unnatural sheet's skills and training section should sort better now in column sort mode.
- Enhancement - Some layout improvements to the Agent and NPC sheets. Particularly related to column sorting of skills.

## Version 1.4.10 - 2025-01-16 (FOUNDRY V12 COMPATIBLE ONLY)

- Further French Language Fixes/Improvements by Hrunh, and updated contributor list.
- Thanks to ryotai-rpg for fixing up the Japanese localization.

## Version 1.4.9 - 2024-12-08 (FOUNDRY V12 COMPATIBLE ONLY)

- Fix/Enhancement [GitHub #161] - Hrunh has updated/fixed some of the French (FR) localization.
- Enhancement [GitHub #160] - Baixian-main has added a Chinese (CN) localization.

## Version 1.4.8 - 2024-10-05 (FOUNDRY V12 COMPATIBLE ONLY)

- Fix [GitHub #147] - Vehicle Actor sheet broken from last set of changes, should open again.
- Fix - Thanks to Iozanoje for fixing issue with Operation Code Name Generator macro.
- Enhancement [GitHub #144] - Thanks to Mojo-89 for a Swedish localization pack for the system.
- Fix [GitHub #148] - Fixed CSS issue with Ritual item sheet. May need to revisit rich text entry boxes on item sheets in general.
- Fix [GitHub #141] - Added SAN loss for learning a ritual to item sheet

## Version 1.4.7 - 2024-08-04 (FOUNDRY V12 COMPATIBLE ONLY)

- Enhancement [GitHub #131] - The items sheet is now re-orderable by drag drop. Or, you can click the sort button by each item section, and set it to order them alphabetically. The easiest way to drag is to click on the name of the item, although most of the non-rollable part of the item row works as well.
- Enhancement - As part of #131, to make dragging easier, and to provide a more intuitive user interface, all rollable values now have a clickable dice icon by them to indicate they trigger a roll.
- Enhancement [Loosely GitHub #73 and #132] - Improved the item macro (for the hotbar) so that it can be used without having a token selected, and now by default it will also automatically roll damage on a successful test (or double damage on a critical success).
- Enhancement - The custom modifier for the modify percentile roll dialogue (the popup you get from shift click or right click) is now persistent by character, so if you are commonly rolling +15% or something different than the normal ones like +/-20%, it will come up the same the next time you open the dialogue.
- Enhancement [GitHub #135] - Updated Special Training target to be more clear that it is a x5 test, rather than the raw skill.
- Enhancement [GitHub #107] - There are now item types for Tomes and Rituals (hypergeometry). These only show up for players if the Handler gives them at least one item of either type, or if the Handler sets a world setting that always shows it. These item sections always appear for the Handler. There are sections on the item sheets that are only visible to the Handler as well. Last, the "Ritual" invocation has been removed from the skills list, and moved to the Ritual item section instead.
- Fix - The stat block parser macro was supposed to show up as a button in the Actors section of the HUD, but it was not.
- Fix - Renamed repository to remove "Unofficial" from the repository name, which was the last vestige of the old 'unofficial' setup, but was left because it was in the system manifest and had other external links to it.

## Version 1.4.6 - 2024-07-16 (FOUNDRY V12+ COMPATIBLE ONLY)

- Enhancement [GitHub #104] - Exhaustion Checkbox and automation. Added a field on the Agent sheet to note "Exhaustion" and to set the check penalty for skill, x5 stat, and SAN tests that come with it.
- Fix [GitHub #120] - Character Sheet Localization Warning. If using a language that the system isn't translated to, you will get a warning popup every time you opened a character sheet. This has been changed to a less obtrusive console error.
- Fix [GitHub #121] - Duplicated Shotgun Item in Compendium (Thanks to andrewbeard for pull request)
- Enhancement [GitHub #124] - Added some quick roll options for the roll modifier dialogue for percentile rolls (such as +/-20 and +-40). Also spent some time to try to make it more clear in the chat card when modifiers are applied to a target.
- Enhancement [GitHub #127] - NPC stat block parser macro was non-function in Foundry v12, this should be fixed now. Also attempted to improve the parser, added some limited functionality to grab the armor and attacks an NPC has. Although due to how much variation there is how this is notated across the various Arc Dream and fan works, this will likely be somewhat unreliable.

## Version 1.4.5 - 2024-06-17 (FOUNDRY V12+ COMPATIBLE ONLY)

- Fix [GitHub #111] - v12 Compatibility. There are various issues that have arisen in the change to v12, the Agent sheet being broken being the most obvious. But several issues with rolls and with Dice So Nice were also fixed.
- Fix - Lethality toggle not updating properly.
- Enhancement [GitHib #113] - (On-going) Slight improvements to stat parser module.
- Fix [GitHub #116] - This was fixed as a side effect of fixing the v12 Dice So Nice issues, previously when rolling with Dice So Nice the sound of Foundry VTT dice was played, then the Dice So Nice sound effects played, and finally the roll would show.
- Enhancement - Better localization of new actor and item names.

## Version 1.4.4 - 2024-04-14

- Fix [GitHub #109] - Typo in Disorder header
- Fix [GitHub #110] - Pregen Agents have wrong skill for "Unarmed Combat" attack, was using "Melee Weapons" instead of "Unarmed Combat". Also changed the expense on it from "Incidental" to "NA".

## Version 1.4.3 - 2024-04-07

- Enhancement [Github #101] - Thanks to 16-Bits and jalensailen for putting together a way to change the sorting to be alphabetical by column instead of by row. Note - you must opt into this behavior by changing a setting for the system, the default is the original behavior that sorts by rows. Enabling the column sort option better matches the standard character sheet (although 'type' skills are still in their current position).
- Fix [Github #106] - A bug in the system would change the first 'type' skill's label to the localized version of 'Art - Painting' if it still had the original name that comes with a new character, regardless of it had been edited to something else entirely like 'Science - Physics' or whatnot. This bug unfortunately effected the import of all the 1001 pregenerated agents in the compendium pack, leading to in some cases even the most hardened Special Operator having near world class painting skills. The pregenerated agents were deleted and reformed to fix this.
- Enhancement [Github #106] while doing previous fix, changed agents so they had the profession stripped off their names ("NURSE-LastName, FirstName" now just "LastName, FirstName). This was originally done to make it easier to see in the compendium which agents were for which profession at a glance. But since compendium packs (and the Foundry VTT CLI) support folders natively now, they were instead sorted into folders matching their profession to make perusing them easier and to clean up the overall list, as picking through 1001 entries could be a bit challenging.

## Version 1.4.2 - 2024-01-28

- Fix for issues around skills reverting to "Art - Painting".
- Added German Translation provided by KarstenW76.

## Version 1.4.1 - 2023-12-13

- Fix [Github #99] - Last round of changes caused checkbox for improvement on type (Art - XXX) skills to disappear, fixed.
- Fix - Pointed out that since items default in with a lethality of 10%, they get a toggle to swap to this on the character sheet from whatever damage was set, and it isn't intuitive that you must set the lethality to 0% to hide this toggle.

## Version 1.4.0 - 2023-12-10

- Feature [Github #70] - Added ability to track and roll Special Training.
- Enhancement - Slight restyle of Skill section of sheet, saving space.

## Version 1.3.5 - 2023-11-20

- Working on improving the process for packing a new build, but some things have gone wrong. So no actual changes here, just iterating forward on the build to avoid some issues that cropped up.

## Version 1.3.3 - 2023-10-17

- Fix [Github #93] - Custom target numbers for weapons can now be set correctly.

## Version 1.3.2 - 2023-10-07

- Enhancement - When hitting a breakpoint, current SAN now turns bold and red, to help indicate you need to reset your breaking point.
- Fix [Github #86] - You can now right-click again to get the modify roll dialog, instead of just shift-click.
- Fix [Github #87] - SAN rolls are hidden properly again if GM chooses.
- Fix [Github #97] - Fixed broken tooltip on SAN that did not show current break point anymore.

## Version 1.3.1 - 2023-09-23

- Enhancement - Changed pause icon to be Delta Green logo.

## Version 1.3.0 - 2023-09-23

- Enhancement - Refactor roll system to make future changes easier.
- Enhancement - Slight restyle of roll chat messages.
- Enhancement - Restyled actor sheets to be more in-line with the core book's design. You can change back to the old style in the settings for the Delta Green system.
- Enhancement[GitHub #72] - Weapons can now have modifiers for their rolls built-in.
- Enhancement - Weapons can choose a custom target for their rolls. This can be used for unnatural creature attacks that may not line up with one of the skills.
- Fix - Damage rolls can now utilize math functions like base Foundry rolls.
- Enhancement - Hide untrained skills toggle turned into toggleable eye icon rather than a checkbox.

## Version 1.2.6 - 2023-09-13

- Fix [Github #82] - New packaging workflow from @jalensailin will hopefully resolve issues with the Forge by deploying the v11 compendium packs directly.

## Version 1.2.5 - 2023-09-09

- Fix - Removing more places where system still says 'Unofficial' at Arc Dream's request

## Version 1.2.4 - 2023-08-03

The system is now officially recognized by Arc Dream!

- Enhancement[GitHub #77] - Changed some English localization labels and the legalese, per Arc Dream's request.
- Fix - Fixed layout bug on bond sheet.
- Enhancement[GitHub #78] - Added checkbox to bonds on the Agent sheet that you can use to indicate if the bond has been damaged since the last home scene. Also added a button to allow clearing the checkbox on all bonds.
- Enhancement [GitHub #80] - Can now roll SAN Damage from unnatural sheet
- Enhancement [GitHub #81] - You can now hide the Impossible Landscapes specific fields from the Agent's sheet by changing a system setting.

## Version 1.2.2 - 2023-07-20

- Enhancement [Github #76] - jalensailin added drag drop functionality to items. If you hold alt and drag, it will automatically delete the item from the original sheet. Otherwise, it will duplicate the item.
- Fix [Github #74] - jalensailin fixed issue with Portuguese (Brasil) translation.

## Version 1.2.0 - 2023-06-28 [BREAKING CHANGE: THIS VERSION FORWARD COMPATIBLE WITH FOUNDRY V11 OR HIGHER ONLY!]

- Fix [GitHub #71] - Fix for the update skill button does not work in Foundry V11.
- Fix - Dragging items from one sheet to another now does create the item on the other sheet, although it does not delete the item on the original character sheet.
- Enhancement - (Work in Progress) Added macro to parse a DG stat block. Currently only works for English, and only gets core attributes and skills. Call from a macro like: game.deltagreen.ParseDeltaGreenStatBlock()

## Version 1.1.0 - 2022-09-11 [BREAKING CHANGE: THIS VERSION FORWARD COMPATIBLE WITH FOUNDRY V10 OR HIGHER ONLY!]

- Enhancement - Update to new data model for Foundry V10. This breaks compatibility with older versions, but leaves the system in a better place for future updates. Thanks to Jailensailen for help with this effort.
- Enhancement [GitHub 39] - Jailensailen added a way to toggle lethality directly on the actor sheet without editing the item. There is now a toggle button beside the damage formula/lethality percentage.
- Enhancement [GitHub #56] - Added an actor sheet for Vehicles
- Fix [GitHub #66] - Dragging item macros to hot bar, as well as executing them seemed to be broken.
- Fix [GitHub #62] - Fixed issue with how weapon skill rolls are displayed in chat cards (incorrectly appended 'x5' to rolls that were not x5 rolls).
- Enhancement [GitHub #58] - Did not completely overhaul Agent sheet per request, but did implement some of the requested changes to make the Agent/NPC sheets shorter, so that they require less scrolling when on smaller screens. Thanks to wush3 for providing some of the CSS for this.
- Enhancement - Made a few improvements to improvements to layout for a few of the item and NPC sheets.

## Version 1.0.6 - 2022-05-26

- Enhancement - IgorAK25 has submitted a Portuguese translation for the system.

## Version 1.0.5 - 2022-03-20

- Enhancement [GitHub #53] - Added all physical attributes (on top of DEX) as options for the test for a weapon, to accomodate a special weapon in the Jack Frost module.
- Enhancement - Put a little dice icon next to the SAN label to make it more obvious that is how you roll a SAN test on the Agent's sheet.
- Enhancement - Added some buttons to the gear tab of the Agent's sheet that allow opening the compendiums for weapons or armor directly from the sheet.
- Enhancement - Made tabs in nav bar, look a little bit more obviously like tabs.
- Enhancement - Made it so that existing type skills are more editable now, to make using the pregens that have craft/language/science skills easier.
- Enhancement - Added some GM-only fields to the CV section of the Agent and NPC sheets that supports values recording in Impossible Landscapes

## Version 1.0.4 - 2022-02-05

- Fix [GitHub #50] - The custom background images used on the Actor sheets was also showing up for other free-floating windows, such as when the encounter tracker is undocked. Because of the bright background, it was hard to read the text or see buttons, so have changed the CSS to try to exclude these windows from the custom background image.
- Fix [GitHub #43] - Bond Scores on Agent Pregens from u/jets_or_chasm fixed to correctly match charisma score of the agent. Also re-created the compendium using a newer version of the pregen sheet that has more

## Version 1.0.3 - 2022-02-04

- Other - Update compatible version to v9 (Note - this update could potentially have some effects on older Foundry versions)
- Fix [GitHub #48] - The new system option to hide SAN score was not also hiding Ritual proficiency, making it trivial to back-calculate the SAN score for players that know the formula for the Ritual skill.
- Fix [GitHub #50] - In Foundry v9, seems like the sections below the nav were anchored to the bottom of the window, so as the window got bigger the section would float away from the nav leaving a big gap. Attempted to fix CSS for this by setting how the grid should flex more specifically.

## Version 1.0.2 - 2021-11-04

- Fix - Pregen Agents were getting duplicated Unarmed Strike items added on creation.
- Fix - Unarmed Strike item in the compendium was using 'Melee Combat' instead of 'Unarmed Combat' as its skill.
- Enhancment - Added system option for a world to make SAN target and skill rolls hidden from non-GM players. SAN tests change to blind rolls for players who are not GM.

## Version 1.0.1 - 2021-08-14

- Fix [GitHub #31] - Default Type Skill of Art-Painting that is added automatically when making a new agent should be localizable now.
- Enhancement - Added a separate Actor type and sheet for _Unnatural_ creatures and a similar sheet that for non-agent NPC characters.
- Enhancement - The system will try to automatically add an 'Unarmed Attack' item to a new agent when they are created to make it more obvious how this is handled within the system. [Update - accidentally had this disabled in logic when packaging system, will re-add later...]
- Enhancement - DEX x5 is now selectable as an option to roll for a weapon's skill test, which is useful for items like hand grenades that are rolled or thrown.
- Enhancement - Eduard Cot (trombonecot) submitted a Catalan language pack for the system.
- Enhancement - Added list of Pregen Agents (originaly from Reddit user u/jets_or_chasm, AKA jimstorch) as a compendium pack to allow a player to jump back in quickly after a death, or to make playing for the first time easier by presenting a list of agents of 24 professions. See <https://github.com/jimstorch/DGGen> for more information.
- Enhancement - Added some roll tables that allow making Fall of Delta Green-style Operation Code names (e.g. 'Operation Able Archer'). These tables are based on roll tables created by Reddit user u/Travern. Note - there is also a compendium with a macro that will randomly pick a combination of the tables, then draw from those tables to make a random 2-part operation name to send to the chat.

## Version 1.0.0 - 2021-06-05 [BREAKING CHANGE: THIS VERSION FORWARD COMPATIBILE WITH FOUNDRY 0.8.6 OR HIGHER ONLY!!!]

- Changes to support 0.8.6+ Foundry

  - Revamped data model for actor sheet. Note due to the changes, the new system is not backwards compatible with older versions of Foundry now.
  - Rolls all asynchronous now. Should allow less work to be required in future versions when asynchronous rolls are required.

- Enhancement - Roll Modifier Dialogues

  - Added option to choose roll mode in the roll modifier dialogue for both percentile/lethality tests and damage rolls.
  - Can now SHIFT+CLICK to get the Roll Modifier Dialogue for LUCK rolls. Cannot seem to make it feasible to get the right-click option to work on the menu currently.
  - Changed d100 Roll Modifier dialogue to have a +/- dropdown instead of needing to type it into the box.

- Enhancement - Based on a character's strength, formula will automatically adjust for Melee and Unarmed damage rolls per the rules on page 55 of the Agent's Handbook (+1 for 13-16 STR, etc...). **NOTE** - Some adjustment to damage formulas on existing weapons may need to be made if it was manually added already.

- Enhancement - Added a descriptor field 'Relationship' to bonds, so you can give a name, and then optionally the relationship (e.g. 'Mother', 'Friend') as two separate fields. Makes discerning who is who on the bonds sheet easier at a glance.

- Enhancement - More CSS Improvements, mostly to Item Sheets.
  - Cleaned up layout on bonds, armor, weapons, gear item sheets
  - Made weapons, armor and gear Item Sheets slightly more uniform in how the same fields are laid out.

## Version 0.9.9 - 2021-03-27

- Fix - [GitHub #23] - Localization mistake, had two spaces in between "Critical" and "Success" or "Failure" in chat cards.
- Fix - [GitHub #24] - The chat card that was generated from rolling a skill check by clicking on a weapon (e.g. Firearms for a pistol) was not being localized. Fixed this along with a related tooltip that wasn't being localized either.
- Fix - [GitHub #25] - The chat card for damage and lethality was not bolding those terms like it would for other skill or percentile rolls.
- Fix - [GitHub #26] - When clicking on the 'Roll Luck' button in the character sheet header, the resulting chat card was not being localized properly.
- Fix - [GitHub #27] - Using a language setting that did not have a full translation was breaking adding skills to the agent's actor sheet. Should not break quite so quickly now, but will likely need a better long term fix at some point.
- Fix - [GitHub #28] - Missing localization keys for break point tooltips added.
- Fix - Made Agent sheet default width a little wider so skills with longer names aren't getting clipped off. Also a few other alignment fixes in the CSS.

- Enhancement - [GitHub #28] - Spanish language translation, many thanks to CthulhuRol for providing it!
- Enhancement - Added a macro that allows for rolling the skill check on a weapon, so there can be macro buttons for both the damage and the skill check if desired.
  - Sample syntax: game.deltagreen.rollItemSkillCheckMacro("Combat Dagger");
- Enhancement - Thanks to _Uriele_ - Added functionality from the Handler's Guide (page 188) for 'Inhuman' stat tests, test where the stat (e.g. CON) is 20 or higher, giving a x5 target of 100 or higher. In this event, the test auto succeeds on a roll of anything other than 100, and a roll lower than the stat value is a critical (along with regular critical logic).
- Enhancement - Added 'Ritual' skill, which is calculated and is equal to 99 - current sanity (thanks to _Uriele_ for mentioning it). See page 166 under 'Ritual Activation' for the full rules.
- Enhancement - Total protection rating of all _equipped_ armor now displayed by HP.

- Font and Background Change and Configuration Options - _NOTE THIS CAN BE CHANGED IN THE SYSTEM SETTINGS BACK TO WHAT IT WAS!_
  - Enhancement - Added system setting for font choice, with a few options. For example you can set a world to use typewriter style font for an older feel.
  - Enhancement - Added system setting for background image choice, with a few options. Changed default from normal Foundry parchment to a lighter, more moder looking paper. Also included option for old, used/crinkled paper for a more unsettling or hard-used look.

## Version 0.9.7

- Enhancement - Can now click on the icon for armor/other gear to equip or unequip it.
- Enhancement - Changed so that players with the 'Limited' permission on an actor now only see the C.V. tab of the actor's character sheet, instead of the entire sheet. Previously the 'Limited' permission and the 'Observer' permission gave the same result. The 'Observer' permission is unchanged and still shows a read-only view of the entire sheet.
- Enhancement - Added ability to alter formula for damage rolls by either **right clicking** _or_ **holding shift and left clicking**.
- Enhancement - Added ability to alter targets for tests by either **right clicking** _or_ **holding shift and left clicking**. Applies to the following rolls:
  - Skill tests
  - Attribute tests
  - Lethality tests
- Improved CSS on actor sheet in a few places.
  - New Font (was previously in style sheet, but not properly applied).
  - Nav bar alignment/border consistent across tabs for a cleaner look moving between sections.
  - Gear sheet alignment cleaner with certain fields now being centered.
  - CV sheet now has some padding on fields so things aren't so cramped looking.
- Fix - Thanks to @Hrunh for submitting update to localization in item sheet
- Fix - typo in Alertness skill (English locale), thanks to roestrei for report

## Version 0.9.6

- Incremented Core Compatible Version after testing against release version of Foundry 0.7.5.
- Made the gear section a little less ugly by adding some nicer section dividers.
- Fixed some awkward tooltip wording.

## Version 0.9.4

- Fix - Pharmacy and Surgery skills were missing.
- Fix - Accounting and Disguise base skill rating were 0%, should be 10%.
- Fix - Damage on medium pistol in compendium was wrong, also fixed some base range values that were off.
- Enhancement - Adding support for localization. Character sheet and items sheets (gear, bonds, etc.) should be localized now, but not the compendium packs.
- Workaround - The (current alpha) 7.2 Foundry release seems to have a bug where rolls without a leading number ('d100') do not work, so updated all skill checks to roll '1d100' instead to avoid the issue.
- Enhancement - Added support for Dice So Nice module, since moving to custom chat message broke out of the box compatibility with it.

## Version 0.9.3

We will never speak of 0.9.1 or 0.9.2 ever again.

## Version 0.9.1

Added a few compendium packs with some common armor and weapon choices for Agents to equip themselves with.

Note that weapon/armor statistics are not covered by the Open Game License like the other rules used in the system, they are included as an exception with permission from Arc Dream publishing.

## Version 0.9.0

Basic system functionality complete and submitted to Foundry VTT as an official system.
