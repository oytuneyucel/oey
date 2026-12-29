"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { PassThrough } = require("node:stream");
const { version } = require("../package.json");
const compendium = require("../compendium.json");
const { crates } = require("../game.js");
const { play } = require("../bin/oey.js");

const BIN = path.join(__dirname, "..", "bin", "oey.js");
const DETAILS = [
  "Oytun Emre Yücel",
  "oytun@xo.vision",
  "oytunemreyucel.com/",
  "linkedin.com/in/oytuneyucel",
  "github.com/oytuneyucel",
  "x.com/oytuneyucel",
];

function oey(args = [], input = "") {
  return spawnSync(process.execPath, [BIN, ...args], {
    encoding: "utf8",
    input,
    timeout: 10000,
  });
}

// Plays with the given answers, then ends the input.
async function session(answers) {
  const input = new PassThrough();
  const output = new PassThrough();
  let text = "";
  output.setEncoding("utf8");
  output.on("data", (chunk) => {
    text += chunk;
  });
  input.end(answers.map((answer) => `${answer}\n`).join(""));
  await play(input, output);
  await new Promise((resolve) => setImmediate(resolve));
  return text;
}

test("the compendium has 13 projects, then 6 career records", () => {
  assert.equal(compendium.length, 19);
  compendium.forEach((entry, i) => {
    assert.deepEqual(Object.keys(entry).sort(), ["id", "text", "title", "url"]);
    assert.equal(
      /^y\d{4}$/.test(entry.id),
      i >= 13,
      `${entry.id} is in the wrong section`,
    );
    assert.match(entry.url, /^https:\/\//);
    assert.ok(entry.title && entry.text);
  });
  assert.equal(new Set(compendium.map((entry) => entry.id)).size, 19);
});

test("every crate leads to a compendium entry", () => {
  const ids = compendium.map((entry) => entry.id);
  for (const crate of crates) assert.ok(ids.includes(crate.id), crate.id);
});

test("piped output is the plain contact card, and it exits", () => {
  const { status, stdout, stderr } = oey([], "1\n1\n1\n");
  assert.equal(status, 0);
  assert.equal(stderr, "");
  for (const detail of DETAILS) assert.ok(stdout.includes(detail), detail);
  assert.ok(!stdout.includes("\x1b"));
  assert.equal(stdout.trim().split("\n").length, 6);
});

test("commands print and exit", () => {
  assert.equal(oey(["--version"]).stdout, `${version}\n`);
  assert.match(oey(["--help"]).stdout, /Usage: oey/);
  assert.equal(oey(["contact"]).stdout, oey().stdout);
  const projects = oey(["projects"]).stdout;
  const career = oey(["career"]).stdout;
  compendium.forEach((entry, i) => {
    assert.ok((i < 13 ? projects : career).includes(entry.url), entry.id);
    const single = oey([entry.id]);
    assert.equal(single.status, 0);
    assert.ok(single.stdout.includes(entry.text), entry.id);
  });
});

test("an unknown command fails with a pointer to help", () => {
  const { status, stdout, stderr } = oey(["nope"]);
  assert.equal(status, 1);
  assert.equal(stdout, "");
  assert.match(stderr, /oey --help/);
});

test("the first screen shows contact details, and 0 leaves", async () => {
  const text = await session(["0"]);
  for (const detail of DETAILS.slice(1))
    assert.ok(text.includes(detail), detail);
  assert.match(text, /You'll be back/);
});

test("a trade made by numbers opens a crate", async () => {
  // Trade, true, +, 0
  const text = await session(["1", "3", "1", "2", "0", "0"]);
  assert.match(text, /true \+ 0 {2}gives {2}1/);
  assert.match(text, /1 of 9 crates open/);
  assert.ok(
    text.includes(compendium.find((entry) => entry.id === "albly").url),
  );
});

test("hints, projects and career can be reached and left", async () => {
  const text = await session([
    "1",
    "",
    "1",
    "0",
    "0",
    "2",
    "1",
    "0",
    "3",
    "1",
    "0",
    "4",
    "0",
  ]);
  assert.match(text, /HINT FOR 1/);
  assert.ok(text.includes(compendium[0].url));
  assert.ok(text.includes(compendium[13].url));
  assert.match(text, /You'll be back/);
});

test("bad numbers are asked again", async () => {
  const text = await session(["9", "abc", "0"]);
  assert.equal(text.match(/Pick a number from 0 to 4\./g).length, 2);
});

test("the Linter countdown agrees with the game", async () => {
  const text = await session([
    "1",
    ...Array(8).fill(["3", "1", "2"]).flat(),
    "0",
    "0",
  ]);
  const last = text.lastIndexOf("empties your pocket after this trade");
  assert.ok(last > 0);
  assert.ok(text.indexOf("Act strict") > last);
  assert.equal(text.match(/in 8 trades/g).length, 2);
});

test("end of input leaves politely, even mid-trade", async () => {
  assert.match(await session([]), /You'll be back/);
  assert.match(await session(["1", "3"]), /You'll be back/);
});

test("Ctrl+C leaves politely", { timeout: 10000 }, async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  output.isTTY = true; // puts readline in terminal mode, where Ctrl+C is a key
  let text = "";
  output.setEncoding("utf8");
  output.on("data", (chunk) => {
    text += chunk;
  });
  const playing = play(input, output);
  input.write("\x03");
  await playing;
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(text, /You'll be back/);
});
