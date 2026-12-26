-- SYNAPSE student profiles. Run once in the Supabase SQL editor; it is safe to run again.
-- All tables live in "private", which the web API cannot reach. The site only calls the functions at the end.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  name text not null check (char_length(name) between 1 and 60),
  branch text not null default '' check (char_length(branch) <= 40),
  batch int check (batch between 2015 and 2100),
  bio text not null default '' check (char_length(bio) <= 200),
  is_public boolean not null default false,
  synced_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists private.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references private.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  repo text not null,
  sync_note text,
  added_at timestamptz not null default now(),
  unique (user_id, repo)
);

create table if not exists private.activity (
  project_id uuid not null references private.projects (id) on delete cascade,
  day date not null,
  commits int not null,
  counted int not null,
  primary key (project_id, day)
);

create table if not exists private.skill_questions (
  id int primary key,
  skill text not null,
  prompt text not null,
  options text[] not null,
  answer int not null -- position in options, starting at 0
);

create table if not exists private.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references private.profiles (id) on delete cascade,
  skill text not null,
  question_ids int[] not null,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  score int
);
create index if not exists attempts_user on private.attempts (user_id, skill, started_at desc);

alter table private.profiles enable row level security;
alter table private.projects enable row level security;
alter table private.activity enable row level security;
alter table private.skill_questions enable row level security;
alter table private.attempts enable row level security;

-- Only college accounts -------------------------------------------------------------------------

create or replace function private.is_college_email(email text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(lower(email) ~ '^[^@[:space:]]+@iiitmanipur\.ac\.in$', false);
$$;

create or replace function private.only_college_accounts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_college_email(new.email) then
    raise exception 'Only @iiitmanipur.ac.in accounts can join.';
  end if;
  return new;
end $$;

drop trigger if exists only_college_accounts on auth.users;
create trigger only_college_accounts before insert or update of email on auth.users
  for each row execute function private.only_college_accounts();

-- The signed-in student. Creates the profile on first use.
create or replace function private.me() returns uuid
language plpgsql security definer set search_path = '' as $$
declare u record;
begin
  select id, email, raw_user_meta_data as meta into u from auth.users
    where id = auth.uid() and email_confirmed_at is not null;
  if u.id is null or not private.is_college_email(u.email) then
    raise exception 'Sign in with your college account.';
  end if;
  insert into private.profiles (id, name)
    values (u.id, left(coalesce(nullif(trim(u.meta ->> 'full_name'), ''), 'Student'), 60))
    on conflict (id) do nothing;
  return u.id;
end $$;

-- Scoring ---------------------------------------------------------------------------------------

-- Counted commits needed for each milestone. Keep in step with MILESTONES in src/lib/students.js.
create or replace function private.milestones(counted bigint) returns int
language sql immutable set search_path = '' as $$
  select count(*)::int from unnest(array[5, 15, 30, 50, 75]) as t (target) where counted >= target;
$$;

-- Strength out of 100: projects 40, skill tests 40, contributions 20.
create or replace function private.card(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  p private.profiles;
  v_projects jsonb; v_tests jsonb; v_days jsonb; v_login text;
  v_milestones int; v_counted bigint; v_test_points numeric;
  s_projects int; s_tests int; s_commits int;
begin
  select * into p from private.profiles where id = p_user;
  if p.id is null then return null; end if;

  select i.identity_data ->> 'user_name' into v_login
    from auth.identities i where i.user_id = p_user and i.provider = 'github' limit 1;

  with totals as (
    select pr.*, coalesce(sum(a.commits), 0)::bigint as commits, coalesce(sum(a.counted), 0)::bigint as counted
    from private.projects pr left join private.activity a on a.project_id = pr.id
    where pr.user_id = p_user group by pr.id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'title', title, 'repo', repo, 'note', sync_note, 'addedAt', added_at,
      'commits', commits, 'counted', counted, 'milestones', private.milestones(counted)) order by added_at), '[]'),
    coalesce(sum(private.milestones(counted)), 0), coalesce(sum(counted), 0)
    into v_projects, v_milestones, v_counted from totals;

  with best as (
    select skill, max(score) as score from private.attempts
    where user_id = p_user and score is not null group by skill
  ), ranked as (select *, row_number() over (order by score desc) as n from best)
  select coalesce(jsonb_object_agg(skill, score), '{}'),
    coalesce(sum(score) filter (where score >= 60 and n <= 3), 0)
    into v_tests, v_test_points from ranked;

  select coalesce(jsonb_object_agg(day, commits), '{}') into v_days from (
    select a.day, sum(a.commits) as commits from private.activity a
    join private.projects pr on pr.id = a.project_id
    where pr.user_id = p_user and a.day > current_date - 90 group by a.day) d;

  s_projects := round(least(v_milestones, 10) * 4);
  s_tests := round(least(v_test_points / 300, 1) * 40);
  s_commits := round(least(v_counted, 100) / 5.0);

  return jsonb_build_object(
    'handle', p.handle, 'name', p.name, 'branch', p.branch, 'batch', p.batch, 'bio', p.bio,
    'github', v_login, 'projects', v_projects, 'tests', v_tests, 'days', v_days,
    'milestones', v_milestones, 'counted', v_counted,
    'strength', s_projects + s_tests + s_commits,
    'parts', jsonb_build_object('projects', s_projects, 'tests', s_tests, 'contributions', s_commits));
end $$;

-- Functions for signed-in students ---------------------------------------------------------------

create or replace function public.my_dashboard() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  return private.card(v_me) || (
    select jsonb_build_object('isPublic', p.is_public, 'syncedAt', p.synced_at, 'email', u.email,
      'nextTest', (select coalesce(jsonb_object_agg(skill, latest + interval '24 hours'), '{}') from (
        select skill, max(started_at) as latest from private.attempts
        where user_id = v_me and (submitted_at is not null or started_at <= now() - interval '10 minutes') group by skill) t
        where latest > now() - interval '24 hours'))
    from private.profiles p join auth.users u on u.id = p.id where p.id = v_me);
end $$;

create or replace function public.save_profile(p_name text, p_branch text, p_batch int, p_bio text, p_public boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  if char_length(trim(coalesce(p_name, ''))) not between 1 and 60 then raise exception 'Enter a name of up to 60 characters.'; end if;
  if char_length(coalesce(p_bio, '')) > 200 then raise exception 'Keep the bio under 200 characters.'; end if;
  if char_length(coalesce(p_branch, '')) > 40 then raise exception 'Keep the branch under 40 characters.'; end if;
  if p_batch not between 2015 and 2100 then raise exception 'Enter a valid graduation year.'; end if;
  update private.profiles set name = trim(p_name), branch = trim(coalesce(p_branch, '')), batch = p_batch,
    bio = trim(coalesce(p_bio, '')), is_public = coalesce(p_public, false) where id = v_me;
end $$;

create or replace function public.add_project(p_title text, p_repo text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.me();
  v_repo text := lower(regexp_replace(trim(coalesce(p_repo, '')), '^(https?://)?(www\.)?github\.com/|(\.git)?/*$', '', 'gi'));
begin
  if v_repo !~ '^[a-z0-9][a-z0-9-]*/[a-z0-9_.-]+$' or v_repo ~ '/\.{1,2}$' then
    raise exception 'Enter a GitHub repository such as github.com/you/project.';
  end if;
  if char_length(trim(coalesce(p_title, ''))) not between 1 and 80 then raise exception 'Enter a title of up to 80 characters.'; end if;
  perform 1 from private.profiles where id = v_me for update; -- one change at a time
  if (select count(*) from private.projects where user_id = v_me) >= 4 then
    raise exception 'You can track four projects at a time.';
  end if;
  insert into private.projects (user_id, title, repo) values (v_me, trim(p_title), v_repo);
  update private.profiles set synced_at = null where id = v_me;
exception when unique_violation then
  raise exception 'You already track this repository.';
end $$;

create or replace function public.remove_project(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  delete from private.projects where id = p_id and user_id = v_me;
end $$;

-- 8 random questions, 10 minutes, one attempt per skill every 24 hours. Answers never leave the database.
create or replace function public.start_test(p_skill text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); a private.attempts; v_ids int[];
begin
  perform 1 from private.profiles where id = v_me for update;
  select * into a from private.attempts where user_id = v_me and skill = p_skill order by started_at desc limit 1;
  if a.id is not null and a.submitted_at is null and a.started_at > now() - interval '10 minutes' then
    null; -- carry on with the open attempt after a refresh
  elsif a.started_at > now() - interval '24 hours' then
    raise exception 'You can take each test once every 24 hours.';
  else
    select array_agg(id) into v_ids from (
      select id from private.skill_questions where skill = p_skill order by random() limit 8) q;
    if coalesce(cardinality(v_ids), 0) < 8 then raise exception 'This test is not ready yet.'; end if;
    insert into private.attempts (user_id, skill, question_ids) values (v_me, p_skill, v_ids) returning * into a;
  end if;
  return jsonb_build_object('id', a.id, 'skill', a.skill,
    'secondsLeft', floor(extract(epoch from a.started_at + interval '10 minutes' - now())),
    'questions', (select jsonb_agg(jsonb_build_object('prompt', q.prompt, 'options', q.options) order by t.n)
      from unnest(a.question_ids) with ordinality as t (id, n) join private.skill_questions q on q.id = t.id));
end $$;

create or replace function public.submit_test(p_id uuid, p_answers int[]) returns int
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); a private.attempts; v_score int;
begin
  select * into a from private.attempts where id = p_id and user_id = v_me for update;
  if a.id is null then raise exception 'Test not found.'; end if;
  if a.submitted_at is not null then return a.score; end if;
  if now() > a.started_at + interval '10 minutes 30 seconds' then
    v_score := 0;
  else
    select round(100.0 * count(*) filter (where p_answers[t.n] = q.answer) / cardinality(a.question_ids)) into v_score
      from unnest(a.question_ids) with ordinality as t (id, n) join private.skill_questions q on q.id = t.id;
  end if;
  update private.attempts set submitted_at = now(), score = v_score where id = a.id;
  return v_score;
end $$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  delete from auth.users where id = v_me; -- everything else goes with it
end $$;

-- Functions for every visitor. Only students who chose to be listed appear -------------------------

create or replace function public.public_students() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(c order by (c ->> 'strength')::int desc, c ->> 'name'), '[]') from (
    select private.card(id) - 'projects' - 'days' - 'tests' - 'bio' as c
    from private.profiles where is_public limit 300) s;
$$;

create or replace function public.public_student(p_handle text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.card(id) from private.profiles where handle = p_handle and is_public;
$$;

-- Functions for the site's own server (api/sync.js) ------------------------------------------------

-- What to read from GitHub. Claims the sync, so it runs at most once every five minutes per student.
create or replace function public.sync_targets(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id text; v_login text;
begin
  select i.provider_id, i.identity_data ->> 'user_name' into v_id, v_login
    from auth.identities i where i.user_id = p_user and i.provider = 'github' limit 1;
  if v_id is null then return jsonb_build_object('error', 'Connect your GitHub account first.'); end if;
  update private.profiles set synced_at = now()
    where id = p_user and (synced_at is null or synced_at < now() - interval '5 minutes');
  if not found then return jsonb_build_object('error', 'Already up to date. Try again in five minutes.'); end if;
  return jsonb_build_object('githubId', v_id, 'login', v_login, 'projects', (
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'repo', repo,
      'since', (added_at at time zone 'Asia/Kolkata')::date) order by added_at), '[]')
    from private.projects where user_id = p_user));
end $$;

-- p_results: [{ "id": project, "note": null | text, "days": { "2027-01-05": 3 } }]
create or replace function public.save_sync(p_user uuid, p_results jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare r jsonb; v_project uuid;
begin
  for r in select * from jsonb_array_elements(p_results) loop
    update private.projects set sync_note = r ->> 'note'
      where id = (r ->> 'id')::uuid and user_id = p_user returning id into v_project;
    continue when v_project is null or r ->> 'note' is not null; -- keep old counts if GitHub could not be read
    delete from private.activity where project_id = v_project;
    insert into private.activity (project_id, day, commits, counted)
      select v_project, key::date, value::int, least(value::int, 5) from jsonb_each_text(r -> 'days');
  end loop;
end $$;

-- Who may call what -------------------------------------------------------------------------------

revoke execute on all functions in schema private from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['my_dashboard()', 'save_profile(text, text, int, text, boolean)', 'add_project(text, text)',
    'remove_project(uuid)', 'start_test(text)', 'submit_test(uuid, int[])', 'delete_my_account()',
    'public_students()', 'public_student(text)', 'sync_targets(uuid)', 'save_sync(uuid, jsonb)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated, service_role', f);
  end loop;
end $$;
grant execute on function public.my_dashboard(), public.save_profile(text, text, int, text, boolean),
  public.add_project(text, text), public.remove_project(uuid), public.start_test(text),
  public.submit_test(uuid, int[]), public.delete_my_account() to authenticated;
grant execute on function public.public_students(), public.public_student(text) to anon, authenticated;
grant execute on function public.sync_targets(uuid), public.save_sync(uuid, jsonb) to service_role;
