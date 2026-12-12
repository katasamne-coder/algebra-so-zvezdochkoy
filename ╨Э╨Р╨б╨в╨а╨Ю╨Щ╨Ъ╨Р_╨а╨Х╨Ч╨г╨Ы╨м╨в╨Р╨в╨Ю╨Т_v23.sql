-- ВЕРСИЯ 23: история самостоятельных контрольных для учителя.
-- Выполняется после 01_algebra_supabase_osnova.sql, в SQL Editor Supabase.
-- Не затрагивает существующие аккаунты и результаты.
create table if not exists public.algebra_student_results (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  grade integer not null check (grade between 7 and 9),
  task_count integer not null check (task_count between 1 and 45),
  correct integer not null check (correct >= 0 and correct <= task_count),
  monitoring_mode text not null check (monitoring_mode in ('off','warn','strict')),
  finish_reason text not null check (finish_reason in ('normal','strict','time')),
  events jsonb not null default '[]'::jsonb check (jsonb_typeof(events) = 'array' and octet_length(events::text) <= 12000),
  finished_at timestamptz not null default now()
);
create index if not exists algebra_student_results_student_idx on public.algebra_student_results (student_id, finished_at desc);
alter table public.algebra_student_results enable row level security;
-- Необходима роль student; ученик может отправить только свою работу.
drop policy if exists algebra_student_results_read on public.algebra_student_results;
create policy algebra_student_results_read on public.algebra_student_results
  for select to authenticated using (
    student_id = (select auth.uid())
    or exists (
      select 1 from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = algebra_student_results.student_id
        and c.teacher_id = (select auth.uid())
    )
  );
drop policy if exists algebra_student_results_write on public.algebra_student_results;
create policy algebra_student_results_write on public.algebra_student_results
  for insert to authenticated with check (
    student_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'student')
  );
revoke all on public.algebra_student_results from anon, authenticated;
grant select on public.algebra_student_results to authenticated;
grant insert (student_id, grade, task_count, correct, monitoring_mode, finish_reason, events)
  on public.algebra_student_results to authenticated;
-- Нет UPDATE и DELETE для пользователя. Ученик не получает чужие результаты.
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename='algebra_student_results';
