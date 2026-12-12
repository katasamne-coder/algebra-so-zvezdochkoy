-- Диагностика наличия таблиц контрольных (без изменения данных).
-- Запускайте в Supabase > SQL Editor > New query.
-- Если все семь строк показывают «есть», создавать таблицы заново НЕ требуется.
select t.table_name,
       case when to_regclass('public.' || t.table_name) is null then 'НЕТ: установить шаг 2' else 'есть' end as status
from (values ('teacher_tasks'), ('teacher_task_keys'), ('assessments'),
             ('assessment_items'), ('assessment_recipients'),
             ('assessment_submissions'), ('assessment_grades')) t(table_name);
