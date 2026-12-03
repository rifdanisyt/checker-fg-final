-- Tempel semua isi file ini di Supabase > SQL Editor > Run.
create or replace function is_admin() returns boolean language sql stable as
$$ select coalesce(auth.jwt()->>'email','')='admin@checkerfg.app' $$;
-- updated_at diisi server supaya urutan sinkronisasi tidak tergantung jam HP
create or replace function cap_waktu() returns trigger language plpgsql as
$$ begin new.updated_at=(extract(epoch from clock_timestamp())*1000)::bigint; return new; end $$;
do $$ declare t text; begin
 foreach t in array array['pallets','shift_sessions','missing_pallets','master_options','change_log'] loop
  execute format('create table if not exists %I(id text primary key,data jsonb not null,updated_at bigint not null default 0)',t);
  execute format('create index if not exists %I on %I(updated_at)',t||'_u',t);
  execute format('drop trigger if exists cap on %I',t);
  execute format('create trigger cap before insert or update on %I for each row execute function cap_waktu()',t);
  execute format('alter table %I enable row level security',t);
  execute format('drop policy if exists sel on %I',t);
  execute format('create policy sel on %I for select to authenticated using(true)',t);
 end loop;
 foreach t in array array['missing_pallets','master_options','change_log'] loop
  execute format('drop policy if exists ins on %I',t);execute format('drop policy if exists upd on %I',t);
  execute format('create policy ins on %I for insert to authenticated with check(true)',t);
  execute format('create policy upd on %I for update to authenticated using(true) with check(true)',t);
 end loop;
end $$;
-- Pallet milik sesi yang sudah ditutup: hanya admin yang boleh mengubah (dipaksa database)
create or replace function terkunci(d jsonb) returns boolean language sql stable as
$$ select exists(select 1 from shift_sessions s where s.data->>'sid'=d->>'sesiId' and s.data->>'jenis'=d->>'jenis' and s.data->>'_del' is null) $$;
drop policy if exists ins on pallets;drop policy if exists upd on pallets;
create policy ins on pallets for insert to authenticated with check(is_admin() or not terkunci(data));
create policy upd on pallets for update to authenticated using(is_admin() or not terkunci(data)) with check(is_admin() or not terkunci(data));
-- Sesi: checker boleh menutup (insert); hanya admin yang boleh membuka kembali (update), kecuali baris yang sudah dibuka kembali
drop policy if exists ins on shift_sessions;drop policy if exists upd on shift_sessions;
create policy ins on shift_sessions for insert to authenticated with check(true);
create policy upd on shift_sessions for update to authenticated using(is_admin() or data->>'_del' is not null) with check(true);
