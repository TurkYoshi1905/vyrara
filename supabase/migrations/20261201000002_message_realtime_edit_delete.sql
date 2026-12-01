-- b0.0.8: Mesaj düzenleme/silme Realtime filtresi ve sunucu tarafı bütünlük koruması

-- Filtered DELETE olaylarında channel_id / dm_channel_id bilgisinin Realtime'a iletilmesi için:
alter table public.messages replica identity full;
alter table public.dm_messages replica identity full;

-- DM mesajlarında yazar sorguları için indeks:
create index if not exists dm_messages_author_idx on public.dm_messages (author_id);

-- Mesaj düzenlemede author_id / created_at değişimini engeller ve edited_at'i günceller:
create or replace function public.touch_message_edited_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.author_id is distinct from old.author_id or new.created_at is distinct from old.created_at then
    raise exception 'Mesaj yazarı veya oluşturma zamanı değiştirilemez';
  end if;
  if new.content is distinct from old.content then
    new.edited_at := now();
  end if;
  return new;
end;
$$;

create or replace trigger messages_touch_edited_at
  before update on public.messages
  for each row execute function public.touch_message_edited_at();

create or replace trigger dm_messages_touch_edited_at
  before update on public.dm_messages
  for each row execute function public.touch_message_edited_at();
