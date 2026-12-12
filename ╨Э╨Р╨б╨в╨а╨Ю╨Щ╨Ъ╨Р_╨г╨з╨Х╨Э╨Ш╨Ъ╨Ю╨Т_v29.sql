-- Версия 29. Выполнить один раз в Supabase SQL Editor.
-- Без удаления классов, пользователей и результатов.
begin;
create table if not exists public.algebra_student_logins (
  student_id uuid primary key references public.profiles(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z][a-z0-9_]{5,31}$'),
  created_by uuid not null references public.profiles(id),
  must_change_password boolean not null default true,
  created_at timestamptz not null default now(),
  password_changed_at timestamptz
);
create index if not exists algebra_student_logins_creator_idx on public.algebra_student_logins(created_by);
alter table public.algebra_student_logins enable row level security;
-- Доступ к логинам только через Edge Function с проверкой роли и принадлежности класса.
revoke all on public.algebra_student_logins from anon, authenticated;
commit;

-- Прогресс по мини-урокам, банку задач и тренажёру.
begin;
create table if not exists public.algebra_learning_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  activity_type text not null check (activity_type in ('lesson','bank','trainer')),
  activity_key text not null check (char_length(activity_key) between 1 and 100),
  grade integer not null check (grade between 7 and 9),
  score integer not null check (score between 0 and 100),
  total integer not null check (total between 1 and 100),
  updated_at timestamptz not null default now(),
  primary key (student_id, activity_type, activity_key),
  check (score <= total)
);
create index if not exists algebra_learning_progress_student_idx on public.algebra_learning_progress(student_id);
alter table public.algebra_learning_progress enable row level security;
drop policy if exists algebra_learning_progress_read on public.algebra_learning_progress;
create policy algebra_learning_progress_read on public.algebra_learning_progress
for select to authenticated using (
  student_id = (select auth.uid())
  or exists (
    select 1 from public.class_members m
    join public.classes c on c.id=m.class_id
    where m.student_id=algebra_learning_progress.student_id and c.teacher_id=(select auth.uid())
  )
);
drop policy if exists algebra_learning_progress_insert on public.algebra_learning_progress;
create policy algebra_learning_progress_insert on public.algebra_learning_progress
for insert to authenticated with check (
  student_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='student')
);
drop policy if exists algebra_learning_progress_update on public.algebra_learning_progress;
create policy algebra_learning_progress_update on public.algebra_learning_progress
for update to authenticated using (student_id=(select auth.uid())) with check (student_id=(select auth.uid()));
revoke all on public.algebra_learning_progress from anon, authenticated;
grant select, insert, update on public.algebra_learning_progress to authenticated;
commit;
