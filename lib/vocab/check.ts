export type AnswerResult = "exact" | "accents" | "wrong";

export const POLISH_LETTERS = ["ą", "ć", "ę", "ł", "ń", "ó", "ś", "ź", "ż"] as const;

const FOLD: Record<string, string> = {
  ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z",
};

export function normaliseAnswer(text: string): string {
  return text
    .normalize("NFC")
    .toLocaleLowerCase("pl")
    .replace(/[.,!?…;:"'„”“()[\]–—-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function foldDiacritics(text: string): string {
  return text.replace(/[ąćęłńóśźż]/g, (c) => FOLD[c]);
}

/**
 * Every spelling that counts as correct. "a / b" offers two answers, and a part
 * in brackets, such as "(się)", is optional.
 */
function acceptedAnswers(expected: string): string[] {
  const alternatives = expected.split("/").flatMap((part) => [
    part,
    part.replace(/\([^)]*\)/g, " "),
  ]);
  return [expected, ...alternatives].map(normaliseAnswer).filter(Boolean);
}

export function checkAnswer(typed: string, expected: string): AnswerResult {
  const answer = normaliseAnswer(typed);
  if (!answer) return "wrong";
  const accepted = acceptedAnswers(expected);
  if (accepted.includes(answer)) return "exact";
  const folded = foldDiacritics(answer);
  return accepted.some((a) => foldDiacritics(a) === folded) ? "accents" : "wrong";
}
