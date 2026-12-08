-- =====================================================================
-- HATI-HATI: menghapus SEMUA tabel, fungsi, dan data aplikasi SWK-hub di schema public.
-- Akun login (Supabase Auth) tidak dihapus; profilnya dibuat ulang otomatis oleh 01-setup.sql.
-- Jalankan hanya bila ingin mengulang dari awal, lalu jalankan 01-setup.sql.
-- =====================================================================
drop schema if exists public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
