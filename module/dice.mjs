export function dicePoolMarkup(roll, { label = "Dadi tirati", highlightOnes = false, tableOutcome } = {}) {
  const results = roll.dice.flatMap((die) => die.results).map((result) => result.result);
  const successes = results.filter((result) => result === 6).length;
  const hazards = results.filter((result) => result === 1).length;
  const faces = results.map((result) => {
    const successClass = !tableOutcome && !highlightOnes && result === 6 ? " is-success" : "";
    const hazardClass = highlightOnes && result === 1 ? " is-hazard" : "";
    const title = successClass ? " title=\"Successo\"" : hazardClass ? " title=\"Effetto negativo\"" : "";
    return `<span class="dop-die${successClass}${hazardClass}"${title}>${result}</span>`;
  }).join("");
  const outcome = tableOutcome ?? (highlightOnes
    ? `${hazards} risultato/i di rischio (1)`
    : `${successes} successi (6)`);
  return `<div class="dop-roll-dice"><small>${label} · ${results.length}d6</small><div class="dop-dice-faces">${faces}</div><small>${outcome}</small></div>`;
}
