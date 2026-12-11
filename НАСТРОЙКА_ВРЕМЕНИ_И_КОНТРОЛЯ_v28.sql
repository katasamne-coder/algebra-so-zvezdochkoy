-- Добавляет настройки к существующим контрольным; ранее созданные работы не изменяет.
ALTER TABLE public.assessments
 ADD COLUMN IF NOT EXISTS duration_minutes integer NOT NULL DEFAULT 0,
 ADD COLUMN IF NOT EXISTS monitoring_mode text NOT NULL DEFAULT 'off',
 ADD COLUMN IF NOT EXISTS require_fullscreen boolean NOT NULL DEFAULT false;

-- Ограничения на ввод параметров (безопасно при повторном запуске)
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='algebra_assessments_duration_valid') THEN
  ALTER TABLE public.assessments ADD CONSTRAINT algebra_assessments_duration_valid CHECK (duration_minutes BETWEEN 0 AND 240);
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='algebra_assessments_monitoring_valid') THEN
  ALTER TABLE public.assessments ADD CONSTRAINT algebra_assessments_monitoring_valid CHECK (monitoring_mode IN ('off','warn','strict'));
 END IF;
END $$;
