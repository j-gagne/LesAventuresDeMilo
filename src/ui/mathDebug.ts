import { mathFamilies, type MathFamily } from '@j-gagne/milo-learning-engine';
import { schoolCatalog } from '../domain/challenge';
import program from '../content/school.json';
import { ChallengePanel } from './challenge';
import { assetUrl } from '../platform/assetUrl';
import kit from '../../art/incoming/pnj-v2/manifest.json';

const labels: Record<MathFamily, string> = {
  ORDER_NUMBERS: 'Ordonner', MISSING_NUMBER: 'Nombre manquant', HEAR_NUMBER: 'Nombre entendu',
  COUNT: 'Dénombrer', COMPARE: 'Comparer', NEIGHBOR: 'Avant ou après', ADD: 'Addition', SUBTRACT: 'Soustraction',
};

// Aucun démarrage de Phaser, du dépôt de sauvegarde ou de la progression en mode essai.
export function mathDebug() {
  const catalog = schoolCatalog(program);
  const panel = new ChallengePanel(() => {});
  const menu = document.createElement('main');
  menu.id = 'math-debug';
  const title = document.createElement('h1');
  title.textContent = 'Maths · Essais sans sauvegarde';
  const link = document.createElement('a');
  link.href = './';
  link.textContent = 'Retour au village';
  menu.append(title);
  const art = kit.characters.find(c => c.id === 'za')!;
  const guide = { name: art.name, portrait: assetUrl('assets/characters/pnj/' + art.portrait, import.meta.env.BASE_URL) };
  let last = '';
  for (const family of mathFamilies) {
    const button = document.createElement('button');
    button.dataset.family = family;
    button.textContent = labels[family];
    button.onclick = () => {
      const exercise = catalog.math(Math.floor(Math.random() * 4294967296), last, family);
      if (!exercise) { title.textContent = 'Exercice indisponible pour ces semaines.'; return; }
      last = exercise.id;
      void panel.openMath(guide, exercise);
    };
    menu.append(button);
  }
  menu.append(link);
  document.querySelector<HTMLElement>('#app')!.hidden = true;
  document.body.append(menu);
  return () => { menu.remove(); panel.destroy(); };
}
