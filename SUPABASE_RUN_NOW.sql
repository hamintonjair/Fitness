-- Permitir que completed_at sea nulo para indicar entrenamientos en curso
ALTER TABLE public.workouts ALTER COLUMN completed_at DROP NOT NULL;
ALTER TABLE public.workouts ALTER COLUMN completed_at SET DEFAULT NULL;

-- Añadir columna created_at si no existe
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workouts' AND column_name='created_at') THEN
        ALTER TABLE public.workouts ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL;
    END IF;
END $$;

-- Asegurar que la política de RLS permita ver y actualizar
-- La política actual es:
-- CREATE POLICY "user_manage_workouts" ON public.workouts FOR ALL 
-- USING (
--   auth.uid() = user_id 
--   OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = workouts.user_id AND profiles.coach_id = auth.uid()) 
--   OR is_admin()
-- )
-- Esto ya es suficiente para que el coach lo vea.

-- Añadir columna birth_date y phone a profiles para celebrar los cumpleaños.
-- Ejecuta esto en Supabase SQL Editor si la columna no existe.
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='birth_date') THEN
        ALTER TABLE public.profiles ADD COLUMN birth_date DATE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='phone') THEN
        ALTER TABLE public.profiles ADD COLUMN phone TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='birthday_greeting') THEN
        ALTER TABLE public.profiles ADD COLUMN birthday_greeting TEXT;
    END IF;
END $$;

