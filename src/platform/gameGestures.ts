/** Le navigateur garde ses gestes hors du jeu; les commandes restent des Pointer Events. */
export function protectGameGestures(surface: HTMLElement): () => void {
  const abort = new AbortController();
  const options = { capture: true, passive: false, signal: abort.signal };
  let gameTouchActive = false;
  let gameGestureActive = false;
  const belongsToGame = (target: EventTarget | null): boolean => target instanceof Node && surface.contains(target);
  const cancel = (event: Event): void => { if (event.cancelable) event.preventDefault(); };
  const touch = (event: TouchEvent): void => {
    // Touch.target reste le point de départ, même quand le doigt quitte la surface.
    // Les contacts mélangés (joystick + UI) doivent aussi empêcher un pincement de page.
    const active = Array.from(event.touches).some((point) => belongsToGame(point.target));
    const changed = Array.from(event.changedTouches).some((point) => belongsToGame(point.target));
    if (active || changed || belongsToGame(event.target)) cancel(event);
    gameTouchActive = active;
  };
  for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const) {
    document.addEventListener(name, touch, options);
  }
  // Safari peut adresser un geste à un ancêtre commun plutôt qu'au canvas.
  const gesture = (event: Event): void => {
    if (event.type === 'gesturestart') gameGestureActive = gameTouchActive || belongsToGame(event.target);
    if (gameGestureActive || gameTouchActive || belongsToGame(event.target)) cancel(event);
    if (event.type === 'gestureend') gameGestureActive = false;
  };
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(name, gesture, options);
  for (const name of ['contextmenu', 'selectstart', 'dragstart', 'dblclick']) surface.addEventListener(name, cancel, options);
  // Molette/trackpad : pas de défilement ni de pincement converti en Ctrl+wheel dans le jeu.
  surface.addEventListener('wheel', cancel, options);
  const reset = (): void => { gameTouchActive = false; gameGestureActive = false; };
  window.addEventListener('blur', reset, { signal: abort.signal });
  window.addEventListener('pagehide', reset, { signal: abort.signal });
  document.addEventListener('visibilitychange', reset, { signal: abort.signal });
  // Aucun stopPropagation : pointerId, capture et contacts simultanés restent intacts.
  return () => abort.abort();
}
