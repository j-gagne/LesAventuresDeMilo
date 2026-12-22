import { slots } from '../content/tornMap';
import { action, el } from './villageArt';
import type { Narration } from './narration';

export function assembly(root:HTMLElement,steps:string[],voice:Narration,save:(id:string)=>Promise<boolean>,close:()=>void) {
  const board=el('div','','piece-grid board'), tray=el('div','','piece-grid tray');
  const panel=el('div','','assembly');
  const head=el('div','','puzzle-head');
  const prompt=el('strong');
  const say=(text:string)=>{prompt.textContent=text;voice.speak(text);};
  head.append(prompt,action('🔊',()=>voice.speak(prompt.textContent!)));
  panel.append(head,tray,board);
  root.replaceChildren(panel);
  const marks=['☀','☾','✿','◆'];
  const cells=slots.map((_,i)=>{
    const cell=el('div',marks[i]!, 'piece-cell');
    board.append(cell);
    return cell;
  });
  let busy=false;
  function finish() {
    if (tray.childElementCount) return;
    board.classList.add('whole');
    tray.replaceChildren(action('Retourner jouer',close,'green'));
    say('Une étoile mystérieuse ! Va la montrer à Za.');
  }
  say('Glisse chaque morceau sur le même dessin.');
  for (const i of [2,0,3,1]) {
    const slot=slots[i]!,cell=cells[i]!;
    const piece=el('div',marks[i]!, 'map-piece');
    piece.dataset.piece=String(i);
    piece.style.backgroundPosition=(i%2?'right':'left')+' '+(i<2?'top':'bottom');
    const place=()=>{
      piece.style.gridArea='';
      cell.replaceChildren(piece);
      piece.classList.add('placed');
      piece.onpointerdown=null;
      cell.classList.remove('hint');
    };
    if (steps.includes(slot)) { place(); continue; }
    piece.style.gridArea=String(Math.floor(tray.childElementCount/2)+1)+' / '+(tray.childElementCount%2+1);
    tray.append(piece);
    piece.onpointerdown=e=>{
      if (busy) return;
      busy=true;
      piece.setPointerCapture(e.pointerId);
      const start=piece.getBoundingClientRect();
      const goal=cell.getBoundingClientRect();
      piece.style.zIndex='2';
      piece.onpointermove=m=>{
        piece.style.transform='translate('+(m.clientX-e.clientX)+'px,'+(m.clientY-e.clientY)+'px)';
      };
      const reset=()=>{
        piece.style.transform=piece.style.zIndex='';
        piece.onpointermove=piece.onpointercancel=piece.onpointerup=null;
      };
      piece.onpointercancel=()=>{reset();busy=false;};
      piece.onpointerup=async up=>{
        reset();
        const dx=start.left+up.clientX-e.clientX-goal.left;
        const dy=start.top+up.clientY-e.clientY-goal.top;
        if (Math.hypot(dx,dy)<goal.width*0.72) {
          if (await save(slot)) { place(); finish(); }
          else say('Essaie encore de poser le morceau.');
        } else {
          cell.classList.add('hint');
          say('Regarde la case dorée !');
        }
        busy=false;
      };
    };
  }
  finish();
}
