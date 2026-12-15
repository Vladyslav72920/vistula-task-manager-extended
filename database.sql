create table if not exists public.users (
  id bigint generated always as identity primary key,
  name text not null
);

alter table public.users enable row level security;

create policy "anon all users" on public.users
  for all to anon using (true) with check (true);

grant select, insert, update, delete on public.users to anon;
grant usage, select on all sequences in schema public to anon;

alter table public.tasks add column if not exists color text;
alter table public.tasks
  add column if not exists user_id bigint references public.users(id) on delete set null;