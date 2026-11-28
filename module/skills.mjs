export const ATTRIBUTES = [
  { id: "strength", label: "Forza" },
  { id: "agility", label: "Agilità" },
  { id: "intellect", label: "Intelletto" },
  { id: "empathy", label: "Empatia" }
];

export const SKILLS = [
  { id: "rangedCombat", label: "Combattimento a distanza", attribute: "agility", kind: "base" },
  { id: "meleeCombat", label: "Combattimento corpo a corpo", attribute: "strength", kind: "base" },
  { id: "dexterity", label: "Destrezza", attribute: "agility", kind: "base" },
  { id: "evasion", label: "Elusione", attribute: "agility", kind: "base" },
  { id: "perception", label: "Percezione", attribute: "intellect", kind: "base" },
  { id: "persuasion", label: "Persuasione", attribute: "empathy", kind: "base" },
  { id: "sensitivity", label: "Sensibilità", attribute: "empathy", kind: "base" },
  { id: "survival", label: "Sopravvivenza", attribute: "intellect", kind: "base" },
  { id: "endurance", label: "Tempra", attribute: "strength", kind: "base" },
  { id: "knowledge", label: "Conoscenza", attribute: "intellect", kind: "advanced" },
  { id: "computing", label: "Informatica", attribute: "intellect", kind: "advanced" },
  { id: "mutants", label: "Mutanti", attribute: "intellect", kind: "advanced" },
  { id: "paranormal", label: "Poteri paranormali", attribute: "empathy", kind: "advanced" },
  { id: "firstAid", label: "Pronto soccorso", attribute: "intellect", kind: "advanced" },
  { id: "science", label: "Scienza", attribute: "intellect", kind: "advanced" },
  { id: "technology", label: "Tecnologia", attribute: "intellect", kind: "advanced" }
];

