// =====================================================================
//  config.js  —  ALL personal content lives here.
//  Edit the text between the quotes. Every placeholder works as-is,
//  so the site never breaks if you leave something unchanged.
//  (Please do not paste song lyrics here.)
//  Tip: for a new line inside normal "quotes" write \n
// =====================================================================
export const CONFIG = {

  // ---------- About her ----------
  herName: "Praveenaa M J",
  nickname: "Praveenaa",
  birthdayDate: "2027-04-01",          // YYYY-MM-DD (counts down to local midnight)
  fromName: "Your cousin",             // CHANGE ME: how you sign off

  // ---------- Her adventurer (colours are hex numbers) ----------
  character: {
    name: "Praveenaa",
    cloakColor: 0x8fc3ee,              // light blue
    liningColor: 0xf6fbff,             // white
    trimColor: 0xd9b25a,               // gold
    hairColor: 0x2a1a12,
    skinColor: 0xf0c7a4,
    hairStyle: "ponytail"
  },

  // ---------- Her little dog ----------
  dog: {
    name: "Biscuit",                   // CHANGE ME: a name she'd love
    color: 0xd6a263,
    bellyColor: 0xf3e3c5,
    earColor: 0x9b6a35,
    scarfColor: 0x8fc3ee
  },

  // ---------- Opening cinematic ----------
  cinematic: {
    title: "A special adventure awaits you...",
    duration: 72,                      // seconds of boat journey
    startMode: "dock",                 // "dock" = music starts at the dock button
                                       // "begin" = a "Begin" button first, so music plays during the boat ride
    beginButton: "Begin the adventure",
    skipVisibleFirstTime: false,
    dockWelcome: "Welcome, Princess Praveenaa",
    enterButton: "Step Into My Magical World",
    aprilLine: "No fooling. This surprise is real!",
    afterEnterText: "Your adventure begins…",
    subtitles: [
      { t: 10, d: 6, text: "Welcome, Princess Praveenaa" },
      { t: 20, d: 7, text: "Tonight, the stars gathered to celebrate someone extraordinary…" },
      { t: 32, d: 6, text: "Look closely… the castle has been waiting for you." },
      { t: 44, d: 6, text: "Even the lanterns came out to light your way." },
      { t: 56, d: 9, text: "Are you ready to discover your birthday surprises?" }
    ]
  },

  // ---------- Village (snowy courtyard) messages (optional) ----------
  village: {
    fountainText: "A frozen fountain, sparkling under the moon… even the water stopped to look at you, Praveenaa.",
    dogParkText: "Welcome to the dog park! Your little friend has been dreaming about this corner.",
    gateText: "The great doors are glowing… something wonderful waits inside."
  },

  // ---------- Museum (optional) ----------
  museum: {
    brightness: 1,                     // 0.7 = darker, 1.4 = brighter (interior light)
    welcomeText: "Welcome to your Magical Birthday Museum, Praveenaa ✨ Seven doors, seven surprises…",
    galleryHint: "Tap or click any frame to look closer ✨"
  },

  // ---------- Letters & messages ----------
  birthdayLetter:
`Dear Praveenaa,

Happy 20th birthday! Twenty years of you means twenty years of this world being a little brighter, a little kinder and a lot more fun.

I hope today feels like a snowy night in a castle full of candles: calm, magical and just for you.

(Replace this letter with your own words. Write as many paragraphs as you like.)

With all my love,
Your cousin`,

  finalMessage:
`Happy Birthday, Praveenaa! May this year be full of adventures, hidden treasures, starry nights and all the chocolate you can carry. I'm so proud of you. (Replace me with your real message!)`,

  giftMessage: "Your real gift is on its way! Send me your Amazon link 🎁",

  // First 3 appear as subtitles while sailing. The LAST one is the message inside the island chest.
  voyageMessages: [
    "The lake remembers every wish ever made on it…",
    "Look: the lotus flowers are glowing just for you.",
    "A little further, Praveenaa… the island is waiting.",
    "Here is my special birthday message for you, Praveenaa. (Edit me! Write something from the heart.)"
  ],

  // ---------- Memory Gallery (max ~12). Put JPGs in assets/photos/ ----------
  photos: [
    { src: "assets/photos/photo1.jpg", caption: "Our first adventure together" },
    { src: "assets/photos/photo2.jpg", caption: "A day I'll never forget" },
    { src: "assets/photos/photo3.jpg", caption: "You, being you ✨" },
    { src: "assets/photos/photo4.jpg", caption: "Chocolate was involved" }
  ],
  favouriteMemory: {
    title: "My favourite memory of us",
    story: "(Placeholder) Write the story of your favourite memory with Praveenaa here. It will be shown inside the museum."
  },

  // ---------- Music (your own files in /assets; no lyrics needed) ----------
  musicFile: "assets/music.mp3",
  celebrationMusicFile: "assets/celebration.mp3",

  // ---------- Games & rewards (optional) ----------
  games: {
    huntReward: "Inside the chest there is a golden note: \"Hidden treasures always find their way to the one who keeps looking. Happy Birthday, Praveenaa!\"",
    quizRewards: [
      { min: 0.9, title: "Legendary Royal Scholar 👑", text: "Wow, Praveenaa! You know yourself better than the castle does!" },
      { min: 0.6, title: "Wonderful Adventurer ✨",   text: "Beautiful work, Praveenaa! The castle is very impressed." },
      { min: 0,   title: "Brave Beginner 🌙",         text: "Every great adventurer starts somewhere, Praveenaa! Try again for an even bigger reward." }
    ]
  },
  treasureReward: "Inside the golden chest, resting on light-blue silk, lies a tiny note:\n\n\"The greatest treasures are found by those who keep looking. And you, Praveenaa, are the greatest treasure of all.\n\nHappy Birthday! 💙\"",
  sleepSeconds: 17,                    // how long "Sleep till night" lasts

  // ---------- Birthday cake (optional) ----------
  cake: { plaque: "Happy Birthday", topper: "20" },

  // ---------- Quiz ----------
  quizSettings: { questionsPerRound: 10, pointsPerCorrect: 10 },
  // answer = index (0-3) of the correct option. The game reshuffles the options every time.
  quizQuestions: [
    { q: "Which magical world is Praveenaa's all-time favourite?",
      options: ["The Harry Potter world", "A planet made of broccoli", "The Land of Endless Mondays", "A city with no chocolate"], answer: 0 },
    { q: "Which aesthetic is 100% Praveenaa?",
      options: ["Vintage & artistic", "Neon chaos", "Construction-site chic", "Beige. Only beige."], answer: 0 },
    { q: "What are her favourite colours?",
      options: ["Light blue & white", "Hot pink & lime green", "Mud brown & grey", "Neon orange & purple"], answer: 0 },
    { q: "How would you describe her fashion style?",
      options: ["Minimalist & modern", "Fourteen scarves at once", "Full armour every day", "Glitter pyjamas only"], answer: 0 },
    { q: "Her dream destination is…",
      options: ["A rich royal palace", "A cave with no Wi-Fi", "A very long queue", "A parking lot at midnight"], answer: 0 },
    { q: "Which two talents does she love?",
      options: ["Dance & singing", "Competitive sock folding", "Staring contests with walls", "Synchronised sneezing"], answer: 0 },
    { q: "Which kind of games does she love most?",
      options: ["Adventure games", "Watching paint dry (pro league)", "Only tic-tac-toe", "Counting floor tiles"], answer: 0 },
    { q: "What feels most magical to her?",
      options: ["Discovering hidden treasures", "Finding a lost sock", "Filling in forms", "Waiting for buses"], answer: 0 },
    { q: "What music does she love?",
      options: ["Romantic instrumental", "Nonstop car horns", "Dial-up internet sounds", "Heavy-metal dishwashers"], answer: 0 },
    { q: "Her favourite animal is…",
      options: ["Dogs 🐶", "Grumpy lawn gnomes", "Invisible hamsters", "Dust bunnies"], answer: 0 },
    { q: "Her dream vacation looks like…",
      options: ["Snow-covered villages", "A desert with no shade", "A very hot kitchen", "A broken elevator"], answer: 0 },
    { q: "What does she love to watch?",
      options: ["Fantasy series", "Traffic reports", "Tax tutorials", "Loading bars"], answer: 0 },
    { q: "Her favourite time of day (or night) is…",
      options: ["Starry nights", "Monday 7 a.m.", "The exact moment the alarm rings", "Rush hour"], answer: 0 },
    { q: "What is her perfect birthday?",
      options: ["Sleeping all day, undisturbed, with lots of chocolate", "A surprise maths exam", "Cleaning the whole house", "A 5 a.m. marathon"], answer: 0 },
    { q: "Her favourite treats are…",
      options: ["Chocolates (Ferrero Rocher & Kinder Joy)", "Raw onions", "Plain boiled spinach", "Cough syrup"], answer: 0 },
    { q: "What does she wish to learn?",
      options: ["Musical instruments", "Underwater basket weaving", "Juggling flaming potatoes", "Backwards sneezing"], answer: 0 },
    { q: "Which word describes her personality best?",
      options: ["Adventurous", "Afraid of every door", "Allergic to fun", "Professional worrier of clouds"], answer: 0 },

    // ---- CHANGE THESE: questions about YOUR memories with her ----
    { q: "(Edit me) Where did we go on our first trip together?",
      options: ["Option A (the right one)", "Option B", "Option C", "Option D"], answer: 0 },
    { q: "(Edit me) What did we always laugh about?",
      options: ["Option A (the right one)", "Option B", "Option C", "Option D"], answer: 0 },
    { q: "(Edit me) What is my nickname for her?",
      options: ["Option A (the right one)", "Option B", "Option C", "Option D"], answer: 0 },
    { q: "(Edit me) What snack did we always share?",
      options: ["Option A (the right one)", "Option B", "Option C", "Option D"], answer: 0 },
    { q: "(Edit me) What's the funniest thing she ever said to me?",
      options: ["Option A (the right one)", "Option B", "Option C", "Option D"], answer: 0 }
  ]
};
