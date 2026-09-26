-- ==============================================================================
-- FIX: PERMISOS Y ACTUALIZACIÓN DE CLIENTES (CÉDULA, TELÉFONO, FECHA DE NACIMIENTO)
-- ==============================================================================
-- Ejecuta este script en Supabase -> SQL Editor -> Run para corregir problemas
-- donde los datos modificados por la administradora no se guardaban o quedaban vacíos.

-- 1. Asegurar columnas en la tabla public.profiles
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='cedula') THEN
        ALTER TABLE public.profiles ADD COLUMN cedula TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='phone') THEN
        ALTER TABLE public.profiles ADD COLUMN phone TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='birth_date') THEN
        ALTER TABLE public.profiles ADD COLUMN birth_date DATE;
    END IF;
END $$;

-- 2. Asegurar función is_admin() con SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (SELECT role IN ('admin', 'recepcionista') FROM public.profiles WHERE id = auth.uid() LIMIT 1),
    FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3. Asegurar función is_staff() con SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN COALESCE(
    (SELECT role IN ('admin', 'recepcionista', 'coach') FROM public.profiles WHERE id = auth.uid() LIMIT 1),
    FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Actualizar la política RLS de UPDATE para permitir a los administradores modificar perfiles
DROP POLICY IF EXISTS "owner_update" ON public.profiles;
CREATE POLICY "owner_update" ON public.profiles FOR UPDATE USING (
  id = auth.uid() OR public.is_admin()
);

-- 5. Actualizar la función admin_update_profile con TODOS los campos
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

GRANT EXECUTE ON FUNCTION public.admin_update_profile(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_profile(UUID, JSONB) TO service_role;

-- 6. CONSULTAS DE DIAGNÓSTICO (Opcional, para verificar en el SQL Editor):
-- A) Ver si la cuenta de la administradora tiene rol 'admin':
-- SELECT id, email, role FROM public.profiles WHERE email = 'correo_administradora@ejemplo.com';

-- B) Ver cuántos clientes tienen datos incompletos actualmente:
-- SELECT 
--   COUNT(*) AS total_clientes,
--   COUNT(*) FILTER (WHERE cedula IS NULL OR cedula = '') AS sin_cedula,
--   COUNT(*) FILTER (WHERE phone IS NULL OR phone = '') AS sin_telefono,
--   COUNT(*) FILTER (WHERE birth_date IS NULL) AS sin_fecha_nacimiento
-- FROM public.profiles 
-- WHERE role = 'user';
