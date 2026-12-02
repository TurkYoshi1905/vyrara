create table if not exists public.server_roles (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.servers (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 32),
  color text not null default '#5865F2' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  permissions text[] not null default '{}',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (server_id, name)
);

create table if not exists public.server_member_roles (
  server_id uuid not null references public.servers (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.server_roles (id) on delete cascade,
  assigned_at timestamptz not null default now(),
  primary key (server_id, user_id, role_id)
);

create index if not exists server_roles_server_idx on public.server_roles (server_id, position);
create index if not exists server_member_roles_user_idx on public.server_member_roles (server_id, user_id);
create index if not exists server_member_roles_role_idx on public.server_member_roles (role_id);

alter table public.server_roles enable row level security;
alter table public.server_member_roles enable row level security;

create policy server_roles_select_member on public.server_roles
  for select to authenticated
  using (
    exists (
      select 1 from public.server_members sm
      where sm.server_id = server_roles.server_id and sm.user_id = auth.uid()
    )
    or exists (
      select 1 from public.servers s
      where s.id = server_roles.server_id and s.owner_id = auth.uid()
    )
  );

create policy server_roles_manage_admin on public.server_roles
  for all to authenticated
  using (
    exists (
      select 1 from public.server_members sm
      where sm.server_id = server_roles.server_id
        and sm.user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.servers s
      where s.id = server_roles.server_id and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.server_members sm
      where sm.server_id = server_roles.server_id
        and sm.user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.servers s
      where s.id = server_roles.server_id and s.owner_id = auth.uid()
    )
  );

create policy server_member_roles_select_member on public.server_member_roles
  for select to authenticated
  using (
    exists (
      select 1 from public.server_members sm
      where sm.server_id = server_member_roles.server_id and sm.user_id = auth.uid()
    )
    or exists (
      select 1 from public.servers s
      where s.id = server_member_roles.server_id and s.owner_id = auth.uid()
    )
  );

create policy server_member_roles_manage_admin on public.server_member_roles
  for all to authenticated
  using (
    exists (
      select 1 from public.server_members sm
      where sm.server_id = server_member_roles.server_id
        and sm.user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.servers s
      where s.id = server_member_roles.server_id and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.server_members sm
      where sm.server_id = server_member_roles.server_id
        and sm.user_id = auth.uid()
        and sm.role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.servers s
      where s.id = server_member_roles.server_id and s.owner_id = auth.uid()
    )
  );

alter table public.servers replica identity full;
alter table public.server_roles replica identity full;
alter table public.server_member_roles replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'servers'
  ) then
    alter publication supabase_realtime add table public.servers;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'server_roles'
  ) then
    alter publication supabase_realtime add table public.server_roles;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'server_member_roles'
  ) then
    alter publication supabase_realtime add table public.server_member_roles;
  end if;
end $$;
