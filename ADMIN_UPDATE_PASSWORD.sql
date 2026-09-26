-- ==============================================================================
-- FLEXFLOW: Script para Actualización de Contraseñas desde la Plataforma
-- ==============================================================================
-- Ejecuta este script en el SQL Editor de tu panel de Supabase (Dashboard -> SQL Editor)
-- Permite que los administradores y recepcionistas actualicen contraseñas de usuarios
-- directamente desde la interfaz web/móvil sin necesidad de que el usuario acceda a su email.

-- 1. Asegurar extensión pgcrypto en el esquema extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. Crear función segura (SECURITY DEFINER) para actualizar contraseña
DROP FUNCTION IF EXISTS public.admin_update_user_password(UUID, TEXT);
CREATE OR REPLACE FUNCTION public.admin_update_user_password(target_user_id UUID, new_password TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  v_encrypted TEXT;
BEGIN
  -- Verificar que el usuario que ejecuta la acción tenga rol 'admin' o 'recepcionista'
  IF NOT (public.is_admin() OR public.is_staff()) THEN
    RAISE EXCEPTION 'No tienes permisos de administrador para cambiar contraseñas de usuarios';
  END IF;

  -- Validar longitud mínima
  IF new_password IS NULL OR length(trim(new_password)) < 6 THEN
    RAISE EXCEPTION 'La contraseña debe tener al menos 6 caracteres';
  END IF;

  -- Cifrar la nueva contraseña con bcrypt
  BEGIN
    v_encrypted := extensions.crypt(trim(new_password), extensions.gen_salt('bf', 10));
  EXCEPTION WHEN OTHERS THEN
    v_encrypted := crypt(trim(new_password), gen_salt('bf', 10));
  END;

  -- Actualizar directamente en la tabla auth.users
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

-- 3. Otorgar permisos de ejecución a los usuarios autenticados
GRANT EXECUTE ON FUNCTION public.admin_update_user_password(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_password(UUID, TEXT) TO service_role;

COMMENT ON FUNCTION public.admin_update_user_password(UUID, TEXT) IS 
'Permite a administradores y personal autorizado cambiar la contraseña de atletas y miembros del staff de forma inmediata.';
