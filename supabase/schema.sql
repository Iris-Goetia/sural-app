-- Sural encrypted cloud backup table.
-- The browser encrypts study content before the request reaches Supabase.
-- RLS ensures each authenticated user can only access their own backup row.

create table if not exists public.user_backups (
  user_id uuid primary key references auth.users (id) on delete cascade,
  encrypted_backup jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_backups enable row level security;

create policy "Users can read their own encrypted Sural backup"
  on public.user_backups for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can create their own encrypted Sural backup"
  on public.user_backups for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own encrypted Sural backup"
  on public.user_backups for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own encrypted Sural backup"
  on public.user_backups for delete
  to authenticated
  using (auth.uid() = user_id);
