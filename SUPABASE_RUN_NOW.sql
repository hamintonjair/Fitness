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

-- NUEVA TABLA PARA HISTORIAL DE ARQUEOS (PERSISTENTE EN SERVIDOR)
CREATE TABLE IF NOT EXISTS public.cash_register_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  opened_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  opened_by TEXT NOT NULL,
  opening_balance DECIMAL(10,2) NOT NULL,
  closed_at TIMESTAMPTZ,
  cash_inflows DECIMAL(10,2) DEFAULT 0.00,
  transfer_inflows DECIMAL(10,2) DEFAULT 0.00,
  expected_balance DECIMAL(10,2) DEFAULT 0.00,
  actual_balance DECIMAL(10,2) DEFAULT 0.00,
  difference DECIMAL(10,2) DEFAULT 0.00,
  notes TEXT,
  is_open BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- SEGURIDAD RLS
ALTER TABLE public.cash_register_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage cash register sessions" ON public.cash_register_sessions;
CREATE POLICY "Admins can manage cash register sessions" ON public.cash_register_sessions FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Staff can view cash register sessions" ON public.cash_register_sessions;
CREATE POLICY "Staff can view cash register sessions" ON public.cash_register_sessions FOR SELECT USING (public.is_staff());

-- ACTUALIZAR TABLA DE VENTAS CON SELLER_ID
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='seller_id') THEN
        ALTER TABLE public.sales ADD COLUMN seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ACTUALIZAR RLS DE VENTAS
DROP POLICY IF EXISTS "Users can view own sales" ON public.sales;
CREATE POLICY "Users can view own sales" ON public.sales FOR SELECT USING (auth.uid() = user_id OR auth.uid() = seller_id OR public.is_admin());
DROP POLICY IF EXISTS "Staff can insert sales" ON public.sales;
CREATE POLICY "Staff can insert sales" ON public.sales FOR INSERT WITH CHECK (public.is_staff());

-- PERMISOS DE TABLA PARA ROL AUTENTICADO (Fix 403)
GRANT ALL ON public.cash_register_sessions TO authenticated;
GRANT ALL ON public.cash_register_sessions TO service_role;
GRANT ALL ON public.sales TO authenticated;
GRANT ALL ON public.sale_items TO authenticated;
GRANT ALL ON public.check_in_logs TO authenticated;
GRANT ALL ON public.check_in_logs TO service_role;

-- Permitir eliminación en check_in_logs para usuarios autenticados (Limpieza de Tótem)
DROP POLICY IF EXISTS "everyone_delete_checkins" ON public.check_in_logs;
CREATE POLICY "everyone_delete_checkins" ON public.check_in_logs FOR DELETE TO authenticated USING (true);

-- Asegurar unicidad de email en profiles para prevenir duplicidad usuario/cliente (insensible a Mayúsculas)
DROP INDEX IF EXISTS public.profiles_email_lower_unique_idx;
CREATE UNIQUE INDEX profiles_email_lower_unique_idx ON public.profiles (LOWER(email));

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'profiles_email_key'
    ) THEN
        ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_key UNIQUE (email);
    END IF;
END $$;

-- Función para verificar si un correo existe (Bypassing RLS)
CREATE OR REPLACE FUNCTION public.check_email_exists(email_to_check TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE LOWER(email) = LOWER(trim(email_to_check))
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.check_email_exists(TEXT) TO anon, authenticated;

