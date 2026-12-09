-- Jalankan sekali di Supabase > SQL Editor > Run (setelah supabase.sql). Aman dijalankan ulang.
-- Satu orang satu akun: checker hanya boleh menulis/mengubah pallet miliknya sendiri; admin boleh semua.
create or replace function email_saya() returns text language sql stable as
$$ select coalesce(auth.jwt()->>'email','') $$;
drop policy if exists ins on pallets;drop policy if exists upd on pallets;
create policy ins on pallets for insert to authenticated
  with check(is_admin() or (data->>'akun'=email_saya() and not terkunci(data)));
create policy upd on pallets for update to authenticated
  using(is_admin() or (data->>'akun'=email_saya() and not terkunci(data)))
  with check(is_admin() or (data->>'akun'=email_saya() and not terkunci(data)));
-- Menutup sesi (closing) hanya boleh atas nama akun sendiri
drop policy if exists ins on shift_sessions;
create policy ins on shift_sessions for insert to authenticated
  with check(is_admin() or data->>'akun'=email_saya());
