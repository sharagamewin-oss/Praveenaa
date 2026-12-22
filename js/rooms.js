// The list of museum rooms, in door order. A room with load:null shows "opens soon…".
// Later phases only need to change a `load: null` to an import line like these.
export const ROOMS = [
  { id: 'gallery',   icon: '🖼️', name: 'Memory Gallery',      load: () => import('./gallery.js').then((m) => m.createGallery) },
  { id: 'letter',    icon: '💌', name: 'Letter Room',         load: () => import('./letterroom.js').then((m) => m.createLetterRoom) },
  { id: 'games',     icon: '⭐', name: 'Adventure Game Room', load: () => import('./gamesroom.js').then((m) => m.createGamesRoom) },
  { id: 'wish',      icon: '🪔', name: 'Wish Room',           load: null },
  { id: 'treasure',  icon: '🗝️', name: 'Treasure Room',       load: null },
  { id: 'chocolate', icon: '🍫', name: 'The Chocolate Room',  load: null },
  { id: 'sleepy',    icon: '🌙', name: 'The Sleepy Room',     load: null }
];
