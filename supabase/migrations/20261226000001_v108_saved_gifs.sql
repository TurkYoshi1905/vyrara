-- Vyrara 1.0.8: Kullanıcı bazlı kaydedilmiş GIF'ler (PC <-> mobil senkronu).
-- localStorage önbelleği istemcide kalır; otorite bu tablodur.

create table if not exists public.saved_gifs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  url text not null check (char_length(url) between 1 and 2048),
  preview_url text not null check (char_length(preview_url) between 1 and 2048),
  gif_id text check (gif_id is null or char_length(gif_id) <= 128),
  title text not null default 'Favori GIF' check (char_length(title) <= 200),
  created_at timestamptz not null default now(),
  primary key (user_id, url)
);

create index if not exists saved_gifs_user_created_idx
  on public.saved_gifs (user_id, created_at desc);

alter table public.saved_gifs enable row level security;

drop policy if exists saved_gifs_select_own on public.saved_gifs;
create policy saved_gifs_select_own on public.saved_gifs
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists saved_gifs_insert_own on public.saved_gifs;
create policy saved_gifs_insert_own on public.saved_gifs
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists saved_gifs_delete_own on public.saved_gifs;
create policy saved_gifs_delete_own on public.saved_gifs
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.saved_gifs from anon, authenticated;
grant select, insert, delete on public.saved_gifs to authenticated;
