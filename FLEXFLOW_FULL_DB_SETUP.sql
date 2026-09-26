-- ==========================================
-- FLEXFLOW - FULL SCHEMA (Recreado)
-- ==========================================

-- 1. EXTENSIONES Y TIPOS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
        CREATE TYPE public.subscription_status AS ENUM ('active', 'expired', 'cancelled', 'trialing');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
        CREATE TYPE public.user_status AS ENUM ('pending_approval', 'active', 'suspended');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        -- Intentar añadir valores si ya existe, o crear de cero
        CREATE TYPE public.user_role AS ENUM ('user', 'admin', 'coach', 'recepcionista');
    ELSE
        -- Si ya existe, intentamos añadir los nuevos valores de forma segura
        BEGIN
            ALTER TYPE public.user_role ADD VALUE 'coach';
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
        BEGIN
            ALTER TYPE public.user_role ADD VALUE 'recepcionista';
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    END IF;
EXCEPTION
    WHEN OTHERS THEN RAISE NOTICE 'Tipos ya existentes';
END $$;

-- 2. TABLAS DE USUARIO Y PERFIL
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  role public.user_role DEFAULT 'user',
  coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  specialization TEXT,
  height_cm NUMERIC,
  age INTEGER,
  gender TEXT,
  activity_level TEXT,
  goal TEXT,
  fitness_level TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Asegurar columnas si la tabla ya existía sin ellas
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='coach_id') THEN
        ALTER TABLE public.profiles ADD COLUMN coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='specialization') THEN
        ALTER TABLE public.profiles ADD COLUMN specialization TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='birth_date') THEN
        ALTER TABLE public.profiles ADD COLUMN birth_date DATE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='phone') THEN
        ALTER TABLE public.profiles ADD COLUMN phone TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='cedula') THEN
        ALTER TABLE public.profiles ADD COLUMN cedula TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='birthday_greeting') THEN
        ALTER TABLE public.profiles ADD COLUMN birthday_greeting TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='status') THEN
        ALTER TABLE public.profiles ADD COLUMN status public.user_status DEFAULT 'pending_approval' NOT NULL;
    END IF;
END $$;

-- 3. BIBLIOTECA DE CONTENIDO (FITNESS)
CREATE TABLE IF NOT EXISTS public.exercises (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT, -- 'pecho', 'espalda', 'piernas', etc.
  equipment TEXT, -- 'mancuernas', 'barra', 'maquina', etc.
  difficulty TEXT, -- 'principiante', 'intermedio', 'avanzado'
  image_url TEXT,
  video_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.routines (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.routine_exercises (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  routine_id UUID REFERENCES public.routines(id) ON DELETE CASCADE NOT NULL,
  exercise_id UUID REFERENCES public.exercises(id) ON DELETE CASCADE NOT NULL,
  sets INTEGER,
  reps TEXT,
  rest_time INTEGER, -- segundos
  order_index INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.workouts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  routine_id UUID REFERENCES public.routines(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  duration_minutes INTEGER,
  calories_burned INTEGER,
  notes TEXT,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 4. MÉTRICAS Y PROGRESO
CREATE TABLE IF NOT EXISTS public.body_metrics (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  weight_kg DECIMAL(5,2),
  body_fat_percentage DECIMAL(4,1),
  chest_cm DECIMAL(5,1),
  waist_cm DECIMAL(5,1),
  hips_cm DECIMAL(5,1),
  biceps_cm DECIMAL(5,1),
  thighs_cm DECIMAL(5,1),
  recorded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 5. SAAS (SUSCRIPCIONES Y PAGOS)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  status public.subscription_status DEFAULT 'trialing' NOT NULL,
  plan_type TEXT NOT NULL, -- 'monthly', 'yearly'
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT false,
  stripe_subscription_id TEXT,
  amount_paid DECIMAL(10,2) DEFAULT 0.00,
  payment_method TEXT DEFAULT 'cash',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD' NOT NULL,
  status TEXT NOT NULL, -- 'succeeded', 'failed'
  transaction_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.check_in_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  athlete_name TEXT,
  cedula_entered TEXT,
  status TEXT NOT NULL, -- 'success', 'expired', 'not_found'
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 6. FUNCIONES DE LÓGICA (SECURITY DEFINER)
-- No usamos DROP en is_admin para evitar romper dependencias de RLS, solo CREATE OR REPLACE
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (SELECT role IN ('admin', 'recepcionista') FROM public.profiles WHERE id = auth.uid() LIMIT 1),
    FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Función auxiliar staff
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (SELECT role IN ('admin', 'recepcionista', 'coach') FROM public.profiles WHERE id = auth.uid() LIMIT 1),
    FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Borramos primero por si el tipo de parámetro o retorno cambió
DROP FUNCTION IF EXISTS public.admin_update_profile(UUID, JSONB);
CREATE OR REPLACE FUNCTION public.admin_update_profile(target_id UUID, updates JSONB)
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  -- Verificar permisos
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Sin permisos para actualizar perfiles';
  END IF;

  UPDATE public.profiles
  SET 
    full_name = COALESCE((updates->>'full_name'), full_name),
    avatar_url = COALESCE((updates->>'avatar_url'), avatar_url),
    role = COALESCE((updates->>'role')::public.user_role, role),
    coach_id = CASE 
      WHEN (updates ? 'coach_id') THEN 
        CASE 
          WHEN (updates->>'coach_id') IS NULL OR (updates->>'coach_id') = '' THEN NULL 
          ELSE (updates->>'coach_id')::UUID 
        END
      ELSE coach_id 
    END,
    specialization = COALESCE((updates->>'specialization'), specialization),
    phone = CASE 
      WHEN (updates ? 'phone') THEN (updates->>'phone')
      ELSE phone 
    END,
    cedula = CASE 
      WHEN (updates ? 'cedula') THEN (updates->>'cedula')
      ELSE cedula 
    END,
    birth_date = CASE 
      WHEN (updates ? 'birth_date') THEN 
        CASE 
          WHEN (updates->>'birth_date') IS NULL OR (updates->>'birth_date') = '' THEN NULL 
          ELSE (updates->>'birth_date')::DATE 
        END
      ELSE birth_date 
    END,
    status = CASE 
      WHEN (updates ? 'status') THEN (updates->>'status')::public.user_status
      ELSE status 
    END,
    updated_at = NOW()
  WHERE id = target_id
  RETURNING to_jsonb(public.profiles.*) INTO result;

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Función de borrado por el propio usuario (borra de auth.users y en cascada de profiles)
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;
  
  -- Borra de auth.users (lo que elimina por CASCADE en public.profiles y demás tablas)
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Función de borrado por administrador
DROP FUNCTION IF EXISTS public.admin_delete_user(UUID);
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Solo administradores pueden borrar usuarios';
  END IF;

  DELETE FROM auth.users WHERE id = target_id;
  DELETE FROM public.profiles WHERE id = target_id;
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Función para que administradores o recepcionistas actualicen contraseñas de usuarios
DROP FUNCTION IF EXISTS public.admin_update_user_password(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.admin_update_user_password(target_user_id UUID, new_password TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  v_encrypted TEXT;
BEGIN
  IF NOT (public.is_admin() OR public.is_staff()) THEN
    RAISE EXCEPTION 'Solo administradores y staff pueden cambiar contraseñas';
  END IF;

  IF new_password IS NULL OR length(trim(new_password)) < 6 THEN
    RAISE EXCEPTION 'La contraseña debe tener al menos 6 caracteres';
  END IF;

  BEGIN
    v_encrypted := extensions.crypt(trim(new_password), extensions.gen_salt('bf', 10));
  EXCEPTION WHEN OTHERS THEN
    v_encrypted := crypt(trim(new_password), gen_salt('bf', 10));
  END;

  UPDATE auth.users
  SET 
    encrypted_password = v_encrypted,
    updated_at = NOW()
  WHERE id = target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado en auth.users';
  END IF;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth, extensions;

GRANT EXECUTE ON FUNCTION public.admin_update_user_password(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_password(UUID, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.has_active_subscription()
RETURNS BOOLEAN AS $$
DECLARE
    is_admin_user BOOLEAN;
BEGIN
    SELECT public.is_admin() INTO is_admin_user;
    IF is_admin_user THEN RETURN TRUE; END IF;

    RETURN EXISTS (
        SELECT 1 FROM public.subscriptions
        WHERE user_id = auth.uid() 
        AND status IN ('active', 'trialing')
        AND current_period_end > NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 7. SEGURIDAD (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_in_logs ENABLE ROW LEVEL SECURITY;

-- Limpieza de políticas previas
DO $$
DECLARE
    pol RECORD;
BEGIN
    FOR pol IN SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I', pol.policyname, pol.tablename);
    END LOOP;
END $$;

-- Definición de nuevas políticas
DROP POLICY IF EXISTS "owner_view" ON public.profiles;
CREATE POLICY "owner_view" ON public.profiles FOR SELECT USING (id = auth.uid() OR is_staff());

DROP POLICY IF EXISTS "owner_update" ON public.profiles;
CREATE POLICY "owner_update" ON public.profiles FOR UPDATE USING (id = auth.uid() OR is_admin());

DROP POLICY IF EXISTS "staff_manage_profiles" ON public.profiles;
CREATE POLICY "staff_manage_profiles" ON public.profiles FOR ALL USING (is_staff());

DROP POLICY IF EXISTS "admin_all" ON public.profiles;
CREATE POLICY "admin_all" ON public.profiles FOR ALL USING (is_admin());

CREATE POLICY "everyone_view_exercises" ON public.exercises FOR SELECT USING (true);
CREATE POLICY "authenticated_insert_exercises" ON public.exercises FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "admin_manage_exercises" ON public.exercises FOR ALL USING (is_admin());

-- Borrar políticas viejas para evitar conflictos
DROP POLICY IF EXISTS "user_manage_routines" ON public.routines;

-- Política de visualización: Dueño, Coach asignado, Admin o Pública
CREATE POLICY "user_view_routines" ON public.routines FOR SELECT 
USING (auth.uid() = user_id OR coach_id = auth.uid() OR is_public = true OR is_admin());

-- Política de inserción: El usuario para sí mismo o un Coach para un alumno
CREATE POLICY "user_insert_routines" ON public.routines FOR INSERT 
WITH CHECK (
  auth.uid() = user_id 
  OR coach_id = auth.uid()
  OR is_admin()
);

-- Política de actualización: Dueño, Coach asignado o Admin
CREATE POLICY "user_update_routines" ON public.routines FOR UPDATE 
USING (auth.uid() = user_id OR coach_id = auth.uid() OR is_admin())
WITH CHECK (auth.uid() = user_id OR coach_id = auth.uid() OR is_admin());

-- Política de borrado: Dueño, Coach asignado o Admin
CREATE POLICY "user_delete_routines" ON public.routines FOR DELETE 
USING (auth.uid() = user_id OR coach_id = auth.uid() OR is_admin());

CREATE POLICY "user_view_routine_exercises" ON public.routine_exercises FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.routines 
  WHERE routines.id = routine_exercises.routine_id 
  AND (routines.user_id = auth.uid() OR routines.coach_id = auth.uid() OR routines.is_public = true OR is_admin())
));

CREATE POLICY "user_manage_routine_exercises" ON public.routine_exercises FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.routines 
  WHERE routines.id = routine_exercises.routine_id 
  AND (routines.user_id = auth.uid() OR routines.coach_id = auth.uid() OR is_admin())
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.routines 
  WHERE routines.id = routine_exercises.routine_id 
  AND (routines.user_id = auth.uid() OR routines.coach_id = auth.uid() OR is_admin())
));

CREATE POLICY "user_manage_workouts" ON public.workouts FOR ALL 
USING (
  auth.uid() = user_id 
  OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = workouts.user_id AND profiles.coach_id = auth.uid()) 
  OR is_admin()
)
WITH CHECK (
  auth.uid() = user_id 
  OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = workouts.user_id AND profiles.coach_id = auth.uid()) 
  OR is_admin()
);

CREATE POLICY "user_manage_metrics" ON public.body_metrics FOR ALL 
USING (
  auth.uid() = user_id 
  OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = body_metrics.user_id AND profiles.coach_id = auth.uid()) 
  OR is_admin()
)
WITH CHECK (
  auth.uid() = user_id 
  OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = body_metrics.user_id AND profiles.coach_id = auth.uid()) 
  OR is_admin()
);

CREATE POLICY "user_view_subs" ON public.subscriptions FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "admin_manage_subs" ON public.subscriptions FOR ALL USING (is_admin());

CREATE POLICY "user_view_payments" ON public.payments FOR SELECT USING (auth.uid() = user_id OR is_admin());
CREATE POLICY "admin_manage_payments" ON public.payments FOR ALL USING (is_admin());

CREATE POLICY "everyone_view_checkins" ON public.check_in_logs FOR SELECT USING (true);
CREATE POLICY "everyone_insert_checkins" ON public.check_in_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "admin_all_checkins" ON public.check_in_logs FOR ALL USING (is_admin());

-- 8. AUTOMATIZACIÓN (UPDATED_AT)
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE PROCEDURE handle_updated_at();

DROP TRIGGER IF EXISTS set_exercises_updated_at ON public.exercises;
CREATE TRIGGER set_exercises_updated_at BEFORE UPDATE ON public.exercises FOR EACH ROW EXECUTE PROCEDURE handle_updated_at();

DROP TRIGGER IF EXISTS set_routines_updated_at ON public.routines;
CREATE TRIGGER set_routines_updated_at BEFORE UPDATE ON public.routines FOR EACH ROW EXECUTE PROCEDURE handle_updated_at();

DROP TRIGGER IF EXISTS set_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER set_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE PROCEDURE handle_updated_at();

-- 9. AUTH TRIGGER (ELIMINACIÓN DE EMERGENCIA + RE-CREACIÓN SEGURA)
DO $$
DECLARE
    _trig RECORD;
BEGIN
    FOR _trig IN 
        SELECT trigger_name 
        FROM information_schema.triggers 
        WHERE event_object_table = 'users' AND event_object_schema = 'auth'
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || quote_ident(_trig.trigger_name) || ' ON auth.users';
    END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  is_first_user BOOLEAN;
BEGIN
  -- Verificar si es el primer usuario registrado en la tabla profiles
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO is_first_user;

  INSERT INTO public.profiles (id, email, full_name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Usuario Fitness Pro'),
    CASE 
      WHEN is_first_user THEN 'admin'::public.user_role 
      ELSE 'user'::public.user_role 
    END,
    CASE 
      WHEN is_first_user THEN 'active'::public.user_status 
      ELSE 'pending_approval'::public.user_status 
    END
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- Nunca bloquees el login
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 10. UTILIDADES DE ADMINISTRACIÓN (Ejecutar manualmente en el SQL Editor)
-- =========================================================================

-- COMANDO 1: Promover a un usuario a ADMINISTRADOR
-- Sustituye 'tu-email@correo.com' por el email real que usaste para registrarte.
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'tu-email@correo.com';

-- COMANDO 2: Activar suscripción manualmente para pruebas
-- Sustituye 'ID-DEL-USUARIO' por el UUID que ves en la tabla profiles.
-- INSERT INTO public.subscriptions (user_id, plan_type, status, current_period_start, current_period_end)
-- VALUES ('TU-UUID-AQUÍ', 'yearly', 'active', NOW(), NOW() + INTERVAL '1 year');

-- COMANDO 3: Ver todos los perfiles registrados actualmente
-- SELECT * FROM public.profiles;

-- ==========================================
-- 11. CAFETERÍA / TIENDA / VENTAS
-- ==========================================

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

ALTER TABLE public.cash_register_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage cash register sessions" ON public.cash_register_sessions FOR ALL USING (public.is_admin());
CREATE POLICY "Staff can view cash register sessions" ON public.cash_register_sessions FOR SELECT USING (public.is_staff());

GRANT ALL ON public.cash_register_sessions TO authenticated;
GRANT ALL ON public.cash_register_sessions TO service_role;

CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INTEGER DEFAULT 0 NOT NULL,
  category TEXT DEFAULT 'Suplementos' NOT NULL, -- 'Bebidas', 'Suplementos', 'Snacks'
  unit_name TEXT DEFAULT 'Unidad',
  weight_lb DECIMAL(10,2) DEFAULT 0,
  scoops_per_lb INTEGER DEFAULT 0,
  supplement_type TEXT,
  presentation_preset TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sales (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Cliente (Null para compras ocasionales)
  seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Vendedor / Staff
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status TEXT DEFAULT 'pending' NOT NULL, -- 'paid' (pagado directo), 'pending' (cuenta / por cobrar al final de la rutina)
  payment_method TEXT, -- 'cash', 'transfer', 'tab' (cuenta por pagar)
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1 NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL
);

-- Habilitar RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
CREATE POLICY "Everyone can view products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Admins can manage products" ON public.products FOR ALL USING (public.is_admin());

CREATE POLICY "Users can view own sales" ON public.sales FOR SELECT USING (auth.uid() = user_id OR auth.uid() = seller_id OR public.is_admin());
CREATE POLICY "Admins can manage sales" ON public.sales FOR ALL USING (public.is_admin());
CREATE POLICY "Staff can insert sales" ON public.sales FOR INSERT WITH CHECK (public.is_staff());

CREATE POLICY "Users can view own sale items" ON public.sale_items FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.sales 
    WHERE sales.id = sale_items.sale_id AND (sales.user_id = auth.uid() OR public.is_admin())
  )
);
CREATE POLICY "Admins can manage sale items" ON public.sale_items FOR ALL USING (public.is_admin());

-- Disminuir Stock Trigger / Función auxiliar
CREATE OR REPLACE FUNCTION public.decrement_product_stock(product_id UUID, qty_to_dec INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE public.products
  SET stock = CASE WHEN stock - qty_to_dec < 0 THEN 0 ELSE stock - qty_to_dec END
  WHERE id = product_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 10. SYSTEM CONFIGURATION MODULE
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can view settings" ON public.system_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage settings" ON public.system_settings FOR ALL USING (public.is_admin());

-- RPC para check-in
CREATE OR REPLACE FUNCTION public.get_profile_by_cedula(target_cedula TEXT)
RETURNS SETOF public.profiles AS $$
BEGIN
  RETURN QUERY
  SELECT * FROM public.profiles 
  WHERE (cedula = target_cedula OR phone = target_cedula OR email = target_cedula)
  AND role = 'user';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- RPC para suscripciones (evitar RLS)
CREATE OR REPLACE FUNCTION public.get_subscriptions_by_user(target_user_id UUID)
RETURNS SETOF public.subscriptions AS $$
BEGIN
  -- Permite a staff, o al propio usuario consultar su suscripción
  IF NOT (public.is_staff() OR auth.uid() = target_user_id) THEN
    RAISE EXCEPTION 'Sin permisos para consultar suscripciones';
  END IF;
  RETURN QUERY
  SELECT * FROM public.subscriptions 
  WHERE user_id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Permite consultar el estado de la suscripción por email (público, con cuidado de privacidad)
CREATE OR REPLACE FUNCTION public.get_subscription_status_by_email(target_email TEXT)
RETURNS TABLE (
  status TEXT,
  current_period_end TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT s.status, s.current_period_end
  FROM public.subscriptions s
  JOIN public.profiles p ON s.user_id = p.id
  WHERE p.email = target_email
  ORDER BY s.created_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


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

-- =========================================================================
-- FLEXFLOW - ESQUEMA Y REGISTROS REALES PARA TIENDA / CAFETERÍA
-- =========================================================================
-- Instrucciones:
-- 1. Ve a tu panel de Supabase (https://supabase.com)
-- 2. Dirígete a la pestaña "SQL Editor" en la barra lateral izquierda
-- 3. Crea una nueva consulta (New Query)
-- 4. Copia y pega TODO este archivo y pulsa el botón "Run" (Ejecutar)
-- 5. ¡Listo! La cafetería/tienda comenzará a operar con registros 100% reales en la nube.
-- =========================================================================

-- 1. EXTENSIÓN PARA UUIDs (Por si no está cargada)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 2. CREACIÓN DE TABLAS DE LA TIENDA
-- =========================================================================

-- Tabla de Productos / Inventario
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INTEGER DEFAULT 0 NOT NULL,
  category TEXT DEFAULT 'Suplementos' NOT NULL, -- 'Bebidas', 'Suplementos', 'Snacks'
  unit_name TEXT DEFAULT 'Unidad',
  weight_lb DECIMAL(10,2) DEFAULT 0,
  scoops_per_lb INTEGER DEFAULT 0,
  supplement_type TEXT,
  presentation_preset TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Tabla de Ventas (Cabecera)
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Enlace al Atleta (Null para consumidor ocasional)
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status TEXT DEFAULT 'pending' NOT NULL, -- 'paid' (Pago Inmediato), 'pending' (Cargar a Cuenta)
  payment_method TEXT NOT NULL, -- 'cash', 'transfer', 'tab' (Cuenta / Por cobrar al salir)
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Tabla de Detalles de Venta (Detalles de los artículos comprados)
CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1 NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL
);

-- =========================================================================
-- 3. CONFIGURACIÓN DE SEGURIDAD (Row Level Security - RLS) Y PERMISOS
-- =========================================================================

-- Habilitar permisos de tablas en PostgreSQL para el API de Supabase
GRANT ALL ON public.products TO anon, authenticated, service_role;
GRANT ALL ON public.sales TO anon, authenticated, service_role;
GRANT ALL ON public.sale_items TO anon, authenticated, service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;

-- Limpieza de políticas antiguas para evitar duplicados
DROP POLICY IF EXISTS "Everyone can view products" ON public.products;
DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
DROP POLICY IF EXISTS "Users can view own sales" ON public.sales;
DROP POLICY IF EXISTS "Admins can manage sales" ON public.sales;
DROP POLICY IF EXISTS "Users can view own sale items" ON public.sale_items;
DROP POLICY IF EXISTS "Admins can manage sale items" ON public.sale_items;
DROP POLICY IF EXISTS "Admins/Staff can manage products" ON public.products;

-- Políticas de Productos
CREATE POLICY "Everyone can view products" 
  ON public.products FOR SELECT 
  USING (true);

CREATE POLICY "Everyone authenticated can manage products" 
  ON public.products FOR ALL 
  USING (auth.role() = 'authenticated');

-- Políticas de Ventas
CREATE POLICY "Everyone authenticated can manage sales" 
  ON public.sales FOR ALL 
  USING (auth.role() = 'authenticated' OR auth.uid() = user_id);

-- Políticas de Items de Ventas
CREATE POLICY "Everyone authenticated can manage sale_items" 
  ON public.sale_items FOR ALL 
  USING (auth.role() = 'authenticated');

-- =========================================================================
-- 4. FUNCIÓN Y RPC PARA AUTO-RESTADO DE STOCK EN COMPRA (SECURITY DEFINER)
-- =========================================================================

CREATE OR REPLACE FUNCTION public.decrement_product_stock(product_id UUID, qty_to_dec INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE public.products
  SET stock = CASE WHEN stock - qty_to_dec < 0 THEN 0 ELSE stock - qty_to_dec END
  WHERE id = product_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- =========================================================================
-- 5. POBLAMIENTO INICIAL: REGISTRO DE LOS PRODUCTOS EN EL INVENTARIO ACTUAL
-- =========================================================================

-- Limpia productos antiguos de prueba si lo deseas (Opcional)
TRUNCATE TABLE public.sale_items CASCADE;
TRUNCATE TABLE public.sales CASCADE;
DELETE FROM public.products;

-- Registra los productos de alta calidad y reales del club deportivo/gimnasio
INSERT INTO public.products (id, name, description, price, stock, category) VALUES
('17075e81-d788-4f27-a0bf-8869150ef4ad', 'Gatorade Limón Mandarina', 'Bebida isotónica hidratante 500ml', 5000.00, 45, 'Bebidas'),
('29b92f94-7140-4284-bfbc-ef50dfdc48fe', 'Agua Mineral Cristal 600ml', 'Agua potable tratada premium, helada', 3000.00, 80, 'Bebidas'),
('3ea183ef-d0ed-4a3d-a764-ee09bbedc5bb', 'Servicio Proteína Whey', 'Porción individual de proteína de suero aislada mix en shaker', 8000.00, 120, 'Suplementos'),
('47b19dc3-e69c-48be-88be-9e2c4c3bbde3', 'Servicio Creatina Monohidrato', 'Porción de 5g de creatina micronizada de alta pura solubilidad', 4000.00, 155, 'Suplementos'),
('5a319f3e-bc5d-4f10-bdd7-2b7e1c8fd8dc', 'Barra Quest Protein', 'Barra proteica baja en carbohidratos, sabor chocolate chips', 12000.00, 30, 'Snacks'),
('6b219ed2-fc3d-4c3e-a22e-bf7e3ba97ddc', 'Pre-Workout C4 (Porción)', 'Servicio de óxido nítrico, energía extrema y rendimiento muscular', 7000.00, 50, 'Suplementos'),
('7f119be3-bc1e-4c55-a4ee-cd4ebae3811c', 'Aminoácidos BCAA Blend', 'Porción mixta de aminoácidos ramificados con electrolitos hidratantes', 5000.00, 65, 'Suplementos'),
('8d019ab4-ea2d-4d44-be1a-de5ebd690ccd', 'Batido Proteico Fit', 'Batido preparado al instante con proteína Whey, leche/agua, avena y banano', 9000.00, 100, 'Snacks');

-- =========================================================================
-- Verificación final rápida:
-- SELECT * FROM public.products ORDER BY category, name;
-- =========================================================================

-- AUTO-PROMOCIÓN DE PERFIL A ADMINISTRADOR PARA EL PROPIETARIO DEL CLUB
UPDATE public.profiles 
SET role = 'admin'::public.user_role 
WHERE email = 'hamintonjair@gmail.com';
-- SQL commands to setup the database tables and permissions in Supabase.
-- Copy and paste this entirely into the Supabase SQL Editor and click "RUN".

-- 1. Create the system_settings table to store the global app state
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Grant general permissions to standard roles
GRANT ALL ON TABLE public.system_settings TO anon, authenticated, service_role;

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- 4. Remove any existing overlapping policies
DROP POLICY IF EXISTS "Allow all access to system_settings" ON public.system_settings;

-- 5. Create a permissive policy that allows read/write for all users 
-- (Since this is the settings panel, and we haven't implemented full Auth yet)
CREATE POLICY "Allow all access to system_settings"
ON public.system_settings
FOR ALL
TO public, anon, authenticated
USING (true)
WITH CHECK (true);
