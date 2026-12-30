# oey  /  Side B

It’s past midnight in Perigee. You tune an old radio to 88.8 FM. At dawn the Linter will shut down the last pirate station in orbit. Oytun has one record left, and the B side is missing.

```sh
npx oey
```

Choose what you’re good at. Headphones let you make a mistake without anyone hearing it. Steady hands get you a soldering iron. Fast feet get you a head start. Turn up empty-handed and you’ll have two extra hours.

Start at Dead Wax Records or follow the lights up to High Street. Find one groove to go on air. Find all six to play the whole record. You decide who gets to hear it. There are ten endings.

## At the controls

| Key | Action |
| --- | --- |
| ↑ ↓ and Enter, or 1–5 | Read a clue and choose your move |
| m | Check the map, your gear and the missing grooves |
| j then ← → | Flip through the records you’ve found |
| u | Undo a choice |
| p or / | Browse the portfolio or search it |
| c | Show contact details |
| Esc | Close a panel or leave the story |
| PgUp and PgDn | Read longer scenes in a small terminal |
| ? | Show the controls and your current code |
| q | Leave and print a command to resume |
| r | Start a new night after the ending |

A resume code is the sequence of choices you made. It works on another machine and contains no account or device information. To pick up with a soldering iron and the first groove, try this.

```sh
npx oey resume B1-12113
```

## Meet the engineer

I’m [Oytun Emre Yücel](https://oytunemreyucel.com/), a product engineer. My work tends to start with a small annoyance. Which pressing of this record do I own? Which of my coding sessions just asked for permission? Those questions became tagave and Hook.

Perigee is fictional. The 13 projects and six chapters of my career are real. Each record links to the work behind it. You can also go straight to the portfolio.

```sh
npx oey browse
npx oey find music
npx oey tagave
npx oey 2021
npx oey projects --json
npx oey career
npx oey contact
```

In the directory, **Tab** changes sections. **/** searches across sections. **Esc** clears a search or returns to the radio. **Enter** prints the entry and exits. **o** opens a web page.

Pass `--json` by itself for the whole collection or add it to a lookup. Bare `oey` in a pipe prints a contact card. Use `oey adventure` for numbered story input in a pipe. On terminals without raw input, type one choice per line. Use **b** and **n** to turn the pages of the journal.

Set `NO_COLOR` to skip color and animation, or `OEY_STILL=1` to keep color without motion. The package has no runtime dependencies. It runs offline once installed and writes no save files. Only **o** in the directory launches a browser.

## Loose Equality

```sh
npx oey play
```

Press **g** to leave the broadcast and join the stranger with the JS tattoo. He puts five values on the table. Use two of them with `+`, `-` or `==`. JavaScript decides what you get back. You keep the result for your next trade.

Try these three trades to open the 2019 crate.

```text
"2" + 0
"20" - true
"20" + 19
```

Each of the nine crates holds a project or a career story. Every eighth trade, the Linter clears your pocket. Open crates stay open. Press **Enter** for hints, **u** to undo, or **0** to leave. You can also pick values and operators by number.

## Development

Use Node.js 18 or newer. Run `npm test` for the engine, keyboard navigation and command tests. Run `npm start` to play the local checkout.
