import kit from '../../art/incoming/maison/manifest.json';

export const cottage = { id: 'erables.milo', x: 848, y: 1860 };
export const room = { width: 480, height: 336, wall: 80, window: 112, step: 16, door: { x: 240, y: 112 } };
export const colors = {
  Vert: '#82933F', Bleu: '#548DB6', Rouge: '#BE4D48', Jaune: '#D9AC3F',
  Violet: '#9873AA', Rose: '#D68BA4', Crème: '#EBD8AD', Turquoise: '#4C9F98',
};
export type Color = keyof typeof colors;
const names: Record<string, string> = {
  'side-wall': 'Mur latéral', 'beam-wide': 'Poutre large', 'beam-narrow': 'Poutre fine',
  'wall-panel-b': 'Mur avec corniche', 'wall-panel-a': 'Mur crème', 'wall-trim': 'Moulure',
  'door-open': 'Porte ouverte', 'door-closed': 'Porte fermée', 'window-curtains': 'Rideaux',
  window: 'Fenêtre', 'door-frame': 'Encadrement', 'corner-b': 'Coin droit', 'corner-a': 'Coin gauche',
  'front-wall': 'Muret', threshold: 'Seuil', bed: 'Lit', 'chest-open': 'Coffre ouvert',
  'chest-closed': 'Mon coffre', nightstand: 'Table de chevet', chair: 'Chaise', table: 'Table',
  stool: 'Tabouret', bench: 'Banc', bookcase: 'Bibliothèque', wardrobe: 'Armoire',
  dresser: 'Commode', 'low-shelf': 'Petite étagère', 'rug-leaf': 'Tapis à feuilles',
  'rug-red': 'Tapis rouge', 'rug-yellow': 'Tapis jaune', 'rug-blue': 'Tapis bleu',
  plant: 'Plante', ivy: 'Lierre', daisies: 'Marguerites', succulent: 'Plante grasse',
  'floor-lamp': 'Lampadaire', lantern: 'Lanterne', 'table-lamp': 'Lampe', sconce: 'Applique',
  bouquet: 'Bouquet', painting: 'Tableau', clock: 'Horloge', books: 'Livres', aquarium: 'Aquarium',
  fossil: 'Fossile', minerals: 'Minéraux', dinosaur: 'Dinosaure', 'maple-trophy': 'Trophée érable',
  'star-trophy': 'Trophée étoile', 'silver-trophy': 'Trophée argent', 'gold-trophy': 'Trophée or',
  globe: 'Globe', boat: 'Bateau', 'snow-globe': 'Boule à neige', telescope: 'Télescope',
  'mini-fountain': 'Mini-fontaine',
};

function category(id: string, group: string) {
  if (id.startsWith('rug-')) return 'Tapis';
  if (['plant', 'ivy', 'daisies', 'succulent', 'bouquet'].includes(id)) return 'Plantes';
  if (['floor-lamp', 'lantern', 'table-lamp', 'sconce'].includes(id)) return 'Luminaires';
  if (id.includes('trophy')) return 'Trophées';
  if (id === 'window-curtains') return 'Décorations';
  if (group === 'rare') return 'Objets rares';
  if (group === 'architecture') return 'Architecture';
  return group === 'furniture' ? 'Mobilier' : 'Décorations';
}

// Hauteur du plateau au-dessus des pieds. Une décoration par support.
export const supports = new Map([['table', 32], ['nightstand', 24], ['low-shelf', 40], ['dresser', 48]]);
export const houseCatalog = kit.assets.map(asset => ({
  ...asset, name: names[asset.id] ?? 'Plancher ' + asset.id.slice(-1),
  category: category(asset.id, asset.category),
  movable: asset.id === 'window-curtains' || (asset.category !== 'architecture' && asset.id !== 'chest-open'),
}));
export const furnishing = new Map(houseCatalog.map(a => [a.id, a]));
export const chestId = 'chest-closed';
