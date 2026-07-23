import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { supabase, withTimeout } from '../lib/supabase';
import { User } from '@supabase/supabase-js';

interface UserProfile {
  id: string;
  email?: string;
  role: 'user' | 'admin' | 'recepcionista' | 'coach';
  status: 'pending_approval' | 'active' | 'suspended';
  full_name: string | null;
  avatar_url?: string | null;
  subscription_status?: 'active' | 'expired' | 'cancelled' | 'trialing' | 'none';
  subscription_end?: string | null;
  goal: string | null;
  fitness_level: string | null;
  height_cm?: number | null;
  age?: number | null;
  gender?: 'male' | 'female' | 'other' | null;
  activity_level?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' | null;
  balance?: number;
  specialization?: string | null;
  coach_id?: string | null;
  birth_date?: string | null;
  phone?: string | null;
  cedula?: string | null;
  birthday_greeting?: string | null;
  created_at?: string;
}

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  setUser: (user: User | null) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: { 
    full_name?: string; 
    avatar_url?: string; 
    goal?: string; 
    fitness_level?: string;
    height_cm?: number | null;
    age?: number | null;
    gender?: 'male' | 'female' | 'other' | null;
    activity_level?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' | null;
    specialization?: string | null;
    birth_date?: string | null;
    phone?: string | null;
    birthday_greeting?: string | null;
  }) => Promise<void>;
  updateEmail: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

let inflightProfileUserId: string | null = null;

function resolveRoleFromUser(
  user: User,
  dbProfile: UserProfile | null,
  cachedProfile: UserProfile | null
): 'user' | 'admin' | 'recepcionista' | 'coach' {
  const metaRole = user.user_metadata?.role as string | undefined;
  const appRole = (user as User & { app_metadata?: { role?: string } }).app_metadata?.role;

  if (dbProfile?.role) return dbProfile.role;
  if (metaRole === 'admin' || metaRole === 'recepcionista' || metaRole === 'coach' || metaRole === 'user') {
    return metaRole as any;
  }
  if (appRole === 'admin' || appRole === 'recepcionista' || appRole === 'coach' || appRole === 'user') {
    return appRole as any;
  }
  if (cachedProfile?.id === user.id && cachedProfile.role) return cachedProfile.role;
  return 'user';
}

function buildFallbackProfile(
  user: User,
  dbProfile: Partial<UserProfile> | null,
  cachedProfile: UserProfile | null
): UserProfile {
  const role = resolveRoleFromUser(user, dbProfile as UserProfile | null, cachedProfile);
  return {
    id: user.id,
    email: dbProfile?.email || cachedProfile?.email || user.email || '',
    full_name:
      dbProfile?.full_name ||
      cachedProfile?.full_name ||
      (user.user_metadata?.full_name as string) ||
      user.email?.split('@')[0] ||
      'Usuario Monster',
    role,
    avatar_url: dbProfile?.avatar_url ?? cachedProfile?.avatar_url ?? null,
    goal: dbProfile?.goal ?? cachedProfile?.goal ?? null,
    fitness_level: dbProfile?.fitness_level ?? cachedProfile?.fitness_level ?? null,
    height_cm: dbProfile?.height_cm ?? cachedProfile?.height_cm ?? null,
    age: dbProfile?.age ?? cachedProfile?.age ?? null,
    gender: dbProfile?.gender ?? cachedProfile?.gender ?? null,
    activity_level: dbProfile?.activity_level ?? cachedProfile?.activity_level ?? null,
    specialization: dbProfile?.specialization ?? cachedProfile?.specialization ?? null,
    coach_id: dbProfile?.coach_id ?? cachedProfile?.coach_id ?? null,
    birth_date: dbProfile?.birth_date ?? cachedProfile?.birth_date ?? null,
    phone: dbProfile?.phone ?? cachedProfile?.phone ?? null,
    birthday_greeting: dbProfile?.birthday_greeting ?? cachedProfile?.birthday_greeting ?? null,
    subscription_status: cachedProfile?.subscription_status ?? 'none',
    status: dbProfile?.status ?? cachedProfile?.status ?? 'pending_approval',
  };
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      loading: true,

      setUser: async (user) => {
        const currentState = get();
        
        // If no user, clear state and return
        if (!user) {
          inflightProfileUserId = null;
          if (currentState.user !== null || currentState.loading) {
            console.log('🚪 Auth: No user session, clearing state');
            set({ user: null, profile: null, loading: false });
          }
          return;
        }

        // Avoid re-initialization if user is already the same and we are not loading
        if (currentState.user?.id === user.id && !currentState.loading && currentState.profile) {
          return;
        }

        const cachedProfile = currentState.profile;
        const sameUser = cachedProfile?.id === user.id;
        const hasCachedProfile = sameUser && Boolean(cachedProfile?.role);

        console.log('🔍 Auth: Initializing user data for:', user.id);

        // Desbloquear UI al instante si ya tenemos perfil en caché (recarga de página)
        if (hasCachedProfile) {
          set({ user, profile: cachedProfile, loading: false });
        } else {
          set({
            user,
            loading: true,
            profile: null,
          });
        }

        // Evitar dos fetches simultáneos del mismo usuario (getSession + onAuthStateChange)
        if (inflightProfileUserId === user.id) {
          return;
        }
        inflightProfileUserId = user.id;

        const safetyTimeout = window.setTimeout(() => {
          const state = get();
          if (state.user?.id !== user.id || !state.loading) return;
          console.warn('⏱️ Auth: timeout de seguridad — usando perfil en caché/fallback');
          const fallback = buildFallbackProfile(user, null, sameUser ? cachedProfile : null);
          set({ user, profile: fallback, loading: false });
          inflightProfileUserId = null;
        }, 20000);

        try {
          console.log('📡 Cargando perfil desde Supabase...');

          const { data, error: profileError } = await withTimeout(
            supabase
              .from('profiles')
              .select('*')
              .eq('id', user.id)
              .maybeSingle(),
            15000,
            'cargar perfil'
          );

          if (profileError) {
            console.warn('⚠️ Error en query profiles:', profileError.message);
          } else if (data) {
            console.log('✅ Perfil cargado desde DB - Rol:', data.role);
          }

          let profile = data
            ? (data as UserProfile)
            : buildFallbackProfile(user, null, sameUser ? cachedProfile : null);

          if (!data && sameUser && cachedProfile) {
            profile = {
              ...profile,
              role: cachedProfile.role,
              full_name: cachedProfile.full_name || profile.full_name,
            };
          }

          let subscriptionStatus = profile.subscription_status || 'none';
          let subscriptionEnd = null;
          try {
            const { data: sub } = await withTimeout(
              supabase
                .from('subscriptions')
                .select('status, current_period_end')
                .eq('user_id', user.id)
                .in('status', ['active', 'trialing'])
                .limit(1)
                .maybeSingle(),
              8000,
              'verificar suscripción'
            );

            if (sub) {
              subscriptionStatus = sub.status as UserProfile['subscription_status'];
              subscriptionEnd = (sub as any).current_period_end;
            }
          } catch (e) {
            console.warn('⚠️ No se pudo verificar la suscripción:', e);
          }

          set({
            user,
            profile: { ...profile, subscription_status: subscriptionStatus, subscription_end: subscriptionEnd },
            loading: false,
          });

          console.group('👤 Auth Sync Complete');
          console.log('User:', user.email);
          console.log('Role:', profile.role);
          console.log('Subscription:', subscriptionStatus);
          console.groupEnd();
        } catch (err: any) {
          console.warn('⚠️ Auth Load Warning (usando fallback/caché):', err.message || err);
          const fallback = buildFallbackProfile(user, null, sameUser ? cachedProfile : null);
          set({ user, profile: fallback, loading: false });
        } finally {
          window.clearTimeout(safetyTimeout);
          if (inflightProfileUserId === user.id) {
            inflightProfileUserId = null;
          }
        }
      },

      refreshProfile: async () => {
        const user = get().user;
        if (user) await get().setUser(user);
      },

      signOut: async () => {
        console.log('🚪 Auth: Iniciando cierre de sesión...');
        
        const currentProfile = get().profile;
        const isStaff = currentProfile?.role === 'admin' || currentProfile?.role === 'recepcionista' || currentProfile?.role === 'coach';

        // 1. Limpiar estado local de Zustand inmediatamente
        set({ user: null, profile: null, loading: false });
        
        // 2. Limpieza agresiva de Almacenamiento
        try {
          localStorage.removeItem('flexflow-auth-storage');
          if (isStaff) {
            localStorage.setItem('flexflow-experience-type', 'gimnasio');
          } else {
            localStorage.removeItem('flexflow-experience-type');
          }
          // Eliminar cualquier rastro de Supabase en LocalStorage
          Object.keys(localStorage).forEach(key => {
            if (key.includes('supabase') || key.startsWith('sb-')) {
              localStorage.removeItem(key);
            }
          });
          sessionStorage.clear();
        } catch (e) {
          console.warn('Error clearing storage:', e);
        }

        // 3. Intento de cierre en el servidor (no bloqueante)
        try {
          supabase.auth.signOut().finally(() => {
            console.log('✅ Supabase: Signout finalizado (o fallido)');
          });
        } catch (e) {
          console.warn('Supabase signout trigger error:', e);
        }

        // 4. Redirección limpia y recarga total para asegurar que no queden estados residuales en React Router o contexto
        console.log('🔄 Redirigiendo y recargando página...');
        window.location.href = '/';
      },

      updateProfile: async (updates) => {
        const { user } = get();
        if (!user) return;
        const { error } = await supabase
          .from('profiles')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', user.id);
        if (error) throw error;
        await get().refreshProfile();
      },

      updateEmail: async (email) => {
        const { error } = await supabase.auth.updateUser({ email });
        if (error) throw error;
        await get().refreshProfile();
      },

      updatePassword: async (password) => {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        await get().refreshProfile();
      },

      deleteAccount: async () => {
        const { user } = get();
        if (!user) return;

        try {
          // Intenta eliminar de auth.users y profiles vía RPC 'delete_own_account'
          const { error: rpcError } = await supabase.rpc('delete_own_account');

          if (rpcError) {
            // Si no existe 'delete_own_account', intenta el RPC de admin
            const { error: adminRpcError } = await supabase.rpc('admin_delete_user', {
              target_id: user.id
            });

            if (adminRpcError) {
              console.warn('Procediendo con borrado de perfil y salida forzosa:', adminRpcError.message);
              // Como último recurso elimina la fila de 'profiles'
              await supabase
                .from('profiles')
                .delete()
                .eq('id', user.id);
            }
          }
        } catch (e) {
          console.error('Error durante el proceso de eliminación:', e);
        } finally {
          await get().signOut();
        }
      }
    }),
    {
      name: 'flexflow-auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        profile: state.profile
          ? {
              id: state.profile.id,
              role: state.profile.role,
              email: state.profile.email,
              full_name: state.profile.full_name,
              subscription_status: state.profile.subscription_status,
              subscription_end: state.profile.subscription_end,
              status: state.profile.status,
              goal: state.profile.goal,
              fitness_level: state.profile.fitness_level,
              avatar_url: state.profile.avatar_url,
              height_cm: state.profile.height_cm,
              age: state.profile.age,
              gender: state.profile.gender,
              activity_level: state.profile.activity_level,
              specialization: state.profile.specialization,
              coach_id: state.profile.coach_id,
              birth_date: state.profile.birth_date,
              phone: state.profile.phone,
              cedula: state.profile.cedula,
              birthday_greeting: state.profile.birthday_greeting,
            }
          : null,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.user && state?.profile && state.profile.id === state.user.id) {
          state.loading = false;
        }
      },
    }
  )
);
