-- Panel de administración sencillo para Aparta Shower Johan & Laura.
-- ADVERTENCIA: estas políticas permiten que cualquier visitante técnicamente hábil
-- modifique regalos y libere reservas. El PIN de la interfaz NO es seguridad real.

-- Permitir operaciones públicas sobre regalos (el PIN solo oculta la interfaz).
grant select, insert, update, delete on table public.gifts to anon;

drop policy if exists "anon_manage_gifts" on public.gifts;
create policy "anon_manage_gifts"
on public.gifts
for all
to anon
using (true)
with check (true);

-- Vista de reservas sin incluir el hash del código privado.
create or replace view public.admin_reservations as
select
  r.id,
  r.gift_id,
  g.name as gift_name,
  r.quantity,
  r.created_at
from public.reservations r
left join public.gifts g on g.id = r.gift_id;

grant select on public.admin_reservations to anon;

-- Liberar una reserva y devolver sus unidades al inventario.
create or replace function public.admin_release_reservation(p_reservation_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_gift_id uuid;
  v_quantity integer;
begin
  select gift_id, quantity
    into v_gift_id, v_quantity
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    return false;
  end if;

  delete from public.reservations where id = p_reservation_id;

  update public.gifts
  set available_quantity = least(quantity, available_quantity + v_quantity)
  where id = v_gift_id;

  return true;
end;
$function$;

grant execute on function public.admin_release_reservation(uuid) to anon;
