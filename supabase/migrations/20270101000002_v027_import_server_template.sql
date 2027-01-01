-- Vyrara v0.2.7: Sunucu şablonu içe aktarma RPC'si
-- Sunucu + kategoriler + kanallar tek transaction'da atomik oluşturulur; hata olursa hiçbiri yazılmaz.
-- Sahibinin sunucu üyeliğini tetikleyici (handle_new_server) ekler; 100 sunucu sınırı aşılırsa işlem geri alınır.

create or replace function public.import_server_template(
  p_name text,
  p_description text,
  p_categories jsonb default '[]'::jsonb,
  p_channels jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text;
  v_desc text;
  v_sid uuid;
  v_cats jsonb := coalesce(p_categories, '[]'::jsonb);
  v_chans jsonb := coalesce(p_channels, '[]'::jsonb);
  v_rec record;
  v_elem jsonb;
  v_cat_map jsonb := '{}'::jsonb;
  v_pos_map jsonb := '{}'::jsonb;
  v_key text;
  v_cat_name text;
  v_cat_base text;
  v_cat_candidate text;
  v_suffix text;
  v_suffix_n int;
  v_cat_id uuid;
  v_cat_count int := 0;
  v_chan_count int := 0;
  v_cat_position int := 0;
  v_chan_idx int := 0;
  v_raw_name text;
  v_kind text;
  v_topic text;
  v_chan_name text;
  v_chan_base text;
  v_chan_candidate text;
  v_cat_key text;
  v_group_key text;
  v_position int;
  v_new_channel_id uuid;
  v_first_text_channel_id uuid := null;
begin
  if v_uid is null then raise exception 'unauthorized'; end if;

  if jsonb_typeof(v_cats) <> 'array' then raise exception 'invalid_categories'; end if;
  if jsonb_typeof(v_chans) <> 'array' then raise exception 'invalid_channels'; end if;
  if jsonb_array_length(v_cats) > 100 then raise exception 'too_many_categories'; end if;
  if jsonb_array_length(v_chans) > 500 then raise exception 'too_many_channels'; end if;

  v_name := left(trim(coalesce(p_name, '')), 80);
  if char_length(v_name) < 2 then raise exception 'invalid_server_name'; end if;
  v_desc := nullif(left(trim(coalesce(p_description, '')), 500), '');

  insert into public.servers (name, description, owner_id)
  values (v_name, v_desc, v_uid)
  returning id into v_sid;

  -- Kategoriler: (position, giriş sırası) ile sıralanır, position 0..n yeniden numaralanır.
  for v_rec in
    select t.elem, t.ordinality::int as idx
    from jsonb_array_elements(v_cats) with ordinality as t(elem, ordinality)
    order by
      case when t.elem ->> 'position' ~ '^-?[0-9]+$' then (t.elem ->> 'position')::int end nulls last,
      t.ordinality
  loop
    v_elem := v_rec.elem;
    v_key := nullif(trim(coalesce(v_elem ->> 'key', '')), '');
    if v_key is null then continue; end if;

    v_cat_name := left(trim(coalesce(v_elem ->> 'name', '')), 40);
    if char_length(v_cat_name) < 2 then raise exception 'invalid_category_name'; end if;

    v_cat_base := v_cat_name;
    v_cat_candidate := v_cat_name;
    v_suffix_n := 2;
    while exists (
      select 1 from public.channel_categories
      where server_id = v_sid and name = v_cat_candidate
    ) loop
      v_suffix := '-' || v_suffix_n::text;
      v_cat_candidate := rtrim(left(v_cat_base, 40 - char_length(v_suffix)), '-') || v_suffix;
      v_suffix_n := v_suffix_n + 1;
    end loop;

    insert into public.channel_categories (server_id, name, position)
    values (v_sid, v_cat_candidate, v_cat_position)
    returning id into v_cat_id;
    v_cat_position := v_cat_position + 1;
    v_cat_count := v_cat_count + 1;
    v_cat_map := v_cat_map || jsonb_build_object(v_key, v_cat_id::text);
  end loop;

  -- Kanallar: (position, giriş sırası) ile sıralanır, her kategoride position 0..n yeniden numaralanır.
  for v_rec in
    select t.elem, t.ordinality::int as idx
    from jsonb_array_elements(v_chans) with ordinality as t(elem, ordinality)
    order by
      case when t.elem ->> 'position' ~ '^-?[0-9]+$' then (t.elem ->> 'position')::int end nulls last,
      t.ordinality
  loop
    v_elem := v_rec.elem;
    v_chan_idx := v_chan_idx + 1;

    v_kind := lower(trim(coalesce(nullif(v_elem ->> 'kind', ''), 'text')));
    if v_kind not in ('text', 'voice') then raise exception 'invalid_channel_kind'; end if;

    v_raw_name := coalesce(v_elem ->> 'name', '');
    v_chan_name := lower(trim(v_raw_name));
    v_chan_name := regexp_replace(v_chan_name, '\s+', '-', 'g');
    v_chan_name := regexp_replace(v_chan_name, '[^a-z0-9_-]', '', 'g');
    v_chan_name := regexp_replace(v_chan_name, '-+', '-', 'g');
    v_chan_name := trim(both '-' from v_chan_name);
    v_chan_name := rtrim(left(v_chan_name, 40), '-');
    if char_length(v_chan_name) < 2 then
      v_chan_name := 'kanal-' || v_chan_idx::text;
    end if;

    v_chan_base := v_chan_name;
    v_chan_candidate := v_chan_name;
    v_suffix_n := 2;
    while exists (
      select 1 from public.channels
      where server_id = v_sid and name = v_chan_candidate
    ) loop
      v_suffix := '-' || v_suffix_n::text;
      v_chan_candidate := rtrim(left(v_chan_base, 40 - char_length(v_suffix)), '-') || v_suffix;
      v_suffix_n := v_suffix_n + 1;
    end loop;
    v_chan_name := v_chan_candidate;

    v_topic := nullif(left(trim(coalesce(v_elem ->> 'topic', '')), 120), '');

    v_cat_key := nullif(trim(coalesce(v_elem ->> 'category_key', '')), '');
    v_cat_id := nullif(v_cat_map ->> v_cat_key, '')::uuid;
    if v_cat_id is null then v_group_key := 'uncategorized';
    else v_group_key := v_cat_key; end if;

    v_position := coalesce(nullif(v_pos_map ->> v_group_key, '')::int, 0);

    insert into public.channels (server_id, category_id, name, topic, kind, position)
    values (v_sid, v_cat_id, v_chan_name, v_topic, v_kind, v_position)
    returning id into v_new_channel_id;

    v_pos_map := v_pos_map || jsonb_build_object(v_group_key, v_position + 1);
    v_chan_count := v_chan_count + 1;
    if v_first_text_channel_id is null and v_kind = 'text' then
      v_first_text_channel_id := v_new_channel_id;
    end if;
  end loop;

  return jsonb_build_object(
    'server_id', v_sid,
    'first_text_channel_id', v_first_text_channel_id,
    'categories_created', v_cat_count,
    'channels_created', v_chan_count
  );
end $$;

revoke all on function public.import_server_template(text, text, jsonb, jsonb) from public, anon;
grant execute on function public.import_server_template(text, text, jsonb, jsonb) to authenticated;
