"use strict";

// All player input becomes an index into a known list of choices. A bookmark
// replays those indices locally, never a deserialized user-provided game state.
const voyage = require("./voyage");
const { entries, lookup, projects, career } = require("./library");
const { rooms } = require("./story");

function create(code) {
  const run = {
    state: voyage.start(),
    path: "",
    index: 0,
    page: "story",
    entry: 0,
    scroll: 0,
  };
  if (code === undefined) return run;
  if (!/^B1-[1-5]{1,2048}$/i.test(code))
    throw new Error("Expected a Side B code like B1-12.");
  for (const digit of code.slice(3)) {
    if (!pick(run, Number(digit) - 1))
      throw new Error("That code takes a turn that no longer exists.");
  }
  return run;
}

function codeFor(run) {
  return run.path ? "B1-" + run.path : "";
}

function pick(run, index) {
  const options = voyage.view(run.state).options;
  if (!Number.isInteger(index) || !options[index] || run.path.length >= 2048)
    return false;
  run.state = voyage.choose(run.state, index);
  run.path += String(index + 1);
  run.index = run.scroll = 0;
  run.page = "story";
  return true;
}

function wrapIndex(n, size) {
  return size ? (n + size) % size : 0;
}

function toggle(run, page) {
  run.page = run.page === page ? "story" : page;
  run.scroll = 0;
  run.entry = 0;
}

// A single control scheme serves both raw keypresses and numbered input.
function command(run, key, viewport = { page: 0, pages: 1 }) {
  const turn = (step) => {
    run.scroll = Math.max(
      0,
      Math.min(viewport.pages - 1, viewport.page + step),
    );
  };
  if (key === "q" || key === "0") return "quit";
  if (key === "p" || key === "/" || key === "c") return "browse";
  if (key === "g") return "trade";
  if (key === "escape") {
    if (run.page === "story") return "quit";
    toggle(run, run.page);
  } else if (key === "j" || key === "m" || key === "?") {
    toggle(run, { j: "journal", m: "map", "?": "help" }[key]);
  } else if (key === "pageup" || key === "pagedown") {
    turn(key === "pageup" ? -1 : 1);
  } else if (key === "u" && run.path) {
    const previous = run.path.slice(0, -1);
    const index = Number(run.path.at(-1)) - 1;
    Object.assign(run, create(previous ? "B1-" + previous : undefined), {
      index,
    });
  } else if (
    run.page === "journal" &&
    ["up", "down", "left", "right", "n", "b"].includes(key)
  ) {
    const step = key === "down" || key === "right" || key === "n" ? 1 : -1;
    run.entry = wrapIndex(run.entry + step, run.state.found.length);
    run.scroll = 0;
  } else if (run.page !== "story") {
    if (key === "return") toggle(run, run.page);
    else if (key === "up" || key === "down") turn(key === "up" ? -1 : 1);
  } else if (run.state.ending) {
    if (key === "r") Object.assign(run, create());
  } else if (["up", "down", "left", "right"].includes(key)) {
    const step = key === "down" || key === "right" ? 1 : -1;
    run.index = wrapIndex(
      run.index + step,
      voyage.view(run.state).options.length,
    );
    run.scroll = null;
  } else if (key === "return" || /^[1-5]$/.test(key)) {
    if (key === "return" && viewport.offscreen) {
      run.scroll = null;
      return;
    }
    pick(run, key === "return" ? run.index : Number(key) - 1);
  }
}

// A discovery always opens the corresponding real directory entry.
function notes(run) {
  const { state, page } = run;
  const scene = voyage.view(state);
  if (page === "journal") {
    const count = scene.found.length;
    const entry = lookup(scene.found[count - run.entry - 1] || "");
    return {
      title: "Liner notes   " + count + "/" + entries.length,
      entry,
      lines: entry
        ? [
            entry.title,
            "",
            entry.text,
            "",
            entry.url,
            "",
            ...(count > 1
              ? ["← →  or b / n    " + (run.entry + 1) + " of " + count, ""]
              : []),
            "p  Open in portfolio",
          ]
        : [
            "No recordings yet.",
            "",
            "Solve a problem or find a groove to hear the story behind it.",
            "Press p to browse all of Oytun’s work at any time.",
          ],
    };
  }
  if (page === "map") {
    const node = state.from || state.node;
    const place = node.startsWith("e:") ? node.slice(2) : node;
    const street = (level, label) => (place === level ? "◆ " : "") + label;
    const line = ([id, room]) => {
      const here = id === place || room.encounters.includes(place);
      const known = room.encounters.filter((key) => scene.found.includes(key));
      return (
        (here ? "◆ " : "  ") +
        room.title +
        (known.length ? "   " + known.length + " found" : "")
      );
    };
    const district = (level) =>
      Object.entries(rooms)
        .filter(([, r]) => r.street === level)
        .map(line);
    return {
      title: "Perigee   /   Night map",
      lines: [
        street("high", "HIGH STREET"),
        ...district("high"),
        "  ↕  Lift",
        street("low", "LOW STREET"),
        ...district("low"),
        "",
        "Gear    " + (scene.items.join(" · ") || "Empty pockets"),
        "Grooves    " +
          career
            .map((e) => (scene.found.includes(e.id) ? e.id.slice(1) : "····"))
            .join("  "),
        "Tools    " +
          projects.filter((e) => scene.found.includes(e.id)).length +
          "/" +
          projects.length,
        "",
        scene.ending
          ? "The city is awake. Press Enter to return to your ending."
          : career.some((e) => scene.found.includes(e.id))
            ? "You can go on air from either street. More grooves change the broadcast."
            : "Find one groove to broadcast. Try the listening booth at Dead Wax.",
      ],
    };
  }
  return {
    title: "How to play",
    lines: [
      "You’re on pirate radio in a fictional city. The tools and the career inside the grooves are Oytun’s real work.",
      "",
      "Collect a groove, then return to the street to go on air. Signal carries your broadcast. Heat brings the Linter. Travel costs no time.",
      "",
      "↑ ↓    Highlight a choice and see a clue",
      "Enter  Choose     1–5  Choose directly",
      "u      Undo       m    Map and gear",
      "j      Finds      p    Portfolio",
      "/      Search     c    Contact",
      "g      Leave to play Loose Equality",
      "q      Quit and print your resume code",
      "PgUp / PgDn   Read longer pages",
      "Esc    Close this page",
      "",
      run.path
        ? "npx oey resume " + codeFor(run)
        : "Your first choice starts your recording.",
    ],
  };
}

module.exports = { create, pick, codeFor, command, notes };
