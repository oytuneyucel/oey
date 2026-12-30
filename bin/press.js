"use strict";

const { illustration, sleeve } = require("./scenes");
const { view, endings } = require("./voyage");
const { notes } = require("./dial");
const { lookup, entries } = require("./library");

function wrap(text, width) {
  return text.split("\n").flatMap((paragraph) => {
    const lines = [];
    let line = "";
    for (let word of paragraph.split(/\s+/)) {
      if (line && line.length + 1 + word.length > width) {
        lines.push(line);
        line = "";
      }
      while (word.length > width) {
        lines.push(word.slice(0, width));
        word = word.slice(width);
      }
      if (word) line += (line ? " " : "") + word;
    }
    return [...lines, line];
  });
}

function truncate(text, width) {
  return text.length > width ? text.slice(0, width - 1) + "…" : text;
}

function ink(color) {
  const paint = (code) => (text) =>
    color && text ? "\x1b[" + code + "m" + text + "\x1b[0m" : text;
  return {
    gold: paint("1;38;5;221"),
    copper: paint("38;5;209"),
    paper: paint("1"),
    grey: paint("38;5;246"),
    shade: paint("38;5;239"),
  };
}

function meters(scene) {
  return [...scene.stats, scene.items[0]].filter(Boolean).join(" · ");
}

function newFind(scene) {
  return scene.changes.some((change) => change.startsWith("Found "))
    ? lookup(scene.found.at(-1))
    : null;
}

function printArt(scene, width, index, frame, pen, entry) {
  const find = entry || newFind(scene);
  const art = find
    ? sleeve(find.id, frame)
    : illustration(scene.scene, index, frame);
  const gap = Math.max(0, Math.floor((width - 28) / 2));
  const plate = art.map((row, i) => {
    const brush = i === frame ? pen.paper : i < 6 ? pen.gold : pen.copper;
    return (
      " ".repeat(gap) + brush(row.padEnd(28)) + " ".repeat(width - 28 - gap)
    );
  });
  const band = "▁▂▃▄▅▆▇█";
  const wave = Array.from({ length: 28 }, (_, x) => {
    const y = Math.sin((x + frame) * 1.37) * Math.sin(x * 0.39);
    return band[Math.floor(7.98 * Math.abs(y))];
  }).join("");
  const fill = (line) => line.padEnd(width);
  plate.push(fill(""), pen.grey(fill(" ".repeat(gap) + wave)));
  const caption = entry
    ? ["OEY   /   COLLECTION", "npx oey " + entry.id.replace(/^y(?=\d)/, "")]
    : find
      ? [
          "◆  " + find.title,
          "Added to your collection",
          "j  View notes and link",
        ]
      : scene.ending
        ? [
            "OFF AIR  ·  " + scene.found.length + " finds",
            "One of " + endings.length + " endings",
            "oytunemreyucel.com",
          ]
        : scene.stats.length
          ? [
              "◆  " +
                scene.found.length +
                " / " +
                entries.length +
                " recordings",
              ...wrap(
                scene.items.slice(1).join(" · ") || "Pockets empty",
                width,
              ),
            ]
          : ["ON AIR   /   PERIGEE", "Hosted by Oytun", "oytunemreyucel.com"];
  plate.push(
    fill(""),
    ...caption.map((line, i) => (i ? pen.grey : pen.gold)(fill(line))),
  );
  return plate;
}

function layout(run, columns, rows, color, frame = 10) {
  const pen = ink(color);
  const height = Math.min(34, rows - 1);
  if (columns < 30 || rows < 10) {
    const text = ["SIDE B", "Resize to 30x10", "q to quit"]
      .slice(0, Math.max(1, height))
      .map((s) => truncate(s, Math.max(1, columns - 1)))
      .join("\r\n");
    return { text, page: 0, pages: 1 };
  }
  const width = Math.min(columns - (columns < 48 ? 2 : 4), 108);
  const inset = " ".repeat(Math.floor((columns - width) / 2));
  const scene = view(run.state);
  const story = run.page === "story";
  const note = story ? null : notes(run);
  const split = (story || note?.entry) && width >= 74 && height >= 21;
  const left = split ? Math.max(28, Math.floor(width * 0.36)) : 0;
  const space = split ? width - left - 4 : width;
  const long = width >= 60;
  const by = "Oytun Emre Yücel";
  const station = long ? "oey   /   SIDE B   The Last Broadcast" : "SIDE B";
  const right = width >= 76 ? by + " · Product engineer" : by;
  const header = [
    pen.gold(station) +
      " ".repeat(width - station.length - right.length) +
      pen.paper(right),
  ];
  if (height >= 14) header.push(pen.shade("─".repeat(width)));
  const stats =
    width < 48
      ? meters(scene)
          .replace("Dawn in ", "Dawn ")
          .replace("Signal", "FM")
          .replace("Side B", "B")
      : meters(scene);
  if (story && stats) header.push(...wrap(stats, width).map(pen.gold));
  if (story && !stats && !split && height >= 16 && width < 76)
    header.push(pen.grey("Product engineer  ·  88.8 FM"));
  const lines = [];
  if (height >= 19) lines.push("");
  let focus = 0;
  if (!story) {
    const { title, lines: noteLines } = note;
    lines.push(pen.gold(title), "");
    for (const line of noteLines)
      lines.push(
        ...(line.length <= space ? [line] : wrap(line, space)).map(
          line === "HIGH STREET" ||
            line === "LOW STREET" ||
            line.startsWith("◆") ||
            line.startsWith("https:")
            ? pen.gold
            : pen.paper,
        ),
      );
  } else {
    lines.push(...wrap(scene.title, space).map(pen.paper));
    if (scene.speaker)
      lines.push(...wrap(scene.speaker, space).map(pen.copper));
    if (height >= 18) lines.push("");
    lines.push(...wrap(scene.body.replace(/\n\n/g, "\n"), space));
    const changes = scene.changes.filter(
      (change) => !change.startsWith("Found "),
    );
    if (!split && newFind(scene)) changes.push("j  Notes and link");
    if (changes.length)
      lines.push(...wrap(changes.join(" · "), space).map(pen.gold));
    lines.push("");
    for (const [i, option] of scene.options.entries()) {
      const current = i === run.index;
      if (current) focus = lines.length;
      const prefix = (current ? "◆ " : "  ") + (i + 1) + "  ";
      const label = wrap(option.label, space - prefix.length);
      lines.push(
        ...label.map((s, j) =>
          (current ? pen.gold : (x) => x)((j ? "     " : prefix) + s),
        ),
      );
    }
    if (scene.ending) {
      lines.push(
        ...wrap(scene.next, space).map(pen.grey),
        "",
        ...wrap("r Replay · j Liner notes", space).map(pen.gold),
      );
    } else {
      const hint = scene.options[run.index].hint;
      if (height >= 17) lines.push("");
      lines.push(...wrap(hint, space).map(pen.grey));
    }
  }

  const footer = !story
    ? "Enter back   q quit"
    : scene.ending
      ? "r Replay   j Finds   c Contact   p Portfolio   q Quit"
      : long
        ? "↑↓ Enter   j Finds   m Map   u Undo   p Portfolio   ? Help   q Quit"
        : "↑↓ ↵   j   m   u   p   ?   q";
  const area = height - header.length - (height >= 15 ? 2 : 1);
  const art = split
    ? printArt(scene, left, run.index, frame, pen, note?.entry)
    : [];
  const pageSize = Math.max(1, area);
  // Keep the choices and clues together before spilling onto a second page.
  for (const column of [lines, art]) {
    while (column.length > pageSize) {
      const blank = column.findIndex((row) => !row.trim());
      if (blank === -1) break;
      column.splice(blank, 1);
      if (column === lines && blank < focus) focus--;
    }
  }
  const pages = Math.ceil(Math.max(art.length, lines.length) / pageSize);
  // A selected option always comes into view. PgUp and PgDn expose overflow
  // on short screens, including long clues and the complete resume command.
  const selectedPage = Math.floor(focus / pageSize);
  const page = Math.min(pages - 1, run.scroll ?? selectedPage);
  const body = [];
  for (let row = 0; row < area; row++) {
    const at = page * pageSize + row;
    const prefix = split ? (art[at] || " ".repeat(left)) + "    " : "";
    body.push(prefix + (lines[at] || ""));
  }
  const offscreen = story && !scene.ending && page !== selectedPage;
  const bar = pages > 1 ? "PgUp/Dn " + (page + 1) + "/" + pages + "  " : "";
  const help = offscreen
    ? bar + "↵ Choices  q"
    : bar +
      (footer.length + bar.length <= width
        ? footer
        : !story
          ? "↵ Back  q Quit"
          : scene.ending
            ? "r  j  c  p  q"
            : width - bar.length < 25
              ? "↑↓ ↵  ?  q"
              : "↑↓ ↵  p Portfolio  ?  q");
  if (height >= 15) body.push(pen.shade("─".repeat(width)));
  body.push(pen.grey(truncate(help, width)));
  const text = [...header, ...body]
    .map((s) => inset + s.trimEnd())
    .join("\r\n");
  return { text, page, pages, offscreen };
}

module.exports = { layout, newFind, meters };
