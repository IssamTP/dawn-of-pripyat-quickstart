import {ATTRIBUTES, SKILLS} from "./module/skills.mjs";
import {dicePoolMarkup} from "./module/dice.mjs";

const {NumberField, StringField, SchemaField} = foundry.data.fields;
const integer = (initial = 0) => new NumberField({initial, integer: true, min: 0, required: true, nullable: false});
const resource = () => new SchemaField({value: integer(), max: integer()});
const scores = entries => new SchemaField(Object.fromEntries(entries.map(({id}) => [id, integer()])));

class Character extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      role: new StringField(), age: integer(), reputation: integer(), armor: integer(),
      capacity: integer(), hp: resource(), sanity: resource(), radiation: integer(), eridation: integer(),
      attributes: scores(ATTRIBUTES), skills: scores(SKILLS), security: new StringField(),
      notes: new StringField(), initiativeBonus: integer()
    };
  }
}

class Sheet extends foundry.applications.api.HandlebarsApplicationMixin(foundry.applications.sheets.ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["dop-quickstart"], position: {width: 600, height: 680},
    form: {submitOnChange: true}, actions: {check: Sheet.rollSkill}
  };
  static PARTS = {main: {template: "systems/dop-foundry-quickstart/templates/character.hbs", scrollable: [""]}};

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;
    return {...context, system, attributes: ATTRIBUTES.map(a => ({...a, value: system.attributes[a.id]})),
      skills: SKILLS.map(s => ({...s, value: system.skills[s.id], secure: system.security === s.id,
        available: s.kind === "base" || system.skills[s.id] > 0}))};
  }

  static async rollSkill(event, button) {
    const skill = SKILLS.find(s => s.id === button.dataset.skill);
    const data = this.actor.system;
    if (!skill || (skill.kind === "advanced" && !data.skills[skill.id])) return;
    const modifier = Number(this.element.querySelector("[data-modifier]").value);
    const dice = data.attributes[skill.attribute] + data.skills[skill.id] + Number(data.security === skill.id) + modifier;
    if (!Number.isSafeInteger(dice) || dice < 1) return ui.notifications.warn("La prova richiede almeno un dado.");
    const roll = await new Roll(dice + "d6").evaluate();
    await roll.toMessage({speaker: ChatMessage.getSpeaker({actor: this.actor}), flavor: skill.label + dicePoolMarkup(roll)});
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
  CONFIG.Combatant.documentClass = Combatant;
  CONFIG.Combat.documentClass = Combat;
  CONFIG.Combat.initiative.formula = "1d6";
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "dop-foundry-quickstart", Sheet,
    {types: ["character"], makeDefault: true, label: "Personaggio quickstart"});
});
