import {inventoryChecks} from "./inventory.mjs";
import {attacks} from "./attack-tables.mjs";
import {rollCheck, rollTableAttack} from "./rolls.mjs";

export function tableAttackLabel(attack) {
  return attack === "swallower" ? "Attacco · 3d6 (2 attacchi per turno)" : "Attacco · 3d6";
}

export function tokenAttacks(actor) {
  if (!actor?.isOwner) return [];
  const data = actor.system;
  if (actor.type === "encounter" && Object.hasOwn(attacks, data.attack)) {
    return [{name: tableAttackLabel(data.attack), table: true}];
  }
  if (!["encounter", "character"].includes(actor.type)) return [];
  // NPC profiles list their equipment in sentences, character inventories use one item per line.
  const inventory = actor.type === "character" ? data.inventory
    : data.notes.split(/[.\n]/).map(line => line.split("·")[0].trim()).join("\n");
  return inventoryChecks(inventory).filter(item =>
    (item.skill === "meleeCombat" || item.skill === "rangedCombat") && !item.condition);
}

export function renderTokenAttacks(hud, element) {
  element.querySelector(".dop-quickstart-token-attacks")?.remove();
  const token = hud.object;
  const actions = tokenAttacks(token?.actor);
  if (!actions.length) return;
  const bar = document.createElement("div");
  bar.className = "dop-quickstart-token-attacks";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "Attacchi rapidi");
  for (const action of actions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "control-icon";
    button.textContent = action.name;
    button.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) return;
      const current = tokenAttacks(token.actor).find(entry => entry.name === action.name);
      if (!current) return;
      button.disabled = true;
      try {
        if (current.table) await rollTableAttack(token.actor, token);
        else await rollCheck(token.actor, current.skill, {item: current, token});
      } catch (error) {
        console.error("Quickstart | Attacco dal token", error);
        ui.notifications.error("Impossibile eseguire il tiro di attacco.");
      } finally {
        button.disabled = false;
      }
    });
    bar.append(button);
  }
  element.append(bar);
}
