"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { PassThrough } = require("node:stream");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const { create, codeFor, command, notes } = require("../bin/dial");
const { layout } = require("../bin/press");
const { sleeve } = require("../bin/scenes");
const { view } = require("../bin/voyage");
const { entries } = require("../bin/library");
const { explore } = require("../bin/edition");
const { main } = require("../bin/oey");

const first = "12113";
const kitchen = first + "4511111";
const startAt = (path) => create("B1-" + path);

function cli(args, input = "") {
  return spawnSync(
    process.execPath,
    [join(__dirname, "../bin/oey.js"), ...args],
    {
      encoding: "utf8",
      input,
      timeout: 5000,
    },
  );
}

test("keyboard and resume codes reach the same ending, undo and replay", () => {
  const run = create();
  for (const key of kitchen) {
    command(run, key);
    assert.deepEqual(run, create(codeFor(run)));
  }
  assert.equal(view(run.state).ending, "Kitchen Radios");
  command(run, "u");
  assert.equal(run.state.ending, null);
  command(run, "return");
  assert.equal(run.state.ending, "Kitchen Radios");
  command(run, "r");
  assert.deepEqual(run, create());
  command(run, "up");
  assert.equal(run.index, 2);
  command(run, "return");
  command(run, "u");
  assert.equal(run.index, 2);
  assert.equal(codeFor(run), "");
});

test("reject bad bookmarks, impossible turns, trailing moves and oversized input", () => {
  for (const code of [
    "",
    "B1-",
    "B2-1",
    "B1-4",
    "B1-0",
    "B1-2\n",
    "B1-1;exit",
    "B1-" + kitchen + "1",
    "B1-" + "1".repeat(2049),
  ]) {
    assert.throws(() => create(code));
  }
  assert.deepEqual(create("b1-12"), startAt("12"));
  for (const args of [
    ["resume"],
    ["resume", "B1-4"],
    ["adventure", "--json"],
    ["browse", "x"],
  ]) {
    const result = cli(args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /oey --help/);
    assert.equal(result.stdout, "");
  }
});

test("flip the sleeves, read a real project or career link, then return to the same turn", () => {
  const run = startAt(first + "12");
  const before = run.state;
  command(run, "j");
  assert.equal(notes(run).entry.id, "tagave");
  command(run, "right");
  assert.equal(notes(run).entry.id, "y2007");
  command(run, "n");
  assert.equal(notes(run).entry.url, "https://tagave.app");
  command(run, "m");
  assert.ok(
    notes(run).lines.some((line) => line.includes("◆ Dead Wax Records")),
  );
  command(run, "escape");
  assert.equal(run.page, "story");
  assert.equal(run.state, before);
  for (const { id } of entries) {
    assert.notDeepEqual(sleeve(id, 0), sleeve(id, 10));
    assert.ok(sleeve(id, 10).every((row) => row.length <= 28));
  }
});

test("all views fit typical terminal sizes, including ANSI and resize warnings", () => {
  for (const path of ["", "1", "11", first, first + "12", kitchen]) {
    const run = path ? startAt(path) : create();
    for (const page of ["story", "map", "journal", "help"]) {
      run.page = page;
      for (const [w, h] of [
        [15, 5],
        [30, 10],
        [38, 16],
        [48, 15],
        [64, 22],
        [78, 22],
        [80, 24],
        [100, 28],
        [170, 60],
      ]) {
        const { pages } = layout(run, w, h, false);
        if (w >= 80 && h >= 24) assert.equal(pages, 1, page + " at " + path);
        for (let i = 0; i < pages; i++) {
          const state = { ...run, scroll: i };
          const { text } = layout(state, w, h, false);
          const color = layout(state, w, h, true).text;
          assert.equal(
            color.replace(/\x1b\[[\d;]*m/g, "").replace(/ +(?=\r\n|$)/g, ""),
            text.replace(/ +(?=\r\n|$)/g, ""),
          );
          assert.doesNotMatch(text, /\x1b|undefined/);
          assert.ok(text.split("\r\n").length < h);
          for (const line of text.split("\r\n"))
            assert.ok(line.length < w, w + ": " + line);
        }
      }
    }
  }
});

test("small terminals reveal a hidden choice before committing it and clamp manual pages", () => {
  const run = startAt("11");
  const screen = () => layout(run, 30, 10, false);
  assert.ok(screen().offscreen);
  command(run, "return", screen());
  assert.equal(run.path, "11");
  assert.match(screen().text, /◆ 1/);
  for (let i = 0; i < 10; i++) command(run, "pagedown", screen());
  assert.equal(screen().page, screen().pages - 1);
  command(run, "pageup", screen());
  assert.equal(screen().page, screen().pages - 2);
  command(run, "down", screen());
  assert.match(screen().text, /◆ 2/);
  command(run, "return", screen());
  assert.equal(view(run.state).title, "The Night Market");
});

test("numbered input reaches the finale and exits cleanly on EOF or quit", () => {
  const result = cli(["adventure"], [...kitchen].join("\n"));
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Oytun Emre Yücel/);
  assert.match(result.stdout, /Northwestern/);
  assert.match(result.stdout, /Kitchen Radios/);
  assert.ok(result.stdout.includes("npx oey resume B1-" + kitchen));
  assert.doesNotMatch(result.stdout, /\x1b/);
  const resumed = cli(["resume", "B1-" + first], "m\n\nj\n\nc\nq\n4\n");
  assert.match(resumed.stdout, /Night map/);
  assert.match(resumed.stdout, /#y2007/);
  assert.match(resumed.stdout, /oytun@xo.vision/);
  assert.match(resumed.stdout, /B1-12113\n$/);
});

function terminal() {
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const raw = [];
  let body = "";
  stdin.isTTY = stdout.isTTY = true;
  stdout.rows = 24;
  stdout.columns = 80;
  stdin.setRawMode = (mode) => raw.push(mode);
  stdout.on("data", (bytes) => {
    body += bytes.toString();
  });
  return { stdin, stdout, stderr: stdout, raw, read: () => body };
}

test("default interactive command enters the story and Esc returns from real Node search", async (t) => {
  const term = process.env.TERM;
  t.after(() => {
    if (term === undefined) delete process.env.TERM;
    else process.env.TERM = term;
  });
  process.env.TERM = "xterm-256color";
  const io = terminal();
  const session = main([], io);
  const input = io.stdin;
  assert.match(io.read(), /After Midnight/);
  input.write("12/krypto");
  assert.match(io.read(), /Kryptometer/);
  // Node also sets the meta flag on a standalone Escape.
  const esc = () =>
    input.emit("keypress", undefined, { name: "escape", meta: true });
  esc();
  assert.match(io.read(), /Esc radio/);
  esc();
  assert.match(io.read(), /On Talkback/);
  input.write("c");
  assert.match(io.read(), /Email/);
  esc();
  input.write("q");
  assert.equal(await session, 0);
  assert.match(io.read(), /B1-12\n$/);
  assert.deepEqual(io.raw, [true, false]);
});

test("directory from a sleeve selects the find, resize and interrupt restore raw mode", async () => {
  const io = terminal();
  io.stdin.isRaw = true;
  const run = startAt(first);
  const session = explore(io.stdin, io.stdout, run);
  io.stdout.columns = 21;
  io.stdout.emit("resize");
  io.stdin.write("1");
  assert.equal(run.path, first);
  io.stdout.columns = 80;
  io.stdout.emit("resize");
  io.stdin.write("jp");
  assert.match(io.read(), /#y2007/);
  io.stdin.write("\x03");
  const result = await session;
  assert.equal(result.action, "quit");
  assert.equal(result.selected.id, "y2007");
  assert.deepEqual(io.raw, [true, true]);
  assert.ok(io.read().endsWith("\x1b[?25h\x1b[?1049l"));
  assert.equal(io.stdout.listenerCount("resize"), 0);
  assert.equal(io.stdin.listenerCount("keypress"), 0);
});
