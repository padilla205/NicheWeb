-- Mensajes al asistente de outfits: uno por cada pregunta que alguien le manda.
-- Solo sirve para el limite diario por usuario y el tope de toda la app. NO se guarda lo que se
-- pregunta ni lo que responde: la platica vive solo en el navegador y se borra al salir.
-- Solo la funcion del servidor (con su clave de servicio) escribe aqui; cada usuario puede leer los suyos.
create table public.outfit_chat_uses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- false si la IA fallo (no cuenta para el limite del usuario)
  ok boolean not null default true
);

create index outfit_chat_uses_user_recent on public.outfit_chat_uses (user_id, created_at desc);
create index outfit_chat_uses_recent on public.outfit_chat_uses (created_at desc);

alter table public.outfit_chat_uses enable row level security;

create policy "Cada quien ve sus mensajes al asistente" on public.outfit_chat_uses
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Sin politicas de insertar, editar ni borrar: desde la app nadie puede tocar estos registros
revoke insert, update, delete on public.outfit_chat_uses from anon, authenticated;
