// Grows content/core-vocab.json, the common everyday words, up to 150 per topic.
// Keeps the words already there and can be rerun if interrupted.
//
//   npm run vocab:core
//
// Needs ANTHROPIC_API_KEY in .env.local. Set VOCAB_MODEL=claude-sonnet-5-5 to halve the cost.
import { readFileSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const FILE = new URL("../content/core-vocab.json", import.meta.url);
const PER_TOPIC = 150;
const PER_REQUEST = 50;
const PRICES = { "claude-opus-5-5": [4, 20], "claude-sonnet-5-5": [2, 10] };
const model = process.env.VOCAB_MODEL === "claude-sonnet-5-5" ? "claude-sonnet-5-5" : "claude-opus-5-5";

const TOPICS = {
  kids: "talking and playing with children aged about 5 to 12: games, football, school, books, animals, bedtime",
  errands: "cafés, shops, bakery, restaurants, taxis and public transport, neighbours, appointments",
  about_me: "introducing yourself, work, travel, hobbies, sport, tastes and opinions",
  home: "partner and family, chores, meals, plans, feelings, weather, daily routine",
};

const SYSTEM = `You choose vocabulary for an English-speaking beginner who lives in Warsaw and is building vocabulary before studying grammar.

Give the most useful items first, judged by how often an adult would need them in everyday spoken Polish. Mix verbs, nouns, adjectives, adverbs and short reusable phrases, with verbs and nouns making up most of the list.

For each item:
- polish: correct Polish with every diacritic. Verbs in the infinitive, nouns in the nominative singular.
- english: a natural translation.
- pos: verb, noun, adjective, adverb, phrase or other.
- examplePl and exampleEn: one short everyday sentence of at most eight words using the item, and its translation. Null for items that are already full sentences.
- gender: for nouns "masculine", "feminine", "neuter" or "plural only"; otherwise null.
- aspectPartner: for verbs, the infinitive of the other aspect; otherwise null.
- formJa and formTy: for verbs, the "ja" and "ty" forms; otherwise null.
- semanticSet: only for members of a narrow set whose words are easily confused, such as colour, number, weekday, month, season, family member, body part, fruit, vegetable or direction; otherwise null.`;

const Words = z.object({
  words: z.array(
    z.object({
      polish: z.string(),
      english: z.string(),
      pos: z.enum(["verb", "noun", "adjective", "adverb", "phrase", "other"]),
      semanticSet: z.string().nullable(),
      examplePl: z.string().nullable(),
      exampleEn: z.string().nullable(),
      gender: z.string().nullable(),
      aspectPartner: z.string().nullable(),
      formJa: z.string().nullable(),
      formTy: z.string().nullable(),
    }),
  ),
});
const { type, schema } = betaZodOutputFormat(Words);

const key = (polish) => polish.normalize("NFC").toLocaleLowerCase("pl").replace(/[\s.,;:!?…]+$/g, "").trim();

const list = JSON.parse(readFileSync(FILE, "utf8"));
const known = new Set(list.map((item) => key(item.polish)));
const client = new Anthropic();
let cost = 0;

function save() {
  writeFileSync(FILE, `[\n${list.map((item) => `  ${JSON.stringify(item)}`).join(",\n")}\n]\n`);
}

for (const [topic, description] of Object.entries(TOPICS)) {
  for (;;) {
    const have = list.filter((item) => item.topic === topic).length;
    if (have >= PER_TOPIC) break;
    const wanted = Math.min(PER_REQUEST, PER_TOPIC - have);

    const message = await client.beta.messages
      .stream({
        model,
        max_tokens: 32000,
        // If a request is declined, the API retries it on another model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium", format: { type, schema } },
        system: SYSTEM,
        messages: [
          {
            role: "user",
            content: `Give ${wanted} new items for the topic "${topic}" (${description}).\n\nAlready on the list, so leave these out:\n${list.map((item) => item.polish).join(", ")}`,
          },
        ],
      })
      .finalMessage();

    if (message.stop_reason !== "end_turn") {
      throw new Error(`Stopped on "${message.stop_reason}" for topic ${topic}. Run the script again.`);
    }
    const [inputPrice, outputPrice] = PRICES[model];
    cost += (message.usage.input_tokens * inputPrice + message.usage.output_tokens * outputPrice) / 1_000_000;

    const text = message.content.map((block) => (block.type === "text" ? block.text : "")).join("");
    let added = 0;
    for (const word of Words.parse(JSON.parse(text)).words) {
      if (added >= wanted || known.has(key(word.polish))) continue;
      known.add(key(word.polish));
      const { polish, english, pos, ...rest } = word;
      list.push({ polish, english, pos, topic, ...rest });
      added++;
    }
    save();
    console.log(`${topic}: ${have + added}/${PER_TOPIC} (cost so far $${cost.toFixed(2)})`);
    if (added === 0) break; // nothing new came back; move on rather than loop
  }
}

console.log(`Done: ${list.length} words in content/core-vocab.json, cost $${cost.toFixed(2)}.`);
