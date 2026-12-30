"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { start, view, choose, endings } = require("../bin/voyage.js");
const { entries, projects, career } = require("../bin/library.js");
const story = require("../bin/story.js");

const SCENES = [
  "signal",
  "city",
  "vinyl",
  "tower",
  "market",
  "archive",
  "workshop",
  "sky",
  "finale",
];
const IDS = entries.map((entry) => entry.id);
const clone = (value) => JSON.parse(JSON.stringify(value));

// Plays by label, so a route reads like a walkthrough and breaks loudly.
function pick(state, label) {
  const { title, options } = view(state);
  const index = options.findIndex((option) => option.label === label);
  assert.notEqual(
    index,
    -1,
    `"${label}" is not offered at "${title}": ${options.map((o) => o.label).join(" / ")}`,
  );
  return choose(state, index);
}
const play = (labels, state = start()) => labels.reduce(pick, state);

// Small seeded generator: random nights that are the same on every run.
function dice(seed) {
  let x = seed;
  return (sides) => {
    x = (x * 48271) % 2147483647;
    return x % sides;
  };
}

function wander(seed, visit, limit = 400) {
  const roll = dice(seed);
  let state = start();
  for (let i = 0; i < limit; i++) {
    const screen = view(state);
    visit(state, screen);
    if (screen.ending) return state;
    state = choose(state, roll(screen.options.length));
  }
  return state;
}

const BOOTH = [
  "Dead Wax Records",
  "Open the listening booth",
  "Twist them together",
];
const UP = "Take the lift up";
const DOWN = "Take the lift down";
const LOW = "Back to Low Street";
const HIGH = "Back to High Street";
const SAFE = "Let Oytun take it";
const LOUD = "Turn it all the way up";
const CAMPUS = "The campus, 2007";
const DAWN = "Stay until the sun comes up";

const ROUTES = {
  // The shortest night: one groove, one good crossfade, eleven choices.
  "Kitchen Radios": [
    "Nudge it left",
    "Steady hands",
    ...BOOTH,
    LOW,
    "Go on air",
    "The city, all of it",
    "Bridge it with the iron",
    LOUD,
    CAMPUS,
    DAWN,
  ],
  "Half a City": [
    "Hold it still",
    "Good ears",
    ...BOOTH,
    LOW,
    "Go on air",
    "The city, all of it",
    SAFE,
    LOUD,
    CAMPUS,
    DAWN,
  ],
  "Loose Equality": [
    "Hold it still",
    "Fast feet",
    ...BOOTH,
    LOW,
    "The Night Market",
    "Face the man with the tattoo",
    "The truthy coin",
    LOW,
    "Go on air",
    "The city, all of it",
    SAFE,
    "Give the stranger the microphone",
    CAMPUS,
    DAWN,
  ],
  "Fully Covered": [
    "Hold it still",
    "Good ears",
    UP,
    "The Archive",
    "Take a seat at the form desk",
    "Cover us if it goes wrong",
    HIGH,
    "Go on air",
    "The city, all of it",
    SAFE,
    "Show him the stamped form",
    "The canal, 2024",
    DAWN,
  ],
  "Strict Equality": [
    "Hold it still",
    "Good ears",
    ...BOOTH,
    LOW,
    UP,
    "The Archive",
    "Try the door marked STRICT",
    "Switch it back on. Sit down",
    HIGH,
    "Go on air",
    "The city, all of it",
    SAFE,
    "Offer him the second chair",
    CAMPUS,
    DAWN,
  ],
  "Audience of One": [
    "Nudge it left",
    "Steady hands",
    ...BOOTH,
    LOW,
    "The Night Market",
    "Sit beside the woman listening",
    "Ask what she'd like to share",
    LOW,
    "Go on air",
    "One pair of headphones",
    "Bridge it with the iron",
    LOUD,
    CAMPUS,
    DAWN,
  ],
  Moonbounce: [
    "Nudge it left",
    "Steady hands",
    ...BOOTH,
    LOW,
    UP,
    "The Observatory",
    "Turn the brass dial",
    "A night with a full Moon",
    HIGH,
    "Go on air",
    "The Moon",
    "Bridge it with the iron",
    LOUD,
    CAMPUS,
    DAWN,
  ],
  "The Whole B Side": [
    "Nudge it left",
    "Steady hands",
    ...BOOTH,
    LOW,
    "The Night Market",
    "Work the empty taxi desk",
    "Send cab 34",
    LOW,
    "The workshop downstairs",
    "Finish the six-slot console",
    "Cartridge Y",
    "Catch the lift marked JOURNEY",
    "Swap the engine piece by piece",
    LOW,
    UP,
    "The mast",
    "Answer the long-distance phone",
    "Set Istanbul to the evening",
    HIGH,
    "The Archive",
    "Take a seat at the form desk",
    "Cover us if it goes wrong",
    HIGH,
    "Go on air",
    "The city, all of it",
    "Bridge it with the iron",
    LOUD,
    "The moving lift, 2021",
    DAWN,
  ],
  "Hidden Track": [
    "Nudge it right",
    "Steady hands",
    ...BOOTH,
    "Match the empty sleeve",
    "The gold pressing",
    LOW,
    "The Night Market",
    "Face the man with the tattoo",
    "The bent needle",
    LOW,
    UP,
    "The Observatory",
    "Turn the brass dial",
    "A night with Mercury retrograde",
    HIGH,
    "Go on air",
    "The city, all of it",
    "Bridge it with the iron",
    LOUD,
    "Play it backwards",
    DAWN,
  ],
  // Ten hours spent without finding a single groove. Dawn plays anyway.
  "Side A, Again": [
    "Nudge it left",
    "Good ears",
    "Dead Wax Records",
    "Match the empty sleeve",
    "The gold pressing",
    "Fill in the blank card",
    "I was here, and it was on.",
    "Question the jukebox critics",
    "Read the 9",
    LOW,
    "The Night Market",
    "Make a call at the price wall",
    "TIDE, up 6%",
    "Sit beside the woman listening",
    "Ask what she'd like to share",
    LOW,
    UP,
    "The mast",
    "Deliver the stray answer",
    "The mast motor's",
    "Hear out the courier drone",
    "Relay room, ten minutes",
    "Kneel by the rooftop pool",
    "What does the Linter want?",
    HIGH,
    "The Archive",
    "Search the drowned library",
    "silence",
    "Open up the station's Mac",
    "Helpful Helper",
    "Dawn's here. Go on air",
    "The city, all of it",
    SAFE,
    LOUD,
    "Play Side A again",
    DAWN,
  ],
};

test("every ending can be reached, and every route is listed here", () => {
  assert.deepEqual(Object.keys(ROUTES).sort(), [...endings].sort());
  for (const [name, route] of Object.entries(ROUTES)) {
    const screen = view(play(route));
    assert.equal(screen.ending, name);
    assert.deepEqual(screen.options, []);
    assert.ok(screen.next);
  }
});

test("all six grooves can lead the broadcast, including the first one found", () => {
  const booth = play(ROUTES["The Whole B Side"].slice(0, -2));
  const earlier = pick(booth, "See earlier grooves");
  const visible = [booth, earlier].flatMap((s) =>
    view(s).options.map((o) => o.label),
  );
  for (const { label } of Object.values(story.leads))
    assert.ok(visible.includes(label));
  assert.deepEqual(view(pick(earlier, "See later grooves")), view(booth));
  assert.equal(view(play([CAMPUS, DAWN], earlier)).ending, "The Whole B Side");
});

test("a first discovery takes five choices and a whole night can take twelve", () => {
  assert.deepEqual(view(play(ROUTES["Kitchen Radios"].slice(0, 5))).found, [
    "y2007",
  ]);
  assert.equal(ROUTES["Kitchen Radios"].length, 12);
});

test("random nights keep to the screen contract and always finish", () => {
  const seenFinds = new Set();
  const seenScenes = new Set();
  for (let seed = 1; seed <= 3000; seed++) {
    const last = wander(seed, (state, screen) => {
      const at = `${state.node} (seed ${seed})`;
      seenScenes.add(screen.scene);
      assert.ok(SCENES.includes(screen.scene), at);
      assert.ok(
        screen.title && screen.title.length <= 32,
        `${at}: ${screen.title}`,
      );
      assert.equal(typeof screen.speaker, "string", at);
      assert.ok(
        screen.body && screen.body.length <= 205,
        `${at}: ${screen.body.length}`,
      );
      assert.ok(screen.options.length <= 5, at);
      assert.equal(screen.options.length === 0, screen.ending !== null, at);
      for (const option of screen.options) {
        assert.deepEqual(Object.keys(option), ["label", "hint"]);
        assert.ok(
          option.label && option.label.length <= 35,
          `${at}: ${option.label}`,
        );
        assert.ok(
          option.hint && option.hint.length <= 64,
          `${at}: ${option.hint}`,
        );
      }
      const labels = screen.options.map((option) => option.label);
      assert.equal(new Set(labels).size, labels.length, at);
      assert.ok(screen.stats.length <= 3, at);
      assert.equal(new Set(screen.items).size, screen.items.length, at);
      assert.equal(new Set(screen.found).size, screen.found.length, at);
      for (const id of screen.found)
        assert.ok(IDS.includes(id), `${at}: ${id}`);
      for (const text of [...screen.stats, ...screen.items])
        assert.doesNotMatch(text, /undefined|NaN|null|-/, at);
      screen.found.forEach((id) => seenFinds.add(id));
    });
    assert.ok(view(last).ending, `seed ${seed} never finished`);
  }
  assert.deepEqual([...seenFinds].sort(), [...IDS].sort());
  assert.deepEqual([...seenScenes].sort(), [...SCENES].sort());
});

// Heads for the desk from anywhere: the way out if a player wants to stop.
function headForDawn(state) {
  const exits = [
    DAWN,
    LOUD,
    SAFE,
    "The city, all of it",
    "Go on air",
    "Dawn's here. Go on air",
    "Footsteps. Turn around",
    "Answer all his questions",
    "Good ears",
    "Nudge it left",
    "Twist them together",
    "Open the listening booth",
    LOW,
    HIGH,
    "Dead Wax Records",
    DOWN,
  ];
  for (let moves = 0; moves < 30; moves++) {
    const { options, ending } = view(state);
    if (ending) return ending;
    const labels = options.map((option) => option.label);
    const exit = exits.find((label) => labels.includes(label));
    // Inside an encounter the last option always leaves it.
    state = choose(state, exit ? labels.indexOf(exit) : options.length - 1);
  }
  return null;
}

test("no softlocks: an ending is close by from every state visited", () => {
  for (let seed = 1; seed <= 250; seed++) {
    wander(seed * 7, (state) => {
      assert.ok(
        headForDawn(state),
        `stuck at ${state.node} (seed ${seed * 7})`,
      );
    });
  }
});

test("state is plain JSON, choices never change it, and replays match", () => {
  const roll = dice(42);
  const picks = [];
  let state = start();
  while (!view(state).ending) {
    const before = clone(state);
    const index = roll(view(state).options.length);
    const next = choose(state, index);
    assert.deepEqual(state, before);
    assert.deepEqual(clone(next), next);
    assert.deepEqual(view(clone(next)), view(next));
    picks.push(index);
    state = next;
  }
  assert.deepEqual(picks.reduce(choose, start()), state);
  assert.notEqual(start().items, start().items);
});

test("a view cannot be used to change the state", () => {
  const state = play(ROUTES["Kitchen Radios"].slice(0, 5));
  const before = clone(state);
  const screen = view(state);
  screen.found.push("hook");
  screen.items.length = 0;
  screen.changes.push("nonsense");
  screen.options[0].label = "nonsense";
  assert.deepEqual(state, before);
});

test("bad choices and foreign states throw instead of guessing", () => {
  for (const index of [-1, 3, 99, 0.5, NaN, "0", undefined, null])
    assert.throws(() => choose(start(), index), RangeError);
  assert.throws(() => choose(play(ROUTES["Kitchen Radios"]), 0), RangeError);
  for (const state of [
    null,
    undefined,
    7,
    "signal",
    {},
    { v: 2, node: "signal" },
    { v: 1, node: "nowhere" },
    { v: 1, node: "constructor" },
    { v: 1, node: "e:toString" },
  ])
    assert.throws(() => view(state), TypeError);
});

test("solving an encounter repeats what the compendium says", () => {
  const facts = {
    tagave: [
      "vinyl, CDs and files",
      "match pressings",
      "fix tags",
      "stream albums",
    ],
    albly: [
      "rank albums",
      "write liner notes",
      "whole collection with one link",
    ],
    aggregato: ["critics’ scores", "reviews behind them"],
    connections: ["open protocol", "album data", "each listener’s permission"],
    hook: ["coding agents", "Mac menu bar", "back to the session that asked"],
    pond: [
      "private inbox for Hook that runs on your server",
      "Reply to coding agents from Telegram",
    ],
    leasekey: [
      "SSH access from your phone",
      "which server an agent can use and for how long",
    ],
    strongsuit: ["Claude Code", "skills, tools and rules", "one command"],
    bukmark: [
      "bookmarks on your own server",
      "Search inside pages",
      "in batches with AI",
    ],
    catalog: [
      "what’s installed on a Mac",
      "where it came from",
      "which apps need a security update",
    ],
    collective: [
      "developer command offline",
      "short drills until you can type it from memory",
    ],
    kryptometer: [
      "live Binance watchlist",
      "compare prices, trading volume and the day’s biggest moves",
    ],
    retro: [
      "Moon and five planets through a pixel sky",
      "retrogrades on any date",
    ],
    y2007: [
      "computer science",
      "music technology",
      "Northwestern University",
      "Evanston",
    ],
    y2011: [
      "SAP interfaces",
      "taxi dispatch at BiTaksi",
      "accounting at Paraşüt",
      "Mempera",
    ],
    y2016: [
      "front-end lead",
      "Mason Finance",
      "from Istanbul",
      "2017–19",
      "technical solution architect at Pointr across EMEA",
    ],
    y2019: [
      "front-end development for six apps",
      "Cherry",
      "FinalCheck’s background check system",
    ],
    y2021: [
      "rebuilt Journey between beta and launch",
      "New York team",
      "number one product of the day",
      "2022",
    ],
    y2024: [
      "Director and developer at Jovian",
      "Insify from 2025",
      "building SmartGuide for insurance applications",
    ],
  };
  const plain = (text) => text.replaceAll("’", "'").toLowerCase();
  assert.deepEqual(Object.keys(facts).sort(), [...IDS].sort());
  for (const [id, phrases] of Object.entries(facts)) {
    const source = plain(entries.find((entry) => entry.id === id).text);
    const encounter = story.encounters[id];
    const state = { role: "ears", sky: null, dial: 0, items: [], flags: {} };
    const options =
      typeof encounter.options === "function"
        ? encounter.options(state)
        : encounter.options;
    const wins = [encounter.win, ...options.map((option) => option.win)].filter(
      Boolean,
    );
    assert.ok(wins.length, id);
    for (const phrase of phrases) {
      assert.ok(
        source.includes(plain(phrase)),
        `${id}: compendium no longer says "${phrase}"`,
      );
      for (const win of wins)
        assert.ok(
          plain(win).includes(plain(phrase)),
          `${id}: story lost "${phrase}": ${win}`,
        );
    }
  }
});

test("all 13 projects and six chapters are encounters in some room", () => {
  const placed = Object.values(story.rooms).flatMap((room) => room.encounters);
  for (const { id } of [...projects, ...career])
    assert.ok(placed.includes(id), id);
  assert.equal(new Set(placed).size, placed.length);
  assert.deepEqual(
    [...story.TRACKS],
    career.map((entry) => entry.id),
  );
});

test("the dial changes the command, and the drill pays off on air", () => {
  const seen = new Set();
  for (const dial of ["Nudge it left", "Hold it still", "Nudge it right"]) {
    const ready = play([
      dial,
      "Good ears",
      ...BOOTH,
      LOW,
      "The workshop downstairs",
      "Practice at the old terminal",
    ]);
    const command = view(ready).body.match(/fade --to b --over \d+/)[0];
    seen.add(command);
    const wiped = pick(ready, "Got it. Wipe the screen");
    assert.doesNotMatch(view(wiped).body, /fade/);
    for (const { label } of view(wiped).options) {
      const after = pick(wiped, label);
      assert.equal(view(after).found.includes("collective"), label === command);
      assert.equal(after.heat, 0);
    }
    const desk = play(
      [command, LOW, "Go on air", "The city, all of it"],
      wiped,
    );
    const signal = desk.signal;
    for (const { label } of view(desk).options.filter((option) =>
      option.label.startsWith("fade"),
    ))
      assert.equal(
        pick(desk, label).signal,
        signal + (label === command ? 1 : -1),
      );
    assert.equal(pick(desk, SAFE).signal, signal);
  }
  assert.equal(seen.size, 3);
});

test("mistakes cost Heat, and a full meter brings the Linter without hiding a find", () => {
  let state = play([
    "Hold it still",
    "Fast feet",
    "Dead Wax Records",
    "Open the listening booth",
    "Plug in CODE",
    "Plug in MUSIC",
    "Twist them together",
    "Match the empty sleeve",
    "The black pressing",
    "The gold pressing",
  ]);
  assert.equal(state.heat, 3);
  assert.match(view(state).body, /tagave/);
  assert.deepEqual(
    view(state).options.map((o) => o.label),
    ["Footsteps. Turn around"],
  );
  state = pick(state, "Footsteps. Turn around");
  assert.equal(view(state).speaker, "THE LINTER");
  const slow = pick(state, "Answer all his questions");
  assert.deepEqual([slow.heat, slow.night], [0, state.night - 2]);
  const fast = pick(state, "Be somewhere else");
  assert.deepEqual([fast.heat, fast.night], [1, state.night]);
  assert.equal(view(fast).scene, "vinyl");
});

test("good ears hide the first slip at each puzzle", () => {
  const booth = play([
    "Hold it still",
    "Good ears",
    "Dead Wax Records",
    "Open the listening booth",
  ]);
  const once = pick(booth, "Plug in CODE");
  assert.equal(once.heat, 0);
  assert.ok(view(once).changes.includes("Unheard"));
  assert.equal(pick(once, "Plug in MUSIC").heat, 1);
});

test("the suit swaps the whole kit, once", () => {
  const room = play(["Nudge it left", "Good ears", "The workshop downstairs"]);
  const changed = play(["Try on the suit", "Steady hands"], room);
  assert.equal(changed.role, "hands");
  assert.ok(view(changed).items.includes("Soldering iron"));
  assert.ok(!view(changed).items.includes("Headphones"));
  assert.ok(
    !view(changed).options.some((option) => option.label === "Try on the suit"),
  );
});

test("choices have consequences later in the night", () => {
  const intro = ["Nudge it left", "Steady hands", ...BOOTH, LOW];
  const finish = ["Go on air", "The city, all of it", SAFE];

  // A key to every door lets the Linter in before the broadcast.
  const drone = (label) =>
    play([
      ...intro,
      UP,
      "The mast",
      "Hear out the courier drone",
      label,
      HIGH,
      ...finish,
    ]);
  assert.equal(
    view(play([LOUD, CAMPUS, DAWN], drone("Relay room, ten minutes"))).ending,
    "Kitchen Radios",
  );
  assert.equal(
    view(play([LOUD, CAMPUS, DAWN], drone("Every door, forever"))).ending,
    "Half a City",
  );
  assert.match(view(drone("Every door, forever")).body, /key to every door/);

  // Copying without asking closes the door on her ending.
  const rude = play([
    ...intro,
    "The Night Market",
    "Sit beside the woman listening",
    "Copy her shelf while she blinks",
    "Ask what she'd like to share",
    LOW,
    "Go on air",
  ]);
  assert.ok(rude.found.includes("connections"));
  assert.ok(
    !view(rude).options.some(
      (option) => option.label === "One pair of headphones",
    ),
  );

  // The card written in the shop is read out at the end.
  const card = play([
    ...intro.slice(0, -1),
    "Fill in the blank card",
    "I was here, and it was on.",
    LOW,
    ...finish,
    LOUD,
    CAMPUS,
  ]);
  assert.match(
    view(card).body,
    /Oytun reads your card\. "I was here, and it was on\."/,
  );
});

test("the pool answers later, somewhere else", () => {
  const asked = play([
    "Nudge it left",
    "Steady hands",
    UP,
    "The mast",
    "Kneel by the rooftop pool",
    "What does the Linter want?",
    HIGH,
  ]);
  assert.equal(view(asked).body, story.echoes.pond);
  const later = play(
    ["The mast", "Deliver the stray answer", "The mast motor's", HIGH],
    asked,
  );
  assert.equal(view(later).title, "A Reply from the Pool");
  assert.ok(
    view(pick(later, "The Archive")).options.some(
      (o) => o.label === "Try the door marked STRICT",
    ),
  );
  assert.ok(
    !view(pick(asked, "The Archive")).options.some(
      (o) => o.label === "Try the door marked STRICT",
    ),
  );
});

test("the city reacts once to the last thing solved", () => {
  assert.deepEqual(
    Object.keys(story.echoes).sort(),
    Object.keys(story.encounters).sort(),
  );
  const out = play(["Nudge it left", "Good ears", ...BOOTH, LOW]);
  assert.equal(view(out).body, story.echoes.y2007);
  const again = play(["Dead Wax Records", LOW], out);
  assert.notEqual(view(again).body, story.echoes.y2007);
});

test("Oytun warns about a thin signal while there is time to fix it", () => {
  const desk = (dial, role, ...more) =>
    view(play([dial, role, ...BOOTH, LOW, ...more, "Go on air"]));
  const thin = desk("Hold it still", "Good ears");
  assert.match(thin.body, /Signal's thin/);
  assert.ok(
    thin.options.some(
      (option) => option.label === "Not yet. Back to the street",
    ),
  );
  assert.doesNotMatch(desk("Hold it still", "Fast feet").body, /Signal's thin/);
});

test("playing backwards needs the clue, the needle and the sky", () => {
  const route = ROUTES["Hidden Track"];
  const upTo = route.slice(0, route.indexOf("Play it backwards"));
  const offered = (labels) =>
    view(play(labels)).options.some((o) => o.label === "Play it backwards");
  const swap = (from, to) => upTo.map((label) => (label === from ? to : label));
  assert.ok(offered(upTo));
  assert.ok(!offered(swap("Nudge it right", "Nudge it left")));
  assert.ok(!offered(swap("The bent needle", "The empty string")));
  assert.ok(
    !offered(
      swap("A night with Mercury retrograde", "A night with a full Moon"),
    ),
  );
});

test("the engine loads offline with no side effects or output", () => {
  const file = path.join(__dirname, "../bin/voyage.js");
  const code = `const v = require(${JSON.stringify(file)}); v.choose(v.start(), 0); const used = Object.keys(require.cache).filter((f) => f.includes("node_modules")); if (used.length) process.exit(3);`;
  assert.equal(
    execFileSync(process.execPath, ["-e", code], { encoding: "utf8" }),
    "",
  );
});
