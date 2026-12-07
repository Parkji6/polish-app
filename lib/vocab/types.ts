export const TOPICS = ["kids", "errands", "about_me", "home"] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABELS: Record<Topic, string> = {
  kids: "Talking with the kids",
  errands: "Daily errands",
  about_me: "About me",
  home: "Home and family",
};

export const PARTS_OF_SPEECH = ["verb", "noun", "adjective", "adverb", "phrase", "other"] as const;
export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];

export type Source = "class" | "core" | "chat";
export type ItemStatus = "active" | "check" | "suspended";

/** 1 = recognise, 2 = say aloud, 3 = type. */
export type Stage = 1 | 2 | 3;

/** Same numbers as ts-fsrs: 1 Again, 2 Hard, 3 Good, 4 Easy. */
export type Grade = 1 | 2 | 3 | 4;

/** The content of a card, before it has a database id. */
export type CardContent = {
  polish: string;
  english: string;
  pos: PartOfSpeech;
  topic: Topic;
  semanticSet: string | null;
  examplePl: string | null;
  exampleEn: string | null;
  gender: string | null;
  aspectPartner: string | null;
  formJa: string | null;
  formTy: string | null;
};

export type Item = CardContent & {
  id: number;
  source: Source;
  priority: boolean;
  status: ItemStatus;
  note: string | null;
};

/** One entry of a practice session. Stage 0 means the word is new. */
export type QueueEntry = {
  item: Item;
  stage: 0 | Stage;
  choices: string[];
};
