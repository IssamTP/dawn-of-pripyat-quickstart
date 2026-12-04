export async function addKraeWalls() {
  if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
  const source = `Compendium.${game.system.id}.scene.Scene.KraeBuilding0001`;
  let original;
  for (const scene of game.scenes) {
    if (scene._stats.compendiumSource !== source || scene.walls.size || scene.getFlag("world", "dopKraeWallsVersion")) continue;
    original ??= await fromUuid(source);
    if (!original?.walls.size || scene.width !== original.width || scene.height !== original.height ||
        scene.padding !== original.padding || scene.shiftX !== original.shiftX || scene.shiftY !== original.shiftY) continue;
    const level = scene.levels.get("defaultLevel0000");
    if (level?.background.src !== original.levels.get("defaultLevel0000").background.src) continue;
    if (["offsetX", "offsetY", "rotation", "scaleX", "scaleY", "anchorX", "anchorY", "fit"]
        .some(key => level.textures[key] !== original.levels.get(level.id).textures[key])) continue;
    await scene.update({walls: original.walls.map(wall => wall.toObject()), "flags.world.dopKraeWallsVersion": 1});
  }
}
