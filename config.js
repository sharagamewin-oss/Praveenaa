// ============================================================
//  config.js  — EVERYTHING PERSONAL LIVES HERE. Edit freely!
//  Anything marked [EDIT] is a placeholder with friendly sample text.
// ============================================================
const q = (question, correct, wrong, note = '') => ({ question, options: [correct, ...wrong], answer: 0, note });
// (options are shuffled in the game; "answer: 0" just means the first one listed is correct)

export const CONFIG = {
  herName: 'Praveenaa M J',
  nickname: 'Praveenaa',                      // [EDIT] used in messages
  birthdayDate: '2027-04-01T00:00:00',        // local time; countdown skipped if passed
  age: 20,
  aprilFoolLine: 'No fooling, this surprise is real! 💙',

  // [EDIT] Long birthday letter (use \n for new lines)
  birthdayLetter: `Dear Praveenaa,\n\n[EDIT ME] Happy 20th birthday! You are adventurous, kind and endlessly magical. Write your real letter here in config.js — as long as you like.\n\nWith all my love,\nYour cousin 💙`,

  finalMessage: '[EDIT ME] May this year bring you hidden treasures, starry nights and all the chocolates in the world. 💙',
  ourFavouriteMemory: '[EDIT ME] Write the story of your favourite memory together here. It appears in the Treasure Room.',
  boatMessages: [               // fade in during the boat journey (edit/add)
    'The lake glows for you tonight, Praveenaa ✨',
    'Look: a sparkling snowy cave in the distance… ❄️',
    'Floating lanterns carry wishes up to the stars 🏮',
    'Look up: the stars spell out "you are loved" 💙',
    'The island is close. Something is waiting for you…'
  ],
  boatChestMessage: '[EDIT ME] You made it to the island! Here is a special birthday message just for you: you are one of the most wonderful people I know. 💙',
  treasureMessage: '[EDIT ME] Surprise! The treasure is YOU.',
  huntReward: '[EDIT ME] You found every hidden treasure, true adventurer! 🗝️👑',
  giftLine: 'Your real gift is on its way! Send me your Amazon link 💙',   // [EDIT]

  favourites: {  // used by quiz & can be shown elsewhere
    colours: 'Light blue and white', foods: 'Ferrero Rocher, Kinder Joy',
    loves: 'Harry Potter world, dogs, snowy villages, starry nights, dance and singing'
  },

  // Photos for the Memory Gallery. Put files in /assets. Missing files show a ✨ frame.
  photos: [
    { src: 'assets/photo1.jpg', caption: '[EDIT] Our first adventure' },
    { src: 'assets/photo2.jpg', caption: '[EDIT] That funny day' },
    { src: 'assets/photo3.jpg', caption: '[EDIT] Starry night memories' },
    { src: 'assets/photo4.jpg', caption: '[EDIT] Together again' }
  ],

  // Music slots (no lyrics anywhere). Missing files are simply silent.
  musicFile: 'assets/music.mp3',              // romantic instrumental
  celebrationFile: 'assets/celebration.mp3',  // final scene (louder)
  celebrationVolume: 0.9,

  // Quiz score + stars score >= this unlocks the reward message
  rewardScore: 120,
  rewardMessage: '🏆 Reward unlocked: you know yourself (and me) perfectly! [EDIT ME: add a special reward line]',

  hints: {      // shown by the 💡 button for the next unfinished room
    gallery: 'Walk to the 📸 doorway and tap it.', letter: 'The 💌 doorway holds a parchment for you.',
    games: 'Try all three games in the 🎮 room.', wish: 'Make three wishes at the 🪔 lamp doorway.',
    treasure: 'Finish gallery, letter, games and wish, then open the 🎁 chest.',
    boat: 'Walk right to the glowing lake and tap the 🚤 boat.',
    final: 'Everything is done! Tap the 🎆 doorway.', sleep: 'Optional: a nap in the 🛏️ room.', choc: 'Optional: grab chocolates in the 🍫 room.'
  },

  quizQuestions: [
    q('What is Praveenaa’s favourite aesthetic?', 'Vintage / Artistic world', ['Neon cyberpunk', 'Cottage-core farm', 'Gym-bro chic']),
    q('Favourite colours?', 'Light blue and white', ['Neon green and orange', 'Black and red', 'Brown and beige']),
    q('Her fashion style?', 'Minimalist and modern', ['Clown-core', 'Maximalist sequins', 'Pyjamas, always']),
    q('Dream destination?', 'A rich, royal palace', ['A noisy bus stand', 'A desert with no WiFi', 'A tiny leaky tent']),
    q('Her favourite interests?', 'Dance and singing', ['Competitive rock collecting', 'Watching paint dry', 'Tax paperwork']),
    q('Favourite kind of games?', 'Adventure games', ['Silent chess marathons', 'Tax filing simulator', 'Ludo rage-quits']),
    q('Which magical experience does she love most?', 'Discovering hidden treasures', ['Cleaning the attic', 'Waiting in queues', 'Doing homework']),
    q('Music she loves?', 'Romantic instrumental', ['Car-horn remix', 'Heavy metal screaming', 'Eternal silence']),
    q('Her favourite world?', 'Harry Potter', ['Office spreadsheets', 'Dinosaur farm', 'Cooking show kitchens']),
    q('Favourite animal?', 'Dogs', ['Angry geese', 'Cockroaches', 'Sleepy sloths']),
    q('Dream vacation?', 'Snow-covered villages', ['Volcano picnic', 'Traffic-jam tour', 'Hot desert marathon']),
    q('Favourite time of day?', 'Starry nights', ['5 AM alarm', 'Monday morning', 'Noon in peak summer']),
    q('What is her perfect birthday?', 'Sleeping all day, talking to nobody, with lots of chocolate', ['A 200-guest party', 'Running a marathon', 'A 3-hour speech']),
    q('Favourite treat?', 'Chocolates!!! (Ferrero Rocher, Kinder Joy)', ['Boiled spinach', 'Raw onions', 'Unsweetened tea']),
    q('A talent she wishes to learn?', 'Musical instruments', ['Juggling chainsaws', 'Speed-eating', 'Tightrope walking']),
    q('Her personality?', 'Adventurous', ['Never leaves the couch', 'Scared of snow', 'Allergic to fun']),
    // [EDIT] Your own memories — replace these 4 placeholders:
    q('[EDIT] A funny memory question about us?', 'The correct answer', ['Wrong A', 'Wrong B', 'Wrong C'], '[EDIT] Funny note shown after answering'),
    q('[EDIT] What did we always do together?', 'The correct answer', ['Wrong A', 'Wrong B', 'Wrong C'], '[EDIT] Memory note'),
    q('[EDIT] Our inside joke is about…?', 'The correct answer', ['Wrong A', 'Wrong B', 'Wrong C'], '[EDIT] Memory note'),
    q('[EDIT] Who always lost at our games?', 'The correct answer', ['Wrong A', 'Wrong B', 'Wrong C'], '[EDIT] Memory note')
  ]
};
