"use strict";

const entries = require("../compendium.json");
const projects = entries.filter((entry) => !/^y\d{4}$/.test(entry.id));
const career = entries.filter((entry) => /^y\d{4}$/.test(entry.id));

const contacts = [
  ["Email", "oytun@xo.vision"],
  ["Portfolio", "https://oytunemreyucel.com/"],
  ["GitHub", "https://github.com/oytuneyucel"],
  ["LinkedIn", "https://linkedin.com/in/oytuneyucel"],
  ["X", "https://x.com/oytuneyucel"],
].map(([title, url]) => ({ id: title.toLowerCase(), title, url }));

const sections = [
  { title: "Projects", items: projects },
  { title: "Career", items: career },
  { title: "Contact", items: contacts },
];
// Search the vocabulary people use even when a short description omits it.
const tags = {
  tagave: "music albums records collection",
  albly: "music records collection",
  aggregato: "music reviews",
  connections: "music developers",
  hook: "developer tools agents",
  pond: "developer tools agents self-hosted",
  leasekey: "developer tools agents security",
  strongsuit: "developer tools agents",
  bukmark: "self-hosted bookmarks",
  catalog: "developer tools macos",
  collective: "developer tools terminal",
  kryptometer: "crypto cryptometer markets",
  retro: "astronomy space",
};

const all = [...entries, ...contacts];
const fold = (s) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("ı", "i");

function find(query) {
  const words = fold(query).trim().split(/\s+/);
  return all.filter(({ id, title, text }) => {
    const haystack = fold([id, title, text, tags[id]].join(" "));
    return words.every((word) => haystack.includes(word));
  });
}

function lookup(name) {
  const key = fold(name) === "cryptometer" ? "kryptometer" : fold(name);
  return all.find(
    (e) => e.id === key || fold(e.title) === key || e.id === "y" + key,
  );
}

module.exports = {
  entries,
  projects,
  career,
  contacts,
  sections,
  find,
  lookup,
};
