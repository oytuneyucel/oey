"use strict";

/*
 * SIDE B · The Last Broadcast. Words, rooms and encounters.
 *
 * The city, the Linter and the night are invented. Every line that names one of
 * Oytun's projects, employers or years repeats what compendium.json says.
 *
 * Option fields used by voyage.js:
 *   win   text shown when the choice solves the encounter
 *   miss  text shown when it doesn't: Heat goes up and the option is used up
 *   talk  text shown when nothing is gained or lost
 *   fx    changes to the draft state, run with win, miss or talk
 *   find  false when solving earns no compendium entry
 *   free  true when solving takes no time
 */

const TRACKS = ["y2007", "y2011", "y2016", "y2019", "y2021", "y2024"];

const roles = {
  ears: {
    label: "Good ears",
    hint: "Headphones. Your first slip at any puzzle goes unheard.",
    item: "Headphones",
  },
  hands: {
    label: "Steady hands",
    hint: "Soldering iron. More signal, and you can wire around trouble.",
    item: "Soldering iron",
  },
  feet: {
    label: "Fast feet",
    hint: "Night pass. When the Linter arrives, you've just left.",
    item: "Night pass",
  },
  nobody: {
    label: "Nothing but curiosity",
    hint: "Empty pockets, no name on any list, two extra hours.",
    item: null,
  },
};

const linerNotes = [
  "Play this when you miss someone.",
  "Loud. Then louder. Then breakfast.",
  "I was here, and it was on.",
];

const crossfades = [
  "fade --to b --over 4",
  "fade --to b --over 8",
  "fade --to b --over 16",
];

// The dial decides which crossfade the desk uses, so replays need a new drill.
const crossfade = (s) => crossfades[s.dial];
const drill = (s) => [
  crossfades[(s.dial + 1) % 3],
  crossfade(s),
  crossfade(s).replace("to b", "to a"),
];

const rooms = {
  vinyl: {
    street: "low",
    scene: "vinyl",
    title: "Dead Wax Records",
    door: "Dead Wax Records",
    hint: "A record shop. The lights are off and the music isn't.",
    leave: "Back to Low Street",
    body: "Dead Wax never closes. It forgets to open. Wax, the owner, has a tonearm for a right hand and strong feelings about sleeves.",
    encounters: ["y2007", "tagave", "albly", "aggregato"],
  },
  market: {
    street: "low",
    scene: "market",
    title: "The Night Market",
    door: "The Night Market",
    hint: "Lanterns, noodles, and things that fell off satellites.",
    leave: "Back to Low Street",
    body: "The market sells whatever falls off satellites. By the noodle cart, a man with JS tattooed on his wrist is pretending not to watch you.",
    encounters: ["y2011", "stranger", "connections", "kryptometer"],
  },
  workshop: {
    street: "low",
    scene: "workshop",
    title: "Oytun's Workshop",
    door: "The workshop downstairs",
    hint: "Oytun's bench. The door says PUSH, and means it.",
    leave: "Back to Low Street",
    body: "A warm room under the street. Every drawer has a masking tape label, and every label is a verb. The intercom crackles. \"Touch things. That's what they're for.\"",
    encounters: ["y2019", "y2021", "collective", "strongsuit"],
  },
  tower: {
    street: "high",
    scene: "tower",
    title: "The Mast",
    door: "The mast",
    hint: "Wind, rust, and small machines with questions.",
    leave: "Back to High Street",
    body: "The mast leans over the city as if it's listening. Small machines keep it running. They work hard, and they ask before doing anything large.",
    encounters: ["y2016", "hook", "leasekey", "pond"],
  },
  archive: {
    street: "high",
    scene: "archive",
    title: "The Archive",
    door: "The Archive",
    hint: "The city's memory. It smells of rain and toner.",
    leave: "Back to High Street",
    body: "Perigee throws nothing away. It only forgets where it put things. Lamps come on one at a time as you walk in, like they're counting you.",
    encounters: ["y2024", "bukmark", "catalog", "strict"],
  },
  sky: {
    street: "high",
    scene: "sky",
    title: "The Observatory",
    door: "The Observatory",
    hint: "A glass dome, a brass dial, and the whole night.",
    leave: "Back to High Street",
    body: "The dome is cracked and the view doesn't care. A brass dial turns the sky to any date you like. Beside it, a radio dish sulks without power.",
    encounters: ["retro", "dish", "lamps"],
  },
};

const encounters = {
  /* Dead Wax Records */
  y2007: {
    label: "Open the listening booth",
    hint: "Two loose cables and a lamp that says ON AIR.",
    title: "The Listening Booth",
    body: "The booth is tuned to a campus in 2007. Two cables hang loose, marked CODE and MUSIC. There is one socket, and it looks wide enough for trouble.",
    options: [
      {
        label: "Plug in CODE",
        hint: "A clean, even tick. No tune.",
        miss: "Tick, tick, tick. Perfect time, nothing to dance to. The lamp glares red and somebody outside writes that down. The other cable hums, off the beat.",
      },
      {
        label: "Plug in MUSIC",
        hint: "A lovely tune, wandering off the beat.",
        miss: "The tune strolls off without its beat and hits a wall. The lamp glares red. Out in the street, a pencil scratches. The other cable keeps ticking.",
      },
      {
        label: "Twist them together",
        hint: "The tick finds the tune.",
        win: "A groove lights up. In 2007, Oytun studied computer science with a minor in music technology at Northwestern University in Evanston. That explains the two cables.",
      },
    ],
    leave: "Close the booth",
  },
  tagave: {
    label: "Match the empty sleeve",
    hint: "Three records say they belong in it. Two are lying.",
    title: "One Sleeve, Three Records",
    speaker: "WAX",
    body: '"The Last Broadcast. Catalogue XO-088, side etched B/2. Three pressings came in and the sleeves got mixed up. Look near the label. The dead wax never lies."',
    options: [
      {
        label: "The black pressing",
        hint: "XO-088. Etched A/1.",
        miss: 'Wax winces. "A/1. That\'s the side everybody has." The needle shrieks loud enough for the whole street. "XO-088, B/2. Both have to match."',
      },
      {
        label: "The gold pressing",
        hint: "XO-088. Etched B/2.",
        win: "Wax drops the needle. The first beat knocks a sleeve off the wall. Oytun built tagave to match pressings, fix tags and stream albums from one library of vinyl, CDs and files.",
        fx: (d) => {
          d.signal += 1;
        },
      },
      {
        label: "The clear pressing",
        hint: "XO-880. Etched B/2.",
        miss: 'Polka. Very loud polka. A window opens across the street. "XO-880," says Wax, lifting the needle. "You want 088. Read the whole number."',
      },
    ],
    leave: "Put the sleeve down",
  },
  albly: {
    label: "Fill in the blank card",
    hint: "The wall wants a liner note. Yours will do.",
    title: "The Listening Wall",
    speaker: "WAX",
    body: 'Ranked lists and tiny essays, floor to ceiling. Under The Last Broadcast hangs a blank card. Wax holds out a pen. "Someone should say what it\'s for."',
    options: linerNotes.map((note, i) => ({
      label: note,
      hint: [
        "For the people awake at this hour.",
        "For the neighbours.",
        "For the record.",
      ][i],
      win: "Wax pins your card up. On Albly you can rank albums, write liner notes and share your whole collection with one link. Listen for your line later tonight.",
      fx: (d) => {
        d.note = i;
      },
    })),
    leave: "Leave it blank",
  },
  aggregato: {
    label: "Question the jukebox critics",
    hint: "Three critics, three scores, no explanations.",
    title: "Three Critics in a Jukebox",
    speaker: "WAX",
    body: 'Three critics live in the jukebox. Each has scored The Last Broadcast and lit up a number. "A score\'s only a door," says Wax. "You\'ve got a coin for one."',
    options: [
      {
        label: "Read the 9",
        hint: "A trumpet of a number.",
        win: '"Best from a rooftop, too loud." You turn everything up. With Aggregato you can compare critics\' scores, then go straight to the reviews behind them.',
        fx: (d) => {
          d.signal += 1;
        },
      },
      {
        label: "Read the 7",
        hint: "Polite. In no hurry at all.",
        win: "\"Pleasant. Don't rush it.\" So you don't, and the clock is kind. Aggregato lets you compare critics' scores, then go straight to the reviews behind them.",
        free: true,
        fx: (d) => {
          d.night += 1;
        },
      },
      {
        label: "Read the 2",
        hint: "Someone was furious. Or listening very closely.",
        win: '"Side B is silent unless you spin it backwards, and who would?" Good to know. Aggregato compares critics\' scores and takes you to the reviews behind them.',
        fx: (d) => {
          d.flags.reverse = true;
        },
      },
    ],
    leave: "Keep your coin",
  },

  /* The Night Market */
  y2011: {
    label: "Work the empty taxi desk",
    hint: "The dispatcher has gone home. The board hasn't.",
    title: "Taxi Dispatch",
    body: "One light blinks on the dispatch board. A passenger at the Ferry Gate, in a hurry. Three yellow cabs are circling overhead. Somebody has to send one.",
    options: [
      {
        label: "Send cab 7",
        hint: "Two streets away. Carrying a wedding.",
        miss: "Cab 7 arrives with a bride, a cake and an accordion. The passenger declines. The accordion doesn't, and people stare. Close is no good if it's full.",
      },
      {
        label: "Send cab 34",
        hint: "Four streets away. Empty, engine running.",
        win: "The meter prints a groove. Istanbul, 2011. Oytun worked on SAP interfaces, taxi dispatch at BiTaksi and accounting at Paraşüt. He was a founding developer at Mempera.",
      },
      {
        label: "Send cab 1",
        hint: "Empty. Nine streets away, parked in a tree.",
        miss: "Cab 1 begins to climb down. You both listen to it for a while. So does everyone else. Empty is good. Empty and nearby would be better.",
      },
    ],
    leave: "Let it blink",
  },
  stranger: {
    label: "Face the man with the tattoo",
    hint: "JS, on the wrist. He's been expecting a customer.",
    title: "The Stranger's Cloth",
    speaker: "THE STRANGER",
    body: '"Radio NaN. Not a number. Ask its type and it says number." He\'s delighted by this. Three things lie on a cloth. "Take one. I only sell to people with doubts."',
    options: [
      {
        label: "The bent needle",
        hint: "Grips a groove in either direction.",
        item: "Bent needle",
        win: '"Rides out any shaking, too." He folds the cloth away. "If the grey man wants a type from you tonight, give me the microphone. I have several."',
      },
      {
        label: "The empty string",
        hint: "Two quote marks, nothing inside. Hard to object to.",
        item: "Empty string",
        win: 'He sets "" in your palm. "No errors in it. No anything in it." The cloth is gone. "If the grey man gets difficult tonight, give me the microphone."',
      },
      {
        label: "The truthy coin",
        hint: "Heads on both sides. The answer is yes.",
        item: "Truthy coin",
        win: '"Works once. Then it\'s just money." He pockets the cloth. "If the grey man gets difficult tonight, give me the microphone. I like an audience."',
      },
    ].map(({ item, ...option }) => ({
      ...option,
      find: false,
      free: true,
      fx: (d) => {
        d.items.push(item);
      },
    })),
    leave: "Keep your doubts",
  },
  connections: {
    label: "Sit beside the woman listening",
    hint: "Forty years of albums in one pair of headphones.",
    title: "Two Machines, One Shelf",
    speaker: "THE LISTENER",
    body: "Her headphones know every album she owns. The jukebox beside her could use a few ideas, but the two machines have never spoken. She sees you looking.",
    options: [
      {
        label: "Copy her shelf while she blinks",
        hint: "Fast. She has very good hearing.",
        miss: 'She catches your wrist without opening her eyes. "You could have asked." Heads turn. She might still let the machines talk. You, less so.',
        fx: (d) => {
          d.flags.rude = true;
        },
      },
      {
        label: "Let the jukebox guess",
        hint: "It has guessed before. It guessed polka.",
        miss: "Polka again. The whole row of stalls groans. She lifts one headphone and waits, in case somebody is going to ask her a question.",
      },
      {
        label: "Ask what she'd like to share",
        hint: "Hers to give. It might be nothing.",
        win: '"This one. That one. Never that one." The machines talk. Oytun built Music Connections, an open protocol that lets apps exchange album data with each listener\'s permission.',
        fx: (d) => {
          if (!d.flags.rude) d.items.push("Her shelf");
        },
      },
    ],
    leave: "Leave her to it",
  },
  kryptometer: {
    label: "Make a call at the price wall",
    hint: "One good call wins a battery.",
    title: "The Price Wall",
    speaker: "THE TRADER",
    body: '"Made-up coins, real battery. Tell me which climb has a crowd behind it." She waves at the wall. "Price shouts. Volume tells you how many are shouting."',
    options: [
      {
        label: "COMET, up 40%",
        hint: "Nine trades, all from one man.",
        miss: 'COMET falls over. The one man says a word you can\'t broadcast. "Big number, tiny crowd," says the trader. The nearest stalls have started watching.',
      },
      {
        label: "MOTH, down 2%",
        hint: "Volume is asleep. Someone put a blanket on it.",
        miss: '"That\'s not even climbing." The trader says it loudly, for the benefit of the other stalls. "Up. With a crowd. Check the volume before you point."',
      },
      {
        label: "TIDE, up 6%",
        hint: "Half the market is in the queue.",
        win: "TIDE holds. The battery's yours. With Kryptometer you can build a live Binance watchlist and compare prices, trading volume and the day's biggest moves.",
        fx: (d) => {
          d.items.push("Battery");
        },
      },
    ],
    leave: "Keep your opinion",
  },

  /* Oytun's Workshop */
  y2019: {
    label: "Finish the six-slot console",
    hint: "Five cartridges in. One slot is still dark.",
    title: "Six Slots",
    body: "Six slots for six apps from one studio. Five cartridges are in, and their labels read C, H, E, R, R. Three more are rolling around in the drawer.",
    options: [
      {
        label: "Cartridge Y",
        hint: "Red. Smells faintly of fruit.",
        win: "Cherry. A groove drops out of the slot. In 2019 Oytun led front-end development for six apps there, and helped build FinalCheck's background check system.",
      },
      {
        label: "Cartridge O",
        hint: "Round. Very pleased with itself.",
        miss: "CHERRO. The console plays a fanfare for a company that doesn't exist, and upstairs somebody bangs on the floor. It wants a small red fruit.",
      },
      {
        label: "Cartridge S",
        hint: "Hisses when you pick it up.",
        miss: "CHERRS. The console raises a glass to you, then an alarm. Upstairs, somebody bangs on the floor. It wants a small red fruit.",
      },
    ],
    leave: "Leave the slot dark",
  },
  y2021: {
    label: "Catch the lift marked JOURNEY",
    hint: "It's already moving. That's the problem.",
    title: "The Moving Lift",
    speaker: "OYTUN",
    body: "\"The lift's called Journey. It's carrying people and running on a beta engine, and the top floor is launch day. It needs a new engine before then. Ideas?\"",
    options: [
      {
        label: "Pull the brake and start over",
        hint: "Safe. Launch day would leave without you.",
        miss: "Everything stops, including the music. Forty people sigh in the dark, and one of them reports it. The new engine has to go in while the lift climbs.",
      },
      {
        label: "Give it a coat of paint",
        hint: "Excellent paint. Same engine.",
        miss: "Gorgeous. It shudders past nine, trailing blue paint and a noise you can hear outside. The engine is what needs replacing, and it can't stop.",
      },
      {
        label: "Swap the engine piece by piece",
        hint: "Something is always holding it up.",
        win: "The doors open on launch day. Oytun rebuilt Journey between beta and launch, remote with the New York team. Product Hunt's number one product of the day, 2022.",
      },
    ],
    leave: "Take the stairs",
  },
  collective: {
    label: "Practice at the old terminal",
    hint: "It knows one command you'll want later.",
    title: "The Drill",
    body: (s) =>
      `The desk upstairs has no faders, only a prompt. The terminal shows you the crossfade once, then waits for you to look away.\n\n${crossfade(s)}`,
    options: [
      {
        label: "Got it. Wipe the screen",
        hint: "Say it to yourself once more first.",
        goto: "drill",
      },
    ],
    // Shown by the drill screen, where the command itself is no longer on view.
    recall:
      'Blank screen, blinking cursor. "Again," it types. "From memory." Which one was it?',
    slip: "\"Close,\" it types, and shows you again. Nobody's counting. That's what practice is. Look once more, then wipe it.",
    win: "Your fingers have it now. Oytun built collective to help you find a developer command offline, then practice it in short drills until you can type it from memory.",
    leave: "Trust your luck",
  },
  strongsuit: {
    label: "Try on the suit",
    hint: "One cord changes everything you're carrying.",
    title: "One Suit, Four Linings",
    speaker: "OYTUN",
    body: (s) =>
      `\"Pull the cord and your skills, tools and rules change together. Works once a night, so mean it.\" Right now the lining reads ${roles[s.role].label.toLowerCase()}.`,
    options: (s) =>
      Object.keys(roles)
        .filter((id) => id !== s.role)
        .map((id) => ({
          label: roles[id].label,
          hint: roles[id].hint,
          win: "The suit folds you up and someone else steps out, fully equipped. Oytun built strongsuit to switch Claude Code’s skills, tools and rules with one command.",
          fx: (d, { become }) => {
            become(d, id);
          },
        })),
    leave: "Stay as you are",
  },

  /* The Mast */
  y2016: {
    label: "Answer the long-distance phone",
    hint: "It rings under two clocks. One has stopped.",
    title: "Two Clocks",
    body: "One desk, two clocks. San Francisco says nine in the morning. Istanbul has stopped. The line will only open when both clocks show the same moment.",
    options: [
      {
        label: "Set Istanbul to nine, morning",
        hint: "Same number, different sun.",
        miss: "The phone rings harder. Same number, wrong moment. Istanbul is on the far side of the day. The bell carries all the way down to the street.",
      },
      {
        label: "Set Istanbul to the evening",
        hint: "The ferries have their lights on.",
        win: "The line opens. From Istanbul, Oytun was front-end lead at San Francisco's Mason Finance in 2017–19. He was also technical solution architect at Pointr across EMEA.",
      },
      {
        label: "Set Istanbul to yesterday",
        hint: "Bold. The clock looks worried.",
        miss: "The line opens on last night's weather, very loudly. Istanbul is ahead of San Francisco. While one has breakfast, the other is thinking about dinner.",
      },
    ],
    leave: "Let it ring",
  },
  hook: {
    label: "Deliver the stray answer",
    hint: "Three machines are waiting. One answer is loose.",
    title: "Yes, But Slowly",
    body: 'An answer is lying on the floor. It reads "Yes, but slowly." Three machines have stopped work, each waiting to hear back. Whose is it?',
    options: [
      {
        label: "The kettle's",
        hint: "One sugar or two?",
        miss: 'The kettle pours, slowly, for a very long time. The splashing isn\'t discreet. Somebody here asked a question that "Yes, but slowly" would answer.',
      },
      {
        label: "The lamp's",
        hint: "What colour is midnight?",
        miss: "The lamp turns yes-coloured. You can see it from space, and now so can the Linter. Somebody here wanted permission to do something risky.",
      },
      {
        label: "The mast motor's",
        hint: "Windy tonight. Shall I still turn?",
        win: "It turns, slowly, and the signal climbs. With Hook you answer coding agents from the Mac menu bar, and each decision goes back to the session that asked.",
        fx: (d) => {
          d.signal += 1;
        },
      },
    ],
    leave: "Leave it on the floor",
  },
  leasekey: {
    label: "Hear out the courier drone",
    hint: "It wants keys. It has manners, at least.",
    title: "The Drone at the Door",
    speaker: "COURIER DRONE",
    body: '"One blown fuse in the relay room. I can fix it, but I need a key." It hovers politely. Your phone lights up and offers you some buttons.',
    options: [
      {
        label: "Every door, forever",
        hint: "You'd never be asked again. By anyone.",
        win: "The drone is thrilled. So is whoever's reading over its shoulder. With Leasekey you'd approve SSH access from your phone, and decide which server an agent can use and for how long.",
        fx: (d) => {
          d.signal += 1;
          d.flags.forever = true;
        },
      },
      {
        label: "Relay room, ten minutes",
        hint: "One door. Then the key stops working.",
        win: "Fuse fixed, key expired. Leasekey lets you approve SSH access from your phone, and decide which server an agent can use and for how long.",
        fx: (d) => {
          d.signal += 1;
        },
      },
      {
        label: "No key tonight",
        hint: "The fuse stays blown. Nobody gets hurt.",
        talk: '"Understood," says the drone, and it means it. It settles on the railing beside the dark relay room, in case you think of a smaller yes.',
      },
    ],
    leave: "Step around it",
  },
  pond: {
    label: "Kneel by the rooftop pool",
    hint: "Drop a question in. The answer finds you later.",
    title: "The Private Pool",
    body: "A still pool, fenced off, all yours. Drop in a question, walk away, and the answer reaches you wherever you've got to. It takes one question a night.",
    options: [
      "What does the Linter want?",
      "Where are the six pieces?",
      "Is anybody listening?",
    ].map((label, i) => ({
      label,
      hint: [
        "He must want something.",
        "It might save you some walking.",
        "You've wondered since you started.",
      ][i],
      win: "It sinks without a ripple. Pond is a private inbox for Hook that runs on your server, so you can reply to coding agents from Telegram. Now go. It'll find you.",
      fx: (d) => {
        d.pond = { ask: i };
      },
    })),
    leave: "Keep your question",
  },

  /* The Archive */
  y2024: {
    label: "Take a seat at the form desk",
    hint: "Ninety pages, one pen, a view of a canal.",
    title: "Form 2024",
    speaker: "THE GUIDE",
    body: '"This is the form for insuring a radio station. It\'s ninety pages." The voice is small and kind. "Before we start, what do you need it to do for you?"',
    options: [
      {
        label: "Cover us if it goes wrong",
        hint: "The plain answer. It generally does go wrong.",
        win: "Stamped. The seal reads Amsterdam, 2024. Oytun was a director and developer at Jovian, then worked at Insify from 2025, building SmartGuide for insurance applications.",
        fx: (d) => {
          d.items.push("Stamped form");
        },
      },
      {
        label: "Make us look official",
        hint: "Hats were mentioned.",
        miss: 'Page one asks for your hat size. An official looks up, and keeps looking. "Try again," whispers the voice. "What is insurance usually for?"',
      },
      {
        label: "Nothing. I like forms",
        hint: "Someone at the next desk nods.",
        miss: 'By page eleven, somebody has come to check on you, with a clipboard. "Try again," whispers the voice. "What is insurance usually for?"',
      },
    ],
    leave: "Back away from the form",
  },
  bukmark: {
    label: "Search the drowned library",
    hint: "Nine million saved pages. The lamp needs a word.",
    title: "The Drowned Library",
    body: "Nine million saved pages, and nobody wrote down what's in them. The search lamp reads inside every page at once. Its battery is good for one word.",
    options: [
      {
        label: "silence",
        hint: "Side B is supposed to be silent.",
        win: '"Silent forwards," says page 88. The rest is torn. With bukmark you save bookmarks on your own server, search inside pages and sort links in batches with AI.',
        fx: (d) => {
          d.flags.reverse = true;
        },
      },
      {
        label: "linter",
        hint: "Know your grey man.",
        win: "His office is down the hall, door marked STRICT. With bukmark you keep bookmarks on your own server, search inside pages and sort links in batches with AI.",
        fx: (d) => {
          d.heat -= 1;
          d.flags.door = true;
        },
      },
      {
        label: "dumplings",
        hint: "It's been a long night.",
        win: "A 24-hour place, very close. You're back before you left. Use bukmark to save bookmarks on your own server, search inside pages and sort links in batches with AI.",
        free: true,
        fx: (d) => {
          d.night += 1;
        },
      },
    ],
    leave: "Let it sleep",
  },
  catalog: {
    label: "Open up the station's Mac",
    hint: "Something on it has been telling tales.",
    title: "The Machine That Talks",
    body: "The station's old Mac, on loan to the Archive. Something installed on it has been reporting you. A list shows each app and where it came from. Remove one.",
    options: [
      {
        label: "Mixer",
        hint: "From its maker's site. Up to date.",
        miss: "The room goes flat. Mixer was innocent, and its scream was in stereo. You put it back. An informer wouldn't tell you where it came from.",
      },
      {
        label: "Helpful Helper",
        hint: "Origin unknown. Installed at 3 a.m. by admin2.",
        win: "The Linter loses an ear. Catalog shows you what's installed on a Mac, where it came from and which apps need a security update. Lyrics does.",
        fx: (d) => {
          d.heat = 0;
          d.signal += 1;
        },
      },
      {
        label: "Lyrics",
        hint: "From its maker's site. Needs a security update.",
        miss: "It leaves singing. Overdue for an update, yes, but no spy. You put it back. An informer wouldn't tell you where it came from.",
      },
    ],
    leave: "Close the lid",
  },
  strict: {
    // Hidden until something tells the player about it.
    when: (s) => s.flags.door || s.role === "ears",
    label: "Try the door marked STRICT",
    hint: "Music behind it, turned down very low.",
    title: "The Door Marked STRICT",
    speaker: "THE LINTER",
    body: "The grey man sits alone with a tiny radio. Side A. Radio NaN. He switches it off when he sees you, then looks at the switch, and at you.",
    options: [
      {
        label: "Switch it back on. Sit down",
        hint: "There's a second chair. It has never been used.",
        win: 'You hear out Side A together. "It resolves so nicely," he says. "I\'ve never known what comes after." He\'ll still have to come at dawn, he adds, and sounds sorry.',
        find: false,
        fx: (d) => {
          d.flags.friend = true;
          d.heat = 0;
        },
      },
      {
        label: "Take the radio as evidence",
        hint: "He'd do it to you. A good radio, too.",
        win: "He lets you. He even fills in the receipt. The little radio has a wonderful aerial. Behind you the door closes, and there's no music behind it.",
        find: false,
        fx: (d) => {
          d.signal += 1;
          d.heat += 1;
        },
      },
    ],
    leave: "Close the door quietly",
  },

  /* The Observatory */
  retro: {
    label: "Turn the brass dial",
    hint: "The Moon and five planets, any date you like.",
    title: "Any Date You Like",
    body: (s) =>
      s.sky
        ? "The planets hold where you left them. Turn the dial again and they'll move, but it isn't quick. The sky can only be one night at a time."
        : "The dome shows the Moon and five planets in fat, bright pixels. The dial goes to any date, and the sky will stay where you leave it. Which night do you want?",
    options: (s) =>
      [
        {
          id: "moon",
          label: "A night with a full Moon",
          hint: "A mirror that size could return a song.",
          win: "Round, bright, and in range. You could bounce a broadcast off it. Retro follows the Moon and five planets through a pixel sky, and checks retrogrades on any date.",
        },
        {
          id: "mercury",
          label: "A night with Mercury retrograde",
          hint: "It seems to run backwards. So might other things.",
          win: "Mercury slows, stops, and slides back the way it came. Retro checks retrogrades on any date, and follows the Moon and five planets through a pixel sky.",
        },
      ]
        .filter(({ id }) => id !== s.sky)
        .map(({ id, ...option }) => ({
          ...option,
          fx: (d) => {
            d.sky = id;
          },
        })),
    repeat: true,
    leave: "Leave the sky alone",
  },
  dish: {
    label: "Wake the radio dish",
    hint: "Big ears, no power.",
    title: "The Sulking Dish",
    body: (s) =>
      s.items.includes("Battery") || s.role === "hands"
        ? "Dust, a spider, two bare terminals. It needs power from somewhere. The spider moves over to give you room, which is more than most people do."
        : "Dust, a spider, two bare terminals. It needs a battery, or somebody handy with a soldering iron. You have a look at the spider. The spider has a look at you.",
    options: (s) =>
      [
        s.items.includes("Battery") && {
          label: "Wire in the battery",
          hint: "You won't get it back.",
          win: "The dish shakes itself like a dog and swings toward the city. Everything you have gets louder, including your shoes.",
          find: false,
          free: true,
          fx: (d, { drop }) => {
            drop(d, "Battery");
            d.signal += 2;
          },
        },
        s.role === "hands" && {
          label: "Borrow power from the dome lights",
          hint: "Two wires, one steady hand, an hour's work.",
          win: "The dome goes dark and the dish wakes up. You did that with an iron and a held breath. The spider seems impressed.",
          find: false,
          fx: (d) => {
            d.signal += 2;
          },
        },
      ].filter(Boolean),
    leave: "Leave it sulking",
  },
};

// The city notices. Shown once, on the way out, after the last thing you solved.
const echoes = {
  y2007:
    "A window cleaner goes by, humming something with a tune and a very steady tick. He wasn't humming it when you went in.",
  tagave:
    "Behind you, Wax plays the gold pressing to the empty shop. Two people stop on the pavement. Then five.",
  albly:
    "A couple is reading your card through the shop window. One of them nods. The other goes in to argue with it.",
  aggregato:
    "Behind you the jukebox critics have started reviewing your footsteps. Early scores are mixed.",
  y2011:
    "Cab 34 passes, roof light on, and the driver touches his cap. You seem to have a job here, if you want one.",
  stranger:
    "You check over your shoulder. The space where the cloth was is swept clean. The noodle man says there was never anybody there.",
  connections:
    "The jukebox is playing something nobody at the market has heard before. The woman with the headphones is looking pleased with herself.",
  kryptometer:
    "COMET is being swept off the pavement with a broom. TIDE's queue goes round the corner and is telling jokes.",
  y2019:
    "Through the grating you can hear the console running all six apps at once. It sounds like rain on a tin roof.",
  y2021:
    "The lift goes by, new engine purring. A child inside presses her nose to the glass and gives you a thumbs-up.",
  collective:
    "Your fingers are still typing on the lift rail. The lift, luckily, doesn't take commands from strangers.",
  strongsuit:
    "You catch your reflection in a puddle and say good evening to it. New lining. It'll take a street or two to walk like this.",
  y2016:
    "Someone has set the street clock to two times at once. Nobody minds. They're both right somewhere.",
  hook: "The mast has turned. All along the street, radios that were muttering are suddenly speaking in full sentences.",
  leasekey:
    "The relay room hums behind you, fuse glowing. The drone dips its lights and goes off to be useful elsewhere.",
  pond: "Your question is still sinking. Behind you the pool has gone perfectly flat, like something thinking.",
  y2024:
    "Your sleeve smells of ink and canal water. A bicycle bell rings somewhere, which is odd, on a space station.",
  bukmark:
    "The library lamp goes out behind you. Down in the dark, nine million pages turn over and go back to sleep.",
  catalog:
    "A telephone rings in a grey office at the end of the street. It rings for a long time. The informer isn't answering.",
  strict:
    "Behind you, down the hall, somebody clears his throat and starts filling in a form about nothing in particular.",
  retro:
    "Everybody on the street is looking up. The sky has changed, and nobody was asked to sign for it.",
  dish: "The dish is tracking you along the street with interest. Every radio you pass gets a little clearer.",
};

const pondReplies = [
  {
    text: 'Your pocket ripples. It answers. "Quiet. He says he wants quiet. Ask him why his office has a radio. Archive, door marked STRICT."',
    fx: (d) => {
      d.flags.door = true;
    },
  },
  {
    text: 'Your pocket ripples. It answers. "One in the record shop. One in the market. Two in the workshop. One up the mast. One at a desk in the Archive."',
    fx: (d) => {
      d.night += 1;
    },
  },
  {
    text: 'Your pocket ripples. Then again. Then it won\'t stop. "Yes." "Yes." "Me." "Us, in the kitchen." "Is there more?" People start turning up their radios.',
    fx: (d) => {
      d.signal += 1;
    },
  },
];

// Where each missing groove is, for the lamps and for Oytun's hints.
const whereabouts = {
  y2007: "the record shop",
  y2011: "the market",
  y2016: "the mast",
  y2019: "the workshop",
  y2021: "the workshop",
  y2024: "the Archive",
};

const leads = {
  y2007: {
    label: "The campus, 2007",
    hint: "Code and music, one socket.",
    text: "A tick, then a tune, then both. All over Perigee, people who were only going to listen for a minute sit down.",
  },
  y2011: {
    label: "The taxis, 2011",
    hint: "Istanbul, windows down.",
    text: "Every cab in Perigee flashes its roof light. Cab 34 leans on the horn, and for once it's in time.",
  },
  y2016: {
    label: "The two clocks, 2016",
    hint: "Morning there. Evening here.",
    text: "Somewhere it's breakfast and somewhere it's dinner. Both ends of the line pick up on the first ring, and nobody says a word.",
  },
  y2019: {
    label: "The six slots, 2019",
    hint: "Six apps, one after another.",
    text: "Six windows light up along High Street, one after another, exactly on the beat. Nobody arranged it.",
  },
  y2021: {
    label: "The moving lift, 2021",
    hint: "Built on the way up.",
    text: "The lift stops between floors. The passengers have voted. Nobody's getting off before the chorus.",
  },
  y2024: {
    label: "The canal, 2024",
    hint: "Amsterdam, through an open window.",
    text: "Water, then bicycle bells, hundreds of them, coming in on the offbeat. Somebody in the Archive opens a window.",
  },
};

const endings = {
  "Hidden Track": {
    text: 'Backwards, the silence has a voice, and it\'s yours. "npx oey, npx oey." The words that got you here. Side B was never lost. It was waiting for someone to type it.',
    next: "That's the deepest groove on the record. The others still play.",
  },
  "The Whole B Side": {
    text: "Six grooves, no gaps. Oytun lets the last one run right into the dead wax and leaves the channel open. Nobody in Perigee touches the dial until the sun does.",
    next: "There's a seventh way to play it. The jukebox gave it a 2.",
  },
  "Strict Equality": {
    text: '"So that\'s what comes after," says the Linter. He takes off the grey coat. His report is one line long. Same value, same type, nothing to correct.',
    next: "Another night, let the stranger have the microphone.",
  },
  "Loose Equality": {
    text: '"Null and undefined," purrs the stranger. "Two kinds of nothing. Ask if they\'re equal and JavaScript says true." The city dances. He\'s gone, and so is your pen.',
    next: "Another night, find out what the Linter listens to.",
  },
  "Fully Covered": {
    text: "The Linter reads the form twice. It's in order, which ruins his morning. Radio NaN is insured against fire, flood and jazz. The kettle gets its own show.",
    next: "Another night, turn the sky before you go on air.",
  },
  Moonbounce: {
    text: "Up, off the Moon, and down on everyone at once. A ship six days out hears Side B and turns its lights off to listen. Dawn comes. The echo is still arriving.",
    next: "Another night, turn the sky to Mercury and see what runs backwards.",
  },
  "Audience of One": {
    text: 'One pair of headphones, one listener, all of it for her. "That one I\'d share," she says at the end. By breakfast she has, and by lunch the city is humming.',
    next: "Another night, aim higher. The Observatory has a mirror.",
  },
  "Kitchen Radios": {
    text: "It comes out of kitchens, cabs and one electric toothbrush. The Linter arrives at dawn to find four hundred people on the stairs, humming the evidence.",
    next: "Another night, a full Moon would carry it further.",
  },
  "Side A, Again": {
    text: "No grooves, so Side A goes round again. It's still a good side. People know the words, and by the third time through the Linter does too. Dawn takes requests.",
    next: "Another night, start with the booth in the record shop.",
  },
  "Half a City": {
    text: "The Linter pulls the plug halfway through. Half of Perigee heard the start. They spend the morning humming it to the other half, who hum back a guess.",
    next: "More signal, or a friend in a grey coat, would have kept you on.",
  },
};

module.exports = {
  TRACKS,
  crossfade,
  drill,
  echoes,
  encounters,
  endings,
  leads,
  linerNotes,
  pondReplies,
  roles,
  rooms,
  whereabouts,
};
