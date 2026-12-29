# oey

Oytun Emre Yücel’s [portfolio](https://oytunemreyucel.com/) in your terminal. Browse 13 projects, follow six career chapters or ask the stranger with the JS tattoo for a game.

```sh
npx oey
```

Use the arrow keys to browse. Press **/** to search across sections, then type a name, a subject or a year. **Esc** clears the search. **Tab** switches sections. **Enter** leaves the selected entry in your terminal. **o** opens its web page. **g** starts Loose Equality. **q** exits.

## Go straight to an entry

```sh
npx oey find music
npx oey tagave
npx oey 2021
npx oey projects --json
npx oey career
npx oey contact
```

Pass `--json` by itself for the whole collection or add it to any lookup. A plain `oey` in a pipe prints a contact card. Set `NO_COLOR` to skip color. Terminals without raw keyboard input get a numbered menu.

The package has no runtime dependencies. The directory and game run offline once installed. Only an explicit **o** in the directory launches a browser. The app saves no history.

## Loose Equality

```sh
npx oey play
```

The stranger puts five values on the table. Use two of them with `+`, `-` or `==`. JavaScript decides what you get back. You keep the result for your next trade.

Try these three trades to open the 2019 crate.

```text
"2" + 0
"20" - true
"20" + 19
```

Each of the nine crates holds a project or a career story. Every eighth trade, the Linter clears your pocket. Open crates stay open. Press **Enter** for hints, **u** to undo, or **0** to leave. You can also pick values and operators by number.

## Development

Use Node.js 18 or newer. Run `npm test` for the engine, keyboard navigation and command tests. Run `npm start` to browse the local checkout.
