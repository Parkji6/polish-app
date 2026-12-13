# Vocabulary trainer (Słówka): project notes

Read this before changing anything under `app/vocab`, `app/api/vocab`, `lib/vocab` or `content/`.
It is written so a new session on another computer has the full picture. Keep it up to date.

**This repo is public.** See "Rules" at the end before committing anything.

## What it is and why

The app already trains conversation (scenarios, chat, grammar correction). The trainer adds daily
vocabulary practice, because vocabulary matters more than grammar for a beginner. The learner speaks
English, lives in Warsaw and takes Polish classes. New words come from two sources:

- **Class notes**: the teacher's shared Google Doc and the learner's vocabulary Google Sheet.
- **Common words**: a list of everyday words (`content/core-vocab.json`).

Four topics: `kids` (talking and playing with children aged about 5 to 12), `errands` (cafés, shops,
transport, neighbours), `about_me` (work, hobbies, tastes), `home` (partner, family, chores, routine).

## How a session works

- Due reviews first (at most 60), then up to 8 new words a day: 4 class, 4 common. If one source is
  empty the other fills in. One topic per day, rotating. At most 2 from the same narrow set (colours, numbers).
- A new word is shown first with audio and an example, then quizzed a few cards later.
- **Stage 1, recognise**: Polish plus audio, pick the English from 4 options. A correct answer moves to stage 2.
- **Stage 2, say**: see the English, say it aloud, reveal, rate Missed / Hard / Good. Good on 2 different
  days moves to stage 3. Missed resets the count.
- **Stage 3, type**: type the Polish, with ą ć ę ł ń ó ś ź ż buttons. Exact = Good, missing accents only =
  Hard, wrong = back to stage 2. "I was right" overrides a wrong mark.
- A missed word comes back at the end of the same session (up to twice) without being saved again.
- Scheduling is FSRS through `ts-fsrs` (`lib/vocab/scheduler.ts`). From new, Missed/Hard/Good are due in
  about 1/2/3 days. Days are counted in Europe/Warsaw time.

## Where things are

| Area | Files |
|---|---|
| Rules and types | `lib/vocab/types.ts`, `check.ts` (answer checking), `scheduler.ts`, `session.ts` (what to show today) |
| Database | `lib/vocab/schema.ts`, `db.ts`, `store.ts` (all queries) |
| Upload and cards | `lib/vocab/lines.ts` (browser side parsing), `extract.ts` (Claude call) |
| API | `app/api/vocab/{session,review,stats,items,import,process}/route.ts`, helpers `http.ts`, `client.ts` |
| Screens | `app/vocab/page.tsx` (practice), `words/page.tsx` (browse, edit, check), `import/page.tsx` (upload), `app/components/VocabBanner.tsx` (home page entry) |
| Words and scripts | `content/core-vocab.json`, `scripts/generate-core.mjs`, `scripts/check-env.mjs` |
| Tests | `lib/vocab/*.test.ts` (Vitest) |

## Import flow

1. The learner downloads the doc as `.txt`/`.md` and each sheet tab as `.csv`, and uploads them on `/vocab/import`.
2. The browser cleans the text (`parseFile`: strips images, links, Markdown, escaped characters) and sends
   lines to `/api/vocab/import`, which stores only lines not seen before (hash of the normalised line).
3. `/api/vocab/process` takes 25 pending lines per request and asks Claude (`extract.ts`, structured output)
   for cards: fixed accents, English, type, topic, example, gender, verb forms. The page repeats until none are pending.
4. Confident cards go live. Doubtful ones go to the "To check" list (approve, edit, remove).
   Duplicates are merged. Sheet rows marked TRUE are taught first (assumed to mean "picked for flashcards").
5. The page shows cost so far and a projection. A "try a sample" button runs the first 200 lines.

Model: `claude-opus-5-5` (override with `VOCAB_MODEL=claude-sonnet-5-5`, about half the cost). Class note text
is sent to the Anthropic API for this; the learner knows. The chat, grammar and translate routes still use Haiku.

## Settings

Copy `.env.example` to `.env.local`. Names: `ANTHROPIC_API_KEY`, `BASIC_AUTH_PASSWORD` (password for every page),
`DATABASE_URL` (Neon Postgres; the code reads exactly this name), optional `VOCAB_MODEL`.
For local work without Neon use `DATABASE_URL=pglite:./private/dev-db` (in-process Postgres, no account).
Tests use `pglite:memory://`. Every Vercel build prints `[settings] NAME: set` or `MISSING` (names only) in
its build log, which is the way to see what a preview or production build can see.

## Commands

`npm run dev`, `npm test`, `npm run lint`, `npm run build`, `npm run vocab:core` (grows the common word list to
about 150 per topic; needs `ANTHROPIC_API_KEY` in `.env.local`; rerunnable).

## Status (last updated 2026-12-13)

Phase 1 is built and tested but lives on the `vocab` branch, not merged to `main`. Pushing `vocab` makes a
Vercel preview. Pushing `main` deploys production, so only do that when the owner says so.

Done and tested: practice screen with all three stages, upload, card extraction (tested against a stand-in
for Claude only), word list with edit and approve, home page entry, 120 starter common words,
28 unit tests, build.

Open:
- **Database not connected**: when last checked (2026-12-07) the preview had no `DATABASE_URL`. Neon is added
  from the Vercel project's Storage tab, for Preview and Production, with no custom prefix. Only the owner can accept Neon's terms.
- **Card quality sample**: run 200 lines on a preview, show the cards and the measured cost, adjust, then do the full import.
  Real Claude output has not been seen yet. A representative sample can be built from the doc and sheet into `private/sample/`.
- **Full sheet**: the Drive connector only returns a sample of rows, so the full sheet needs a CSV export per tab.
- **Common words**: the 120 starter words were written by Claude and need a check by the teacher. Then run `npm run vocab:core`.
- **Lint**: `npm run lint` now runs but reports 4 errors and 1 warning in older files (`set-state-in-effect`, one unused variable). Not touched.
- **Security**: `npm audit --omit=dev` flagged `next` (critical), `postcss` and `sharp`. Upgrade `next` on its own branch from `main`.

## Roadmap

- **Phase 2**: automatic Google Doc sync through a small Apps Script web app protected by a token (reads every doc tab), feeding the same import.
- **Phase 3**: link with chats. Map each scenario in `lib/scenarios.ts` to one of the four topics (children's scenarios to
  `kids`, shops, cafés and transport to `errands`, small talk to `about_me`, family scenarios to `home`), then warm up 8 words
  of that topic before the scenario, pass due words to `app/api/chat/route.ts`, add "save word" in `ChatView.tsx`, and make
  cards from grammar corrections.
- **Phase 4**: speech recognition check, progress view, drills on verb forms and cases.

## Things that will bite you

- Next.js 16: read `node_modules/next/dist/docs/` first (see `AGENTS.md`). `proxy.ts` replaces middleware. Page
  `searchParams` is a Promise (client pages use `use()`). Route handlers are not cached by default.
- In dev, a stale cache can give `next/font/google queries have exactly one entry`. Delete `.next/dev` and restart.
- `ANTHROPIC_BASE_URL` may already be set in the shell. When testing against a stand-in server, set it explicitly.
- To test stage 3 you need 2 Good days. Move dates in the local test database with SQL on `progress` instead of waiting.
- The Polish letter buttons keep focus in the text box with `onMouseDown` preventDefault and `setRangeText`. Moving focus
  to the button scrambled the answer; do not go back to it.
- `next.config.ts` lists `@electric-sql/pglite` in `serverExternalPackages`; keep it.
- The Anthropic SDK was upgraded from 0.94 to 1.18. The chat, grammar and translate routes were checked against a stand-in only,
  so try one real chat on a preview.
- The markdown export of the doc double-escapes characters (`\\\!`); `cleanMarkdown` in `lib/vocab/lines.ts` handles it.

## Rules

- **Never commit class notes or text from them**, not in code, tests, prompts or this file. They live only in the
  git-ignored `private/` folder and in the database. Test phrases must be invented.
- Keep the owner's personal details (name, email, family) out of the repo and out of requests to outside services.
- Secrets only in `.env.local` and Vercel settings, never in Git, chat or logs.
- Do not push `main`, deploy to production or change Vercel settings without the owner's OK. Accepting terms,
  creating accounts and entering their real passwords are theirs to do.
- Before committing, scan new files against the class notes for copied lines.
