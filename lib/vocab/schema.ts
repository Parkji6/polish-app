/** One statement per entry: the Neon HTTP driver runs one statement per call. */
export const SCHEMA: string[] = [
  `create table if not exists items (
    id serial primary key,
    polish text not null,
    english text not null,
    pos text not null,
    topic text not null,
    semantic_set text,
    example_pl text,
    example_en text,
    gender text,
    aspect_partner text,
    form_ja text,
    form_ty text,
    source text not null,
    priority boolean not null default false,
    status text not null default 'active',
    note text,
    dedupe_key text not null unique,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists progress (
    item_id integer primary key references items(id) on delete cascade,
    stage smallint not null,
    good_days smallint not null default 0,
    last_good_day text,
    card jsonb not null,
    due timestamptz not null,
    introduced_at timestamptz not null
  )`,
  `create table if not exists review_log (
    id serial primary key,
    item_id integer not null references items(id) on delete cascade,
    stage smallint not null,
    rating smallint not null,
    answer text,
    reviewed_at timestamptz not null
  )`,
  `create table if not exists source_lines (
    hash text primary key,
    seq serial,
    source_name text not null,
    section text,
    text text not null,
    context text,
    flagged boolean not null default false,
    status text not null default 'pending',
    created_at timestamptz not null default now()
  )`,
];
