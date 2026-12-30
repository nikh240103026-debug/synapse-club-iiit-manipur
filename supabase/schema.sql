-- SYNAPSE student profiles and admin panel. Run in the Supabase SQL editor; it is safe to run again after every change.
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

alter table private.profiles add column if not exists seen_at timestamptz;
alter table private.profiles add column if not exists suspended_at timestamptz;
alter table private.profiles add column if not exists suspended_reason text;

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

-- People with a designation. Kept by email, so someone can be added before they first sign in.
-- level: 0 designation only, 1 viewer, 2 editor, 3 admin, 4 owner (everything, whatever "access" says).
create table if not exists private.staff (
  email text primary key check (email = lower(email)),
  designation text not null check (char_length(designation) between 1 and 60),
  level int not null check (level between 0 and 4),
  access text[] not null default '{}',
  added_by text,
  updated_at timestamptz not null default now()
);

alter table private.profiles enable row level security;
alter table private.staff enable row level security;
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

-- The designation and access of a person, or nulls. Only a verified college Google sign-in counts.
create or replace function private.staff_of(p_user uuid) returns private.staff
language sql stable security definer set search_path = '' as $$
  select s from auth.users u join private.staff s on s.email = lower(u.email)
  where u.id = p_user and u.email_confirmed_at is not null
    and exists (select 1 from auth.identities i
      where i.user_id = u.id and i.provider = 'google' and lower(i.identity_data ->> 'email') = s.email)
    and not exists (select 1 from private.profiles p where p.id = u.id and p.suspended_at is not null);
$$;

-- The signed-in student. Creates the profile on first use.
create or replace function private.me() returns uuid
language plpgsql security definer set search_path = '' as $$
declare u record; v_reason text;
begin
  select id, email, raw_user_meta_data as meta into u from auth.users
    where id = auth.uid() and email_confirmed_at is not null;
  if u.id is null or not private.is_college_email(u.email) then
    raise exception 'Sign in with your college account.';
  end if;
  insert into private.profiles (id, name)
    values (u.id, left(coalesce(nullif(trim(u.meta ->> 'full_name'), ''), 'Student'), 60))
    on conflict (id) do nothing;
  select coalesce(suspended_reason, '') into v_reason from private.profiles where id = u.id and suspended_at is not null;
  if found then
    raise exception 'Your account is suspended. % Contact the club if you think this is a mistake.', v_reason;
  end if;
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
    'designation', (private.staff_of(p_user)).designation,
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
    from private.profiles where is_public and suspended_at is null limit 300) s;
$$;

create or replace function public.public_student(p_handle text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.card(id) from private.profiles where handle = p_handle and is_public and suspended_at is null;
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
  if exists (select 1 from private.profiles where id = p_user and suspended_at is not null) then
    return jsonb_build_object('error', 'Your account is suspended.');
  end if;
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

-- ================================================================================================
-- Admin panel. Every function below checks the caller's access itself, so hiding a button in the
-- browser is never what keeps someone out.
-- ================================================================================================

-- The first owner. Only added while there is no owner, so running this file again changes nothing.
insert into private.staff (email, designation, level, added_by)
  select 'nikh240103026@iiitmanipur.ac.in', 'Academic Head', 4, 'setup'
  where not exists (select 1 from private.staff where level = 4)
  on conflict (email) do update set level = 4;

-- Pages opened by signed-in students, counted per day. Visitors without an account are never recorded.
create table if not exists private.visits (
  user_id uuid not null references private.profiles (id) on delete cascade,
  day date not null,
  page text not null,
  views int not null default 1,
  last_at timestamptz not null default now(),
  primary key (user_id, day, page)
);
create index if not exists visits_day on private.visits (day);

-- One conversation per student, between them and the team.
create table if not exists private.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references private.profiles (id) on delete cascade,
  from_team boolean not null,
  sender text, -- shown to the student, such as "Asha, President"
  is_group boolean not null default false, -- sent to several students at once
  body text not null check (char_length(body) between 1 and 2000),
  sent_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists messages_user on private.messages (user_id, sent_at desc);

create table if not exists private.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references private.profiles (id) on delete cascade,
  author text not null,
  body text not null check (char_length(body) between 1 and 1000),
  added_at timestamptz not null default now()
);

-- Website content published from the panel. The highest version is live; null means "use the built-in file".
create table if not exists private.content (
  key text not null check (key in ('site', 'announcements', 'schedule', 'leaderboard', 'events', 'team',
    'programmes', 'resources', 'skills', 'projects', 'papers')),
  version int not null,
  value jsonb,
  saved_by text not null,
  saved_at timestamptz not null default now(),
  primary key (key, version)
);

-- What the team did. Nothing in the panel can edit or clear it.
create table if not exists private.audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text,
  target_id uuid,
  detail text
);
create index if not exists audit_target on private.audit (target_id);

-- Attendance. A register belongs to a class by its date, because the calendar holds one class a day.
-- The title is kept too, so the record still makes sense if the calendar changes later.
create table if not exists private.registers (
  day date primary key,
  title text not null check (char_length(title) between 1 and 200),
  saved_by text not null,
  saved_at timestamptz not null
);

-- No row means the class does not count for that student, such as one held before they joined.
create table if not exists private.attendance (
  day date not null references private.registers (day) on delete cascade,
  user_id uuid not null references private.profiles (id) on delete cascade,
  present boolean not null,
  primary key (day, user_id)
);
create index if not exists attendance_user on private.attendance (user_id);

-- Events students can register for, such as workshops and hackathons. Separate from the class calendar.
create table if not exists private.signup_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  about text not null default '' check (char_length(about) <= 2000),
  place text not null check (char_length(place) between 1 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  closes_at timestamptz not null check (closes_at <= starts_at),
  seats int check (seats between 1 and 5000), -- null means no limit
  asks_team boolean not null default false,
  state text not null default 'draft' check (state in ('draft', 'open', 'cancelled')),
  updated_at timestamptz not null default clock_timestamp()
);

create table if not exists private.registrations (
  event_id uuid not null references private.signup_events (id) on delete cascade,
  user_id uuid not null references private.profiles (id) on delete cascade,
  team text check (char_length(team) between 1 and 60),
  registered_at timestamptz not null default clock_timestamp(),
  primary key (event_id, user_id)
);
create index if not exists registrations_user on private.registrations (user_id);

-- Finished projects on the public showcase. Nothing is public until the team approves it.
create table if not exists private.showcase (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references private.profiles (id) on delete cascade, -- null when the team added it
  title text not null check (char_length(title) between 1 and 80),
  about text not null check (char_length(about) between 1 and 600),
  makers text not null check (char_length(makers) between 1 and 200),
  tools text not null default '' check (char_length(tools) <= 120),
  repo text not null default '',
  demo text not null default '',
  image text not null default '', -- only the team sets this
  featured boolean not null default false,
  state text not null default 'pending' check (state in ('pending', 'approved', 'declined')),
  note text not null default '' check (char_length(note) <= 300), -- the team's reply to the student
  sent_at timestamptz not null default clock_timestamp(),
  approved_at timestamptz,
  updated_at timestamptz not null default clock_timestamp()
);
create index if not exists showcase_user on private.showcase (user_id);

-- Students looking for teammates for a team event, and the replies to their posts.
create table if not exists private.team_posts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references private.signup_events (id) on delete cascade,
  user_id uuid not null references private.profiles (id) on delete cascade,
  has_team boolean not null,
  skills text not null check (char_length(skills) between 1 and 120),
  about text not null default '' check (char_length(about) <= 300),
  posted_at timestamptz not null default clock_timestamp(),
  unique (event_id, user_id)
);
create table if not exists private.team_replies (
  post_id uuid not null references private.team_posts (id) on delete cascade,
  user_id uuid not null references private.profiles (id) on delete cascade,
  note text not null check (char_length(note) between 1 and 300),
  sent_at timestamptz not null default clock_timestamp(),
  primary key (post_id, user_id)
);

alter table private.team_posts enable row level security;
alter table private.team_replies enable row level security;
alter table private.showcase enable row level security;
alter table private.signup_events enable row level security;
alter table private.registrations enable row level security;
alter table private.visits enable row level security;
alter table private.messages enable row level security;
alter table private.notes enable row level security;
alter table private.content enable row level security;
alter table private.audit enable row level security;
alter table private.registers enable row level security;
alter table private.attendance enable row level security;

create or replace function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Kolkata')::date; $$;

create or replace function private.all_access() returns text[]
language sql immutable set search_path = '' as $$
  select array['students.view', 'students.edit', 'students.delete', 'messages', 'calendar', 'attendance', 'events', 'content', 'team', 'log'];
$$;

-- The caller's team record. Stops anyone without the given access.
create or replace function private.need(p_access text default null) returns private.staff
language plpgsql security definer set search_path = '' as $$
declare s private.staff;
begin
  select * into s from private.staff_of(private.me());
  if s.level = 4 then s.access := private.all_access(); end if;
  if s.email is null or s.level < 1 or (p_access is not null and not p_access = any (s.access)) then
    raise exception 'You do not have access to this.';
  end if;
  return s;
end $$;

create or replace function private.log(s private.staff, p_action text, p_target text, p_id uuid default null, p_detail text default null)
returns void language sql security definer set search_path = '' as $$
  insert into private.audit (actor, action, target, target_id, detail) values (s.email, p_action, p_target, p_id, p_detail);
$$;

-- The email of a student the caller may change. The team can only act on people below their own level.
create or replace function private.target(s private.staff, p_user uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_email text;
begin
  select lower(u.email) into v_email from auth.users u join private.profiles p on p.id = u.id where u.id = p_user;
  if v_email is null then raise exception 'Student not found.'; end if;
  if v_email = s.email then raise exception 'Use your own profile page to change your account.'; end if;
  if exists (select 1 from private.staff t where t.email = v_email and t.level >= s.level) then
    raise exception 'This person has the same or higher access than you.';
  end if;
  return v_email;
end $$;

-- For every signed-in student ---------------------------------------------------------------------

create or replace function public.my_access() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); s private.staff;
begin
  update private.profiles set seen_at = now() where id = v_me;
  select * into s from private.staff_of(v_me);
  return jsonb_build_object(
    'unread', (select count(*) from private.messages where user_id = v_me and from_team and read_at is null),
    'team', case when s.email is null then null else jsonb_build_object('email', s.email, 'designation', s.designation,
      'level', s.level, 'access', to_jsonb(case s.level when 4 then private.all_access() when 0 then '{}' else s.access end)) end);
end $$;

create or replace function public.track(p_page text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  if p_page !~ '^/[A-Za-z0-9/_-]{0,60}$' then return; end if;
  update private.profiles set seen_at = now() where id = v_me;
  delete from private.visits where day < private.today() - 180;
  if (select count(*) from private.visits where user_id = v_me and day = private.today()) >= 60 then return; end if;
  insert into private.visits as v (user_id, day, page) values (v_me, private.today(), p_page)
    on conflict (user_id, day, page) do update set views = v.views + 1, last_at = now();
end $$;

create or replace function private.thread(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'fromTeam', from_team, 'sender', sender, 'body', body,
    'at', sent_at, 'readAt', read_at) order by sent_at), '[]')
  from (select * from private.messages where user_id = p_user order by sent_at desc limit 200) m;
$$;

create or replace function public.my_messages() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  update private.messages set read_at = now() where user_id = v_me and from_team and read_at is null;
  return private.thread(v_me);
end $$;

create or replace function public.send_message(p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  if char_length(trim(coalesce(p_body, ''))) not between 1 and 2000 then raise exception 'Write a message of up to 2,000 characters.'; end if;
  perform 1 from private.profiles where id = v_me for update;
  if (select count(*) from private.messages where user_id = v_me and not from_team and sent_at > now() - interval '1 hour') >= 10 then
    raise exception 'You have sent several messages. Try again in an hour.';
  end if;
  insert into private.messages (user_id, from_team, body) values (v_me, false, trim(p_body));
end $$;

create or replace function private.attendance_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('day', r.day, 'title', r.title, 'present', a.present) order by r.day desc), '[]')
  from private.attendance a join private.registers r on r.day = a.day where a.user_id = p_user;
$$;

create or replace function public.my_attendance() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  return private.attendance_of(v_me);
end $$;

-- Events and registration -------------------------------------------------------------------------

create or replace function private.event_json(e private.signup_events) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'title', e.title, 'about', e.about, 'place', e.place, 'startsAt', e.starts_at,
    'endsAt', e.ends_at, 'closesAt', e.closes_at, 'seats', e.seats, 'asksTeam', e.asks_team, 'state', e.state,
    'taken', (select count(*) from private.registrations where event_id = e.id));
$$;

-- For every visitor: events that are not over. Signed-in students also get everything they registered for, in "mine".
-- Nobody else's registration is ever included.
create or replace function public.event_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.event_json(e) || jsonb_build_object('mine',
      case when r.user_id is not null then jsonb_build_object('team', r.team, 'at', r.registered_at) end) order by e.starts_at, e.id), '[]')
  from private.signup_events e left join private.registrations r on r.event_id = e.id and r.user_id = auth.uid()
  where e.state <> 'draft' and (e.ends_at > now() or r.user_id is not null);
$$;

-- Registers the student. Calling it again changes the team name. The row lock keeps the last seat from being given twice.
create or replace function public.event_register(p_event uuid, p_team text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); e private.signup_events; v_team text := nullif(regexp_replace(trim(coalesce(p_team, '')), '\s+', ' ', 'g'), '');
begin
  select * into e from private.signup_events where id = p_event for update;
  if e.id is null or e.state = 'draft' then raise exception 'Event not found.'; end if;
  if e.state = 'cancelled' then raise exception 'This event was cancelled.'; end if;
  if now() >= e.closes_at then raise exception 'Registration for this event has closed.'; end if;
  if not e.asks_team then v_team := null;
  elsif v_team is null or char_length(v_team) > 60 then raise exception 'Enter a team name of up to 60 characters.'; end if;
  if e.seats <= (select count(*) from private.registrations where event_id = e.id)
    and not exists (select 1 from private.registrations where event_id = e.id and user_id = v_me) then
    raise exception 'All seats are taken.';
  end if;
  insert into private.registrations (event_id, user_id, team) values (e.id, v_me, v_team)
    on conflict (event_id, user_id) do update set team = excluded.team;
end $$;

create or replace function public.event_leave(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  if exists (select 1 from private.signup_events where id = p_event and starts_at <= now()) then
    raise exception 'This event has already started.';
  end if;
  delete from private.registrations where event_id = p_event and user_id = v_me;
end $$;

-- Team finder -------------------------------------------------------------------------------------

-- Stops posts and replies unless the event takes teams and registration is open.
create or replace function private.need_team_event(p_event uuid) returns private.signup_events
language plpgsql stable security definer set search_path = '' as $$
declare e private.signup_events;
begin
  select * into e from private.signup_events where id = p_event;
  if e.id is null or e.state <> 'open' or not e.asks_team or e.closes_at <= now() then
    raise exception 'The team finder is closed for this event.';
  end if;
  return e;
end $$;

-- Whether the student may remove other people's posts.
create or replace function private.runs_events(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select level = 4 or (level > 0 and 'events' = any (access)) from private.staff_of(p_user)), false);
$$;

-- For signed-in students. Emails appear only in "replies", which only the author of a post gets.
create or replace function public.team_board(p_event uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); e private.signup_events := private.need_team_event(p_event);
begin
  return jsonb_build_object('canRemove', private.runs_events(v_me), 'posts', (
    select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', p.name, 'branch', p.branch, 'batch', p.batch,
        'handle', case when p.is_public then p.handle end, 'hasTeam', t.has_team, 'skills', t.skills, 'about', t.about, 'mine', t.user_id = v_me,
        'asked', exists (select 1 from private.team_replies r where r.post_id = t.id and r.user_id = v_me),
        'replies', case when t.user_id = v_me then (
          select coalesce(jsonb_agg(jsonb_build_object('name', q.name, 'branch', q.branch, 'batch', q.batch, 'email', u.email, 'note', r.note)
            order by r.sent_at), '[]')
          from private.team_replies r join private.profiles q on q.id = r.user_id join auth.users u on u.id = q.id
          where r.post_id = t.id and q.suspended_at is null) end) order by t.posted_at desc), '[]')
    from private.team_posts t join private.profiles p on p.id = t.user_id where t.event_id = e.id and p.suspended_at is null));
end $$;

-- Adds the student's post, or changes it.
create or replace function public.team_post(p_event uuid, p_has_team boolean, p_skills text, p_about text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); e private.signup_events := private.need_team_event(p_event);
begin
  if char_length(trim(coalesce(p_skills, ''))) not between 1 and 120 then raise exception 'Enter skills in up to 120 characters.'; end if;
  if char_length(trim(coalesce(p_about, ''))) > 300 then raise exception 'Keep the rest under 300 characters.'; end if;
  insert into private.team_posts (event_id, user_id, has_team, skills, about)
    values (e.id, v_me, coalesce(p_has_team, false), trim(p_skills), trim(coalesce(p_about, '')))
    on conflict (event_id, user_id) do update set has_team = excluded.has_team, skills = excluded.skills, about = excluded.about;
end $$;

-- Removes the student's own post, or anyone's for the team members who run events.
create or replace function public.team_unpost(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); t private.team_posts; v_title text;
begin
  select * into t from private.team_posts where id = p_id;
  if t.id is null then return; end if;
  if t.user_id <> v_me then
    if not private.runs_events(v_me) then raise exception 'You can only remove your own post.'; end if;
    select title into v_title from private.signup_events where id = t.event_id;
    perform private.log(private.staff_of(v_me), 'Removed team finder post', (select lower(email) from auth.users where id = t.user_id), t.user_id, v_title);
  end if;
  delete from private.team_posts where id = p_id;
end $$;

-- Shares the student's name, email and note with the author of a post, who also gets a message about it.
create or replace function public.team_reply(p_id uuid, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); t private.team_posts; e private.signup_events;
begin
  perform 1 from private.profiles where id = v_me for update; -- one reply at a time
  select * into t from private.team_posts where id = p_id;
  if t.id is null then raise exception 'This post was removed.'; end if;
  e := private.need_team_event(t.event_id);
  if t.user_id = v_me then raise exception 'This is your own post.'; end if;
  if char_length(trim(coalesce(p_note, ''))) not between 1 and 300 then raise exception 'Write a message of up to 300 characters.'; end if;
  if (select count(*) from private.team_replies where user_id = v_me and sent_at > now() - interval '1 day') >= 10 then
    raise exception 'You can reply to ten posts a day. Try again tomorrow.';
  end if;
  insert into private.team_replies (post_id, user_id, note) values (t.id, v_me, trim(p_note)) on conflict do nothing;
  if not found then return; end if;
  insert into private.messages (user_id, from_team, sender, is_group, body) values (t.user_id, true, 'Team finder', true,
    (select name from private.profiles where id = v_me) || ' replied to your team finder post for ' || e.title || '. Open the event page to see their message and email.');
end $$;

-- Project showcase --------------------------------------------------------------------------------

create or replace function private.showcase_json(p private.showcase) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'title', p.title, 'about', p.about, 'makers', p.makers, 'tools', p.tools,
    'repo', p.repo, 'demo', p.demo, 'image', p.image, 'featured', p.featured);
$$;

-- An https address, or an exception. Links typed without https:// get it.
create or replace function private.web_link(p_url text, p_name text) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := trim(coalesce(p_url, ''));
begin
  if v = '' then return ''; end if;
  if v !~* '^[a-z][a-z0-9+.-]*:' then v := 'https://' || v; end if;
  if v !~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+([/?#][^\s<>"]*)?$' or char_length(v) > 300 then
    raise exception 'Enter a full https:// address for the %.', p_name;
  end if;
  return v;
end $$;

-- The parts a student fills in, checked.
create or replace function private.showcase_from(p_item jsonb) returns private.showcase
language plpgsql set search_path = '' as $$
declare p private.showcase;
begin
  p.title := trim(coalesce(p_item ->> 'title', ''));
  p.about := trim(coalesce(p_item ->> 'about', ''));
  p.makers := trim(coalesce(p_item ->> 'makers', ''));
  p.tools := trim(coalesce(p_item ->> 'tools', ''));
  p.repo := private.web_link(p_item ->> 'repo', 'GitHub link');
  p.demo := private.web_link(p_item ->> 'demo', 'demo link');
  if char_length(p.title) not between 1 and 80 then raise exception 'Enter a title of up to 80 characters.'; end if;
  if char_length(p.about) not between 1 and 600 then raise exception 'Describe the project in up to 600 characters.'; end if;
  if char_length(p.makers) not between 1 and 200 then raise exception 'Enter who made it, in up to 200 characters.'; end if;
  if char_length(p.tools) > 120 then raise exception 'Keep the tools under 120 characters.'; end if;
  if p.repo <> '' and p.repo !~* '^https://(www\.)?github\.com/[a-z0-9-]+/[a-z0-9_.-]+/?$' then
    raise exception 'Enter a GitHub repository such as github.com/you/project.';
  end if;
  if p.repo = '' and p.demo = '' then raise exception 'Add a GitHub link or a demo link.'; end if;
  return p;
end $$;

-- For every visitor: approved projects only.
create or replace function public.showcase_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.showcase_json(s) order by s.featured desc, s.approved_at desc, s.id), '[]')
  from private.showcase s left join private.profiles p on p.id = s.user_id
  where s.state = 'approved' and p.suspended_at is null;
$$;

create or replace function public.my_showcase() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  return (select coalesce(jsonb_agg(private.showcase_json(s) || jsonb_build_object('state', s.state, 'note', s.note) order by s.sent_at desc), '[]')
    from private.showcase s where s.user_id = v_me);
end $$;

-- Sends a project to the team, or changes one. Any change is checked again before it is public.
create or replace function public.showcase_send(p_id uuid, p_item jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me(); p private.showcase := private.showcase_from(p_item);
begin
  perform 1 from private.profiles where id = v_me for update; -- one change at a time
  if p_id is null then
    if (select count(*) from private.showcase where user_id = v_me) >= 5 then raise exception 'You can have five projects on the showcase.'; end if;
    insert into private.showcase (user_id, title, about, makers, tools, repo, demo) values (v_me, p.title, p.about, p.makers, p.tools, p.repo, p.demo);
  else
    update private.showcase set title = p.title, about = p.about, makers = p.makers, tools = p.tools, repo = p.repo, demo = p.demo,
      state = 'pending', note = '', sent_at = clock_timestamp(), updated_at = clock_timestamp() where id = p_id and user_id = v_me;
    if not found then raise exception 'Project not found.'; end if;
  end if;
end $$;

create or replace function public.showcase_withdraw(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.me();
begin
  delete from private.showcase where id = p_id and user_id = v_me;
end $$;

-- Overview ----------------------------------------------------------------------------------------

create or replace function public.admin_overview() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need(); t date := private.today();
begin
  return jsonb_build_object(
    'students', (select count(*) from private.profiles),
    'newThisWeek', (select count(*) from private.profiles where created_at > now() - interval '7 days'),
    'activeToday', (select count(*) from private.profiles where (seen_at at time zone 'Asia/Kolkata')::date = t),
    'activeThisWeek', (select count(*) from private.profiles where seen_at > now() - interval '7 days'),
    'github', (select count(distinct i.user_id) from auth.identities i join private.profiles p on p.id = i.user_id where i.provider = 'github'),
    'public', (select count(*) from private.profiles where is_public and suspended_at is null),
    'suspended', (select count(*) from private.profiles where suspended_at is not null),
    'projects', (select count(*) from private.projects),
    'unread', case when 'messages' = any (s.access) then
      (select count(distinct user_id) from private.messages where not from_team and read_at is null) end,
    'showcase', case when 'content' = any (s.access) then (select count(*) from private.showcase where state = 'pending') end,
    'days', (select jsonb_agg(jsonb_build_object('day', d::date,
        'joined', (select count(*) from private.profiles where (created_at at time zone 'Asia/Kolkata')::date = d::date),
        'active', (select count(distinct user_id) from private.visits where day = d::date),
        'commits', (select coalesce(sum(commits), 0) from private.activity where day = d::date),
        'tests', (select count(*) from private.attempts where (submitted_at at time zone 'Asia/Kolkata')::date = d::date)) order by d)
      from generate_series(t - 29, t, interval '1 day') d),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('page', page, 'views', views, 'students', students)), '[]') from (
      select page, sum(views) as views, count(distinct user_id) as students from private.visits
      where day > t - 30 group by page order by 2 desc limit 8) p));
end $$;

-- Students ----------------------------------------------------------------------------------------

create or replace function public.admin_students() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.view');
begin
  return (select coalesce(jsonb_agg(private.card(p.id) - 'projects' - 'days' - 'bio' - 'parts' || jsonb_build_object(
      'id', p.id, 'email', u.email, 'isPublic', p.is_public, 'suspended', p.suspended_at is not null,
      'joinedAt', p.created_at, 'seenAt', greatest(p.seen_at, u.last_sign_in_at),
      'level', (select level from private.staff f where f.email = lower(u.email)),
      'projects', (select count(*) from private.projects where user_id = p.id)) order by p.created_at desc), '[]')
    from (select * from private.profiles order by created_at desc limit 3000) p join auth.users u on u.id = p.id);
end $$;

create or replace function public.admin_student(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.view');
begin
  return private.card(p_user) || (select jsonb_build_object(
      'id', p.id, 'email', u.email, 'isPublic', p.is_public, 'joinedAt', p.created_at, 'syncedAt', p.synced_at,
      'seenAt', greatest(p.seen_at, u.last_sign_in_at), 'signedInAt', u.last_sign_in_at,
      'suspendedAt', p.suspended_at, 'suspendedReason', p.suspended_reason,
      'level', (select level from private.staff f where f.email = lower(u.email)),
      'attempts', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'skill', a.skill, 'startedAt', a.started_at,
          'submittedAt', a.submitted_at, 'score', a.score) order by a.started_at desc), '[]')
        from private.attempts a where a.user_id = p.id),
      'attendance', private.attendance_of(p.id),
      'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'author', n.author, 'body', n.body, 'at', n.added_at)
          order by n.added_at desc), '[]') from private.notes n where n.user_id = p.id),
      'pages', (select coalesce(jsonb_agg(jsonb_build_object('page', page, 'views', views, 'lastAt', last_at)), '[]') from (
        select page, sum(views) as views, max(last_at) as last_at from private.visits
        where user_id = p.id and day > private.today() - 30 group by page order by 2 desc limit 12) v),
      'timeline', (select coalesce(jsonb_agg(jsonb_build_object('at', at, 'kind', kind, 'text', text) order by at desc), '[]') from (
        select * from (
          select p.created_at as at, 'account' as kind, 'Joined SYNAPSE' as text
          union all select i.created_at, 'account', 'Connected GitHub as ' || coalesce(i.identity_data ->> 'user_name', 'unknown')
            from auth.identities i where i.user_id = p.id and i.provider = 'github'
          union all select added_at, 'project', 'Added the project ' || title from private.projects where user_id = p.id
          union all select a.day + time '23:59' at time zone 'Asia/Kolkata', 'commit',
              sum(a.commits) || case sum(a.commits) when 1 then ' commit to ' else ' commits to ' end || string_agg(r.title, ', ')
            from private.activity a join private.projects r on r.id = a.project_id where r.user_id = p.id and a.commits > 0 group by a.day
          union all select coalesce(submitted_at, started_at), 'test',
              case when score is null then 'Started the ' || skill || ' test' else 'Scored ' || score || '% in the ' || skill || ' test' end
            from private.attempts where user_id = p.id
          union all select max(last_at), 'visit', 'Opened ' || sum(views) || case sum(views) when 1 then ' page' else ' pages' end
            from private.visits where user_id = p.id group by day
          union all select at, 'team', action || coalesce(': ' || detail, '') || ' (' || actor || ')' from private.audit where target_id = p.id
        ) e order by at desc limit 120) t))
    from private.profiles p join auth.users u on u.id = p.id where p.id = p_user);
end $$;

-- The team can hide a profile but not publish one: only the student can agree to that.
create or replace function public.admin_save_student(p_user uuid, p_name text, p_branch text, p_batch int, p_bio text, p_public boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit'); v_email text := private.target(s, p_user); v_old private.profiles;
begin
  if char_length(trim(coalesce(p_name, ''))) not between 1 and 60 then raise exception 'Enter a name of up to 60 characters.'; end if;
  if char_length(coalesce(p_bio, '')) > 200 then raise exception 'Keep the bio under 200 characters.'; end if;
  if char_length(coalesce(p_branch, '')) > 40 then raise exception 'Keep the branch under 40 characters.'; end if;
  if p_batch not between 2015 and 2100 then raise exception 'Enter a valid graduation year.'; end if;
  select * into v_old from private.profiles where id = p_user for update;
  update private.profiles set name = trim(p_name), branch = trim(coalesce(p_branch, '')), batch = p_batch,
    bio = trim(coalesce(p_bio, '')), is_public = is_public and coalesce(p_public, false) where id = p_user;
  perform private.log(s, 'Edited profile', v_email, p_user, (select string_agg(x, ', ') from unnest(array[
    case when v_old.name <> trim(p_name) then 'name was ' || v_old.name end,
    case when v_old.branch <> trim(coalesce(p_branch, '')) then 'branch' end,
    case when v_old.batch is distinct from p_batch then 'graduation year' end,
    case when v_old.bio <> trim(coalesce(p_bio, '')) then 'bio' end,
    case when v_old.is_public and not coalesce(p_public, false) then 'hidden from the public list' end]) x));
end $$;

create or replace function public.admin_suspend(p_user uuid, p_on boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit'); v_email text := private.target(s, p_user); v_reason text := left(trim(coalesce(p_reason, '')), 200);
begin
  if p_on and v_reason = '' then raise exception 'Give a reason. The student will see it.'; end if;
  update private.profiles set suspended_at = case when p_on then now() end, suspended_reason = case when p_on then v_reason end where id = p_user;
  if p_on then delete from auth.sessions where user_id = p_user; end if;
  perform private.log(s, case when p_on then 'Suspended' else 'Restored' end, v_email, p_user, nullif(v_reason, ''));
end $$;

create or replace function public.admin_sign_out(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit'); v_email text := private.target(s, p_user);
begin
  delete from auth.sessions where user_id = p_user;
  perform private.log(s, 'Signed out everywhere', v_email, p_user);
end $$;

create or replace function public.admin_delete_student(p_user uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.delete'); v_email text := private.target(s, p_user);
begin
  if lower(trim(coalesce(p_email, ''))) <> v_email then raise exception 'The email does not match.'; end if;
  delete from private.staff where email = v_email;
  delete from auth.users where id = p_user; -- everything else goes with it
  perform private.log(s, 'Deleted account', v_email, p_user);
end $$;

create or replace function public.admin_remove_project(p_project uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit'); r private.projects; v_email text;
begin
  select * into r from private.projects where id = p_project;
  if r.id is null then raise exception 'Project not found.'; end if;
  v_email := private.target(s, r.user_id);
  delete from private.projects where id = p_project;
  perform private.log(s, 'Removed project', v_email, r.user_id, r.title || ', ' || r.repo);
end $$;

-- Removes an attempt with its score, so the student can take that test again straight away.
create or replace function public.admin_reset_test(p_attempt uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit'); a private.attempts; v_email text;
begin
  select * into a from private.attempts where id = p_attempt;
  if a.id is null then raise exception 'Test not found.'; end if;
  v_email := private.target(s, a.user_id);
  delete from private.attempts where id = p_attempt;
  perform private.log(s, 'Reset test', v_email, a.user_id, a.skill || coalesce(', score was ' || a.score || '%', ''));
end $$;

create or replace function public.admin_add_note(p_user uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit');
begin
  if char_length(trim(coalesce(p_body, ''))) not between 1 and 1000 then raise exception 'Write a note of up to 1,000 characters.'; end if;
  insert into private.notes (user_id, author, body) values (p_user, s.email, trim(p_body));
end $$;

create or replace function public.admin_remove_note(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('students.edit');
begin
  delete from private.notes where id = p_id and (author = s.email or s.level >= 3);
  if not found then raise exception 'Only its author or an admin can remove this note.'; end if;
end $$;

-- Attendance --------------------------------------------------------------------------------------

-- Every saved register, and each student's record by date.
create or replace function public.admin_attendance() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('attendance');
begin
  return jsonb_build_object(
    'registers', (select coalesce(jsonb_agg(jsonb_build_object('day', r.day, 'title', r.title,
        'present', (select count(*) from private.attendance a where a.day = r.day and a.present),
        'total', (select count(*) from private.attendance a where a.day = r.day)) order by r.day desc), '[]')
      from private.registers r),
    'students', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', u.email, 'branch', p.branch, 'batch', p.batch,
        'days', (select coalesce(jsonb_object_agg(a.day, a.present), '{}') from private.attendance a where a.user_id = p.id)) order by p.name, u.email), '[]')
      from private.profiles p join auth.users u on u.id = p.id where p.suspended_at is null));
end $$;

-- One class: who can be marked, and what is saved. "present" is null for a student with no record.
create or replace function public.admin_register(p_day date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('attendance');
begin
  return jsonb_build_object(
    'saved', (select jsonb_build_object('title', title, 'by', saved_by, 'at', saved_at) from private.registers where day = p_day),
    'students', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', u.email, 'branch', p.branch, 'batch', p.batch,
        'joinedAfter', (p.created_at at time zone 'Asia/Kolkata')::date > p_day, 'present', a.present) order by p.name, u.email), '[]')
      from private.profiles p join auth.users u on u.id = p.id
      left join private.attendance a on a.user_id = p.id and a.day = p_day where p.suspended_at is null));
end $$;

-- Refuses to save over a register that someone else saved after p_base.
create or replace function private.lock_register(p_day date, p_base timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('register ' || p_day));
  if (select saved_at from private.registers where day = p_day) is distinct from p_base then
    raise exception 'Someone else changed this register while you had it open. Refresh the list, check it and save again.';
  end if;
end $$;

-- p_absent is sent by the browser, so a student who signs up after the list was opened is not marked absent unseen.
-- Suspended students are not on the list, so what was saved for them stays.
create or replace function public.admin_save_register(p_day date, p_title text, p_present uuid[], p_absent uuid[], p_base timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('attendance'); v_new boolean := p_base is null; v_present int; v_total int;
begin
  if p_day is null or p_day > private.today() then raise exception 'You can mark attendance from the day of the class.'; end if;
  if char_length(trim(coalesce(p_title, ''))) not between 1 and 200 then raise exception 'This class has no title.'; end if;
  perform private.lock_register(p_day, p_base);
  insert into private.registers (day, title, saved_by, saved_at) values (p_day, trim(p_title), s.email, clock_timestamp())
    on conflict (day) do update set title = excluded.title, saved_by = excluded.saved_by, saved_at = excluded.saved_at;
  delete from private.attendance a using private.profiles p where a.day = p_day and p.id = a.user_id and p.suspended_at is null;
  insert into private.attendance (day, user_id, present)
    select p_day, id, id = any (coalesce(p_present, '{}')) from private.profiles
    where suspended_at is null and id = any (coalesce(p_present, '{}') || coalesce(p_absent, '{}'));
  select count(*) filter (where present), count(*) into v_present, v_total from private.attendance where day = p_day;
  perform private.log(s, case when v_new then 'Marked attendance' else 'Changed attendance' end, trim(p_title), null,
    p_day || ', ' || v_present || ' of ' || v_total || ' present');
end $$;

create or replace function public.admin_clear_register(p_day date, p_base timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('attendance'); v_title text;
begin
  perform private.lock_register(p_day, p_base);
  delete from private.registers where day = p_day returning title into v_title; -- the marks go with it
  if v_title is null then raise exception 'Nothing is saved for this class.'; end if;
  perform private.log(s, 'Cleared attendance', v_title, null, p_day::text);
end $$;

-- Events ------------------------------------------------------------------------------------------

create or replace function public.admin_events() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('events');
begin
  return (select coalesce(jsonb_agg(private.event_json(e) order by e.starts_at desc, e.id), '[]') from private.signup_events e);
end $$;

create or replace function public.admin_event(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('events'); e private.signup_events;
begin
  select * into e from private.signup_events where id = p_id;
  if e.id is null then raise exception 'Event not found.'; end if;
  return private.event_json(e) || jsonb_build_object('updatedAt', e.updated_at, 'people', (
    select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', u.email, 'branch', p.branch, 'batch', p.batch,
      'team', r.team, 'at', r.registered_at) order by r.registered_at, p.id), '[]')
    from private.registrations r join private.profiles p on p.id = r.user_id join auth.users u on u.id = p.id where r.event_id = e.id));
end $$;

-- Adds an event when p_id is null. p_base is the updatedAt the editor started from, so two people cannot overwrite each other unseen.
create or replace function public.admin_save_event(p_id uuid, p_event jsonb, p_base timestamptz default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  s private.staff := private.need('events'); e private.signup_events; v_old private.signup_events;
begin
  if p_id is not null then
    select * into v_old from private.signup_events where id = p_id for update;
    if v_old.id is null then raise exception 'Event not found.'; end if;
    if v_old.updated_at is distinct from p_base then
      raise exception 'Someone else changed this event while you had it open. Reload the page and make your change again.';
    end if;
  end if;
  e.title := trim(coalesce(p_event ->> 'title', ''));
  e.about := trim(coalesce(p_event ->> 'about', ''));
  e.place := trim(coalesce(p_event ->> 'place', ''));
  e.starts_at := (p_event ->> 'startsAt')::timestamptz;
  e.ends_at := (p_event ->> 'endsAt')::timestamptz;
  e.closes_at := (p_event ->> 'closesAt')::timestamptz;
  e.seats := (p_event ->> 'seats')::int;
  e.asks_team := coalesce((p_event ->> 'asksTeam')::boolean, false);
  e.state := p_event ->> 'state';
  if char_length(e.title) not between 1 and 120 then raise exception 'Enter a title of up to 120 characters.'; end if;
  if char_length(e.place) not between 1 and 120 then raise exception 'Enter a place of up to 120 characters.'; end if;
  if char_length(e.about) > 2000 then raise exception 'Keep the details under 2,000 characters.'; end if;
  if e.starts_at is null or e.ends_at is null or e.closes_at is null then raise exception 'Enter all three dates.'; end if;
  if e.ends_at <= e.starts_at then raise exception 'The event must end after it starts.'; end if;
  if e.closes_at > e.starts_at then raise exception 'Registration must close before the event starts.'; end if;
  if e.seats not between 1 and 5000 then raise exception 'Enter between 1 and 5,000 seats, or leave it empty for no limit.'; end if;
  if e.state is null or e.state not in ('draft', 'open', 'cancelled') then raise exception 'Choose who can see this event.'; end if;
  if e.state = 'draft' and exists (select 1 from private.registrations where event_id = p_id) then
    raise exception 'Students have registered, so this cannot go back to a draft. Cancel the event instead.';
  end if;
  if p_id is null then
    insert into private.signup_events (title, about, place, starts_at, ends_at, closes_at, seats, asks_team, state)
      values (e.title, e.about, e.place, e.starts_at, e.ends_at, e.closes_at, e.seats, e.asks_team, e.state) returning id into e.id;
  else
    e.id := p_id;
    update private.signup_events set title = e.title, about = e.about, place = e.place, starts_at = e.starts_at, ends_at = e.ends_at,
      closes_at = e.closes_at, seats = e.seats, asks_team = e.asks_team, state = e.state, updated_at = clock_timestamp() where id = p_id;
  end if;
  perform private.log(s, case when p_id is null then 'Added event' when e.state = 'cancelled' and v_old.state <> 'cancelled' then 'Cancelled event'
    else 'Changed event' end, e.title, null, e.state);
  return e.id;
end $$;

create or replace function public.admin_delete_event(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('events'); v_title text; v_count int;
begin
  perform 1 from private.signup_events where id = p_id for update;
  select count(*) into v_count from private.registrations where event_id = p_id;
  delete from private.signup_events where id = p_id returning title into v_title; -- the registrations go with it
  if v_title is null then raise exception 'Event not found.'; end if;
  perform private.log(s, 'Deleted event', v_title, null, v_count || ' registered');
end $$;

create or replace function public.admin_remove_registration(p_event uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('events');
begin
  delete from private.registrations where event_id = p_event and user_id = p_user;
  if not found then raise exception 'This student is no longer registered.'; end if;
  perform private.log(s, 'Removed from event', (select lower(email) from auth.users where id = p_user), p_user,
    (select title from private.signup_events where id = p_event));
end $$;

-- Showcase ----------------------------------------------------------------------------------------

create or replace function public.admin_showcase() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('content');
begin
  return (select coalesce(jsonb_agg(private.showcase_json(w) || jsonb_build_object('state', w.state, 'note', w.note, 'sentAt', w.sent_at,
      'updatedAt', w.updated_at, 'userId', w.user_id, 'sender', p.name, 'email', u.email) order by w.sent_at desc), '[]')
    from private.showcase w left join private.profiles p on p.id = w.user_id left join auth.users u on u.id = p.id);
end $$;

-- Adds a project when p_id is null, or decides on one. The student gets a message when the decision changes.
-- p_base is the updatedAt the reviewer saw, so nobody approves text that was changed a moment ago.
create or replace function public.admin_save_showcase(p_id uuid, p_item jsonb, p_base timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s private.staff := private.need('content'); p private.showcase := private.showcase_from(p_item); v_old private.showcase; v_sender text;
begin
  p.image := private.web_link(p_item ->> 'image', 'picture');
  p.featured := coalesce((p_item ->> 'featured')::boolean, false);
  p.state := p_item ->> 'state';
  p.note := trim(coalesce(p_item ->> 'note', ''));
  if p.state is null or p.state not in ('pending', 'approved', 'declined') then raise exception 'Choose a decision.'; end if;
  if char_length(p.note) > 300 then raise exception 'Keep the reply under 300 characters.'; end if;
  if p_id is null then
    insert into private.showcase (title, about, makers, tools, repo, demo, image, featured, state, approved_at)
      values (p.title, p.about, p.makers, p.tools, p.repo, p.demo, p.image, p.featured, p.state, case when p.state = 'approved' then now() end);
    perform private.log(s, 'Added to the showcase', p.title, null, p.state);
    return;
  end if;
  select * into v_old from private.showcase where id = p_id for update;
  if v_old.id is null then raise exception 'Project not found. The student may have removed it.'; end if;
  if v_old.updated_at is distinct from p_base then
    raise exception 'This project changed while you had it open. Reload the page and check it again.';
  end if;
  if p.state = 'declined' and p.note = '' and v_old.user_id is not null then raise exception 'Write a reply, so the student knows what to change.'; end if;
  update private.showcase set title = p.title, about = p.about, makers = p.makers, tools = p.tools, repo = p.repo, demo = p.demo, image = p.image,
    featured = p.featured, state = p.state, note = p.note, updated_at = clock_timestamp(),
    approved_at = case when p.state = 'approved' then coalesce(approved_at, now()) end where id = p_id;
  if p.state <> v_old.state and p.state <> 'pending' and v_old.user_id is not null then
    select name || ', ' || s.designation into v_sender from private.profiles where id = auth.uid();
    insert into private.messages (user_id, from_team, sender, is_group, body) values (v_old.user_id, true, v_sender, true,
      case when p.state = 'approved' then 'Your project “' || p.title || '” is now on the project showcase.'
        else 'Your project “' || p.title || '” is not on the showcase yet. You can change it on your profile and send it again.' end
      || case when p.note = '' then '' else chr(10) || p.note end);
  end if;
  perform private.log(s, case when p.state = v_old.state then 'Changed showcase project' when p.state = 'approved' then 'Approved for the showcase'
    when p.state = 'declined' then 'Declined for the showcase' else 'Took off the showcase' end, p.title, v_old.user_id, nullif(p.note, ''));
end $$;

create or replace function public.admin_delete_showcase(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('content'); v private.showcase;
begin
  delete from private.showcase where id = p_id returning * into v;
  if v.id is null then raise exception 'Project not found.'; end if;
  perform private.log(s, 'Deleted showcase project', v.title, v.user_id);
end $$;

-- Messages ----------------------------------------------------------------------------------------

-- Students who only ever received group messages are left out, so the inbox stays readable.
create or replace function public.admin_threads() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('messages');
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'email', u.email, 'last', l.body,
      'fromTeam', l.from_team, 'at', l.sent_at, 'unread', l.unread) order by (l.unread > 0) desc, l.sent_at desc), '[]')
    from (select distinct on (user_id) *, count(*) filter (where not from_team and read_at is null) over (partition by user_id) as unread
      from private.messages order by user_id, sent_at desc) l
    join private.profiles p on p.id = l.user_id join auth.users u on u.id = p.id
    where exists (select 1 from private.messages m where m.user_id = p.id and not m.is_group));
end $$;

create or replace function public.admin_thread(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('messages');
begin
  update private.messages set read_at = now() where user_id = p_user and not from_team and read_at is null;
  return private.thread(p_user);
end $$;

-- p_users: who to write to. Null writes to every student who is not suspended. Returns how many were sent.
create or replace function public.admin_send(p_users uuid[], p_body text) returns int
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('messages'); v_sender text; v_count int;
begin
  if char_length(trim(coalesce(p_body, ''))) not between 1 and 2000 then raise exception 'Write a message of up to 2,000 characters.'; end if;
  select name || ', ' || s.designation into v_sender from private.profiles where id = auth.uid();
  insert into private.messages (user_id, from_team, sender, is_group, body)
    select id, true, v_sender, p_users is null or cardinality(p_users) > 1, trim(p_body) from private.profiles
    where (p_users is null and suspended_at is null) or id = any (p_users);
  get diagnostics v_count = row_count;
  if v_count = 0 then raise exception 'No students to write to.'; end if;
  if v_count > 1 then
    perform private.log(s, 'Sent a group message', v_count || ' students', null, left(trim(p_body), 120));
  end if;
  return v_count;
end $$;

-- Website content -----------------------------------------------------------------------------------

-- What every visitor's browser loads on top of the built-in files.
create or replace function public.site_content() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(key, value) filter (where value is not null), '{}')
  from (select distinct on (key) key, value from private.content order by key, version desc) c;
$$;

create or replace function private.content_access(p_key text) returns text
language sql immutable set search_path = '' as $$ select case p_key when 'schedule' then 'calendar' else 'content' end; $$;

create or replace function public.admin_content(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need(private.content_access(p_key));
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('version', version, 'value', value, 'by', saved_by, 'at', saved_at)
    order by version desc), '[]') from (select * from private.content where key = p_key order by version desc limit 20) c);
end $$;

-- p_base is the version the editor started from, so two people cannot overwrite each other unseen.
create or replace function public.admin_save_content(p_key text, p_value jsonb, p_base int) returns int
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need(private.content_access(p_key)); v_now int; v_value jsonb := nullif(p_value, 'null'::jsonb);
begin
  perform pg_advisory_xact_lock(hashtext('content ' || p_key));
  select coalesce(max(version), 0) into v_now from private.content where key = p_key;
  if v_now <> coalesce(p_base, 0) then
    raise exception 'Someone else published a change while you were editing. Reload to see it, then make yours again.';
  end if;
  if v_value is not null and jsonb_typeof(v_value) <> (case when p_key in ('announcements', 'papers') then 'array' else 'object' end) then
    raise exception 'That content is not in the right format.';
  end if;
  if octet_length(v_value::text) > 400000 then raise exception 'That is too much content for one section.'; end if;
  insert into private.content (key, version, value, saved_by) values (p_key, v_now + 1, v_value, s.email);
  delete from private.content where key = p_key and version <= v_now + 1 - 50;
  perform private.log(s, case when v_value is null then 'Reset content' else 'Published content' end, p_key, null, 'version ' || v_now + 1);
  return v_now + 1;
end $$;

-- Team and access -----------------------------------------------------------------------------------

create or replace function public.admin_team() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('team');
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('email', t.email, 'designation', t.designation, 'level', t.level,
      'access', t.access, 'addedBy', t.added_by, 'updatedAt', t.updated_at, 'id', p.id, 'name', p.name, 'seenAt', p.seen_at)
      order by t.level desc, t.email), '[]')
    from private.staff t left join auth.users u on lower(u.email) = t.email left join private.profiles p on p.id = u.id);
end $$;

-- Below owner, people can only manage those under their own level, and only hand out access they hold.
create or replace function private.may_manage(s private.staff, p_email text) returns private.staff
language plpgsql security definer set search_path = '' as $$
declare t private.staff;
begin
  lock table private.staff in share row exclusive mode;
  select * into t from private.staff where email = p_email;
  if s.level < 4 and (p_email = s.email or t.level >= s.level) then
    raise exception 'This person has the same or higher access than you.';
  end if;
  return t;
end $$;

create or replace function public.admin_save_member(p_email text, p_designation text, p_level int, p_access text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('team'); v_email text := lower(trim(p_email)); t private.staff; v_access text[];
begin
  if not private.is_college_email(v_email) then raise exception 'Enter an @iiitmanipur.ac.in email address.'; end if;
  if char_length(trim(coalesce(p_designation, ''))) not between 1 and 60 then raise exception 'Enter a designation of up to 60 characters.'; end if;
  if p_level is null or p_level not between 0 and 4 then raise exception 'Choose an access level.'; end if;
  t := private.may_manage(s, v_email);
  if s.level < 4 and p_level >= s.level then raise exception 'You can only give access below your own level.'; end if;
  select coalesce(array_agg(a order by a), '{}') into v_access from unnest(private.all_access()) a
    where p_level between 1 and 3 and a = any (p_access);
  if not v_access <@ s.access then raise exception 'You can only give access that you have yourself.'; end if;
  if t.level = 4 and p_level < 4 and (select count(*) from private.staff where level = 4) = 1 then
    raise exception 'The panel needs at least one owner. Make someone else an owner first.';
  end if;
  insert into private.staff (email, designation, level, access, added_by) values (v_email, trim(p_designation), p_level, v_access, s.email)
    on conflict (email) do update set designation = excluded.designation, level = excluded.level, access = excluded.access, updated_at = now();
  perform private.log(s, case when t.email is null then 'Added to the team' else 'Changed team access' end, v_email,
    (select id from auth.users where lower(email) = v_email),
    trim(p_designation) || ', level ' || coalesce(t.level || ' to ', '') || p_level || coalesce(' (' || nullif(array_to_string(v_access, ', '), '') || ')', ''));
end $$;

create or replace function public.admin_remove_member(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('team'); t private.staff := private.may_manage(s, lower(p_email));
begin
  if t.email is null then raise exception 'That person is not on the team.'; end if;
  if t.level = 4 and (select count(*) from private.staff where level = 4) = 1 then
    raise exception 'The panel needs at least one owner. Make someone else an owner first.';
  end if;
  delete from private.staff where email = t.email;
  perform private.log(s, 'Removed from the team', t.email, (select id from auth.users where lower(email) = t.email), t.designation);
end $$;

create or replace function public.admin_log(p_before bigint default null, p_search text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s private.staff := private.need('log');
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'at', at, 'actor', actor, 'action', action, 'target', target, 'detail', detail)
    order by id desc), '[]') from (select * from private.audit
      where (p_before is null or id < p_before)
        and (coalesce(p_search, '') = '' or strpos(lower(concat_ws(' ', actor, action, target, detail)), lower(p_search)) > 0)
      order by id desc limit 50) a);
end $$;

-- Photos and notes uploaded from the panel ------------------------------------------------------------

create or replace function public.can_upload() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('content');
  return true;
exception when others then
  return false;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('site', 'site', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Team can upload site files" on storage.objects;
create policy "Team can upload site files" on storage.objects for insert to authenticated
  with check (bucket_id = 'site' and (select public.can_upload()));

-- Who may call what -------------------------------------------------------------------------------

revoke execute on all functions in schema private from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['my_access()', 'track(text)', 'my_messages()', 'send_message(text)', 'admin_overview()', 'admin_students()',
    'admin_student(uuid)', 'admin_save_student(uuid, text, text, int, text, boolean)', 'admin_suspend(uuid, boolean, text)',
    'admin_sign_out(uuid)', 'admin_delete_student(uuid, text)', 'admin_remove_project(uuid)', 'admin_reset_test(uuid)',
    'admin_add_note(uuid, text)', 'admin_remove_note(uuid)', 'admin_threads()', 'admin_thread(uuid)', 'admin_send(uuid[], text)',
    'admin_content(text)', 'admin_save_content(text, jsonb, int)', 'admin_team()', 'admin_save_member(text, text, int, text[])',
    'admin_remove_member(text)', 'admin_log(bigint, text)', 'can_upload()', 'site_content()',
    'my_attendance()', 'admin_attendance()', 'admin_register(date)', 'admin_save_register(date, text, uuid[], uuid[], timestamptz)',
    'admin_clear_register(date, timestamptz)', 'event_list()', 'event_register(uuid, text)', 'event_leave(uuid)', 'admin_events()',
    'admin_event(uuid)', 'admin_save_event(uuid, jsonb, timestamptz)', 'admin_delete_event(uuid)', 'admin_remove_registration(uuid, uuid)',
    'team_board(uuid)', 'team_post(uuid, boolean, text, text)', 'team_unpost(uuid)', 'team_reply(uuid, text)',
    'showcase_list()', 'my_showcase()', 'showcase_send(uuid, jsonb)', 'showcase_withdraw(uuid)', 'admin_showcase()',
    'admin_save_showcase(uuid, jsonb, timestamptz)', 'admin_delete_showcase(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
grant execute on function public.site_content(), public.event_list(), public.showcase_list() to anon;
notify pgrst, 'reload schema';
