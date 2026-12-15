create table public.categories (
  id bigint generated always as identity primary key,
  name text not null
);

create table public.tasks (
  id bigint generated always as identity primary key,
  title text not null,
  description text,
  completed boolean default false,
  category_id bigint references public.categories(id)
);

alter table public.categories enable row level security;
alter table public.tasks enable row level security;

create policy "anon all categories" on public.categories
  for all to anon using (true) with check (true);

create policy "anon all tasks" on public.tasks
  for all to anon using (true) with check (true);

grant select, insert, update, delete on public.categories to anon;
grant select, insert, update, delete on public.tasks to anon;
grant usage, select on all sequences in schema public to anon;
alter table tasks add column color text;