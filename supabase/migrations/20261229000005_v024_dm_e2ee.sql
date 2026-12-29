-- v0.2.4: DM end-to-end encryption key directory + encrypted envelopes.
-- dm_device_keys holds each device's PUBLIC key only (JWK text). Private keys
-- never leave the originating device (IndexedDB, non-extractable).
-- dm_messages.enc_envelope carries the ciphertext envelope; legacy plaintext
-- rows keep content. A row must have exactly one of the two populated.
-- Rollback: drop dm_device_keys, drop enc_envelope, restore NOT NULL +
-- the 1..4000 check on content (only safe once no client writes envelopes).

create table if not exists public.dm_device_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_id text not null,
  public_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, device_id)
);

alter table public.dm_device_keys enable row level security;

grant select, insert, update on public.dm_device_keys to authenticated;

drop policy if exists dm_device_keys_select on public.dm_device_keys;
create policy dm_device_keys_select on public.dm_device_keys
  for select to authenticated
  using (public.session_is_usable());

drop policy if exists dm_device_keys_insert_own on public.dm_device_keys;
create policy dm_device_keys_insert_own on public.dm_device_keys
  for insert to authenticated
  with check (auth.uid() = user_id and public.session_is_usable());

drop policy if exists dm_device_keys_update_own on public.dm_device_keys;
create policy dm_device_keys_update_own on public.dm_device_keys
  for update to authenticated
  using (auth.uid() = user_id and public.session_is_usable())
  with check (auth.uid() = user_id and public.session_is_usable());

alter table public.dm_messages
  add column if not exists enc_envelope text;

alter table public.dm_messages alter column content drop not null;

alter table public.dm_messages
  drop constraint if exists dm_messages_content_check;

do $$ begin
  alter table public.dm_messages
    add constraint dm_messages_content_or_envelope_check check (
      (enc_envelope is not null and char_length(enc_envelope) > 0 and content is null)
      or (enc_envelope is null and content is not null
          and char_length(content) between 1 and 4000)
    );
exception when duplicate_object then null; end $$;
