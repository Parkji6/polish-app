const KNOWN_KEY = "polish-app:known-words";

export function loadKnownWords(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(KNOWN_KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function setWordKnown(pl: string, known: boolean): Set<string> {
  const set = loadKnownWords();
  if (known) set.add(pl);
  else set.delete(pl);
  localStorage.setItem(KNOWN_KEY, JSON.stringify([...set]));
  return set;
}

export function resetKnownWords(): void {
  localStorage.removeItem(KNOWN_KEY);
}
