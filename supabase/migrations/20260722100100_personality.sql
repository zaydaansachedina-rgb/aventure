-- ============================================================================
-- Aventure crew app — personality profiles
--
-- The test scores six numeric trait dimensions, each 0-100. personality_profiles
-- is the scored result the matcher reads; personality_answers is the raw trace
-- (one row per user per question) kept so the profile can be re-scored later if
-- the trait weights change without re-running the survey.
--
-- question_id is text: survey-question.tsx identifies each question by a
-- string slug ('evening', 'energy', 'food', ...), not an integer id.
-- ============================================================================

create table public.personality_profiles (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  social_energy    smallint not null check (social_energy   between 0 and 100),
  spontaneity      smallint not null check (spontaneity     between 0 and 100),
  adventurousness  smallint not null check (adventurousness between 0 and 100),
  budget_comfort   smallint not null check (budget_comfort  between 0 and 100),
  pace             smallint not null check (pace            between 0 and 100),
  social_openness  smallint not null check (social_openness between 0 and 100),
  version          integer not null default 1,
  scored_at        timestamptz not null default now()
);

create table public.personality_answers (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  question_id      text not null,
  selected_option  text not null,
  answered_at      timestamptz not null default now(),
  constraint personality_answers_unique_question unique (user_id, question_id)
);

create index personality_answers_user_idx on public.personality_answers (user_id);

-- Enabled here, not in a later migration — see crew_members.sql for why a gap
-- between CREATE TABLE and ENABLE RLS matters. Policies live in
-- 20260722100200_crew_rls.sql.
alter table public.personality_profiles enable row level security;
alter table public.personality_answers  enable row level security;

-- scored_at defaults on INSERT but a re-score is an UPDATE — without this it
-- goes stale the first time someone retakes the test. Same pattern as
-- set_updated_at() in 20260626115900_helpers.sql, just targeting this column.
create or replace function public.set_personality_scored_at()
returns trigger
language plpgsql
as $$
begin
  new.scored_at := now();
  return new;
end;
$$;

create trigger trg_personality_profiles_scored_at
  before update on public.personality_profiles
  for each row execute function public.set_personality_scored_at();
