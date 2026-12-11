import {dicePoolMarkup} from "./dice.mjs";

let resolving = false;
const flag = "weaponHit";

const countSixes = roll => roll?.dice[0]?.results.filter(die => die.result === 6).length ?? 0;
const escapeHTML = value => String(value).replace(/[&<>"']/g, char =>
  ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[char]);

export function weaponHit(actor, item, skillId) {
  if (!item?.weapon || item.skill !== skillId) return null;
  const targets = Array.from(game.user.targets ?? []);
  return {
    ...item.weapon, sourceUuid: actor.uuid,
    targetUuid: targets.length === 1 ? targets[0].document.uuid : null
  };
}

function attackSuccesses(message) {
  const initial = countSixes(message.rolls[0]);
  const rerolled = message.getFlag(game.system.id, "destiny") === "used" ? countSixes(message.rolls[1]) : 0;
  return initial + rerolled;
}

function canResolve(message) {
  const hit = message.getFlag(game.system.id, flag);
  return game.user.isGM && (!game.users?.activeGM || game.users.activeGM.id === game.user.id) &&
    message.isContentVisible && hit && !hit.resolved && attackSuccesses(message) > 0;
}

function targetResources(actor) {
  return {armor: actor.system.armor, hp: actor.system.hp.value, sanity: actor.system.sanity.value};
}

async function prepareHit(message, hit) {
  const targets = Array.from(canvas.scene?.tokens ?? [])
    .filter(token => ["character", "encounter"].includes(token.actor?.type) && token.actor.uuid !== hit.sourceUuid);
  if (!targets.length) return ui.notifications.warn("Aggiungi alla scena il token del bersaglio.");
  const gmTargets = Array.from(game.user.targets ?? []);
  const selected = gmTargets.length === 1 ? gmTargets[0].document.uuid : hit.targetUuid;
  const options = targets.map(token =>
    `<option value="${escapeHTML(token.uuid)}"${token.uuid === selected ? " selected" : ""}>${escapeHTML(token.name)}</option>`).join("");
  const successes = attackSuccesses(message);
  const scope = game.system.id;
  const destiny = message.getFlag(scope, "destiny");
  const dialog = foundry.applications.api.DialogV2;
  const choice = await dialog.input({
    window: {title: "Risolvi il colpo"},
    content: `<p>Danno base ${hit.damage} · Critico ${hit.critical} successi extra. Verifica eventuali difese o capacità, come Colpo di striscio, prima di tirare l’armatura.</p>
      <label>Bersaglio <select name="target" required><option value="">Scegli un token</option>${options}</select></label>
      <label>Successi dopo la difesa <input name="successes" type="number" min="1" max="${successes}" value="${successes}" required></label>
      <label>Successi spesi in danni extra <input name="extra" type="number" min="0" max="${successes - 1}" value="0" required></label>
      <label><input name="critical" type="checkbox"> Infliggi una ferita critica, se consentito</label>`,
    ok: {label: "Verifica l’armatura"}, rejectClose: false, modal: true
  });
  if (!choice) return;
  const token = targets.find(candidate => candidate.uuid === choice.target);
  const target = token?.actor;
  const finalSuccesses = Number(choice.successes);
  const extra = Number(choice.extra);
  const critical = Boolean(choice.critical);
  if (!target || !Number.isInteger(finalSuccesses) || finalSuccesses < 1 || finalSuccesses > successes ||
      !Number.isInteger(extra) || extra < 0 || extra + (critical ? hit.critical : 0) > finalSuccesses - 1) {
    return ui.notifications.warn("Controlla il bersaglio e i successi extra disponibili.");
  }
  if (message.getFlag(scope, "destiny") !== destiny) {
    return ui.notifications.warn("Il Destino ha cambiato il tiro. Riapri la risoluzione del colpo.");
  }

  const before = targetResources(target);
  const armorRoll = before.armor ? await new Roll(`${before.armor}d6`).evaluate() : null;
  const damage = hit.damage + extra;
  const absorbed = Math.min(damage, countSixes(armorRoll));
  const suffered = damage - absorbed;
  const losesSanity = target.type === "character" || target.system.sanity.max > 0;
  const after = {
    hp: Math.max(0, before.hp - suffered),
    armor: before.armor - absorbed,
    sanity: losesSanity ? Math.max(0, before.sanity - suffered - Number(critical)) : before.sanity
  };
  const summary = `<p>${escapeHTML(token.name)} · ${damage} danni · ${absorbed} assorbiti</p>`
    + (armorRoll ? dicePoolMarkup(armorRoll, {label: "Resistenza dell’armatura"}) : "")
    + `<p>PF ${before.hp} → ${after.hp} · Armatura ${before.armor} → ${after.armor}`
    + (losesSanity ? ` · PS ${before.sanity} → ${after.sanity}` : "") + "</p>"
    + (critical ? "<p>Ferita critica da risolvere con la tabella del quickstart.</p>" : "");
  const confirmed = await dialog.confirm({
    window: {title: "Conferma gli effetti del colpo"}, content: summary,
    yes: {label: "Applica"}, no: {label: "Annulla"}, rejectClose: false, modal: true
  });
  if (!confirmed) return;
  if (message.getFlag(scope, "destiny") !== destiny) {
    return ui.notifications.warn("Il Destino ha cambiato il tiro. Riapri la risoluzione del colpo.");
  }
  return {targetUuid: token.uuid, before, after, summary, armorRoll: armorRoll?.toJSON() ?? null};
}

async function applyHit(message, hit, prepared) {
  const scope = game.system.id;
  const token = await fromUuid(prepared.targetUuid);
  const target = token?.actor;
  if (!target) throw new Error("Il bersaglio non è più disponibile.");
  if (!target.getFlag(scope, "hitReceipts")?.[message.id]) {
    const current = targetResources(target);
    if (Object.keys(current).some(key => current[key] !== prepared.before[key])) {
      await message.update({[`flags.${scope}.${flag}.prepared`]: null});
      return ui.notifications.warn("Il bersaglio è cambiato. Riapri la risoluzione del colpo.");
    }
    await target.update({
      "system.hp.value": prepared.after.hp,
      "system.armor": prepared.after.armor,
      "system.sanity.value": prepared.after.sanity,
      [`flags.${scope}.hitReceipts.${message.id}`]: true
    });
  }
  const rolls = message.rolls.map(roll => roll.toJSON());
  if (prepared.armorRoll) rolls.push(prepared.armorRoll);
  await message.update({
    rolls, flavor: message.flavor + prepared.summary,
    [`flags.${scope}.${flag}`]: {...hit, prepared: null, resolved: true}
  });
}

export function renderWeaponHit(message, element) {
  if (!canResolve(message)) return;
  const content = element.querySelector(".message-content");
  if (!content) return;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Risolvi il colpo";
  button.addEventListener("click", async () => {
    if (resolving || !canResolve(message)) return;
    resolving = button.disabled = true;
    const scope = game.system.id;
    try {
      const hit = message.getFlag(scope, flag);
      const prepared = hit.prepared ?? await prepareHit(message, hit);
      if (!prepared) return;
      if (!hit.prepared) await message.update({[`flags.${scope}.${flag}.prepared`]: prepared});
      await applyHit(message, hit, prepared);
    } catch (error) {
      console.error("Quickstart | Risoluzione del colpo", error);
      ui.notifications.error("Risoluzione del colpo interrotta. Il master può riprovare dalla chat.");
    } finally {
      resolving = button.disabled = false;
    }
  });
  content.append(button);
}
