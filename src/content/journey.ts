import { sites, trail, trailTitle } from './tracks';
import { fragments, quest, slots } from './tornMap';
import type { ItemId } from './catalog';
import type { Tool } from './harvest';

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


export type Objective =
  | { kind: 'tool'; item: Tool }
  | { kind: 'harvest'; crop: 'tree' | 'vegetable' }
  | { kind: 'craft'; furniture: string }
  | { kind: 'decorate' }
  | { kind: 'dialogue'; id: string; message: string }
  | { kind: 'observe'; id: string }
  | { kind: 'piece'; id: string }
  | { kind: 'challenge'; id: string; action: string };

export type Unlock = { kind: 'area' | 'interaction' | 'event'; id: string };
type Prize = Pick<Level, 'coins' | 'furniture'>;
export interface Mission {
  id: string;
  adventure: string;
  guide: string;
  title: string;
  text: string;
  target: string;
  reward: string;
  icon: ItemId | 'chair' | 'bouquet';
  requires?: readonly string[];
  objectives: readonly Objective[];
  prize?: { automatic: Prize } | { choices: Readonly<Record<string, Prize>> };
  unlocks?: readonly Unlock[];
}

export const chapters = [
  { id: 'prologue', village: 'erables', title: 'Mes trois outils', requires: [] },
  { id: 'mystery', village: 'erables', title: 'Le mystère des Érables', requires: ['axe', 'pickaxe', 'watering-can'] },
];
export const adventures = [
  { id: 'tools', chapter: 'prologue', category: 'main' },
  { id: trail, chapter: 'mystery', category: 'main' },
  { id: quest, chapter: 'mystery', category: 'main' },
  { id: 'introduction', chapter: 'mystery', category: 'main' },
  { id: 'village', chapter: 'prologue', category: 'side' },
] as const;

export const missions: readonly Mission[] = [
  { id: 'axe', adventure: 'tools', guide: 'za', title: 'Ma première hache', text: 'Va voir Za. Elle te donnera ta hache !',
    target: 'za', reward: 'Hache', icon: 'axe', objectives: [{ kind: 'tool', item: 'axe' }] },
  { id: 'pickaxe', adventure: 'tools', guide: 'jo', title: 'Ma première pioche', text: 'Va voir Jo sur la place. Il te donnera ta pioche !',
    target: 'jo', reward: 'Pioche', icon: 'pickaxe', objectives: [{ kind: 'tool', item: 'pickaxe' }] },
  { id: 'watering-can', adventure: 'tools', guide: 'flo', title: 'Mon arrosoir', text: 'Retrouve Flo près du verger. Elle a un arrosoir pour toi !',
    target: 'flo', reward: 'Arrosoir', icon: 'watering-can', objectives: [{ kind: 'tool', item: 'watering-can' }] },
  { id: 'erables.intro', adventure: 'introduction', guide: 'za', title: 'Une nouvelle de Za',
    text: 'Retrouve Za sur la place et écoute ce qu’elle a découvert.', target: 'za',
    reward: 'Le début du mystère', icon: 'maple-leaves',
    objectives: [
      { kind: 'dialogue', id: 'za.tools', message: 'Milo ! Maintenant que tu as tes trois outils, tu es prêt pour une grande aventure !' },
      { kind: 'dialogue', id: 'za.map', message: 'J’ai trouvé un morceau de vieille carte près de la rivière. Je crois qu’elle cache un secret !' },
      { kind: 'dialogue', id: 'za.forest', message: 'Flo a aussi remarqué quelque chose d’étrange près de la forêt. Nous allons avoir besoin de ton aide.' },
    ], unlocks: [{ kind: 'event', id: 'erables.introduced' }] },
  { id: quest, adventure: quest, guide:'za', title:'La carte déchirée',
    text:'Rassemble les quatre morceaux de la carte.', target:'za', reward:'50 XP', icon:'treasure-map',
    objectives:[
      ...fragments.map(({id})=>({kind:'challenge' as const,id,action:id})),
      ...slots.map(id=>({kind:'piece' as const,id})),
      {kind:'dialogue',id:'map.end',message:'Bravo Milo ! Flo a vu quelque chose d’étrange. Va lui parler !'},
    ] },
  { id: trail, adventure: trail, guide:'flo', title:trailTitle, requires:[quest],
    text:'Suis la piste des empreintes.', target:'flo', reward:'50 XP', icon:'maple-leaves',
    objectives:[
      {kind:'dialogue',id:'tracks.start',message:'Milo, j’ai vu des empreintes près de la rivière ! Aide-moi à trouver qui les a laissées.'},
      ...sites.map(({id,family})=>family ? {kind:'challenge' as const,id,action:id} : {kind:'observe' as const,id}),
      {kind:'dialogue',id:'tracks.end',message:'Bravo Milo ! Ce signe ressemble à celui de ta carte. Va voir Émilie à la bibliothèque. Elle pourra nous aider !'},
    ] },
  { id: 'tree', adventure: 'village', guide: 'za', title: 'Mon premier arbre',
    text: 'Donne trois coups de hache sur un érable. Termine le défi si une étoile brille !',
    requires: ['axe'], target: 'tree', reward: 'Bûches et branches', icon: 'log', objectives: [{ kind: 'harvest', crop: 'tree' }] },
  { id: 'vegetable', adventure: 'village', guide: 'flo', title: 'Mon premier légume',
    text: 'Au potager, arrose une pousse ou récolte un légume mûr.',
    requires: ['watering-can'], target: 'vegetable', reward: 'Légume récolté', icon: 'carrot', objectives: [{ kind: 'harvest', crop: 'vegetable' }] },
  { id: 'chair', adventure: 'village', guide: 'pierre', title: 'Ma première chaise', text: 'Apporte quatre bûches à Pierre. Fabrique une chaise avec lui !',
    requires: ['tree'], target: 'pierre', reward: 'Chaise', icon: 'chair', objectives: [{ kind: 'craft', furniture: 'chair' }] },
  { id: 'decorate', adventure: 'village', guide: 'sophie', title: 'Chez moi', text: 'Entre dans ta maison. Touche Décorer et place un meuble.',
    target: 'home', reward: 'Bouquet', icon: 'bouquet', objectives: [{ kind: 'decorate' }], prize: { automatic: { furniture: 'bouquet' } } },
];

export const interlude = {
  event: 'erables.introduced',
  journal: 'Za t’a confié son secret. Tu peux explorer le village à ton rythme !',
  guide: 'za',
  message: 'Relève mon défi pour gagner ce morceau de carte. Retrouve les trois autres !',
};
