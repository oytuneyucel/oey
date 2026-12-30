#!/usr/bin/env node
"use strict";

const readline = require("node:readline");
const game = require("../game.js");
const { version } = require("../package.json");

const NAME = "Oytun Emre Yücel";
const {
  contacts,
  projects,
  career,
  sections,
  find,
  lookup,
} = require("./library.js");
const { explore } = require("./edition.js");

const HELP = `oey ${version} · Oytun Emre Yücel

Usage: oey [command] [--json]

  (none)         Play Side B in a terminal. Print contacts in a pipe.
  adventure      Start Side B, including with numbered input in a pipe
  resume <code>  Return to a broadcast, e.g. oey resume B1-12
  browse         Go straight to the portfolio
  projects       All 13 projects
  career         Six chapters, starting at Northwestern
  contact        Email and links
  find <words>   Search projects, career and contacts
  <id or year>   Read one entry, e.g. oey hook or oey 2021
  play           Play Loose Equality in your terminal
  --json         Print machine-readable results
  --help         Show this help
  --version      Show the version

On air, choose with arrows and Enter or a number. Press m for your map,
j for discoveries, p for the portfolio, ? for help or q to leave.

In the portfolio, browse with the arrow keys. Press / to search, Enter to print the
selection, o to open its web page, g to play or q to leave.
`;

const OPERATORS = ["+", "-", "=="];
const TRADES_PER_ROUND = 8; // set by game.js; test/cli.test.js checks they agree
const GOLD = "33";
const DIM = "2";
const BOLD = "1";
const CLOSED = Symbol("input closed");

/* Plain output, safe to pipe */

function contactLines() {
  return contacts.map(({ title, url }) => title.padEnd(12) + url);
}

function contactCard() {
  return [NAME, ...contactLines()].join("\n") + "\n";
}

function plainEntry(entry) {
  const title =
    entry.title.toLowerCase() === entry.id
      ? entry.title
      : `${entry.title} (${entry.id})`;
  return [title, entry.text, entry.url].filter(Boolean).join("\n") + "\n";
}

/* Interactive terminal */

function wrap(text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  lines.push(line);
  return lines;
}

function createUi(input, output) {
  const rl = readline.createInterface({ input, output });
  const color =
    Boolean(output.isTTY) &&
    !("NO_COLOR" in process.env) &&
    process.env.TERM !== "dumb";
  const width = Math.max(24, Math.min((output.columns || 76) - 4, 72));
  const queued = []; // lines typed or pasted ahead of the next question
  let waiting = null;
  let closed = false;

  rl.on("line", (line) => {
    if (!waiting) {
      queued.push(line);
      return;
    }
    const { resolve } = waiting;
    waiting = null;
    resolve(line);
  });
  rl.on("SIGINT", () => {
    queued.length = 0;
    rl.close();
  });
  rl.on("close", () => {
    closed = true;
    if (!waiting) return;
    const { reject } = waiting;
    waiting = null;
    reject(CLOSED);
  });

  function print(line = "", code) {
    const painted =
      color && code && line ? `\x1b[${code}m${line}\x1b[0m` : line;
    output.write(line ? `  ${painted}\n` : "\n");
  }

  function say(text, code) {
    for (const line of wrap(text, width)) print(line, code);
  }

  function heading(text) {
    print();
    print(text.toUpperCase(), GOLD);
  }

  function grid(cells) {
    const cellWidth = Math.max(...cells.map((cell) => cell.length)) + 3;
    const perRow = Math.max(1, Math.floor(width / cellWidth));
    for (let i = 0; i < cells.length; i += perRow) {
      const row = cells
        .slice(i, i + perRow)
        .map((cell) => cell.padEnd(cellWidth));
      print(row.join("").trimEnd());
    }
  }

  // Resolves to the typed line. Rejects with CLOSED on Ctrl+C or end of input.
  function ask(question) {
    const prompt = `  ${question} `;
    if (queued.length) {
      const line = queued.shift();
      output.write(`${prompt}${line}\n`);
      return Promise.resolve(line);
    }
    if (closed) return Promise.reject(CLOSED);
    return new Promise((resolve, reject) => {
      waiting = { resolve, reject };
      rl.setPrompt(prompt);
      rl.prompt();
    });
  }

  // Asks until it gets a number from 0 to max, or one of the shortcuts.
  async function pick(question, max, shortcuts = {}) {
    for (;;) {
      const answer = (await ask(question)).trim();
      if (Object.prototype.hasOwnProperty.call(shortcuts, answer))
        return shortcuts[answer];
      if (/^\d{1,3}$/.test(answer) && Number(answer) <= max)
        return Number(answer);
      say(`Pick a number from 0 to ${max}.`);
    }
  }

  return { print, say, heading, grid, pick, ask, close: () => rl.close() };
}

function showContact(ui) {
  ui.heading(NAME);
  for (const line of contactLines()) ui.print(line);
}

function showEntry(ui, { title, text, url }) {
  ui.heading(title);
  ui.say(text);
  if (url) ui.print(url, DIM);
}

function showOpenCrate(ui, crate) {
  const entry = lookup(crate.id);
  showEntry(ui, {
    title: crate.title,
    text: crate.text,
    url: entry && entry.url,
  });
}

async function browse(ui, title, entries) {
  for (;;) {
    ui.heading(title);
    entries.forEach((entry, i) => ui.print(`${i + 1}) ${entry.title}`));
    ui.print("0) Back");
    const choice = await ui.pick("Read which one?", entries.length);
    if (choice === 0) return;
    showEntry(ui, entries[choice - 1]);
  }
}

async function crateRoom(ui, session) {
  for (;;) {
    const { found } = session.state;
    ui.heading("Crates");
    game.crates.forEach((crate, i) => {
      const label = found.includes(crate.id)
        ? `open: ${crate.title}`
        : `sealed, wants ${crate.target}`;
      ui.print(`${i + 1}) ${label}`);
    });
    ui.print("0) Back to trading");
    const choice = await ui.pick(
      "Sealed crates give a hint. Which one?",
      game.crates.length,
      { "": 0 },
    );
    if (choice === 0) return;
    const crate = game.crates[choice - 1];
    if (found.includes(crate.id)) {
      showOpenCrate(ui, crate);
    } else {
      ui.heading(`Hint for ${crate.target}`);
      ui.say(crate.hint);
    }
  }
}

async function tradeRoom(ui, session) {
  ui.print();
  ui.say(
    "Pick a value, an operator and another value. You get whatever JavaScript says the answer is, and you keep what you started with too. Make the value written on a crate and the crate opens.",
  );

  const past = [];
  for (;;) {
    const { pocket, found, turns } = session.state;
    const sealed = game.crates.find((crate) => !found.includes(crate.id));
    const left = TRADES_PER_ROUND - (turns % TRADES_PER_ROUND);

    ui.heading("Your pocket");
    ui.grid(pocket.map((token, i) => `${i + 1}) ${token}`));
    ui.print();
    ui.say(
      `${found.length} of ${game.crates.length} crates open. ` +
        (sealed ? `Try making ${sealed.target} next.` : "That's all of them."),
    );
    ui.say(
      left === 1
        ? "The Linter empties your pocket after this trade."
        : `The Linter empties your pocket in ${left} trades.`,
      DIM,
    );
    ui.say(
      "Pick a number or type a trade like true + 0. Enter for hints, u to undo, 0 to leave.",
      DIM,
    );

    const answer = (await ui.ask("Trade?")).trim();
    if (answer === "0" || answer === "q") return;
    if (answer === "") {
      await crateRoom(ui, session);
      continue;
    }
    if (answer === "u") {
      if (past.length) session.state = past.pop();
      else ui.say("No trades to undo.");
      continue;
    }

    // Only the engine's three operators and tokens already in the pocket.
    let deal = answer.split(/\s+/);
    if (/^\d{1,3}$/.test(answer) && pocket[Number(answer) - 1]) {
      ui.grid([
        ...OPERATORS.map((operator, i) => `${i + 1}) ${operator}`),
        "0) start over",
      ]);
      const operation = await ui.pick("Operator?", OPERATORS.length, {
        "+": 1,
        "-": 2,
        "==": 3,
      });
      if (operation === 0) continue;
      const second = await ui.pick(
        "Second value? (0 starts over)",
        pocket.length,
      );
      if (second === 0) continue;
      deal = [
        pocket[Number(answer) - 1],
        OPERATORS[operation - 1],
        pocket[second - 1],
      ];
    } else if (
      deal.length !== 3 ||
      !OPERATORS.includes(deal[1]) ||
      !pocket.includes(deal[0]) ||
      !pocket.includes(deal[2])
    ) {
      ui.say(
        "Use two values from your pocket with +, - or ==. Leave a space on each side.",
      );
      continue;
    }
    past.push(session.state);
    if (past.length > 32) past.shift();
    const { state, result, note } = game.trade(session.state, ...deal);
    session.state = state;

    ui.print();
    ui.print(`${deal.join(" ")}  gives  ${result}`, BOLD);
    ui.say(note);
    if (state.found.length > found.length) {
      const id = state.found[state.found.length - 1];
      showOpenCrate(
        ui,
        game.crates.find((crate) => crate.id === id),
      );
    }
  }
}

async function frontDoor(ui) {
  const session = { state: game.start() };

  ui.print();
  ui.say(
    "A hooded figure steps out of the alleyway. Bloodshot eyes, stubble, mild smile. The scar on his wrist spells JS.",
  );
  ui.print();
  ui.say(`"You look like someone who'd add a string to a number."`);
  ui.say(`"Oytun's details are on the wall. I don't charge for that."`);
  showContact(ui);

  for (;;) {
    ui.heading("What now?");
    ui.print("1) Trade with the stranger (or press Enter)");
    ui.print(`2) Projects (${projects.length})`);
    ui.print(`3) Career (${career.length})`);
    ui.print("4) Contact");
    ui.print("0) Leave");
    const choice = await ui.pick("Pick a number:", 4, { "": 1 });
    if (choice === 0) return;
    if (choice === 1) await tradeRoom(ui, session);
    if (choice === 2) await browse(ui, "Projects", projects);
    if (choice === 3) await browse(ui, "Career", career);
    if (choice === 4) showContact(ui);
  }
}

async function play(input, output, direct = false) {
  const ui = createUi(input, output);
  try {
    if (direct) await tradeRoom(ui, { state: game.start() });
    else await frontDoor(ui);
  } catch (reason) {
    if (reason !== CLOSED) throw reason;
    ui.print();
  } finally {
    ui.close();
  }
  ui.print();
  ui.say(`"You'll be back." The stranger pockets the key.`);
}

// No cursor control or escape sequences in the transcript. Each line is a
// complete turn, including the last one if stdin ends without a newline.
async function transcript(input, output, run) {
  const { command, notes } = require("./dial");
  const { view } = require("./voyage");
  const { meters, newFind } = require("./press");
  const lines = readline.createInterface({
    input,
    crlfDelay: Infinity,
    terminal: false,
  });
  const print = (text) => output.write(text + "\n");
  function draw() {
    if (run.page !== "story") {
      const note = notes(run);
      print([note.title, ...note.lines, "Enter to return"].join("\n"));
      return;
    }
    const scene = view(run.state);
    print(
      [
        "",
        scene.title,
        scene.speaker,
        meters(scene),
        scene.body,
        scene.changes
          .filter((change) => !change.startsWith("Found "))
          .join(" · "),
      ]
        .filter(Boolean)
        .join("\n"),
    );
    const found = newFind(scene);
    if (found) print(found.url);
    scene.options.forEach(({ label, hint }, index) =>
      print(index + 1 + ") " + label + " — " + hint),
    );
    if (scene.ending) print(scene.next + "\nr  Start another night");
    print(
      "m Map   j Finds   u Undo   p Portfolio   c Contact   ? Help   q Quit",
    );
  }
  try {
    print(
      "SIDE B   /   The Last Broadcast   ·   " +
        NAME +
        "\nType a number and press Enter.",
    );
    draw();
    for await (const line of lines) {
      const key = line.trim().toLowerCase() || "return";
      const action = command(run, key);
      if (action === "quit") break;
      if (action === "trade") return { action: "game" };
      if (action === "browse") {
        print(
          key === "c"
            ? contactCard()
            : sections
                .flatMap((s) => s.items)
                .map(plainEntry)
                .join("\n"),
        );
      }
      draw();
    }
  } finally {
    lines.close();
  }
  return { action: "quit" };
}

/* Entry point */

// io is process, or anything with the same stdin, stdout and stderr.
async function main(args, io) {
  const json = args.includes("--json");
  const [command, ...terms] = args.filter((arg) => arg !== "--json");
  const terminal = io.stdin.isTTY && io.stdout.isTTY;
  const name = (command || "").toLowerCase();
  const fail = (message) => {
    io.stderr.write(message + " Try: oey --help\n");
    return 1;
  };

  const raw =
    terminal &&
    typeof io.stdin.setRawMode === "function" &&
    process.env.TERM !== "dumb";
  const adventure = ["adventure", "rpg", "side-b", "resume"].includes(name);
  if ((!command && !json && terminal) || adventure || name === "browse") {
    if (json || terms.length !== (name === "resume" ? 1 : 0)) {
      return fail(
        name === "resume"
          ? "Use oey resume <code>."
          : "Use oey " + name + " by itself.",
      );
    }
    if (!raw && name === "browse") {
      for (const section of sections)
        io.stdout.write(section.items.map(plainEntry).join("\n"));
      return 0;
    }
    const { create, codeFor } = require("./dial");
    let run;
    if (name !== "browse") {
      try {
        run = create(terms[0]);
      } catch (error) {
        return fail(error.message);
      }
    }
    const { action, selected } = raw
      ? await explore(io.stdin, io.stdout, run)
      : await transcript(io.stdin, io.stdout, run);
    if (action === "print") io.stdout.write(plainEntry(selected));
    if (run?.path)
      io.stdout.write("Back on air   npx oey resume " + codeFor(run) + "\n");
    if (action === "game") await play(io.stdin, io.stdout, true);
    return 0;
  }
  if (name === "play") {
    if (json || terms.length) return fail("Use oey play by itself.");
    await play(io.stdin, io.stdout, true);
    return 0;
  }
  if (["--help", "-h", "help"].includes(name)) {
    io.stdout.write(HELP);
    return 0;
  }
  if (["--version", "-v"].includes(name)) {
    io.stdout.write(version + "\n");
    return 0;
  }

  let result;
  if (!command)
    result = json ? { name: NAME, projects, career, contacts } : contacts;
  else if (name === "find") {
    if (!terms.join(" ").trim()) return fail("What should I look for?");
    result = find(terms.join(" "));
    if (!result.length && !json) return fail("No matches.");
  } else {
    if (terms.length) return fail("Use oey find to search several words.");
    const section = sections.find((s) => s.title.toLowerCase() === name);
    result = section ? section.items : lookup(name);
    if (!result) return fail("Unknown command or entry.");
  }

  if (json) io.stdout.write(JSON.stringify(result, null, 2) + "\n");
  else if (result === contacts) io.stdout.write(contactCard());
  else if (Array.isArray(result))
    io.stdout.write(result.map(plainEntry).join("\n"));
  else io.stdout.write(plainEntry(result));
  return 0;
}

module.exports = { main, play };

if (require.main === module) {
  // A reader that stops early, such as "oey projects | head", is not an error.
  process.stdout.on("error", (error) => {
    if (error.code === "EPIPE") process.exit(0);
    throw error;
  });
  main(process.argv.slice(2), process).then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(error);
      process.exitCode = 1;
    },
  );
}
