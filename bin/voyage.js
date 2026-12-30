"use strict";

/*
 * SIDE B · The Last Broadcast. The rules.
 *
 *   const state = start();
 *   const next = choose(state, 0); // zero-based index into view(state).options
 *   view(next); // everything a UI needs to draw the screen
 *
 * State is plain JSON. choose() never changes the state it is given, and the
 * same choices always lead to the same night. No clock, randomness or I/O.
 */

const { entries } = require("./library.js");
const {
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
} = require("./story.js");

const MAX_SIGNAL = 5;
const MAX_HEAT = 3; // the Linter turns up in person
const HOURS = 10;
const MOON_SIGNAL = 3;

const titles = new Map(entries.map(({ id, title }) => [id, title]));
const has = (s, item) => s.items.includes(item);
const tracks = (s) => TRACKS.filter((id) => s.found.includes(id));
const call = (value, s) => (typeof value === "function" ? value(s) : value);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function start() {
  return {
    v: 1,
    node: "signal",
    moves: 0,
    dial: null,
    role: null,
    night: HOURS,
    signal: 1,
    heat: 0,
    items: [],
    found: [],
    done: [],
    tried: {},
    flags: {},
    sky: null,
    note: null,
    pond: null,
    echo: null, // the last thing solved, until the street reacts to it
    air: {},
    said: null, // what just happened; shown in place of a room's description
    changes: [],
    ending: null,
  };
}

/* Moving around */

function go(d, node, said = null) {
  d.node = node;
  d.said = said;
}

function become(d, id) {
  d.items = d.items.filter((item) => item !== (d.role && roles[d.role].item));
  d.role = id;
  if (roles[id].item) d.items.push(roles[id].item);
  if (id === "hands") d.signal += 1;
  if (id === "nobody") d.night += 2;
}

const drop = (d, item) => {
  d.items = d.items.filter((other) => other !== item);
};

// Story effects get the draft and the two helpers above.
const run = (d, fx) => fx && fx(d, { become, drop });

const roomOf = (id) =>
  Object.keys(rooms).find((key) => rooms[key].encounters.includes(id));

function solve(d, id, option) {
  const encounter = encounters[id];
  if (!d.done.includes(id)) d.done.push(id);
  delete d.tried[id];
  if (option.find !== false && !d.found.includes(id)) d.found.push(id);
  if (!option.free) d.night -= 1;
  run(d, option.fx);
  d.echo = id;
  if (id === "pond") d.pond.since = d.done.length;
  go(d, roomOf(id), {
    title: titles.get(id) || encounter.title,
    speaker: option.find === false ? encounter.speaker : "",
    body: option.win,
  });
}

function slip(d, id, option, index) {
  const first = !d.tried[id];
  d.tried[id] = [...(d.tried[id] || []), index];
  if (d.role === "ears" && first) d.changes.push("Unheard");
  else d.heat += 1;
  run(d, option.fx);
  d.said = { body: option.miss };
}

/* Screens. Each returns view fields, with an act(draft) on every option. */

function encounterScreen(s, id) {
  const encounter = encounters[id];
  const tried = s.tried[id] || [];
  const options = call(encounter.options, s)
    .map((option, index) => ({
      label: option.label,
      hint: option.hint,
      index,
      act: (d) => {
        if (option.goto) go(d, option.goto);
        else if (option.win) solve(d, id, option);
        else if (option.miss) slip(d, id, option, index);
        else d.said = { body: option.talk };
      },
    }))
    .filter(({ index }) => !tried.includes(index));
  options.push({
    label: encounter.leave,
    hint: "No harm done. You can come back.",
    act: (d) => go(d, roomOf(id)),
  });
  return {
    scene: rooms[roomOf(id)].scene,
    title: encounter.title,
    speaker: encounter.speaker,
    body: s.said ? s.said.body : call(encounter.body, s),
    options,
  };
}

function drillScreen(s) {
  const { title, recall, slip: again, win } = encounters.collective;
  return {
    scene: "workshop",
    title,
    speaker: "",
    body: recall,
    options: drill(s).map((command) => ({
      label: command,
      hint: "From memory, now.",
      act: (d) => {
        if (command !== crossfade(d))
          return go(d, "e:collective", { body: `${again}\n\n${crossfade(d)}` });
        solve(d, "collective", {
          win,
          fx: (x) => {
            x.flags.drilled = true;
          },
        });
      },
    })),
  };
}

function lamps(s) {
  const dark = [
    ...new Set(
      TRACKS.filter((id) => !s.found.includes(id)).map((id) => whereabouts[id]),
    ),
  ];
  if (!dark.length)
    return "Six lamps burn across the city, one for every groove. You did that. Somewhere below, somebody's warming up the desk.";
  const list =
    dark.length === 1
      ? dark[0]
      : `${dark.slice(0, -1).join(", ")} and ${dark.at(-1)}`;
  return `From up here every groove you've found is a lit lamp. That's ${tracks(s).length} of six. Try ${list}.`;
}

function toAir(s) {
  return {
    label: s.night > 0 ? "Go on air" : "Dawn's here. Go on air",
    hint:
      s.night > 0
        ? `${plural(tracks(s).length, "groove")} of six. You can still come back down.`
        : "Whatever you have is Side B now.",
    act: (d) => go(d, "air"),
  };
}

// When time or luck runs out, the last result stays on screen and the only way
// on is forward. Nobody misses a discovery because the clock hit zero.
function interrupted(s) {
  if (s.heat >= MAX_HEAT)
    return [
      {
        label: "Footsteps. Turn around",
        hint: "Measured, even, indented by two.",
        act: (d) => {
          d.from = d.node;
          go(d, "linter");
        },
      },
    ];
  if (s.night <= 0) return [toAir(s)];
  return null;
}

function roomScreen(s, id) {
  const room = rooms[id];
  const said = s.said || {};
  const options = [];
  for (const key of room.encounters) {
    if (key === "lamps") {
      options.push({
        label: "Look down at the city",
        hint: "Count the lamps. It's free.",
        act: (d) => {
          d.said = { title: "The City from Above", body: lamps(d) };
        },
      });
      continue;
    }
    const encounter = encounters[key];
    if (s.done.includes(key) && !encounter.repeat) continue;
    if (encounter.when && !encounter.when(s)) continue;
    options.push({
      label: encounter.label,
      hint: encounter.hint,
      act: (d) => go(d, `e:${key}`),
    });
  }
  options.push({
    label: room.leave,
    hint: "The rest of the night is out there.",
    act: (d) => street(d, room.street),
  });
  return {
    scene: room.scene,
    title: said.title || room.title,
    speaker: said.speaker,
    body:
      said.body ||
      (options.length === 1
        ? "Nothing left here but the hum. You've been thorough."
        : room.body),
    options: interrupted(s) || options,
  };
}

function street(d, node) {
  go(d, node, d.echo && { body: echoes[d.echo] });
  d.echo = null;
  if (d.pond && !d.pond.told && d.done.length > d.pond.since) {
    const reply = pondReplies[d.pond.ask];
    d.pond.told = true;
    run(d, reply.fx);
    d.said = { title: "A Reply from the Pool", body: reply.text };
  }
}

const streets = {
  low: {
    title: "Low Street",
    lift: "Take the lift up",
    liftHint: "High Street: the mast, the Archive, the Observatory.",
    other: "high",
    body: (s) =>
      s.night > 6
        ? "Perigee, the underside. Neon in the puddles, laundry on the antennas, and Radio NaN coming faintly out of every open window."
        : s.night > 3
          ? "Low Street has turned the lights down and the volume up. Somebody nods at you. Word is getting around about the record."
          : "The puddles are going grey at the edges. Shutters come down. The radios stay on, turned low, waiting to hear what you found.",
  },
  high: {
    title: "High Street",
    lift: "Take the lift down",
    liftHint: "Low Street: records, the market, the workshop.",
    other: "low",
    body: (s) =>
      s.night > 6
        ? "Perigee, the topside. Up here the stars don't twinkle and neither do the clerks. The mast ticks in the wind."
        : s.night > 3
          ? "High Street is asleep with one eye open. A grey coat crosses the far end, stops to straighten a sign, and moves on."
          : "There's a thin bright line along the edge of the world. Dawn comes quickly in orbit, and it isn't stopping for you.",
  },
};

const advice =
  '"Record shop, listening booth. Two cables, one socket. It\'ll make sense when you see it. And look closely at things before you pick one."';

function streetScreen(s, id) {
  const here = streets[id];
  const said = s.said || {};
  const options = Object.keys(rooms)
    .filter((key) => rooms[key].street === id)
    .map((key) => ({
      label: rooms[key].door,
      hint: rooms[key].hint,
      act: (d) => go(d, key),
    }));
  options.push({
    label: here.lift,
    hint: here.liftHint,
    act: (d) => street(d, here.other),
  });
  options.push(
    tracks(s).length
      ? toAir(s)
      : {
          label: "Ask Oytun where to start",
          hint: "Talkback's open. Asking is free.",
          act: (d) => {
            d.said = { speaker: "OYTUN", body: advice };
          },
        },
  );
  return {
    scene: "city",
    title: said.title || here.title,
    speaker: said.speaker,
    body: said.body || here.body(s),
    options: interrupted(s) || options,
  };
}

/* The opening */

const dials = [
  {
    label: "Nudge it left",
    hint: "The voice is thin here, but it's clean.",
    heard: "Clean as a bell, and louder.",
    act: (d) => {
      d.signal += 1;
    },
  },
  {
    label: "Hold it still",
    hint: "Static, breathing. No hurry in it.",
    heard: "You wait. The static waits with you, and gives you an hour back.",
    act: (d) => {
      d.night += 1;
    },
  },
  {
    label: "Nudge it right",
    hint: "Another voice underneath, saying something odd.",
    heard:
      'Beneath it, somebody whispers, "yeo xpn, yeo xpn." It sounds like a tape running backwards.',
    act: (d) => {
      d.flags.reverse = true;
    },
  },
];

function signalScreen() {
  return {
    scene: "signal",
    title: "88.8, After Midnight",
    speaker: "RADIO NaN",
    body: '"...last night on the air. At dawn the Linter closes every pirate station in Perigee. We have one record left, and nobody can find its B side." The dial is warm.',
    options: dials.map(({ label, hint, act }, i) => ({
      label,
      hint,
      act: (d) => {
        d.dial = i;
        act(d);
        go(d, "role");
      },
    })),
  };
}

function roleScreen(s) {
  const options = Object.keys(roles).map((id) => ({
    label: roles[id].label,
    hint: roles[id].hint,
    act: (d) => {
      become(d, id);
      go(d, "low", {
        title: "On Talkback",
        speaker: "OYTUN",
        body: '"Oytun here. I make tools for record collectors and developers. Six grooves are scattered across the city. Bring me one and we can go on air. Bring more and it\'s a record."',
      });
    },
  }));
  if (!s.flags.unplugged)
    options.push({
      label: "Switch the radio off",
      hint: "It's late. Nobody would blame you.",
      act: (d) => {
        d.flags.unplugged = true;
        d.said = {
          body: 'It keeps playing. You follow the cable to the wall. It isn\'t plugged in. "Take your time," says the voice. "What have you got?"',
        };
      },
    });
  return {
    scene: "signal",
    title: "Somebody Out There",
    speaker: "RADIO NaN",
    body: s.said
      ? s.said.body
      : `${dials[s.dial].heard}\n\n"You, with your hand on the dial. We could use you. What have you got?"`,
    options,
  };
}

/* The Linter, in person, when Heat is full */

const loot = ["Battery", "Her shelf", "Stamped form", "Bent needle"];

function linterScreen(s) {
  const back = (d, body, heat = 0) => {
    d.heat = heat;
    const node = d.from;
    delete d.from;
    go(d, node, { title: "He Moves On", body });
  };
  const options = [];
  if (has(s, "Truthy coin"))
    options.push({
      label: "Flip the truthy coin",
      hint: "Heads, you're innocent. It only works once.",
      act: (d) => {
        drop(d, "Truthy coin");
        back(
          d,
          'Heads. He asks to see the other side. Also heads. "Consistent," he admits, with real pain, and goes to bother a lamp post.',
        );
      },
    });
  if (has(s, "Empty string"))
    options.push({
      label: "Hand him the empty string",
      hint: "Let him find something wrong with it.",
      act: (d) => {
        drop(d, "Empty string");
        back(
          d,
          'He holds "" up to the light. No errors. No anything. He files it under Miscellaneous, thanks you, and leaves a little shaken.',
        );
      },
    });
  if (s.role === "feet")
    options.push({
      label: "Be somewhere else",
      hint: "You left before he finished the sentence.",
      act: (d) =>
        back(
          d,
          "By the time he's found his pen, he's talking to a coat stand. You're two rooftops away and barely breathing hard.",
          1,
        ),
    });
  const prize = loot.find((item) => has(s, item));
  if (prize)
    options.push({
      label: `Give up ${prize}`,
      hint: "He writes a very neat receipt. You won't see it again.",
      act: (d) => {
        drop(d, prize);
        back(
          d,
          "He labels it, bags it, and labels the bag. You get a receipt with beautiful margins. The street breathes out.",
        );
      },
    });
  options.push({
    label: "Answer all his questions",
    hint: "He's thorough. It takes two hours.",
    act: (d) => {
      d.night -= 2;
      back(
        d,
        "Name. Type. Purpose. Was that a tab or a space? When he finally closes the notebook, the sky has moved.",
      );
    },
  });
  return {
    scene: "city",
    title: "The Linter",
    speaker: "THE LINTER",
    body: 'A grey coat, a clipboard, shoes that don\'t make a sound. "Unexpected noise," he says, "line one." He looks at you. You appear to be line one.',
    options,
  };
}

/* On air */

function airScreen(s) {
  const n = tracks(s).length;
  const moon = s.sky === "moon";
  const count = [
    "No pieces",
    "One piece",
    "Two pieces",
    "Three pieces",
    "Four pieces",
    "Five pieces",
    "All six pieces",
  ][n];
  const options = [
    {
      label: "The city, all of it",
      hint: "Kitchens, cabs, the lot.",
      aim: "city",
    },
  ];
  if (moon && s.signal >= MOON_SIGNAL)
    options.push({
      label: "The Moon",
      hint: "Bounce it. Everyone under it gets the echo.",
      aim: "moon",
    });
  if (has(s, "Her shelf"))
    options.push({
      label: "One pair of headphones",
      hint: "She shared her albums. Send one back.",
      aim: "one",
    });
  const choices = options.map(({ aim, ...option }) => ({
    ...option,
    act: (d) => {
      d.air.aim = aim;
      go(d, "fade");
    },
  }));
  if (s.night > 0)
    choices.push({
      label: "Not yet. Back to the street",
      hint: `${plural(s.night, "hour")} left.`,
      act: (d) => street(d, "low"),
    });
  const answers =
    s.flags.friend ||
    s.done.includes("stranger") ||
    s.role === "feet" ||
    ["Stamped form", "Truthy coin", "Empty string"].some((item) =>
      has(s, item),
    );
  const aside =
    moon && s.signal < MOON_SIGNAL
      ? ` The Moon's in place, but it needs Signal ${MOON_SIGNAL}.`
      : !answers && power(s) < resistance(s)
        ? " Signal's thin, mind. He'll try to cut us off."
        : "";
  return {
    scene: "finale",
    title: "The Desk",
    speaker: "OYTUN",
    body: `"${count}. ${n > 3 ? "That's a proper side." : n ? "That'll play." : "Then we play what we've got."} I'll hold the levels, you call it.${aside} Where are we pointing this thing?"`,
    options: choices,
  };
}

function fadeScreen(s) {
  const commands = drill(s);
  const turned = commands.map((_, i) => commands[(i + s.dial + 1) % 3]);
  const next = (d, change, body) => {
    d.signal += change;
    go(d, "cut", { body });
  };
  const options = turned.map((command) => ({
    label: command,
    hint: s.flags.drilled
      ? "You practiced this."
      : "It could be. The workshop terminal would know.",
    act: (d) =>
      command === crossfade(d)
        ? next(d, 1, "Side A melts into the dark, smooth as anything.")
        : next(d, -1, "The desk howls. Every dog in Perigee answers."),
  }));
  if (s.role === "hands")
    options.push({
      label: "Bridge it with the iron",
      hint: "Skip the prompt. Join the wires yourself.",
      act: (d) =>
        next(d, 1, "One spark, one wire, no prompt. Side A fades out clean."),
    });
  options.push({
    label: "Let Oytun take it",
    hint: "Safe. No flourish.",
    act: (d) => next(d, 0, "Oytun leans over and types it. The fade is fine."),
  });
  return {
    scene: "finale",
    title: "The Crossfade",
    speaker: "OYTUN",
    body: 'Side A is running out. The desk has no faders, only a prompt, and it wants the crossfade into Side B. "I did label it," says Oytun. "The tape fell off."',
    options,
  };
}

const power = (s) =>
  s.signal + has(s, "Battery") + has(s, "Bent needle") - (s.heat >= 2 ? 1 : 0);
const resistance = (s) => (s.flags.forever ? 5 : 4);

function cutScreen(s) {
  const answer = (d, how) => {
    d.air.how = how;
    go(d, "play");
  };
  const options = [];
  if (s.flags.friend)
    options.push({
      label: "Offer him the second chair",
      hint: "He's never heard what comes after.",
      act: (d) => answer(d, "friend"),
    });
  if (has(s, "Stamped form"))
    options.push({
      label: "Show him the stamped form",
      hint: "In order. In triplicate. He'll hate it.",
      act: (d) => answer(d, "form"),
    });
  if (s.done.includes("stranger"))
    options.push({
      label: "Give the stranger the microphone",
      hint: "He's been standing behind you for some time.",
      act: (d) => answer(d, "stranger"),
    });
  const trick = ["Truthy coin", "Empty string"].find((item) => has(s, item));
  if (trick)
    options.push({
      label:
        trick === "Truthy coin"
          ? "Flip the truthy coin"
          : "State your type: empty string",
      hint:
        trick === "Truthy coin"
          ? "Heads, we stay on."
          : "Nothing, in quotes. Let him object to it.",
      act: (d) => {
        drop(d, trick);
        answer(d, "held");
      },
    });
  else if (s.role === "feet")
    options.push({
      label: "Run for the backup cable",
      hint: "He's holding one. There are two.",
      act: (d) => answer(d, "held"),
    });
  options.push({
    label: "Turn it all the way up",
    hint: `Holding the line takes ${resistance(s)}. You have ${power(s)}.`,
    act: (d) => answer(d, power(d) >= resistance(d) ? "held" : "cut"),
  });
  const arrival = s.flags.forever
    ? '"Somebody handed out a key to every door," says the Linter, already inside. "State your type." His glove is on the cable.'
    : s.flags.friend
      ? 'The Linter, in his coat, one glove on the cable. "I do have to ask," he says quietly. "State your type."'
      : 'Then a grey glove closes round the cable. "Unexpected noise," says the Linter. "State your type, or I pull this."';
  return {
    scene: "finale",
    title: "Unexpected Noise",
    speaker: "THE LINTER",
    body: `${s.said ? `${s.said.body}\n\n` : ""}${arrival}`,
    options,
  };
}

function playScreen(s) {
  const lost = s.air.how === "cut";
  const mine = tracks(s);
  const backwards =
    !lost &&
    s.flags.reverse &&
    s.sky === "mercury" &&
    has(s, "Bent needle") &&
    mine.length > 0;
  // Keep the five-key interface without silently dropping early discoveries.
  const order = s.found.filter((id) => mine.includes(id));
  const flip = order.length > (backwards ? 4 : 5);
  const side = !flip
    ? order
    : s.air.earlier
      ? order.slice(0, -3)
      : order.slice(-3);
  const options = side.map((id) => ({
    label: leads[id].label,
    hint: leads[id].hint,
    act: (d) => {
      d.air.lead = id;
      go(d, "listen");
    },
  }));
  if (flip)
    options.unshift({
      label: s.air.earlier ? "See later grooves" : "See earlier grooves",
      hint: "Flip the sleeve to see the rest of the track list.",
      act: (d) => {
        d.air.earlier = !d.air.earlier;
      },
    });
  if (backwards)
    options.push({
      label: "Play it backwards",
      hint: "Bent needle, Mercury sliding home. yeo xpn.",
      act: (d) => {
        d.air.lead = "backwards";
        go(d, "listen");
      },
    });
  if (!mine.length)
    options.push({
      label: "Play Side A again",
      hint: "It's a good side.",
      act: (d) => {
        d.air.lead = "again";
        go(d, "listen");
      },
    });
  const body = {
    cut: 'The cable\'s half out of the wall and sparking. "Thirty seconds," says Oytun, "maybe less. Pick the one you\'d save."',
    friend:
      'The Linter sits. He puts the clipboard on the floor, face down. "Needle\'s yours," says Oytun. "What do they hear first?"',
    form: 'The glove lets go. He\'s looking for his reading glasses. "Needle\'s yours," says Oytun. "What do they hear first?"',
    stranger:
      'The stranger taps the microphone, delighted. The glove slips. "Needle\'s yours," says Oytun. "What do they hear first?"',
    held: 'The glove lets go. The needle on the meter doesn\'t. "It\'s yours," says Oytun, and slides his chair back. "What do they hear first?"',
  }[s.air.how];
  return {
    scene: "vinyl",
    title: "Drop the Needle",
    speaker: "",
    body,
    options,
  };
}

function decideEnding(s) {
  const { lead, how, aim } = s.air;
  if (lead === "again") return "Side A, Again";
  if (how === "cut") return "Half a City";
  if (lead === "backwards") return "Hidden Track";
  if (how === "friend") return "Strict Equality";
  if (tracks(s).length === TRACKS.length) return "The Whole B Side";
  if (how === "stranger") return "Loose Equality";
  if (how === "form") return "Fully Covered";
  return (
    { moon: "Moonbounce", one: "Audience of One" }[aim] || "Kitchen Radios"
  );
}

function listenScreen(s) {
  const { lead } = s.air;
  const heard =
    lead === "backwards"
      ? "The needle runs backwards. Applause, then a chorus, then a breath drawn in. Every radio in Perigee leans closer."
      : lead === "again"
        ? "The needle finds the groove it knows best. All over Perigee people put the kettle on and wait for the good bit."
        : leads[lead].text;
  const card =
    s.note === null ? "" : `\n\nOytun reads your card. "${linerNotes[s.note]}"`;
  return {
    scene: "city",
    title: "Perigee, Listening",
    speaker: "",
    body: heard + card,
    options: [
      {
        label: "Stay until the sun comes up",
        hint: "You've come this far.",
        act: (d) => {
          d.ending = decideEnding(d);
          go(d, "end");
        },
      },
    ],
  };
}

function endScreen(s) {
  return {
    scene: s.ending === "Moonbounce" ? "sky" : "finale",
    title: s.ending,
    speaker: "",
    body: endings[s.ending].text,
    options: [],
  };
}

const screens = {
  signal: signalScreen,
  role: roleScreen,
  drill: drillScreen,
  linter: linterScreen,
  air: airScreen,
  fade: fadeScreen,
  cut: cutScreen,
  play: playScreen,
  listen: listenScreen,
  end: endScreen,
};

function screen(s) {
  if (!s || typeof s !== "object" || s.v !== 1 || typeof s.node !== "string")
    throw new TypeError("State must come from start() or choose()");
  const { node } = s;
  if (Object.hasOwn(screens, node)) return screens[node](s);
  if (Object.hasOwn(streets, node)) return streetScreen(s, node);
  if (Object.hasOwn(rooms, node)) return roomScreen(s, node);
  if (node.startsWith("e:") && Object.hasOwn(encounters, node.slice(2)))
    return encounterScreen(s, node.slice(2));
  throw new TypeError(`Unknown place: ${node}`);
}

/* The three functions a UI needs */

const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

// Short notes on what the last choice changed, for a UI to flash.
function compare(before, after) {
  const changes = [];
  const signed = (n) => (n > 0 ? `+${n}` : `−${-n}`);
  const hours = after.night - before.night;
  if (after.signal !== before.signal)
    changes.push(`${signed(after.signal - before.signal)} signal`);
  if (after.heat !== before.heat)
    changes.push(`${signed(after.heat - before.heat)} heat`);
  if (hours)
    changes.push(
      `${signed(hours)} ${Math.abs(hours) === 1 ? "hour" : "hours"}`,
    );
  for (const id of after.found)
    if (!before.found.includes(id)) changes.push(`Found ${titles.get(id)}`);
  for (const item of after.items)
    if (!before.items.includes(item)) changes.push(`Got ${item}`);
  for (const item of before.items)
    if (!after.items.includes(item)) changes.push(`Lost ${item}`);
  return changes;
}

function choose(state, index) {
  const { options } = screen(state);
  if (!Number.isInteger(index) || index < 0 || index >= options.length)
    throw new RangeError(`No choice ${index} here`);
  const draft = JSON.parse(JSON.stringify(state));
  draft.said = null;
  draft.changes = [];
  draft.moves += 1;
  options[index].act(draft);
  draft.signal = clamp(draft.signal, 0, MAX_SIGNAL);
  draft.heat = clamp(draft.heat, 0, MAX_HEAT);
  draft.night = Math.max(0, draft.night);
  draft.changes.push(...compare(state, draft));
  return draft;
}

function view(state) {
  const { scene, title, speaker, body, options } = screen(state);
  const playing = state.role !== null;
  return {
    scene,
    title,
    speaker: speaker || "",
    body,
    options: options.map(({ label, hint }) => ({ label, hint })),
    stats: playing
      ? [
          state.ending ? "Dawn" : `Dawn in ${state.night}h`,
          `Signal ${state.signal}/${MAX_SIGNAL}`,
          `Heat ${state.heat}/${MAX_HEAT}`,
        ]
      : [],
    items: playing
      ? [`Side B ${tracks(state).length}/${TRACKS.length}`, ...state.items]
      : [],
    found: state.found.slice(),
    ending: state.ending,
    // Extras. Safe to ignore.
    changes: state.changes.slice(),
    next: state.ending ? endings[state.ending].next : null,
  };
}

module.exports = { start, view, choose, endings: Object.keys(endings) };
