import { createGame } from './game/createGame';
import './ui/shell.css';

const parent = document.querySelector<HTMLElement>('#game');
const status = document.querySelector<HTMLElement>('#boot-status');

if (!parent || !status) {
  throw new Error('Le conteneur du jeu est introuvable.');
}

parent.dataset.state = 'loading';
status.textContent = 'Chargement…';

function showError(message: string): void {
  if (parent && status) {
    parent.dataset.state = 'error';
    status.textContent = message;
  }
}

try {
  const dispose = createGame(
    parent,
    () => {
      parent.dataset.state = 'ready';
      status.textContent = 'La scène vide est prête.';
    },
    showError,
  );

  if (import.meta.hot) {
    import.meta.hot.accept();
    import.meta.hot.dispose(dispose);
  }
} catch (error: unknown) {
  showError('Impossible de démarrer l’affichage. Essaie de recharger la page.');
  console.error(error);
}
