-- Vyrara 1.0.8 düzeltme: Oturum bazlı presence.
-- Eski sistem tek `profiles.status` sütununa yazıyordu; sekme kapanışı/uyku/ağ
-- kopması bayat "çevrimiçi" bırakıyordu. Artık her sekme/cihaz kendi oturumunu
-- heartbeat ile canlı tutar; süresi dolan oturumlar çevrimdışı sayılır.

create table if not exists public.presence_sessions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id text not null check (char_length(session_id) between 8 and 64),
  activity text not null default 'online' check (activity in ('online', 'idle')),
  last_device text check (last_device is null or last_device in ('desktop', 'mobile')),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

create index if not exists presence_sessions_expires_idx
  on public.presence_sessions (expires_at);
create index if not exists presence_sessions_user_idx
  on public.presence_sessions (user_id, last_seen_at desc);

alter table public.presence_sessions enable row level security;
alter table public.presence_sessions replica identity full;

-- Okuma: yalnızca kendisi veya aynı sunucuyu paylaştığı kullanıcıların oturumları.
drop policy if exists presence_sessions_select_shared on public.presence_sessions;
create policy presence_sessions_select_shared on public.presence_sessions
  for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1
      from public.server_members mine
      join public.server_members theirs
        on theirs.server_id = mine.server_id
      where mine.user_id = auth.uid()
        and theirs.user_id = presence_sessions.user_id
    )
  );

drop policy if exists presence_sessions_insert_own on public.presence_sessions;
create policy presence_sessions_insert_own on public.presence_sessions
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists presence_sessions_update_own on public.presence_sessions;
create policy presence_sessions_update_own on public.presence_sessions
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists presence_sessions_delete_own on public.presence_sessions;
create policy presence_sessions_delete_own on public.presence_sessions
  for delete to authenticated
  using (user_id = auth.uid());

revoke all on public.presence_sessions from anon, authenticated;
grant select, insert, update, delete on public.presence_sessions to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    return;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'presence_sessions'
  ) then
    alter publication supabase_realtime add table public.presence_sessions;
  end if;
end $$;
