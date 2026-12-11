import {destinyFlags} from "./destiny.mjs";
import {SKILLS} from "./skills.mjs";
import {dicePoolMarkup} from "./dice.mjs";
import {attacks} from "./attack-tables.mjs";

export async function rollCheck(actor, skillId, {item, modifier = 0, token, allowDestiny = true} = {}) {
  const data = actor.system;
  const skill = SKILLS.find(s => s.id === skillId);
  if (!skill || (skill.kind === "advanced" && !data.skills[skill.id])) return;
  const pool = actor.type === "encounter" ? data.skills[skill.id]
    : data.attributes[skill.attribute] + data.skills[skill.id] + Number(data.security === skill.id);
  const dice = pool + modifier + (item?.bonus ?? 0);
  if (!Number.isSafeInteger(dice) || dice < 1) return ui.notifications.warn("La prova richiede almeno un dado.");
  const roll = await new Roll(dice + "d6").evaluate();
  await roll.toMessage({flags: destinyFlags(actor, roll, allowDestiny), speaker: ChatMessage.getSpeaker({actor, token}), flavor: [item?.name, skill.label, item?.condition, item?.modifierLabel].filter(Boolean).join(" · ") + dicePoolMarkup(roll)});
}

export async function rollTableAttack(actor, token) {
  const table = attacks[actor.system.attack];
  if (!table) return;
  const roll = await new Roll("3d6").evaluate();
  const [, outcome] = table.find(([upper]) => roll.total <= upper);
  const message = {speaker: ChatMessage.getSpeaker({actor, token}), flavor: outcome};
  if (actor.system.attack === "swallower") {
    message.flavor = "Attacco dell’Inghiottitore";
    message.content = dicePoolMarkup(roll, {tableOutcome: outcome});
  }
  await roll.toMessage(message);
}
