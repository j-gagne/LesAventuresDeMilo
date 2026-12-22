export const trail = 'tracks';
export const stone = 'tracks.stone';
export const trailTitle = 'Les empreintes mystérieuses';
function site(n: number, x: number, y: number, hint: string, family?: 'COUNT' | 'COMPARE') {
  return { id: 'tracks.' + n, name: 'Empreintes ' + n, zone: n <= 3 ? 'berges-riviere' : 'foret-erables',
    x: x * 32, y: y * 32, hint, family };
}

export const sites = [
  site(1, 70, 49, 'Cherche les empreintes près du quai est, aux berges de la rivière.', 'COUNT'),
  site(2, 75, 39, 'Remonte le sentier vers le nord des berges.'),
  site(3, 81, 47, 'Les traces tournent vers le village. Suis-les sur le sentier des berges !', 'COMPARE'),
  site(4, 47, 81, 'Traverse le village et entre dans la forêt. Suis le sentier vers le nord.'),
  site(5, 43, 68, 'Encore des traces ! Continue vers le nord dans la forêt.', 'COUNT'),
  { id: stone, name: 'Pierre mystérieuse', zone: 'foret-erables', x: 48*32, y: 51*32,
    hint: 'Quelque chose brille au bout de la piste, dans la forêt !', family: undefined },
];
