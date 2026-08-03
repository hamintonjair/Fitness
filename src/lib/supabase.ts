import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Diagnóstico para la consola de desarrollo
if (process.env.NODE_ENV !== 'production') {
  if (supabaseUrl?.startsWith('http') && supabaseAnonKey?.startsWith('eyJ')) {
    console.log('✅ Supabase conectado correctamente');
  } else {
    console.error('❌ Error de configuración en Supabase. Revisa los Secrets.');
  }
}

/**
 * Valida si la configuración de Supabase es apta para inicializar el cliente.
 */
const validateSupabaseConfig = () => {
  if (!supabaseUrl || !supabaseAnonKey) return false;
  if (!supabaseUrl.startsWith('http')) return false;
  if (supabaseUrl.includes('your-project-id')) return false;
  
  try {
    new URL(supabaseUrl);
    return true;
  } catch {
    return false;
  }
};

export const isSupabaseConfigured = validateSupabaseConfig();

const createSafeClient = () => {
  if (!isSupabaseConfigured) return null as any;
  
  try {
    return createClient(supabaseUrl!, supabaseAnonKey!);
  } catch (err) {
    console.error('Error al inicializar el cliente de Supabase:', err);
    return null as any;
  }
};

export const supabase = createSafeClient();

/**
 * Cliente secundario de Supabase sin persistencia de sesión para que la creación
 * de usuarios por parte de un Administrador/Recepcionista no reemplace la sesión activa
 * en el navegador ni redirija la aplicación.
 */
export const createIsolatedAuthClient = () => {
  if (!isSupabaseConfigured) return null as any;
  try {
    return createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  } catch (err) {
    console.error('Error al inicializar el cliente aislado de Supabase:', err);
    return null as any;
  }
};

/**
 * Executes a Promise/Thenable with a timeout.
 */
export async function withTimeout<T = any>(
  promise: any,
  ms: number,
  label: string = 'operación'
): Promise<T> {
  let timeoutId: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`La operación fue cancelada por timeout (${label} - ${ms}ms)`));
    }, ms);
  });

  try {
    const result = await Promise.race([promise, timeoutPromise]);
    return result as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

