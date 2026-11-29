/** Words and names that must never appear on the site (SYLLABUS.md 1.2). */
const TERMS = [
  "Shia",
  "Shi'a",
  "Shiite",
  "Twelver",
  "Sunni",
  "sect",
  "sects",
  "sectarian",
  "madhhab",
  "madhab",
  "madhahib",
  "Abu Bakr",
  "Umar",
  "Uthman",
  "Mu'awiya",
  "Muawiya",
  "Imamate",
  "Saqifa",
  "Fadak",
  "Ghadir",
  "Occultation",
  "Ziyarat",
  "succession",
  "curse",
  "curses",
  "cursed",
  "cursing",
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const apos = (s: string) =>
  s.replace(/'/g, "['\\u2018\\u2019\\u02bc\\u02be\\u02bf`]");
const toRegexPart = (t: string) => {
  if (t === "sectarian") return "(?<!non-)sectarian";
  return apos(escape(t)).replace(/ /g, "[-\\s]+");
};

export const BANNED_PATTERN = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${TERMS.map(toRegexPart).join("|")})(?![\\p{L}\\p{N}])`,
  "iu"
);

/** Returns the first banned term found in `text`, or null. */
export function findBanned(text: string): string | null {
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u02bc\u02be\u02bf\u2018\u2019`]/g, "'");
  const m = BANNED_PATTERN.exec(normalized);
  return m ? m[0] : null;
}
