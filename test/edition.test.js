"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { PassThrough } = require("node:stream");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const { explore, render, move, list, initial } = require("../bin/edition");
const { find, lookup } = require("../bin/library");

function run(args, input = "") {
  return spawnSync(
    process.execPath,
    [join(__dirname, "../bin/oey.js"), ...args],
    { encoding: "utf8", input, timeout: 5000 },
  );
}

test("search includes topics, names and unaccented words", () => {
  assert.deepEqual(
    find("MUSIC")
      .slice(0, 4)
      .map((x) => x.id),
    ["tagave", "albly", "aggregato", "connections"],
  );
  assert.equal(find("istanbul parasut")[0].id, "y2011");
  assert.equal(lookup("2021").id, "y2021");
  assert.equal(lookup("cryptometer").url, "https://kryptometer.com/");
  assert.deepEqual(find("no-such-app"), []);
});

test("data commands produce clean JSON, also on an empty search", () => {
  const full = JSON.parse(run(["--json"]).stdout);
  assert.equal(full.projects.length, 13);
  assert.equal(full.career.length, 6);
  assert.deepEqual(
    full.contacts,
    JSON.parse(run(["contact", "--json"]).stdout),
  );
  assert.equal(JSON.parse(run(["--json", "2021"]).stdout).id, "y2021");
  assert.deepEqual(JSON.parse(run(["find", "coffee", "--json"]).stdout), []);
  assert.equal(
    JSON.parse(run(["find", "music", "tags", "--json"]).stdout)[0].id,
    "tagave",
  );
  assert.equal(run(["find"]).status, 1);
  assert.equal(run(["find", "coffee"]).status, 1);
  assert.equal(run(["contact", "bad"]).status, 1);
});

test("keyboard wraps and the search field treats shortcuts as text", () => {
  const s = initial();
  move(s, "", { name: "up" });
  assert.equal(list(s)[s.index].id, "retro");
  move(s, "", { name: "down" });
  assert.equal(s.index, 0);
  move(s, "", { name: "right" });
  assert.equal(list(s)[0].id, "y2007");
  move(s, "", { name: "tab" });
  assert.equal(list(s)[0].id, "email");
  move(s, "/", {});
  for (const key of "qog12") assert.equal(move(s, key, {}), undefined);
  assert.equal(s.query, "qog12");
  assert.equal(move(s, "", { name: "return" }), undefined);
  move(s, "", { name: "backspace" });
  assert.equal(s.query, "qog1");
  move(s, "", { name: "escape" });
  assert.equal(s.query, null);
  assert.equal(move(s, "q", {}), "quit");
  assert.equal(move(s, "g", {}), "game");
  assert.equal(move(s, "", { name: "return" }), "print");
});

test("layouts fit small terminals and stay legible without color", () => {
  for (const [columns, rows] of [
    [22, 6],
    [30, 10],
    [34, 15],
    [40, 20],
    [50, 21],
    [59, 23],
    [69, 16],
    [80, 24],
    [120, 36],
  ]) {
    for (const tab of [0, 1, 2]) {
      const s = { ...initial(), tab };
      for (let index = 0; index < list(s).length; index++) {
        const text = render({ ...s, index }, columns, rows, false);
        const lines = text.split("\r\n");
        assert.ok(lines.length < rows);
        assert.ok(!text.includes("\x1b"));
        assert.ok(
          lines.every((line) => line.length < columns),
          columns + "x" + rows + " " + index,
        );
        if (columns >= 30) assert.ok(text.includes(list(s)[index].title));
      }
    }
  }
});

test("exit, end of input, game and interrupt restore the terminal", async () => {
  for (const [key, expected] of [
    ["q", "quit"],
    ["g", "game"],
    ["\x03", "quit"],
    [null, "quit"],
    ["\r", "print"],
  ]) {
    const input = new PassThrough();
    const output = new PassThrough();
    const raw = [];
    input.setRawMode = (value) => raw.push(value);
    let text = "";
    output.on("data", (chunk) => (text += chunk.toString()));
    const session = explore(input, output);
    output.emit("resize");
    if (key === null) input.end();
    else input.write(key);
    const result = await session;
    assert.equal(result.action, expected);
    assert.deepEqual(raw, [true, false]);
    assert.ok(text.endsWith("\x1b[?25h\x1b[?1049l"));
    assert.equal(output.listenerCount("resize"), 0);
    assert.equal(input.listenerCount("keypress"), 0);
  }
});

test("direct game input trades exact values, rejects code and supports undo", () => {
  const result = run(
    ["play"],
    "true + 0\nu\ntrue + 0\ntrue + process.exit()\n0\n",
  );
  assert.equal(result.status, 0);
  assert.equal(result.stdout.match(/true \+ 0  gives  1/g).length, 2);
  assert.equal(result.stdout.match(/0 of 9 crates open/g).length, 2);
  assert.match(result.stdout, /Use two values/);
  assert.match(result.stdout, /You'll be back/);
});
