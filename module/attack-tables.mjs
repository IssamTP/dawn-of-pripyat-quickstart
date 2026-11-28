const miss = "Colpo a vuoto.";
const critical = "Tira 3d6 sulla tabella dei colpi critici.";
const opportunity = "Il colpo manca. Il bersaglio può effettuare un attacco di opportunità.";

function fauna(firstDamage, secondDamage) {
  return [[5, miss], [8, firstDamage + " PF."], [12, secondDamage + " PF."],
    [14, "Il bersaglio cade a terra. Infligge 2 PF o fa cadere l’arma dalla mano del bersaglio."],
    [16, critical], [17, miss], [18, opportunity]];
}
export const attacks = {
  tiger: fauna(2, 3),
  bear: fauna(2, 2),
  wildlife: fauna(1, 2),
  vurdalak: [[5, miss], [12, "1 PF, oppure 2 PF se armato."],
    [14, "Morso: 2 PF e 1 Eridazione. Il Vurdalak recupera 1 PF. Gli avversari hanno −1 in combattimento nel prossimo turno."],
    [16, critical], [17, miss], [18, opportunity]],
  swallower: [[3, miss], [5, "Urlo: 2 PS."], [7, "Artigliata: 3 PF. " + critical],
    [8, "Artigliata: 3 PF e 1 Eridazione."], [11, "Artigliata: 3 PF."],
    [12, "Morso: 3 PF e 1 Eridazione."], [14, "Morso: 4 PF e 2 Eridazione."],
    [16, "Morso: 3 PF. " + critical], [17, miss], [18, opportunity]]
};
