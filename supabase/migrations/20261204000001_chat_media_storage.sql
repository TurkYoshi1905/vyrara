-- Vyrara 0.1.1: Sohbet resim ve dosya yüklemeleri için 10 MB limitli chat-media bucket
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-media', 'chat-media', true, 10485760)
on conflict (id) do update
  set public = true,
      file_size_limit = 10485760;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'chat_media_public_read'
  ) then
    create policy chat_media_public_read on storage.objects
      for select to public
      using (bucket_id = 'chat-media');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'chat_media_auth_insert'
  ) then
    create policy chat_media_auth_insert on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'chat-media'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
end $$;
