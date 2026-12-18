alter table public.items add column due_date date;
alter table public.items add column position integer not null default 0;

update public.items
set position = ranked.rn
from (
  select id, row_number() over (partition by list_id order by created_at) as rn
  from public.items
) as ranked
where items.id = ranked.id;

drop index public.items_list_id_idx;
create index items_list_order_idx on public.items (list_id, done, position);

create function public.reorder_items(p_list_id uuid, p_item_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  expected integer;
  given integer := coalesce(array_length(p_item_ids, 1), 0);
begin
  select count(*) into expected from public.items where list_id = p_list_id;

  if given <> expected
    or given <> (select count(distinct x) from unnest(p_item_ids) as x)
    or exists (
      select 1 from unnest(p_item_ids) as x
      where not exists (
        select 1 from public.items i where i.id = x and i.list_id = p_list_id
      )
    )
  then
    raise exception 'order_mismatch';
  end if;

  update public.items i
  set position = o.ord
  from unnest(p_item_ids) with ordinality as o(item_id, ord)
  where i.id = o.item_id and i.list_id = p_list_id;
end;
$$;

revoke all on function public.reorder_items(uuid, uuid[]) from public;
grant execute on function public.reorder_items(uuid, uuid[]) to authenticated;
