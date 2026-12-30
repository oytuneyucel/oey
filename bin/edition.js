"use strict";

const readline = require("node:readline");
const { execFile } = require("node:child_process");
const { sections, career, find } = require("./library.js");

const logo = [
  " ░▒▓██  ▒▓███  ██  ██",
  "░▒   ██ ▓█  ██ ██  ██",
  "▒▓   ██ █████▀ ▀█████",
  " ▓███▀  ▀████    ▄▄██",
  "                ▀██▀ ",
];

const { illustrations } = require("./scenes");

function initial() {
  return { tab: 0, index: 0, query: null, notice: "" };
}

function list(state) {
  return state.query === null ? sections[state.tab].items : find(state.query);
}

function move(state, char, key) {
  const name = key.name;
  if (key.ctrl && ["c", "d"].includes(name)) return "quit";
  if (key.ctrl || (key.meta && key.name !== "escape")) return;
  state.notice = "";
  const matches = list(state);
  if (name === "escape") {
    if (state.query === null) return "quit";
    state.query = null;
    state.index = 0;
  } else if (name === "up" || name === "down") {
    state.index = matches.length
      ? (state.index + (name === "up" ? -1 : 1) + matches.length) %
        matches.length
      : 0;
  } else if (name === "return") {
    if (matches.length) return "print";
  } else if (name === "tab" || name === "left" || name === "right") {
    const back = name === "left" || (name === "tab" && key.shift);
    state.tab =
      (state.tab + (back ? -1 : 1) + sections.length) % sections.length;
    state.query = null;
    state.index = 0;
  } else if (state.query !== null) {
    if (name === "backspace") state.query = state.query.slice(0, -1);
    else if (
      char &&
      /^[\p{L}\p{N} ._-]$/u.test(char) &&
      state.query.length < 48
    )
      state.query += char;
    else return;
    state.index = 0;
  } else if (char === "/") {
    state.query = "";
    state.index = 0;
  } else if (/^[123]$/.test(char)) {
    state.tab = Number(char) - 1;
    state.index = 0;
  } else if (char === "q") return "quit";
  else if (char === "g") return "game";
  else if (char === "o") return "open";
}

function fit(text, width) {
  return text.length <= width ? text : text.slice(0, width - 1) + "…";
}

function wrap(text, width) {
  const lines = [];
  let line = "";
  for (let word of text.split(" ")) {
    if (line && line.length + word.length + 1 > width) {
      lines.push(line);
      line = "";
    }
    while (word.length > width) {
      lines.push(word.slice(0, width));
      word = word.slice(width);
    }
    line += (line ? " " : "") + word;
  }
  return [...lines, line];
}

// Render one complete frame. All text is local, so key presses never wait for I/O.
function render(state, columns, rows, color) {
  const width = Math.max(12, Math.min(98, columns - 5));
  const pad = " ".repeat(Math.max(0, Math.floor((columns - width) / 2)));
  const paint = (text, code) =>
    color ? "\x1b[" + code + "m" + text + "\x1b[0m" : text;
  const gold = (text) => paint(text, "1;38;5;220");
  const dim = (text) => paint(text, "38;5;245");
  const bold = (text) => paint(text, "1");
  const lines = [];
  if (columns < 30 || rows < 10) {
    return ["oey", "Resize to 30x10", "q to exit"]
      .slice(0, Math.max(1, rows - 1))
      .map((s) => fit(s, Math.max(1, columns - 1)))
      .join("\r\n");
  }
  const split = width >= 64 && rows >= 16;
  const header = rows >= 23 && width >= 52;
  if (header) {
    const captions = [
      "",
      "Oytun Emre Yücel",
      "Product engineer",
      "oytunemreyucel.com",
      "",
    ];
    logo.forEach((s, i) =>
      lines.push(
        gold(s) + "    " + (i === 1 ? bold(captions[i]) : dim(captions[i])),
      ),
    );
    lines.push("");
  } else if (rows >= 15) {
    lines.push(gold("oey") + "   " + bold("Oytun Emre Yücel"), "");
  }
  const items = list(state);
  const selected = items[state.index];
  const searching = state.query !== null;
  const tabs = sections.map((s, i) => {
    const text = (width >= 37 ? i + 1 + " " : "") + s.title;
    return i === state.tab ? gold(color ? text : "[" + text + "]") : dim(text);
  });
  const title = searching
    ? gold("/ ") + state.query.slice(-(width - 4)) + "▏"
    : tabs.join(width >= 37 ? "    " : " ");
  lines.push(title, dim("─".repeat(width)));
  const help = searching
    ? width >= 35
      ? "↑↓ select   Enter print   Esc clear"
      : "↑↓  ↵ print  Esc clear"
    : width >= 67
      ? "↑↓ move   Tab section   / find   ↵ print   o open   g play   q quit"
      : width >= 42
        ? "↑↓  Tab  / find  ↵ print  o open  g  q quit"
        : "↑↓  ⇥  /  ↵  g  q quit";
  const guide =
    state.radio && !searching
      ? width >= 70
        ? "Esc radio   ↑↓ move   Tab section   / find   ↵ print   o open   q quit"
        : width >= 40
          ? "Esc radio  ↑↓  Tab  / find  ↵ print  q"
          : "Esc radio  ↑↓  ⇥  /  ↵  q"
      : help;
  const footer = [
    dim("─".repeat(width)),
    dim(fit(state.notice || guide, width)),
  ];
  const slots = rows - lines.length - footer.length - 1;
  if (!selected) {
    lines.push("No matches.", dim(fit("Try music, Mac or a year.", width)));
  } else {
    const col = split ? 25 : 0;
    const space = width - col;
    const detail = [];
    const art = illustrations[selected.id];
    const summary = selected.text ? wrap(selected.text, space) : [];
    const link = wrap(selected.url, space);
    if (
      split &&
      art &&
      slots >= art.length + summary.length + link.length + 5
    ) {
      detail.push(...art.map(gold), "");
    }
    if (
      split &&
      career.includes(selected) &&
      slots >= summary.length + link.length + 7
    ) {
      const years = career.map((e) => e.id.slice(1));
      const stops = career.map((e) => (e === selected ? "●" : "○"));
      detail.push(gold(" " + stops.join("─────")), dim(years.join("  ")), "");
    }
    if (split) detail.push(bold(fit(selected.title, space)), "");
    detail.push(...summary);
    if (summary.length) detail.push("");
    detail.push(...link.map(gold));
    if (split && detail.length > slots) detail.splice(1, 1);
    const visible = split
      ? slots
      : Math.max(1, Math.min(4, slots - detail.length - 1));
    const start = Math.max(
      0,
      Math.min(state.index - Math.floor(visible / 2), items.length - visible),
    );
    const choices = items.slice(start, start + visible).map((entry, i) => {
      const current = start + i === state.index;
      const label = fit(
        (current ? "◆ " : "  ") + entry.title,
        (col || width) - 1,
      );
      const cell = split ? label.padEnd(col) : label;
      return current ? gold(cell) : cell;
    });
    if (split) {
      for (let i = 0; i < slots; i++)
        lines.push((choices[i] || " ".repeat(col)) + (detail[i] || ""));
    } else {
      lines.push(
        ...choices,
        "",
        ...detail.slice(0, Math.max(0, slots - choices.length - 1)),
      );
    }
  }
  while (lines.length < rows - footer.length - 1) lines.push("");
  return [...lines, ...footer].map((line) => pad + line).join("\r\n");
}

function openWeb(url, done) {
  if (!url.startsWith("https://"))
    return done("Press Enter to print this address.");
  const [command, ...args] =
    process.platform === "win32"
      ? ["rundll32", "url.dll,FileProtocolHandler"]
      : [process.platform === "darwin" ? "open" : "xdg-open"];
  execFile(command, [...args, url], { timeout: 6000 }, (error) =>
    done(
      error
        ? "No browser available. Enter prints the URL."
        : "Opened in your browser.",
    ),
  );
}

function explore(input, output, run = null) {
  const { command } = require("./dial");
  const { layout } = require("./press");
  let browsing = !run;
  let state = initial();
  let viewport;
  let previous = [];
  let tick = 10;
  let timer;
  const color = !("NO_COLOR" in process.env);
  return new Promise((resolve, reject) => {
    const wasRaw = input.isRaw;
    let active = true;
    function done(action, error) {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      input.removeListener("keypress", keypress);
      input.removeListener("end", stop);
      output.removeListener("resize", resize);
      for (const signal of signals) process.removeListener(signal, stop);
      input.setRawMode(Boolean(wasRaw));
      input.pause();
      output.write("\x1b[?25h\x1b[?1049l");
      if (error) reject(error);
      else resolve({ action, selected: list(state)[state.index] });
    }
    const stop = () => done("quit");
    const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
    function resize() {
      previous = [];
      draw();
    }
    function draw() {
      if (!active) return;
      try {
        const w = output.columns || 80;
        const h = Math.min(output.rows || 24, 34);
        if (!browsing) viewport = layout(run, w, h, color, tick);
        const frame = browsing ? render(state, w, h, color) : viewport.text;
        const next = frame.split("\r\n");
        // Paint only changed rows. A moving needle never clears the screen.
        let update = previous.length ? "" : "\x1b[H\x1b[2J";
        for (let i = 0; i < Math.max(previous.length, next.length); i++) {
          if (previous[i] !== next[i]) {
            update += "\x1b[" + (i + 1) + ";1H\x1b[2K" + (next[i] || "");
          }
        }
        if (update) output.write(update);
        previous = next;
      } catch (error) {
        done("quit", error);
      }
    }
    function tune() {
      clearTimeout(timer);
      if (
        browsing ||
        !color ||
        process.env.OEY_STILL ||
        output.columns < 78 ||
        output.rows < 22
      ) {
        tick = 10;
        return draw();
      }
      tick = 0;
      function pulse() {
        draw();
        if (active && tick < 10)
          timer = setTimeout(() => {
            tick++;
            pulse();
          }, 82);
      }
      pulse();
    }
    function keypress(char, key = {}) {
      if (!active) return;
      if (key.ctrl && ["c", "d"].includes(key.name)) return stop();
      if (key.ctrl || (key.meta && key.name !== "escape")) return;
      if (!browsing) {
        if (
          (output.columns < 30 || output.rows < 10) &&
          !["q", "0"].includes(char) &&
          key.name !== "escape"
        )
          return;
        const special = [
          "up",
          "down",
          "left",
          "right",
          "return",
          "escape",
          "pageup",
          "pagedown",
        ];
        const name = special.includes(key.name)
          ? key.name
          : (char || "").toLowerCase();
        const before = run.state;
        const action = command(run, name, viewport);
        if (action === "quit") return stop();
        if (action === "trade") return done("game");
        if (action === "browse") {
          state = { ...initial(), radio: true };
          if (
            name === "p" &&
            run.page === "journal" &&
            run.state.found.length
          ) {
            const id = run.state.found.at(-1 - run.entry);
            state.tab = career.some((item) => item.id === id) ? 1 : 0;
            state.index = list(state).findIndex((item) => item.id === id);
          }
          if (name === "/") state.query = "";
          if (name === "c") state.tab = 2;
          browsing = true;
        }
        if (browsing || run.state !== before) return tune();
        return draw();
      }
      if (run && key.name === "escape" && state.query === null) {
        browsing = false;
        return draw();
      }
      const action = move(state, char, key);
      if (action === "open") {
        const { url } = list(state)[state.index];
        openWeb(url, (message) => {
          if (list(state)[state.index]?.url === url) {
            state.notice = message;
            draw();
          }
        });
      } else if (action) return done(action);
      draw();
    }
    readline.emitKeypressEvents(input);
    input.setRawMode(true);
    output.write("\x1b[?1049h\x1b[?25l");
    for (const signal of signals) process.once(signal, stop);
    input.once("end", stop);
    input.on("keypress", keypress);
    output.on("resize", resize);
    input.resume();
    tune();
  });
}

module.exports = { explore, render, move, list, initial };
