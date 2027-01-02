// The title order from specs/sort-by-other-fields.md.

export type SortDirection = "asc" | "desc";

type NumberToken = { kind: "number"; whole: string; fraction: string };
type LetterToken =
  { kind: "latin"; letter: string } | { kind: "other"; rank: number };
type Token = { kind: "space" } | NumberToken | LetterToken;

type TitleKey = {
  startsWithSymbol: boolean;
  tokens: Token[];
  tieBreaker: string;
};

const KIND_ORDER = { space: 0, number: 1, latin: 2, other: 3 };

// The Ukrainian alphabet, with "ъ", "ы" and "э" at their place in the Unicode
// table. The remaining Cyrillic letters, such as "ё", come after "я".
const CYRILLIC_ORDER = "абвгґдеєжзиіїйклмнопрстуфхцчшщъыьэюя";
const CYRILLIC_START = 0x0430;

// Unicode classes this apostrophe as a letter, but in a title it is a symbol.
const LETTER_APOSTROPHE = /\u02BC/g;

const latinCollator = new Intl.Collator("en", { sensitivity: "base" });

/** Sorts by title. Items with equal titles keep the order they came in. */
export function sortByTitle<T extends { title: string }>(
  items: readonly T[],
  direction: SortDirection,
): T[] {
  const sign = direction === "asc" ? 1 : -1;
  return items
    .map((item) => ({ item, key: toTitleKey(item.title) }))
    .sort((a, b) => {
      // Titles that start with a symbol are last in both directions.
      const bySymbol =
        Number(a.key.startsWithSymbol) - Number(b.key.startsWithSymbol);
      return bySymbol !== 0 ? bySymbol : sign * compareKeys(a.key, b.key);
    })
    .map(({ item }) => item);
}

function toTitleKey(title: string): TitleKey {
  const text = title
    .toLowerCase()
    .normalize("NFC")
    .replace(LETTER_APOSTROPHE, "'");
  const words = removeSymbols(text);
  const tokens: Token[] = [];
  let tieBreaker = "";

  for (const [part] of words.matchAll(/\d+(?:\.\d+)?|\s|[^\d\s.]/gu)) {
    if (/^\d/.test(part)) {
      const token = toNumberToken(part);
      tokens.push(token);
      tieBreaker += `${token.whole}.${token.fraction}`;
      continue;
    }
    tieBreaker += part;
    if (/^\s/.test(part)) {
      tokens.push({ kind: "space" });
    } else if (!/^\p{M}/u.test(part)) {
      tokens.push(toLetterToken(part));
    }
  }

  return {
    startsWithSymbol: !/^[\p{L}\p{N}]/u.test(text),
    tokens,
    tieBreaker: words === "" ? text : tieBreaker,
  };
}

/** Keeps letters, numbers, single spaces and the point of a decimal number. */
function removeSymbols(text: string): string {
  return text
    .replace(/(?:(?<!\d)\.|\.(?!\d)|[^\p{L}\p{N}\p{M}\s.])\p{M}*/gu, "")
    .replace(/(?<![\p{L}\p{M}])\p{M}+/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
}

function toNumberToken(text: string): NumberToken {
  const [whole = "", fraction = ""] = text.split(".");
  return {
    kind: "number",
    whole: whole.replace(/^0+/, ""),
    fraction: fraction.replace(/0+$/, ""),
  };
}

function toLetterToken(char: string): LetterToken {
  if (/\p{Script=Cyrillic}/u.test(char)) {
    const index = CYRILLIC_ORDER.indexOf(char);
    const rank =
      index === -1
        ? codePoint(char)
        : CYRILLIC_START + index / CYRILLIC_ORDER.length;
    return { kind: "other", rank };
  }
  const letter = char.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
  return /\p{Script=Latin}/u.test(letter)
    ? { kind: "latin", letter }
    : { kind: "other", rank: codePoint(letter) };
}

function compareKeys(a: TitleKey, b: TitleKey): number {
  const length = Math.min(a.tokens.length, b.tokens.length);
  for (let i = 0; i < length; i++) {
    const result = compareTokens(a.tokens[i], b.tokens[i]);
    if (result !== 0) {
      return result;
    }
  }
  return (
    a.tokens.length - b.tokens.length ||
    compareCodePoints(a.tieBreaker, b.tieBreaker)
  );
}

function compareTokens(a: Token, b: Token): number {
  if (a.kind === "number" && b.kind === "number") {
    // Compares digits as text, because a long number loses precision.
    return (
      a.whole.length - b.whole.length ||
      compareCodePoints(a.whole, b.whole) ||
      compareCodePoints(a.fraction, b.fraction)
    );
  }
  if (a.kind === "latin" && b.kind === "latin") {
    return latinCollator.compare(a.letter, b.letter);
  }
  if (a.kind === "other" && b.kind === "other") {
    return a.rank - b.rank;
  }
  return KIND_ORDER[a.kind] - KIND_ORDER[b.kind];
}

// The "<" operator compares UTF-16 units, which puts emoji before some letters.
function compareCodePoints(a: string, b: string): number {
  const left = Array.from(a, codePoint);
  const right = Array.from(b, codePoint);
  const index = left.findIndex((point, i) => point !== right[i]);
  return index === -1 || index >= right.length
    ? left.length - right.length
    : left[index] - right[index];
}

function codePoint(char: string): number {
  return char.codePointAt(0) ?? 0;
}
