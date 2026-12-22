export const quest='torn-map';
export const fragments=[
  {id:'map.za',zone:'erables-village',name:'Za',x:0,y:0},
  {id:'map.garden',zone:'erables-village',name:'Jardin',x:2900,y:1856},
  {id:'map.river',zone:'berges-riviere',name:'Berges',x:67*32,y:50*32},
  {id:'map.orchard',zone:'prairie-sauvage',name:'Verger',x:17.5*32,y:57*32},
];
export const slots=fragments.map(f=>'piece.'+f.id);
export const instructions=[
  'Va voir Za au village. Réussis son défi pour recevoir le premier morceau !',
  'Cherche un morceau près du jardin du village.',
  'Cherche un morceau près du quai est, aux berges de la rivière.',
  'Cherche un morceau dans le verger de la prairie.',
  'Assemble les quatre morceaux dans ton carnet !',
  'Un drôle de symbole ! Retourne voir Za au village.',
];
