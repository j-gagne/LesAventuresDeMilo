export const challengeXP = 10;
export interface Level {
  threshold: number;
  title?: string;
  coins?: number;
  furniture?: string;
  gift?: 'flo' | 'za' | 'both';
}
export const levels: readonly Level[] = [
  { threshold: 0 },
  { threshold: 50, coins: 10 },
  { threshold: 120, furniture: 'plant' },
  { threshold: 210, title: 'Chercheur de trésors', coins: 20 },
  { threshold: 320, title: 'Ami des Érables', gift: 'flo', furniture: 'snow-globe' },
  { threshold: 450, furniture: 'table-lamp' },
  { threshold: 600, coins: 30 },
  { threshold: 770, title: 'Détective du village', gift: 'za', furniture: 'globe' },
  { threshold: 960, furniture: 'mini-fountain' },
  { threshold: 1170, furniture: 'maple-trophy' },
  { threshold: 1400, coins: 50 },
  { threshold: 1650, gift: 'flo', furniture: 'aquarium' },
  { threshold: 1920, furniture: 'minerals' },
  { threshold: 2210, coins: 60 },
  { threshold: 2520, gift: 'za', furniture: 'dinosaur' },
  { threshold: 2850, furniture: 'telescope' },
  { threshold: 3200, coins: 75 },
  { threshold: 3570, furniture: 'star-trophy' },
  { threshold: 3960, coins: 100 },
  { threshold: 4370, gift: 'both', furniture: 'gold-trophy' },
];

export const missions = [
  { id: 'axe', guide: 'za', title: 'Ma première hache', text: 'Va voir Za. Elle te donnera ta hache !', target: 'za', reward: 'Hache', icon: 'axe' },
  { id: 'pickaxe', guide: 'jo', title: 'Ma première pioche', text: 'Va voir Jo sur la place. Il te donnera ta pioche !', target: 'jo', reward: 'Pioche', icon: 'pickaxe' },
  { id: 'watering-can', guide: 'flo', title: 'Mon arrosoir', text: 'Retrouve Flo près du verger. Elle a un arrosoir pour toi !', target: 'flo', reward: 'Arrosoir', icon: 'watering-can' },
  { id: 'tree', guide: 'za', title: 'Mon premier arbre', text: 'Donne trois coups de hache sur un érable. Termine le défi si une étoile brille !', requires: 'axe', target: 'tree', reward: 'Bûches et branches', icon: 'log' },
  { id: 'vegetable', guide: 'flo', title: 'Mon premier légume', text: 'Au potager, arrose une pousse ou récolte un légume mûr.', requires: 'watering-can', target: 'vegetable', reward: 'Légume récolté', icon: 'carrot' },
  { id: 'chair', guide: 'pierre', title: 'Ma première chaise', text: 'Apporte quatre bûches à Pierre. Fabrique une chaise avec lui !', requires: 'tree', target: 'pierre', reward: 'Chaise', icon: 'chair' },
  { id: 'decorate', guide: 'sophie', title: 'Chez moi', text: 'Entre dans ta maison. Touche Décorer et place un meuble.', target: 'home', reward: 'Bouquet', icon: 'bouquet', bonus: 'bouquet' },
] as const;
export type Mission = typeof missions[number];
