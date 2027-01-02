import { describe, expect, it } from "vitest";
import { sortByTitle, type SortDirection } from "./title-order.ts";

function sortTitles(titles: string[], direction: SortDirection = "asc") {
  return sortByTitle(
    titles.map((title) => ({ title })),
    direction,
  ).map(({ title }) => title);
}

describe("sortByTitle", () => {
  it.each([
    ["digits before letters", ["1984", "Arrival"]],
    ["Latin before Cyrillic", ["Fargo", "Zoo", "Віднесені привидами"]],
    ["Greek and Japanese in table order", ["Zoo", "Ωmega", "Дюна", "日本"]],
    [
      "the Ukrainian alphabet",
      [..."абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"].map((letter) => `${letter}1`),
    ],
    [
      "other Cyrillic letters in table order",
      ["Щедрик", "Ыт", "Эхо", "Юнона", "Яблуко", "Ёлка", "Ўсё"],
    ],
    ["letters without regard to case", ["arrival", "Dune", "Fargo"]],
    ["Cyrillic without regard to case", ["арка", "Борщ", "вій"]],
    ["diacritics next to the base letter", ["Amelia", "Amélie", "Zoo"]],
    ["non-decomposable Latin letters", ["Nord", "Øre", "Zoo"]],
    ["a plain letter before its diacritic", ["Amelie", "Amélie"]],
    ["the title before its diacritic", ["Amélie A", "Amelie B"]],
    ["numbers by value", ["Portal", "Portal 2", "Portal 2.5", "Portal 10"]],
    ["decimals by value", ["2", "2.10", "2.5", "3"]],
    ["long numbers by value", ["9007199254740992", "9007199254740993"]],
    ["other numerals as letters", ["1984", "Zoo", "½ Life", "Дюна"]],
    ["a word with an apostrophe", ["Палац", "Пюре", "П\u02BCять"]],
    ["a leading article as written", ["Inception", "Severance", "The Hobbit"]],
  ])("orders %s", (_name, expected) => {
    const reversed = [...expected].reverse();

    expect(sortTitles(reversed)).toEqual(expected);
    expect(sortTitles(expected, "desc")).toEqual(reversed);
  });

  it("puts titles that start with a symbol last in both directions", () => {
    const titles = [
      "#Zoo",
      "\u02BCBeta",
      "Дюна",
      "[Alive]",
      "1984",
      "🎬",
      "Dune",
      "!!!",
    ];

    expect(sortTitles(titles)).toEqual([
      "1984",
      "Dune",
      "Дюна",
      "!!!",
      "🎬",
      "[Alive]",
      "\u02BCBeta",
      "#Zoo",
    ]);
    expect(sortTitles(titles, "desc")).toEqual([
      "Дюна",
      "Dune",
      "1984",
      "#Zoo",
      "\u02BCBeta",
      "[Alive]",
      "🎬",
      "!!!",
    ]);
  });

  it.each([
    ["letter case", ["Dune", "dune"]],
    ["Cyrillic letter case", ["Їжак", "їжак"]],
    ["punctuation", ["Spider-Man", "SpiderMan"]],
    ["the apostrophe", ["П'ять", "П\u2019ять", "П\u02BCять", "Пять"]],
    ["symbols", ["C", "C++", "C#"]],
    ["a symbol between spaces", ["Love & Peace", "Love Peace"]],
    ["an emoji", ["Love", "Love ❤️"]],
    ["leading zeros", ["7", "007"]],
    ["a point that is not in a number", ["Mr. Robot", "Mr Robot"]],
  ])("keeps the given order when only %s differs", (_name, titles) => {
    const reversed = [...titles].reverse();

    for (const direction of ["asc", "desc"] as const) {
      expect(sortTitles(titles, direction)).toEqual(titles);
      expect(sortTitles(reversed, direction)).toEqual(reversed);
    }
  });
});
