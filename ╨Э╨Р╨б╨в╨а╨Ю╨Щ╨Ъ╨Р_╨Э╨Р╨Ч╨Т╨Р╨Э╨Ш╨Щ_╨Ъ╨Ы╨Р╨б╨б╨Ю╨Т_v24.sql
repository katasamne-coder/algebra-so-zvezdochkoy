-- Версия 24: показывать ученику названия его классов вместо UUID.
-- Выполняется один раз в Supabase → SQL Editor → New query → Run.
-- Данные классов и участников не изменяет.

create or replace function public.algebra_my_classes()
returns table(class_id uuid, title text, grade integer, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.title, c.grade, m.joined_at
  from public.class_members as m
  join public.classes as c on c.id = m.class_id
  where m.student_id = (select auth.uid())
    and exists (
      select 1 from public.profiles as p
      where p.id = (select auth.uid()) and p.role = 'student'
    )
  order by m.joined_at desc;
$$;

revoke all on function public.algebra_my_classes() from public, anon;
grant execute on function public.algebra_my_classes() to authenticated;
