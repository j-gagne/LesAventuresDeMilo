import { journey, progress } from '../domain/journey';
import { maxBytes, parseArchive, type Archive } from '../domain/portableSave';
import { replaceGame, type snapshot } from '../services/saveRepository';
import { action, el } from './villageArt';

function fileFor(current: Archive) {
  const date = new Date(current.exportedAt);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString();
  const name = 'Milo-' + local.slice(0, 10) + '-' + local.slice(11, 19).replaceAll(':', '') + '.json';
  return new File([JSON.stringify(current)], name, { type: 'application/json' });
}

function download(file: File) {
  const link = el('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function comparison(current: Archive, next: Archive, source: string) {
  const table = el('table');
  function values(a: Archive) {
    const s = a.data.game, j = journey(s);
    return [new Date(a.exportedAt).toLocaleString('fr-CA'), progress(j.xp).number, j.xp, s.coins, j.completed.length];
  }
  const before = values(current), after = values(next);
  const header = table.createTHead().insertRow();
  header.append(el('th', 'Ma partie'), el('th', 'Actuelle'), el('th', source));
  const body = table.createTBody();
  ['Date de sauvegarde', 'Niveau', 'Étoiles', 'Pièces', 'Missions terminées'].forEach((label, i) => {
    body.insertRow().append(el('th', label), el('td', String(before[i])), el('td', String(after[i])));
  });
  return table;
}

export function settingsPanel(capture: () => ReturnType<typeof snapshot>, back: () => void) {
  const root = el('div', '', 'save-settings');
  const status = el('p', 'Préparation de la partie…');
  status.setAttribute('role', 'status');
  root.append(el('h2', 'Ma partie'), status);
  void capture().then(preview => {
    const { current, backup } = preview;
    // Préparer le fichier pendant la pause pour appeler share directement dans le geste tactile.
    const file = fileFor(current);
    function show(...nodes: HTMLElement[]) {
      status.replaceChildren();
      root.replaceChildren(...nodes, status);
      root.scrollTop = 0;
    }
    function classic() {
      try {
        download(file);
        status.textContent = 'Téléchargement demandé. Vérifie le fichier dans Téléchargements.';
      } catch { status.textContent = 'Téléchargement impossible sur cet appareil.'; }
    }
    async function send() {
      if (file.size > maxBytes) {
        status.textContent = 'Partie trop volumineuse pour le transfert.';
        return;
      }
      const files = [file];
      try {
        if (!navigator.canShare?.({ files }) || !navigator.share) return classic();
        await navigator.share({ files });
        status.textContent = 'Partage terminé. Vérifie que le fichier a été enregistré.';
      } catch (error) {
        status.replaceChildren(error instanceof DOMException && error.name === 'AbortError' ?
          'Partage annulé. ' : 'Partage indisponible. ', action('Télécharger le fichier', classic));
      }
    }
    const exportButton = () => action('Exporter ma partie', () => void send(), 'green');

    function confirm(next?: Archive) {
      const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
      const input = el('input');
      input.inputMode = 'numeric';
      input.maxLength = 2;
      input.autocomplete = 'off';
      const label = el('label', 'Pour un adulte · ' + a + ' × ' + b + ' = ');
      label.append(input);
      const submit = action(next ? 'Remplacer ma partie' : 'Effacer et recommencer', () => {
        if (input.value !== String(a * b) || submit.disabled) return;
        submit.disabled = true;
        show(el('h2', 'Sauvegarde en cours…'));
        void replaceGame(preview, next?.data).then(() => location.reload()).catch(error => {
          show(el('h2', 'Partie conservée'), el('p', error instanceof Error && error.message.startsWith('Partie') ?
            error.message : 'Écriture impossible. Vérifie l’espace disponible.'), action('Retour au profil', back));
        });
      }, 'danger');
      submit.disabled = true;
      input.oninput = () => { submit.disabled = input.value !== String(a * b); };
      show(el('h2', 'Confirmation parentale'), el('p', 'La partie actuelle deviendra la seule copie de secours locale.'),
        label, row(action('Annuler', menu), submit));
    }
    function row(...buttons: HTMLElement[]) {
      const group = el('div', '', 'save-actions');
      group.append(...buttons);
      return group;
    }
    function compare(next: Archive, source: string) {
      show(comparison(current, next, source), row(action('Annuler', menu), action('Continuer', () => confirm(next))));
    }
    function reset() {
      show(el('h2', 'Nouvelle partie'), el('p', 'Tout recommencer, y compris les exercices et les récompenses ?'),
        el('p', 'Garde d’abord une copie dans Fichiers.'), exportButton(),
        row(action('Annuler', menu), action('Oui, recommencer', () => confirm(), 'danger')));
    }
    function menu() {
      const picker = el('input');
      picker.type = 'file';
      picker.accept = '.json,application/json';
      picker.hidden = true;
      picker.onchange = async () => {
        const selected = picker.files?.[0];
        picker.value = '';
        if (!selected) return;
        try {
          if (selected.size > maxBytes) throw Error('Fichier trop volumineux');
          const imported = parseArchive(await selected.text());
          if (picker.isConnected) compare(imported, 'Importée');
        } catch (error) {
          if (picker.isConnected) status.textContent = error instanceof Error &&
            ['Version de sauvegarde non prise en charge', 'Fichier trop volumineux'].includes(error.message)
            ? error.message : 'Fichier invalide. Ta partie est conservée.';
        }
      };
      const buttons = row(exportButton(), action('Importer une partie', () => picker.click()));
      const recovery = row(action('Nouvelle partie', reset, 'danger'));
      if (backup) recovery.append(action('Restaurer la copie de secours', () => compare(backup, 'Secours')));
      show(el('h2', 'Ma partie'), buttons, recovery, action('Retour au profil', back), picker);
    }
    menu();
  }).catch(() => root.replaceChildren(el('p', 'Partie inaccessible ou incompatible. Recharge la page.'), action('Retour au profil', back)));
  return root;
}
