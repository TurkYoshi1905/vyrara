-- Vyrara 0.2.3: DM tepki RLS düzeltmesi (is_dm_message_participant) ve
-- kanal tepkileri Realtime RLS hızlandırması (can_view_message).

create or replace function public.is_dm_message_participant(p_dm_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.dm_messages dm
    join public.dm_channels dc on dc.id = dm.dm_channel_id
    where dm.id = p_dm_message_id
      and (dc.user_a = auth.uid() or dc.user_b = auth.uid())
  );
$$;

revoke all on function public.is_dm_message_participant(uuid) from public, anon;
grant execute on function public.is_dm_message_participant(uuid) to authenticated;

drop policy if exists dm_reactions_select_member on public.dm_reactions;
create policy dm_reactions_select_member on public.dm_reactions
  for select to authenticated
  using (public.is_dm_message_participant(dm_message_id));

drop policy if exists dm_reactions_insert_own on public.dm_reactions;
create policy dm_reactions_insert_own on public.dm_reactions
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_dm_message_participant(dm_message_id));

create or replace function public.can_view_message(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.messages m
    join public.channels c on c.id = m.channel_id
    join public.server_members sm on sm.server_id = c.server_id
    where m.id = p_message_id
      and sm.user_id = auth.uid()
  );
$$;

revoke all on function public.can_view_message(uuid) from public, anon;
grant execute on function public.can_view_message(uuid) to authenticated;

drop policy if exists reactions_select_visible_message on public.reactions;
create policy reactions_select_visible_message on public.reactions
  for select to authenticated
  using (public.can_view_message(message_id));

drop policy if exists reactions_insert_own on public.reactions;
create policy reactions_insert_own on public.reactions
  for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_message(message_id));

alter table public.reactions replica identity full;
alter table public.dm_reactions replica identity full;
alter table public.server_emojis replica identity full;
