// Curated A2 → B1 "words to remember". Deliberately short: these are the
// high-leverage words and patterns that unlock intermediate Polish, not a
// full lesson vocabulary. Edit freely — `pl` is the unique key (progress is
// stored against it), so renaming a `pl` resets progress for that word.

export type WordGroup =
  | "connectors"
  | "fillers"
  | "verbs"
  | "modals"
  | "prepositions"
  | "time"
  | "opinions"
  | "phrases";

export type CoreWord = {
  pl: string;
  en: string;
  group: WordGroup;
  /** Perfective partner, for aspect pairs (pl = imperfective). */
  alt?: string;
  /** Example sentence. */
  ex?: string;
  /** Scenario ids where the word comes up naturally. Empty = any scenario. */
  tags?: string[];
};

export const WORD_GROUPS: { id: WordGroup; label: string; hint: string }[] = [
  { id: "connectors", label: "Connectors", hint: "Join ideas into longer sentences" },
  { id: "fillers", label: "Natural glue", hint: "Small words that make you sound native" },
  { id: "verbs", label: "Aspect pairs", hint: "Imperfective / perfective" },
  { id: "modals", label: "Verbs you need", hint: "Wanting, feeling, liking, depending" },
  { id: "prepositions", label: "Prepositions + case", hint: "Preposition → case it triggers" },
  { id: "time", label: "Time & frequency", hint: "When and how often" },
  { id: "opinions", label: "Opinions & feelings", hint: "Say what you think and feel" },
  { id: "phrases", label: "Useful phrases", hint: "Whole chunks to memorise" },
];

type Opts = { alt?: string; ex?: string; tags?: string[] };
const w = (group: WordGroup, pl: string, en: string, o: Opts = {}): CoreWord => ({ pl, en, group, ...o });

export const CORE_WORDS: CoreWord[] = [
  // ── Connectors ───────────────────────────────────────────
  w("connectors", "dlatego", "that's why", { ex: "Byłem zmęczony, dlatego zostałem w domu." }),
  w("connectors", "ponieważ", "because (written / formal)", { ex: "Nie przyszedłem, ponieważ byłem chory." }),
  w("connectors", "chociaż", "although", { ex: "Lubię Warszawę, chociaż jest głośna." }),
  w("connectors", "mimo że", "even though", { ex: "Poszedłem, mimo że padało." }),
  w("connectors", "jednak", "however / still", { ex: "Jest drogo, jednak warto." }),
  w("connectors", "więc", "so", { ex: "Spieszę się, więc wezmę taksówkę." }),
  w("connectors", "żeby", "in order to / so that", { ex: "Uczę się, żeby rozumieć rozmowy." }),
  w("connectors", "że", "that", { ex: "Myślę, że to dobry pomysł." }),
  w("connectors", "jeśli", "if", { ex: "Jeśli będzie czas, wpadnę." }),
  w("connectors", "gdy", "when (literary) / if", { ex: "Gdy byłem mały, mieszkałem w Krakowie." }),
  w("connectors", "zanim", "before (+ clause)", { ex: "Zadzwonię, zanim wyjdę." }),
  w("connectors", "podczas gdy", "while / whereas", { ex: "Ja pracuję, podczas gdy ona odpoczywa." }),
  w("connectors", "zamiast", "instead of", { ex: "Zamiast kawy wezmę herbatę." }),
  w("connectors", "oprócz", "apart from", { ex: "Oprócz mleka potrzebuję chleba." }),
  w("connectors", "albo", "or", { ex: "Kawa albo herbata?" }),
  w("connectors", "ani", "nor / neither", { ex: "Nie mam ani czasu, ani ochoty." }),
  w("connectors", "dopiero", "only (just) / not until", { ex: "Dopiero wróciłem z pracy." }),
  w("connectors", "dzięki temu", "thanks to that", { ex: "Dużo czytam, dzięki temu uczę się szybciej." }),
  w("connectors", "na przykład", "for example"),
  w("connectors", "poza tym", "besides / apart from that"),

  // ── Natural glue ─────────────────────────────────────────
  w("fillers", "właśnie", "exactly / just (now)", { ex: "Właśnie o tym myślałem." }),
  w("fillers", "raczej", "rather / more like", { ex: "Raczej nie lubię kawy." }),
  w("fillers", "chyba", "I guess / probably", { ex: "Chyba masz rację." }),
  w("fillers", "pewnie", "probably / surely", { ex: "Pewnie jest już w domu." }),
  w("fillers", "przecież", "but surely / after all", { ex: "Przecież mówiłem ci wczoraj!" }),
  w("fillers", "wcale", "not at all", { ex: "Wcale nie jestem zmęczony." }),
  w("fillers", "w ogóle", "at all / in general", { ex: "W ogóle nie lubię tego miejsca." }),
  w("fillers", "właściwie", "actually", { ex: "Właściwie nie wiem." }),
  w("fillers", "po prostu", "simply / just", { ex: "To po prostu dobra kawa." }),
  w("fillers", "w sumie", "all in all / come to think of it"),
  w("fillers", "w końcu", "finally / in the end"),
  w("fillers", "na pewno", "definitely"),
  w("fillers", "oczywiście", "of course"),
  w("fillers", "naprawdę", "really"),
  w("fillers", "nawet", "even"),
  w("fillers", "jeszcze", "still / yet / more", { ex: "Jeszcze nie wiem." }),
  w("fillers", "już", "already / anymore", { ex: "Już nie mam siły." }),
  w("fillers", "trochę", "a bit"),

  // ── Aspect pairs (imperfective / perfective) ─────────────
  w("verbs", "robić", "to do / make", { alt: "zrobić", ex: "Co robisz? / Zrobię to jutro." }),
  w("verbs", "kupować", "to buy", { alt: "kupić", tags: ["sklep", "sklep_z_ubraniami"] }),
  w("verbs", "brać", "to take", { alt: "wziąć", ex: "Wezmę tę kawę." }),
  w("verbs", "dawać", "to give", { alt: "dać", ex: "Daj mi znać." }),
  w("verbs", "mówić", "to say / speak", { alt: "powiedzieć" }),
  w("verbs", "pytać", "to ask", { alt: "zapytać" }),
  w("verbs", "odpowiadać", "to answer", { alt: "odpowiedzieć" }),
  w("verbs", "widzieć", "to see", { alt: "zobaczyć", ex: "Zobaczymy." }),
  w("verbs", "słyszeć", "to hear", { alt: "usłyszeć" }),
  w("verbs", "rozumieć", "to understand", { alt: "zrozumieć" }),
  w("verbs", "zapominać", "to forget", { alt: "zapomnieć", ex: "Zapomniałem kluczy." }),
  w("verbs", "pamiętać", "to remember (keep in mind)", { alt: "zapamiętać" }),
  w("verbs", "pomagać", "to help", { alt: "pomóc", ex: "W czym mogę pomóc?" }),
  w("verbs", "zaczynać", "to begin", { alt: "zacząć" }),
  w("verbs", "kończyć", "to finish", { alt: "skończyć" }),
  w("verbs", "czekać", "to wait", { alt: "poczekać", ex: "Poczekaj chwilkę." }),
  w("verbs", "wracać", "to return", { alt: "wrócić" }),
  w("verbs", "wychodzić", "to go out / leave", { alt: "wyjść" }),
  w("verbs", "wchodzić", "to go in / enter", { alt: "wejść" }),
  w("verbs", "przychodzić", "to come (on foot)", { alt: "przyjść" }),
  w("verbs", "jeść", "to eat", { alt: "zjeść", tags: ["restauracja"] }),
  w("verbs", "pić", "to drink", { alt: "wypić", tags: ["kawiarnia", "znajomy"] }),
  w("verbs", "płacić", "to pay", { alt: "zapłacić", tags: ["restauracja", "sklep", "taksowka"] }),
  w("verbs", "zamawiać", "to order", { alt: "zamówić", tags: ["kawiarnia", "restauracja"] }),
  w("verbs", "wybierać", "to choose", { alt: "wybrać", tags: ["restauracja", "sklep_z_ubraniami"] }),
  w("verbs", "otwierać", "to open", { alt: "otworzyć" }),
  w("verbs", "zamykać", "to close", { alt: "zamknąć" }),
  w("verbs", "spotykać", "to meet", { alt: "spotkać", tags: ["znajomy", "sasiad"] }),
  w("verbs", "znajdować", "to find", { alt: "znaleźć" }),
  w("verbs", "uczyć się", "to learn / study", { alt: "nauczyć się" }),
  w("verbs", "decydować", "to decide", { alt: "zdecydować" }),
  w("verbs", "dzwonić", "to call (phone)", { alt: "zadzwonić" }),
  w("verbs", "gotować", "to cook", { alt: "ugotować", tags: ["partner"] }),
  w("verbs", "sprzątać", "to clean / tidy", { alt: "posprzątać", tags: ["partner"] }),
  w("verbs", "wynosić", "to take out", { alt: "wynieść", ex: "Wyniosę śmieci.", tags: ["partner"] }),
  w("verbs", "obiecywać", "to promise", { alt: "obiecać", tags: ["partner"] }),
  w("verbs", "przymierzać", "to try on", { alt: "przymierzyć", tags: ["sklep_z_ubraniami"] }),
  w("verbs", "umawiać się", "to arrange to meet", { alt: "umówić się", tags: ["znajomy", "partner"] }),
  w("verbs", "zatrzymywać się", "to stop", { alt: "zatrzymać się", tags: ["taksowka"] }),

  // ── Verbs you need ───────────────────────────────────────
  w("modals", "chcieć", "to want"),
  w("modals", "móc", "can / to be able to"),
  w("modals", "musieć", "must / have to"),
  w("modals", "potrafić", "to be able to (skill)", { ex: "Potrafię już zamówić kawę po polsku." }),
  w("modals", "umieć", "to know how to"),
  w("modals", "powinienem / powinnam", "I should", { ex: "Powinienem więcej ćwiczyć." }),
  w("modals", "wolę", "I prefer", { ex: "Wolę herbatę." }),
  w("modals", "mieć ochotę na", "to feel like (+ acc.)", { ex: "Mam ochotę na pizzę." }),
  w("modals", "podobać się", "to be pleasing to (+ dat.)", { ex: "Podoba mi się to miejsce." }),
  w("modals", "wydawać się", "to seem", { ex: "Wydaje mi się, że masz rację." }),
  w("modals", "zależeć od", "to depend on (+ gen.)", { ex: "To zależy od pogody." }),
  w("modals", "brakować", "to be missing / lack", { ex: "Brakuje mi czasu." }),
  w("modals", "martwić się", "to worry"),
  w("modals", "cieszyć się", "to be glad"),
  w("modals", "bać się", "to be afraid (+ gen.)"),
  w("modals", "spieszyć się", "to be in a hurry", { tags: ["taksowka"] }),
  w("modals", "nudzić się", "to be bored"),
  w("modals", "spodziewać się", "to expect (+ gen.)"),
  w("modals", "kłócić się", "to argue", { tags: ["partner"] }),
  w("modals", "bawić się", "to play / have fun", { tags: ["dziecko_5", "dziecko_12"] }),

  // ── Prepositions + case ──────────────────────────────────
  w("prepositions", "do + gen.", "to / into / until", { ex: "Idę do pracy." }),
  w("prepositions", "od + gen.", "from / since", { ex: "Od poniedziałku." }),
  w("prepositions", "z + gen.", "from / out of", { ex: "Jestem z Anglii." }),
  w("prepositions", "u + gen.", "at (someone's place)", { ex: "Jestem u Marty." }),
  w("prepositions", "bez + gen.", "without", { ex: "Kawa bez cukru." }),
  w("prepositions", "dla + gen.", "for", { ex: "To jest dla ciebie." }),
  w("prepositions", "obok + gen.", "next to", { ex: "Obok metra." }),
  w("prepositions", "w + loc.", "in", { ex: "W Warszawie." }),
  w("prepositions", "na + loc.", "on / at (location)", { ex: "Na dworcu." }),
  w("prepositions", "o + loc.", "about", { ex: "Rozmawiamy o pracy." }),
  w("prepositions", "po + loc.", "after", { ex: "Po obiedzie." }),
  w("prepositions", "przy + loc.", "by / at / near", { ex: "Przy oknie." }),
  w("prepositions", "z + inst.", "with", { ex: "Kawa z mlekiem." }),
  w("prepositions", "przed + inst.", "before / in front of", { ex: "Przed domem." }),
  w("prepositions", "za + inst.", "behind / beyond", { ex: "Za rogiem." }),
  w("prepositions", "nad / pod + inst.", "above / under", { ex: "Nad rzeką." }),
  w("prepositions", "między + inst.", "between", { ex: "Między nami." }),
  w("prepositions", "przez + acc.", "through / because of", { ex: "Przez korek się spóźniłem." }),
  w("prepositions", "na + acc.", "to / for (direction, purpose)", { ex: "Idę na dworzec. Czekam na ciebie." }),
  w("prepositions", "dzięki + dat.", "thanks to", { ex: "Dzięki tobie." }),

  // ── Time & frequency ─────────────────────────────────────
  w("time", "zwykle", "usually"),
  w("time", "czasami", "sometimes"),
  w("time", "często", "often"),
  w("time", "rzadko", "rarely"),
  w("time", "zawsze", "always"),
  w("time", "nigdy", "never", { ex: "Nigdy tam nie byłem." }),
  w("time", "ostatnio", "recently / lately"),
  w("time", "niedawno", "not long ago"),
  w("time", "wkrótce", "soon"),
  w("time", "od razu", "right away"),
  w("time", "na razie", "for now / bye for now"),
  w("time", "wcześniej / później", "earlier / later"),
  w("time", "kiedyś", "once / someday"),
  w("time", "dawno", "long ago"),
  w("time", "tydzień temu", "a week ago"),
  w("time", "za tydzień", "in a week"),
  w("time", "co tydzień", "every week"),
  w("time", "przez cały dzień", "all day long"),

  // ── Opinions & feelings ──────────────────────────────────
  w("opinions", "moim zdaniem", "in my opinion"),
  w("opinions", "zgadzam się", "I agree"),
  w("opinions", "nie zgadzam się", "I disagree"),
  w("opinions", "szczerze mówiąc", "honestly speaking"),
  w("opinions", "mieć rację", "to be right", { ex: "Masz rację." }),
  w("opinions", "na szczęście", "luckily"),
  w("opinions", "niestety", "unfortunately"),
  w("opinions", "szkoda", "(it's a) pity", { ex: "Szkoda, że nie przyszedłeś." }),
  w("opinions", "ciekawy", "interesting"),
  w("opinions", "dziwny", "strange"),
  w("opinions", "męczący", "tiring / exhausting"),
  w("opinions", "zadowolony", "satisfied / pleased"),
  w("opinions", "rozczarowany", "disappointed"),
  w("opinions", "zdenerwowany", "nervous / annoyed"),
  w("opinions", "okropny", "awful"),
  w("opinions", "świetny", "great"),
  w("opinions", "narzekać", "to complain", { tags: ["taksowka", "znajomy", "sasiad"] }),

  // ── Useful phrases ───────────────────────────────────────
  w("phrases", "Co masz na myśli?", "What do you mean?"),
  w("phrases", "Chodzi o to, że…", "The point is that…"),
  w("phrases", "To zależy.", "It depends."),
  w("phrases", "Nie mam pojęcia.", "I have no idea."),
  w("phrases", "Daj mi znać.", "Let me know."),
  w("phrases", "Mam nadzieję, że…", "I hope that…"),
  w("phrases", "Jak to powiedzieć po polsku?", "How do you say it in Polish?"),
  w("phrases", "Nie szkodzi.", "Never mind / no harm done."),
  w("phrases", "Nie ma sprawy.", "No problem."),
  w("phrases", "Wpadnij do mnie.", "Drop by (my place).", { tags: ["znajomy", "sasiad"] }),
  w("phrases", "na wynos / na miejscu", "takeaway / eat in", { tags: ["kawiarnia", "restauracja"] }),
  w("phrases", "Czy mogę zapłacić kartą?", "Can I pay by card?", { tags: ["restauracja", "sklep", "kawiarnia"] }),
  w("phrases", "Reszty nie trzeba.", "Keep the change.", { tags: ["taksowka", "restauracja"] }),
  w("phrases", "po drodze", "on the way", { tags: ["taksowka"] }),
  w("phrases", "Ile to jeszcze potrwa?", "How much longer will it take?", { tags: ["taksowka"] }),
  w("phrases", "Poproszę paragon.", "A receipt, please.", { tags: ["sklep"] }),
  w("phrases", "Czy jest w innym rozmiarze?", "Do you have it in another size?", { tags: ["sklep_z_ubraniami"] }),
  w("phrases", "Smacznego!", "Enjoy your meal!", { tags: ["rodzice_ani", "restauracja"] }),
  w("phrases", "Dziękuję za zaproszenie.", "Thank you for the invitation.", { tags: ["rodzice_ani"] }),
  w("phrases", "Nie wolno.", "It's not allowed.", { tags: ["dziecko_5", "dziecko_12"] }),
  w("phrases", "Mogę prosić o dokładkę?", "May I have seconds?", { tags: ["rodzice_ani"] }),
  w("phrases", "Wiesz co?", "You know what?", { tags: ["znajomy", "rodzenstwo", "partner"] }),
];

export const CORE_WORD_COUNT = CORE_WORDS.length;

/** Number of core words that come up in a given scenario (tagged words only). */
export function scenarioWordCount(scenarioId: string): number {
  return CORE_WORDS.filter((x) => x.tags?.includes(scenarioId)).length;
}

/** Words usable for chat steering/highlighting. Prepositions are excluded: too short to match reliably. */
function steerable(): CoreWord[] {
  return CORE_WORDS.filter((x) => x.group !== "prepositions");
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick target words for one conversation: mostly words tagged for this
 * scenario, topped up with general words, never words the learner already knows.
 */
export function pickTargetWords(scenarioId: string, known: Set<string>, count = 6): CoreWord[] {
  const pool = steerable().filter((x) => !known.has(x.pl));
  const tagged = shuffle(pool.filter((x) => x.tags?.includes(scenarioId)));
  const general = shuffle(pool.filter((x) => !x.tags || x.tags.length === 0));
  const picked = [...tagged.slice(0, Math.ceil(count / 2))];
  for (const x of general) {
    if (picked.length >= count) break;
    picked.push(x);
  }
  return picked;
}

/** The Polish strings to look for in text for a word (infinitive/aspect partner, or phrase). */
function searchTerms(word: CoreWord): string[] {
  return [word.pl, word.alt]
    .filter((x): x is string => !!x)
    .flatMap((x) => x.split(" / "))
    .map((x) => x.replace(/[.?!…]+$/g, "").replace(/\s\+.*$/, "").trim().toLowerCase())
    .filter(Boolean);
}

/** Prefix used to catch inflected forms: robić → "robi" (robię, robisz…). */
function stem(term: string): string {
  return term.length <= 4 ? term : term.slice(0, Math.max(4, term.length - 2));
}

function termMatchesToken(term: string, token: string): boolean {
  if (term.includes(" ")) return false;
  return term.length <= 4 ? token === term : token.startsWith(stem(term));
}

export type Segment = { text: string; word?: CoreWord };

/** Split text into plain / highlighted segments for the given target words. */
export function highlightWords(text: string, targets: CoreWord[]): Segment[] {
  if (targets.length === 0 || !text) return [{ text }];

  const lower = text.toLowerCase();
  // 1. Multi-word phrases: character ranges.
  const ranges: { start: number; end: number; word: CoreWord }[] = [];
  for (const word of targets) {
    for (const term of searchTerms(word)) {
      if (!term.includes(" ")) continue;
      const idx = lower.indexOf(term);
      if (idx >= 0) ranges.push({ start: idx, end: idx + term.length, word });
    }
  }
  // 2. Single words: token by token.
  const tokenRe = /[\p{L}]+/gu;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(lower)) !== null) {
    const token = m[0];
    for (const word of targets) {
      if (searchTerms(word).some((t) => termMatchesToken(t, token))) {
        ranges.push({ start: m.index, end: m.index + token.length, word });
        break;
      }
    }
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue; // overlapping
    if (r.start > cursor) segments.push({ text: text.slice(cursor, r.start) });
    segments.push({ text: text.slice(r.start, r.end), word: r.word });
    cursor = r.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}

/** Distinct target words found in a piece of text. */
export function targetsInText(text: string, targets: CoreWord[]): CoreWord[] {
  const seen = new Set<string>();
  const out: CoreWord[] = [];
  for (const s of highlightWords(text, targets)) {
    if (s.word && !seen.has(s.word.pl)) {
      seen.add(s.word.pl);
      out.push(s.word);
    }
  }
  return out;
}
