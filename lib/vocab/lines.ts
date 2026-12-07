/** Turns an exported class document or sheet into clean lines. Runs in the browser. */

export type SourceLine = {
  section: string | null;
  text: string;
  /** Marked in the sheet's third column: teach these first. */
  flagged: boolean;
};

const MAX_LINE_LENGTH = 400;

function cleanMarkdown(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // inline images
    .replace(/!\[[^\]]*\]\[[^\]]*\]/g, " ") // reference images
    .replace(/<https?:[^>]*>/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\\+(?=[`*_{}[\]()#+\-.!&=>|~])/g, "") // escapes such as \! or \\\!
    .replace(/\*+/g, "")
    .replace(/__+/g, "___")
    .replace(/\s+/g, " ")
    .trim();
}

/** A line is worth keeping if it contains a word of at least two letters. */
function hasWords(text: string): boolean {
  return /\p{L}{2,}/u.test(text);
}

export function parseDocument(content: string): SourceLine[] {
  const lines: SourceLine[] = [];
  let section: string | null = null;

  for (const raw of content.split(/\r?\n/)) {
    let text = raw.trim();
    // Image data stored at the bottom of Markdown exports.
    if (/^\[[^\]]+\]:\s*<?data:/.test(text)) continue;

    const heading = /^#{1,6}\s+(.*)$/.exec(text);
    if (heading) {
      const title = cleanMarkdown(heading[1]);
      // Only top-level headings name a section; smaller ones are often content.
      if (/^#\s/.test(text)) {
        section = title || section;
        continue;
      }
      text = title;
    }

    if (text.startsWith("|")) {
      const cells = text
        .split(/(?<!\\)\|/)
        .map(cleanMarkdown)
        .filter((cell) => cell && !/^:?-+:?$/.test(cell));
      text = cells.join(" | ");
    } else {
      text = cleanMarkdown(text.replace(/^([-•*+]|\d+[.)])\s+/, ""));
    }

    if (!hasWords(text)) continue;
    lines.push({ section, text: text.slice(0, MAX_LINE_LENGTH), flagged: false });
  }
  return lines;
}

function parseCsvRows(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < content.length; i++) {
    const c = content[i];
    if (quoted) {
      if (c === '"' && content[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Columns: Polish, English, and an optional TRUE/FALSE mark. */
export function parseSheet(content: string, name: string): SourceLine[] {
  return parseCsvRows(content).flatMap((row) => {
    const [polish = "", english = "", mark = ""] = row.map((c) => c.replace(/\s+/g, " ").trim());
    if (!hasWords(polish)) return [];
    const text = english ? `${polish} | ${english}` : polish;
    return [{ section: name, text: text.slice(0, MAX_LINE_LENGTH), flagged: mark.toUpperCase() === "TRUE" }];
  });
}

export function parseFile(name: string, content: string): SourceLine[] {
  return name.toLowerCase().endsWith(".csv")
    ? parseSheet(content, name.replace(/\.csv$/i, ""))
    : parseDocument(content);
}

/** Lines that differ only in case, spacing or end punctuation count as one. */
export function normaliseLine(text: string): string {
  return text
    .normalize("NFC")
    .toLocaleLowerCase("pl")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—•]+|[\s.,;:!?…]+$/g, "");
}
