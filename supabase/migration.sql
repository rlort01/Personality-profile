-- Work Style Profile database.
-- Who can see results: only emails listed in public.team_access. Robert is the first owner.
-- Respondents never sign in. They reach the survey through a server function with a private link token.

create table if not exists public.team_access (
  email text primary key check (email = lower(email)),
  role text not null check (role in ('owner','editor','viewer')),
  added_by text,
  added_at timestamptz not null default now()
);

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text check (email is null or char_length(email) <= 254),
  grp text not null default 'Other' check (char_length(grp) <= 60),
  company text check (company is null or char_length(company) <= 120),
  note text check (note is null or char_length(note) <= 2000),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  status text not null default 'new' check (status in ('new','sent','started','completed')),
  sent_count int not null default 0,
  last_sent_at timestamptz,
  completed_at timestamptz,
  answers jsonb,
  scores jsonb,
  primary_style text check (primary_style in ('P','C','A','R')),
  secondary_style text check (secondary_style in ('P','C','A','R')),
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists people_created_at on public.people (created_at desc);

-- Access helpers. Email comes from the signed-in user's verified login.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.team_access where email = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;
create or replace function public.can_view() returns boolean
language sql stable security definer set search_path = public as $$ select public.my_role() is not null $$;
create or replace function public.can_edit() returns boolean
language sql stable security definer set search_path = public as $$ select public.my_role() in ('owner','editor') $$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$ select public.my_role() = 'owner' $$;
revoke all on function public.my_role(), public.can_view(), public.can_edit(), public.is_owner() from public, anon;
grant execute on function public.my_role(), public.can_view(), public.can_edit(), public.is_owner() to authenticated;

alter table public.team_access enable row level security;
alter table public.people enable row level security;

drop policy if exists ta_read on public.team_access;
create policy ta_read on public.team_access for select to authenticated
  using (public.is_owner() or email = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists ta_write on public.team_access;
create policy ta_write on public.team_access for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

drop policy if exists people_read on public.people;
create policy people_read on public.people for select to authenticated using (public.can_view());
drop policy if exists people_insert on public.people;
create policy people_insert on public.people for insert to authenticated with check (public.can_edit());
drop policy if exists people_update on public.people;
create policy people_update on public.people for update to authenticated using (public.can_edit()) with check (public.can_edit());
drop policy if exists people_delete on public.people;
create policy people_delete on public.people for delete to authenticated using (public.can_edit());

revoke all on public.team_access, public.people from anon;
grant select, insert, update, delete on public.team_access, public.people to authenticated;

-- Dashboard users may only change these columns. They can clear results (for a retake) but not write them; see guard_results.
revoke update on public.people from authenticated;
grant update (name, email, grp, company, note, status, answers, scores, primary_style, secondary_style, completed_at) on public.people to authenticated;

-- Results come only from the survey function (service_role). Signed-in dashboard users may clear them, never set them.
create or replace function public.guard_results() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if tg_op = 'UPDATE'
     and (new.answers, new.scores, new.primary_style, new.secondary_style, new.completed_at)
         is not distinct from (old.answers, old.scores, old.primary_style, old.secondary_style, old.completed_at)
     and new.status = old.status then
    return new;
  end if;
  if new.answers is not null or new.scores is not null or new.primary_style is not null
     or new.secondary_style is not null or new.completed_at is not null or new.status = 'completed' then
    raise exception 'results_read_only';
  end if;
  return new;
end $$;
drop trigger if exists guard_results on public.people;
create trigger guard_results before insert or update on public.people
  for each row execute function public.guard_results();

-- An owner can't remove or demote the last owner.
create or replace function public.keep_one_owner() returns trigger
language plpgsql set search_path = public as $$
begin
  if (tg_op = 'DELETE' and old.role = 'owner') or (tg_op = 'UPDATE' and old.role = 'owner' and new.role <> 'owner') then
    if (select count(*) from public.team_access where role = 'owner' and email <> old.email) = 0 then
      raise exception 'last_owner';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists keep_one_owner on public.team_access;
create trigger keep_one_owner before update or delete on public.team_access
  for each row execute function public.keep_one_owner();

-- Supabase does not grant table access to the server key automatically on new projects,
-- and TRUNCATE skips row-level security, so nobody signed in gets it.
grant select, insert, update, delete on public.people, public.team_access to service_role;
revoke truncate, trigger, references on public.people, public.team_access from authenticated, anon;
