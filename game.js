/*
 * Loose Equality: a small trading game that runs on JavaScript type coercion.
 *
 * Node:    const OeyGame = require("oey");
 * Browser: <script src="game.js"></script>, then globalThis.OeyGame
 *
 * No DOM, storage, network or eval. State is plain JSON, and trade() never
 * changes the state it is given.
 */
(function (root, factory) {
  "use strict";
  const game = factory();
  if (typeof module === "object" && module && module.exports) module.exports = game;
  else root.OeyGame = game;
})(globalThis, function () {
  "use strict";

  const STARTING_POCKET = ['"2"', "0", "true", "[]", "null"];
  const TRADES_PER_ROUND = 8;
  // Longest display string the pocket keeps. It also keeps every number well
  // inside the range JavaScript can represent exactly.
  const MAX_TOKEN_LENGTH = 14;

  const crates = [
    {
      id: "albly",
      target: "1",
      title: "Albly",
      hint: "JavaScript secretly counts true as 1. Add true to 0 and it has to admit it.",
      text: "One link holds an entire collection. On Albly you can rank albums and write liner notes for the people you share them with.",
    },
    {
      id: "pond",
      target: '""',
      title: "Pond",
      hint: "[] is an empty box. Add two empty boxes together and you get empty text: nothing, in quotes.",
      text: "A question arrives while you’re away. Pond holds it on your server until you reply from Hook or Telegram.",
    },
    {
      id: "hook",
      target: "false",
      title: "Hook",
      hint: "== asks whether two things match. Ask it about null and 0. Both look like nothing, but only one is a number.",
      text: "That JS on his wrist? He taps it twice. A question from a coding agent turns up in Hook, right in the Mac menu bar.",
    },
    {
      id: "retro",
      target: "8",
      title: "Retro",
      hint: "true + true makes 2. Add your newest number to itself, then do that again.",
      text: "The Moon goes through eight phases. Retro puts them on a pixel calendar alongside five planets.",
    },
    {
      id: "y2019",
      target: '"2019"',
      title: "Cherry",
      hint: 'Quoted digits stick instead of adding, so "2" + 0 makes "20". Minus turns text back into a number. Find 19, then stick it onto "20".',
      text: "Front-end lead at Cherry. Six apps went out the door.",
    },
    {
      id: "y2021",
      target: '"2021"',
      title: "Journey",
      hint: 'Make "20" and "21" separately, then stick them together. The 1 for "21" comes from true + 0.',
      text: "Journey, remote with a New York team. The product was rebuilt between beta and launch, and was Product Hunt's No. 1 Product of the Day in 2022.",
    },
    {
      id: "y2016",
      target: '"2016"',
      title: "Mason Finance",
      hint: 'Make "20", then take "2" away, and take "2" away again. Stick what is left onto "20".',
      text: "In the 2016 chapter, follow the line across the Atlantic. Oytun led front-end work for Mason Finance remotely from Istanbul from 2017 until its acquisition in 2019.",
    },
    {
      id: "y2024",
      target: '"2024"',
      title: "Amsterdam",
      hint: '"20" and "2" stick together as "202". You only need a 4 on the end, and two pairs of true will build one.',
      text: "Amsterdam. Director and developer at Jovian, then Insify since 2025, building SmartGuide for insurance applications.",
    },
    {
      id: "y2007",
      target: '"2007"',
      title: "Northwestern",
      hint: 'This route takes seven trades. Start with a fresh pocket. "200" is "2" with 0 stuck on twice. For the 7, double your way to 8 and take true away.',
      text: "Northwestern, in Evanston: computer science, with a minor in music technology. The music half still hums in tagave, which brings vinyl pressings, CDs and digital music into one library.",
    },
  ].map((crate) => Object.freeze({ ...crate, link: "#" + crate.id }));
  Object.freeze(crates);

  function start() {
    return { pocket: STARTING_POCKET.slice(), found: [], turns: 0 };
  }

  // The only values the game knows. Anything else throws.
  function parse(token) {
    switch (token) {
      case "true":
        return true;
      case "false":
        return false;
      case "null":
        return null;
      case "NaN":
        return NaN;
      case "[]":
        return []; // a new array each time, so [] == [] is false as in real JS
    }
    if (token.length <= MAX_TOKEN_LENGTH) {
      if (/^(0|-?[1-9]\d*)$/.test(token)) return Number(token);
      if (/^"[A-Za-z0-9-]*"$/.test(token)) return token.slice(1, -1);
    }
    throw new TypeError("Not a value this game trades in: " + token);
  }

  function display(value) {
    return typeof value === "string" ? '"' + value + '"' : String(value);
  }

  function calculate(left, operator, right) {
    switch (operator) {
      case "+":
        return left + right;
      case "-":
        return left - right;
      case "==":
        return left == right; // loose on purpose: that is the game
      default:
        throw new TypeError("Operator must be +, - or ==");
    }
  }

  function isStringArray(value) {
    return Array.isArray(value) && value.every((item) => typeof item === "string");
  }

  function checkState(state) {
    if (
      state === null ||
      typeof state !== "object" ||
      !isStringArray(state.pocket) ||
      !isStringArray(state.found) ||
      !Number.isSafeInteger(state.turns) ||
      state.turns < 0
    ) {
      throw new TypeError("State must come from OeyGame.start() or OeyGame.trade()");
    }
  }

  function remark(trade) {
    const { left, operator, right, result } = trade;
    if (trade.opened) {
      return trade.allOpen
        ? trade.crate.title + ". That was the last crate. You've cleaned me out."
        : "Crate's open. " + trade.crate.title + ". Mind the splinters.";
    }
    if (!trade.fits) return "Too long for a pocket. You can look, but you can't keep it.";
    if (trade.crate) return "Good stock, but that crate's already open.";
    if (operator === "==") {
      if (left === "NaN" && right === "NaN") return "It doesn't even agree with itself.";
      if (left === "[]" && right === "[]") return "Two empty boxes. Alike, but not the same box.";
      return result === "true"
        ? "Close enough, says JavaScript. It says that a lot."
        : "Not a match. For once, nobody's arguing.";
    }
    if (result === "NaN") return "Says it's not a number. Papers say number.";
    if (trade.owned) return "You already had one of those. Still counts as a trade.";
    if (/^"\d+"$/.test(result)) return "Looks like a number. It's text. Nobody round here checks.";
    if (result[0] === '"') return "Stuck together. No refunds.";
    return "A real number. You can count on it.";
  }

  function trade(state, leftToken, operator, rightToken) {
    checkState(state);
    for (const token of [leftToken, rightToken]) {
      if (!state.pocket.includes(token)) {
        throw new RangeError("Not in your pocket: " + String(token));
      }
    }

    const result = display(calculate(parse(leftToken), operator, parse(rightToken)));
    const fits = result.length <= MAX_TOKEN_LENGTH;
    const owned = state.pocket.includes(result);

    const crate = crates.find((item) => item.target === result);
    const opened = Boolean(crate) && !state.found.includes(crate.id);
    const found = opened ? state.found.concat(crate.id) : state.found.slice();

    // turns counts every trade ever made. The Linter comes on each 8th one and
    // takes the pocket back to the starting five. Opened crates are safe.
    const turns = state.turns + 1;
    const linted = turns % TRADES_PER_ROUND === 0;
    const kept = fits && !owned ? state.pocket.concat(result) : state.pocket.slice();

    let note = remark({
      left: leftToken,
      operator,
      right: rightToken,
      result,
      fits,
      owned,
      crate,
      opened,
      allOpen: crates.every((item) => found.includes(item.id)),
    });
    if (linted) {
      note += " Linter. Act strict. He takes everything you made, but open crates stay open.";
    } else if (turns % TRADES_PER_ROUND === TRADES_PER_ROUND - 1) {
      note += " One more trade and the Linter walks through.";
    }

    return {
      state: { pocket: linted ? STARTING_POCKET.slice() : kept, found, turns },
      result,
      note,
    };
  }

  return Object.freeze({ start, crates, trade });
});
