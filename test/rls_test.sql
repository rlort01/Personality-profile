-- Run against an empty scratch Postgres (never the live database): psql -d scratch -f test/rls_test.sql
-- The ERROR lines are expected (blocked actions). Every named check should print t.
\set ON_ERROR_STOP 0
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
grant usage on schema auth to anon, authenticated; grant execute on function auth.jwt() to anon, authenticated;
grant usage on schema public to anon, authenticated;
\ir ../supabase/migration.sql
insert into public.team_access(email,role) values ('boss@x.com','owner'),('ed@x.com','editor'),('vw@x.com','viewer');
insert into public.people(name,email,grp) values ('Jane','j@x.com','Owner');
create temp table r(t text, ok bool); grant all on r to public;
-- anon sees nothing
set role anon;
select 'anon_people_denied', (select count(*) from public.people) is null;
reset role;
-- stranger (signed in, not on list)
set role authenticated; set request.jwt.claims = '{"email":"stranger@y.com"}';
select 'stranger_sees_0_people', count(*)=0 from public.people;
insert into public.people(name) values ('hack');
select 'stranger_sees_0_access', count(*)=0 from public.team_access;
insert into public.team_access(email,role) values ('stranger@y.com','owner');
-- viewer
set request.jwt.claims = '{"email":"VW@x.com"}';
select 'viewer_reads', count(*)=1 from public.people;
update public.people set name='x'; select 'viewer_cannot_update', name='Jane' from public.people;
select 'viewer_sees_only_self_access', count(*)=1 from public.team_access;
insert into public.team_access(email,role) values ('pal@y.com','owner');
-- editor
set request.jwt.claims = '{"email":"ed@x.com"}';
insert into public.people(name,grp) values ('Tom','Property manager');
select 'editor_insert', count(*)=2 from public.people;
update public.people set token='abc' where name='Tom';
delete from public.team_access where email='boss@x.com';
-- results: only the survey function writes them; an editor may edit details and clear them
update public.people set scores='{}', primary_style='P', status='completed' where name='Tom';
select 'editor_cannot_forge_results', scores is null and status='new' from public.people where name='Tom';
insert into public.people(name,scores,status) values ('Fake','{}','completed');
select 'editor_cannot_insert_results', count(*)=0 from public.people where name='Fake';
reset role; set role service_role;
update public.people set answers='[]', scores='{}', primary_style='P', status='completed', completed_at=now() where name='Tom';
select 'survey_function_writes_results', status='completed' from public.people where name='Tom';
reset role; set role authenticated;
update public.people set note='hi' where name='Tom';
select 'editor_edits_completed_person', note='hi' and status='completed' from public.people where name='Tom';
update public.people set status='sent', answers=null, scores=null, primary_style=null, secondary_style=null, completed_at=null where name='Tom';
select 'editor_allows_retake', status='sent' and scores is null from public.people where name='Tom';
-- owner
set request.jwt.claims = '{"email":"boss@x.com"}';
select 'owner_sees_all_access', count(*)=3 from public.team_access;
insert into public.team_access(email,role) values ('new@x.com','viewer');
select 'owner_added', count(*)=4 from public.team_access;
delete from public.team_access where email='boss@x.com';
select 'last_owner_kept', count(*)=1 from public.team_access where role='owner';
reset role;
