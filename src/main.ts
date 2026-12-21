import { createGame } from './game/createGame';
import { protectGameGestures } from './platform/gameGestures';
import './ui/shell.css';
import './ui/inventory.css';
import './ui/treasure.css';
import './ui/house.css';
import './ui/crafting.css';
import './ui/shop.css';
import './ui/challenge.css';
import './ui/reading.css';
import './ui/math.css';
import './ui/village.css';
import { mathDebug } from './ui/mathDebug';

const parent = document.querySelector<HTMLElement>('#game');
const status = document.querySelector<HTMLElement>('#boot-status');

if (!parent || !status) {
  throw new Error('Le conteneur du jeu est introuvable.');
}

parent.dataset.state = 'loading';
status.textContent = 'Chargement…';
const disposeGestures = protectGameGestures(document.querySelector<HTMLElement>('#app')!);

function showError(message: string): void {
  if (parent && status) {
    parent.dataset.state = 'error';
    status.textContent = message;
  }
}

let disposeGame: (() => void) | undefined;
try {
  const params = new URLSearchParams(location.search);
  if (params.get('debug') === '1' && params.get('math') === '1') {
    disposeGame = mathDebug();
  } else disposeGame = createGame(
    parent,
    () => {
      parent.dataset.state = 'ready';
      status.textContent = 'Le terrain est prêt.';
    },
    showError,
  );

  if (import.meta.hot) {
    import.meta.hot.accept();
  }
} catch (error: unknown) {
  showError('Impossible de démarrer l’affichage. Essaie de recharger la page.');
  console.error(error);
}

if (import.meta.hot) import.meta.hot.dispose(() => {
  disposeGestures();
  disposeGame?.();
});
