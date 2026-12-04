import {addKraeWalls} from "./module/krae-walls.mjs";
import {restoreSceneBackgrounds} from "./module/scene-backgrounds.mjs";
import {inventoryChecks, migrateCharacterInventory} from "./module/inventory.mjs";
import {attacks} from "./module/attack-tables.mjs";
import {ATTRIBUTES, SKILLS} from "./module/skills.mjs";
import {dicePoolMarkup} from "./module/dice.mjs";

const {NumberField, StringField, SchemaField} = foundry.data.fields;
const integer = (initial = 0) => new NumberField({initial, integer: true, min: 0, required: true, nullable: false});
const resource = () => new SchemaField({value: integer(), max: integer()});
const scores = entries => new SchemaField(Object.fromEntries(entries.map(({id}) => [id, integer()])));

class Character extends foundry.abstract.TypeDataModel {
  static migrateData(source) {
    return super.migrateData(migrateCharacterInventory(source));
  }

  static defineSchema() {
    return {
      role: new StringField(), age: integer(), reputation: integer(), armor: integer(),
      capacity: integer(), hp: resource(), sanity: resource(), radiation: integer(), eridation: integer(),
      attributes: scores(ATTRIBUTES), skills: scores(SKILLS), security: new StringField(),
      inventory: new StringField(), notes: new StringField(), initiativeBonus: integer()
    };
  }
}

class Encounter extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      role: new StringField(), page: integer(), hp: resource(), sanity: resource(),
      armor: integer(), speed: integer(), reputation: integer(), initiativeBonus: integer(),
      attributes: scores(ATTRIBUTES), skills: scores(SKILLS), attack: new StringField(), notes: new StringField()
    };
  }
}

class Sheet extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.sheets.ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["dop-quickstart"], position: {width: 600, height: 680},
    form: {submitOnChange: true}, actions: {check: Sheet.rollSkill}
  };
  static PARTS = {main: {template: "systems/dop-foundry-quickstart/templates/character.hbs", scrollable: [""]}};

  get title() {
    if (this.actor.type === "character") return `Dawn of Pripyat | ${this.actor.name}`;
    return super.title;
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;
    const items = inventoryChecks(system.inventory).map(item => {
      const skill = SKILLS.find(s => s.id === item.skill);
      return {...item, label: skill.label, available: skill.kind === "base" || system.skills[skill.id] > 0};
    });
    return {...context, system, inventoryChecks: items, attributes: ATTRIBUTES.map(a => ({...a, value: system.attributes[a.id]})),
      skills: SKILLS.map(s => ({...s, value: system.skills[s.id], secure: system.security === s.id,
        available: s.kind === "base" || system.skills[s.id] > 0}))};
  }

  static async rollSkill(event, button) {
    const data = this.actor.system;
    const itemName = button.dataset.item;
    const item = itemName && inventoryChecks(data.inventory).find(check => check.name === itemName);
    if (itemName && !item) return;
    const skill = SKILLS.find(s => s.id === (item?.skill ?? button.dataset.skill));
    if (!skill || (skill.kind === "advanced" && !data.skills[skill.id])) return;
    const modifier = Number(this.element.querySelector("[data-modifier]").value);
    const pool = this.actor.type === "encounter" ? data.skills[skill.id]
      : data.attributes[skill.attribute] + data.skills[skill.id] + Number(data.security === skill.id);
    const dice = pool + modifier + (item?.bonus ?? 0);
    if (!Number.isSafeInteger(dice) || dice < 1) return ui.notifications.warn("La prova richiede almeno un dado.");
    const roll = await new Roll(dice + "d6").evaluate();
    await roll.toMessage({speaker: ChatMessage.getSpeaker({actor: this.actor}), flavor: [item?.name, skill.label, item?.condition, item?.modifierLabel].filter(Boolean).join(" · ") + dicePoolMarkup(roll)});
  }
}

class EncounterSheet extends Sheet {
  static PARTS = {main: {template: "systems/dop-foundry-quickstart/templates/encounter.hbs", scrollable: [""]}};
  static DEFAULT_OPTIONS = {actions: {attack: EncounterSheet.attack}};

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.attributes = context.attributes.filter(attribute => attribute.value > 0);
    context.skills = context.skills.filter(skill => skill.value > 0);
    return context;
  }

  static async attack() {
    const table = attacks[this.actor.system.attack];
    if (!table) return;
    const roll = await new Roll("3d6").evaluate();
    const [, outcome] = table.find(([upper]) => roll.total <= upper);
    await roll.toMessage({speaker: ChatMessage.getSpeaker({actor: this.actor}), flavor: outcome});
  }
}

class Combatant extends foundry.documents.Combatant {
  _getInitiativeFormula() {
    return "1d6 + " + (this.actor?.system.initiativeBonus ?? 0);
  }
}
class Combat extends foundry.documents.Combat {
  _sortCombatants(a, b) {
    return ((b.initiative ?? -Infinity) - (a.initiative ?? -Infinity))
      || ((b.actor?.system.skills?.dexterity ?? 0) - (a.actor?.system.skills?.dexterity ?? 0));
  }
}

Hooks.once("init", () => {
  CONFIG.Actor.dataModels.character = Character;
  CONFIG.Actor.dataModels.encounter = Encounter;
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "dop-foundry-quickstart", EncounterSheet,
    {types: ["encounter"], makeDefault: true, label: "PNG e avversari"});
  CONFIG.Combatant.documentClass = Combatant;
  CONFIG.Combat.documentClass = Combat;
  CONFIG.Combat.initiative.formula = "1d6";
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "dop-foundry-quickstart", Sheet,
    {types: ["character"], makeDefault: true, label: "Personaggio quickstart"});
});

Hooks.once("ready", async () => {
  await restoreSceneBackgrounds();
  await addKraeWalls();
});
