"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const OeyGame = require("../game.js");

const STARTING_POCKET = ['"2"', "0", "true", "[]", "null"];

// One full route per crate, in crate order: [left, operator, right, result].
const SOLUTIONS = {
  // 1 trade
  albly: [["true", "+", "0", "1"]],
  // 1 trade
  pond: [["[]", "+", "[]", '""']],
  // 1 trade
  hook: [["null", "==", "0", "false"]],
  // 3 trades
  retro: [
    ["true", "+", "true", "2"],
    ["2", "+", "2", "4"],
    ["4", "+", "4", "8"],
  ],
  // 3 trades
  y2019: [
    ['"2"', "+", "0", '"20"'],
    ['"20"', "-", "true", "19"],
    ['"20"', "+", "19", '"2019"'],
  ],
  // 4 trades
  y2021: [
    ['"2"', "+", "0", '"20"'],
    ["true", "+", "0", "1"],
    ['"2"', "+", "1", '"21"'],
    ['"20"', "+", '"21"', '"2021"'],
  ],
  // 4 trades
  y2016: [
    ['"2"', "+", "0", '"20"'],
    ['"20"', "-", '"2"', "18"],
    ["18", "-", '"2"', "16"],
    ['"20"', "+", "16", '"2016"'],
  ],
  // 5 trades
  y2024: [
    ['"2"', "+", "0", '"20"'],
    ['"20"', "+", '"2"', '"202"'],
    ["true", "+", "true", "2"],
    ["2", "+", "2", "4"],
    ['"202"', "+", "4", '"2024"'],
  ],
  // 7 trades
  y2007: [
    ['"2"', "+", "0", '"20"'],
    ['"20"', "+", "0", '"200"'],
    ["true", "+", "true", "2"],
    ["2", "+", "2", "4"],
    ["4", "+", "4", "8"],
    ["8", "-", "true", "7"],
    ['"200"', "+", "7", '"2007"'],
  ],
};

function run(state, route) {
  for (const [left, operator, right, expected] of route) {
    const outcome = OeyGame.trade(state, left, operator, right);
    if (expected !== undefined) assert.equal(outcome.result, expected);
    state = outcome.state;
  }
  return state;
}

function repeat(count, step) {
  return Array.from({ length: count }, () => step);
}

test("start returns a fresh, plain, JSON-safe state", () => {
  const state = OeyGame.start();
  assert.deepEqual(state, { pocket: STARTING_POCKET, found: [], turns: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state);
  state.pocket.push("1");
  state.found.push("albly");
  assert.deepEqual(OeyGame.start(), { pocket: STARTING_POCKET, found: [], turns: 0 });
});

test("crates have the agreed shape", () => {
  const { crates } = OeyGame;
  assert.ok(Array.isArray(crates));
  assert.ok(crates.length >= 7 && crates.length <= 9);
  for (const crate of crates) {
    assert.deepEqual(Object.keys(crate).sort(), ["hint", "id", "link", "target", "text", "title"]);
    for (const value of Object.values(crate)) {
      assert.equal(typeof value, "string");
      assert.notEqual(value, "");
    }
    assert.equal(crate.link, "#" + crate.id);
  }
  assert.equal(new Set(crates.map((crate) => crate.id)).size, crates.length);
  assert.equal(new Set(crates.map((crate) => crate.target)).size, crates.length);
});

test("every crate has a listed solution, and they get longer", () => {
  assert.deepEqual(Object.keys(SOLUTIONS), OeyGame.crates.map((crate) => crate.id));
  const lengths = Object.values(SOLUTIONS).map((route) => route.length);
  assert.deepEqual(lengths, [1, 1, 1, 3, 3, 4, 4, 5, 7]);
});

for (const crate of OeyGame.crates) {
  const route = SOLUTIONS[crate.id] || [];
  test(`${crate.id}: ${crate.target} opens in ${route.length} trade(s) from a new pocket`, () => {
    const before = run(OeyGame.start(), route.slice(0, -1));
    assert.ok(!before.found.includes(crate.id));
    const after = run(before, route.slice(-1));
    assert.ok(after.found.includes(crate.id));
    assert.equal(route[route.length - 1][3], crate.target);
    assert.equal(after.turns, route.length);
  });
}

test("all crates can be opened in one game, starting with the hardest", () => {
  let state = OeyGame.start();
  for (const route of Object.values(SOLUTIONS).reverse()) {
    // Wait for the Linter when the route no longer fits in this round.
    while (8 - (state.turns % 8) < route.length) state = run(state, [["true", "+", "0"]]);
    state = run(state, route);
  }
  assert.deepEqual([...state.found].sort(), Object.keys(SOLUTIONS).sort());
});

test("a crate opens only once", () => {
  const state = run(OeyGame.start(), [
    ["true", "+", "0"],
    ["0", "+", "true"],
  ]);
  assert.deepEqual(state.found, ["albly"]);
});

test("results match real JavaScript", () => {
  const cases = [
    ['"2"', "+", '"2"', "2" + "2"],
    ['"2"', "-", '"2"', "2" - "2"],
    ['"2"', "+", "true", "2" + true],
    ['"2"', "+", "null", "2" + null],
    ['"2"', "+", "[]", "2" + []],
    ['"2"', "==", "true", "2" == true],
    ["0", "+", "null", 0 + null],
    ["0", "-", "true", 0 - true],
    ["0", "==", "[]", 0 == []],
    ["0", "==", "null", 0 == null],
    ["true", "+", "[]", true + []],
    ["true", "-", "[]", true - []],
    ["[]", "+", "null", [] + null],
    ["[]", "-", "[]", [] - []],
    ["[]", "==", "[]", [] == []],
    ["null", "==", "null", null == null],
  ];
  for (const [left, operator, right, value] of cases) {
    const expected = typeof value === "string" ? `"${value}"` : String(value);
    const { result } = OeyGame.trade(OeyGame.start(), left, operator, right);
    assert.equal(result, expected, `${left} ${operator} ${right}`);
  }
});

test("NaN can be made, kept and traded", () => {
  let state = run(OeyGame.start(), [
    ['"2"', "+", "true", '"2true"'],
    ['"2true"', "-", "0", "NaN"],
    ["NaN", "==", "NaN", "false"],
    ["NaN", "+", "[]", '"NaN"'],
  ]);
  assert.ok(state.pocket.includes("NaN"));
});

test("trade keeps its operands and leaves the old state alone", () => {
  const before = OeyGame.start();
  Object.freeze(before.pocket);
  Object.freeze(before.found);
  Object.freeze(before);
  const { state } = OeyGame.trade(before, "true", "+", "0");
  assert.deepEqual(before, { pocket: STARTING_POCKET, found: [], turns: 0 });
  assert.deepEqual(state, { pocket: [...STARTING_POCKET, "1"], found: ["albly"], turns: 1 });
  assert.notEqual(state.pocket, before.pocket);
  assert.notEqual(state.found, before.found);
});

test("a saved state carries on after a JSON round trip", () => {
  const saved = JSON.stringify(run(OeyGame.start(), SOLUTIONS.y2007.slice(0, 6)));
  const state = run(JSON.parse(saved), SOLUTIONS.y2007.slice(6));
  assert.ok(state.found.includes("y2007"));
});

test("the pocket resets on the 8th trade and not before", () => {
  const seventh = run(OeyGame.start(), repeat(7, ["true", "+", "0"]));
  assert.deepEqual(seventh.pocket, [...STARTING_POCKET, "1"]);
  const eighth = run(seventh, [["true", "+", "0"]]);
  assert.deepEqual(eighth, { pocket: STARTING_POCKET, found: ["albly"], turns: 8 });
  const sixteenth = run(eighth, repeat(8, ["true", "+", "0"]));
  assert.deepEqual(sixteenth, { pocket: STARTING_POCKET, found: ["albly"], turns: 16 });
});

test("the 8th trade can still open a crate", () => {
  const seventh = run(OeyGame.start(), repeat(7, ["true", "+", "0"]));
  const { state, result } = OeyGame.trade(seventh, "[]", "+", "[]");
  assert.equal(result, '""');
  assert.deepEqual(state, { pocket: STARTING_POCKET, found: ["albly", "pond"], turns: 8 });
});

test("notes warn about the Linter one trade early", () => {
  const sixth = run(OeyGame.start(), repeat(6, ["true", "+", "0"]));
  const seventh = OeyGame.trade(sixth, "true", "+", "0");
  assert.match(seventh.note, /One more trade/);
  const eighth = OeyGame.trade(seventh.state, "true", "+", "0");
  assert.match(eighth.note, /Act strict/);
});

test("results over the length cap are shown but not kept", () => {
  const before = run(OeyGame.start(), [
    ['"2"', "+", '"2"', '"22"'],
    ['"22"', "+", '"22"', '"2222"'],
    ['"2222"', "+", '"2222"', '"22222222"'],
  ]);
  const { state, result, note } = OeyGame.trade(before, '"22222222"', "+", '"22222222"');
  assert.equal(result, '"2222222222222222"');
  assert.deepEqual(state.pocket, before.pocket);
  assert.equal(state.turns, 4);
  assert.match(note, /Too long/);
});

test("invalid input throws", () => {
  const { start, trade } = OeyGame;
  for (const operator of ["*", "===", "", " +", undefined, "constructor"]) {
    assert.throws(() => trade(start(), "0", operator, "0"), TypeError);
  }
  for (const token of ["1", "2", '"2019"', "process.exit()", "", undefined, null, 0]) {
    assert.throws(() => trade(start(), token, "+", "0"), RangeError);
    assert.throws(() => trade(start(), "0", "+", token), RangeError);
  }
  for (const state of [
    undefined,
    null,
    "state",
    {},
    { pocket: "0", found: [], turns: 0 },
    { pocket: [0], found: [], turns: 0 },
    { pocket: ["0"], found: null, turns: 0 },
    { pocket: ["0"], found: [], turns: -1 },
    { pocket: ["0"], found: [], turns: 1.5 },
  ]) {
    assert.throws(() => trade(state, "0", "+", "0"), TypeError);
  }
  // Being in the pocket does not make something a value.
  for (const token of ["alert(1)", "1e3", "-0", "{}", '"a"b"', "9".repeat(15)]) {
    const forged = { pocket: [token, "0"], found: [], turns: 0 };
    assert.throws(() => trade(forged, token, "+", "0"), TypeError);
  }
});

test("a classic browser script exposes globalThis.OeyGame", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "game.js"), "utf8");
  const page = vm.createContext({});
  vm.runInContext(source, page);
  assert.deepEqual(Object.keys(page), ["OeyGame"]);
  const played = vm.runInContext(
    'JSON.stringify(OeyGame.trade(OeyGame.start(), "true", "+", "0").state)',
    page
  );
  assert.deepEqual(JSON.parse(played).found, ["albly"]);
});
