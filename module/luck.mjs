export function readStrokeOfLuck(notes = "") {
  const match = /^\s*COLPO DI FORTUNA[ \t]*:[ \t]*(.+)$/im.exec(notes);
  if (!match) return null;
  const entry = match[1].trim();
  if (!entry) return null;
  const combined = /^(.+?)\s+[-–—]\s+(.+)$/.exec(entry);
  return combined ? {name: combined[1], effect: combined[2]} : {name: entry, effect: ""};
}

export async function showStrokeOfLuck(actor) {
  if (actor.type !== "character" || !actor.isOwner) return;
  const luck = readStrokeOfLuck(actor.system.notes);
  if (!luck) return;
  const card = document.createElement("section");
  const title = document.createElement("h4");
  title.textContent = `Colpo di Fortuna · ${luck.name}`;
  card.append(title);
  if (luck.effect) {
    const effect = document.createElement("p");
    effect.textContent = luck.effect;
    card.append(effect);
  }
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({actor, token: actor.token}),
    content: card.outerHTML
  });
}
