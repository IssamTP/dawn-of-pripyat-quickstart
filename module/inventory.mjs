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

const itemChecks = [
  ["Pistola semiautomatica", "rangedCombat", 0, undefined, {damage: 2, critical: 2}],
  ["AK47 migliorato", "rangedCombat", 0, undefined, {damage: 3, critical: 2}],
  ["AN-94 Nikonov migliorato", "rangedCombat", 0, undefined, {damage: 3, critical: 2}],
  ["SMG pesante", "rangedCombat", 0, undefined, {damage: 2, critical: 2}],
  ["Coltello da guerra/machete", "meleeCombat", 0, undefined, {damage: 1, critical: 2}],
  ["Coltello", "meleeCombat", 0, undefined, {damage: 2, critical: 2}],
  ["Tirapugni", "meleeCombat", 0, undefined, {damage: 2, critical: 3}],
  ["Kit di pronto soccorso", "firstAid", 2],
  ["Kit Trauma", "firstAid", 2],
  ["Binocolo", "perception", 1],
  ["Attrezzi base per riparazioni", "technology", 0],
  ["Pezzi di ricambio base", "technology", -2, "senza attrezzi"],
  ["Silenziatore per pistole", "rangedCombat", -1, "oltre la distanza corta"]
];

export function inventoryChecks(inventory = "") {
  const names = new Set(inventory.split("\n").map(line =>
    line.split("(")[0].trim().replace(/\.$/, "").toLowerCase()));
  return itemChecks.filter(([name]) => names.has(name.toLowerCase()))
    .map(([name, skill, bonus, condition, weapon]) => ({
      name, skill, bonus, condition, weapon, modifierLabel: bonus > 0 ? "+" + bonus : bonus || ""
    }));
}
