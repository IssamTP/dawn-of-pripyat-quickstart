// Foundry migrated the unversioned 0.2.4 scenes to levels without backgrounds.
const sceneImages = {
  PripyatCity00001: "pripyat.webp",
  KraeBuilding0001: "palazzo-krae.webp"
};

export async function restoreSceneBackgrounds() {
  if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
  const system = game.system.id;
  for (const scene of game.scenes) {
    const source = scene._stats.compendiumSource;
    const prefix = `Compendium.${system}.scene.Scene.`;
    if (!source?.startsWith(prefix)) continue;
    const id = source.slice(prefix.length);
    if (!Object.hasOwn(sceneImages, id)) continue;
    const level = scene.levels.get("defaultLevel0000");
    if (!level || level.background.src || level.getFlag(system, "backgroundRestored")) continue;
    const image = `systems/${system}/assets/scene/${sceneImages[id]}`;
    if (scene.thumb !== image) continue;
    await level.update({"background.src": image, [`flags.${system}.backgroundRestored`]: true});
  }
}
