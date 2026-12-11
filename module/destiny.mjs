import {dicePoolMarkup} from "./dice.mjs";

const pending = new Set();

export function destinyFlags(actor, roll, allowed) {
  if (!allowed || actor.type !== "character" || roll.dice[0].results.every(die => die.result === 6)) return {};
  return {[game.system.id]: {destiny: "available"}};
}

function canReroll(message) {
  const hit = message.getFlag(game.system.id, "weaponHit");
  return message.isAuthor && message.isContentVisible && !hit?.prepared && !hit?.resolved &&
    message.getFlag(game.system.id, "destiny") === "available";
}

export function renderDestiny(message, element) {
  if (!canReroll(message)) return;
  const content = element.querySelector(".message-content");
  if (!content) return;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Usa il Destino";
  button.addEventListener("click", async () => {
    if (pending.has(message.id) || !canReroll(message)) return;
    pending.add(message.id);
    button.disabled = true;
    try {
      const initial = message.rolls[0].dice[0].results;
      const kept = initial.filter(die => die.result === 6).length;
      const roll = await new Roll((initial.length - kept) + "d6").evaluate();
      const results = roll.dice[0].results;
      const successes = kept + results.filter(die => die.result === 6).length;
      const cost = results.some(die => die.result === 1) ? " · +1 Eridazione da segnare sulla scheda" : "";
      const summary = dicePoolMarkup(roll, {label: "Destino · dadi ritirati"});
      if (!canReroll(message)) return;
      await message.update({
        rolls: [...message.rolls, roll].map(r => r.toJSON()),
        flavor: message.flavor + summary + `<p>6 conservati: ${kept} · Successi finali: ${successes}${cost}</p>`,
        [`flags.${game.system.id}.destiny`]: "used"
      });
    } catch (error) {
      console.error("Quickstart | Destino", error);
      ui.notifications.error("Rilancio del Destino non riuscito.");
    } finally {
      pending.delete(message.id);
      button.disabled = false;
    }
  });
  content.append(button);
}
