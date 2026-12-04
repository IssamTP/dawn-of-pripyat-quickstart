// Earlier character sheets kept equipment and talents in the same notes field.
export function migrateCharacterInventory(source) {
  if (source.inventory != null || typeof source.notes !== "string") return source;
  const heading = /^EQUIPAGGIAMENTO:[ \t]*$/im.exec(source.notes);
  if (!heading) return source;
  const before = source.notes.slice(0, heading.index).trimEnd();
  const after = source.notes.slice(heading.index + heading[0].length).trimStart();
  const nextSection = /^POTERE PARANORMALE:/im.exec(after);
  const equipment = nextSection ? after.slice(0, nextSection.index) : after;
  const remainder = nextSection ? after.slice(nextSection.index) : "";
  source.inventory = equipment.split(/\r?\n/).map(line => line.trim())
    .filter(Boolean).map(line => line.replace(/^Armi:\s*/i, "")
      .replace(/\), (?=Smg pesante\b)/i, ").\n")
      .replace("Torcia a pile, Abiti (da 50 ₽), Radio,", "Torcia a pile\nAbiti (da 50 ₽)\nRadio,"))
    .join("\n");
  source.notes = [before, remainder].filter(Boolean).join("\n");
  return source;
}
