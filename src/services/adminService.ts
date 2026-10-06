import { supabase, createIsolatedAuthClient, withTimeout } from '../lib/supabase';

function isRpcNotFound(error: { code?: string; message?: string; details?: string }) {
  const msg = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();
  return (
    error.code === 'PGRST202' ||
    error.code === '42883' ||
    msg.includes('admin_update_profile') ||
    msg.includes('could not find the function')
  );
}

function profilePermissionError(
  error: { code?: string; message?: string },
  context: 'rpc' | 'patch'
) {
  if (error.code === '42501') {
    return new Error(
      'Sin permisos en la tabla profiles. En Supabase SQL Editor ejecuta SUPABASE_RUN_NOW.sql (sección GRANT + políticas).'
    );
  }
  if (context === 'rpc' && isRpcNotFound(error)) {
    return new Error(
      'La función admin_update_profile no existe (404). En Supabase SQL Editor ejecuta SUPABASE_RUN_NOW.sql completo y pulsa Run.'
    );
  }
  return new Error(error.message || 'Error al actualizar el perfil');
}

// Helper for exact calendar month additions (e.g. Feb 2 -> Mar 2, Jan 31 -> Feb 28)
function addMonthsCalendar(startDate: Date, months: number): Date {
  const result = new Date(startDate);
  const targetMonth = result.getMonth() + months;
  const originalDay = result.getDate();
  
  result.setMonth(targetMonth);
  // If target month has fewer days than original day (e.g. Jan 31 -> Feb), clamp to last day of target month
  if (result.getDate() !== originalDay) {
    result.setDate(0);
  }
  return result;
}

export const adminService = {
  async coachHasAssignedAthletes(coachId: string): Promise<boolean> {
    const { error, count } = await withTimeout(
      supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('coach_id', coachId),
      6000,
      'verificar atletas asignados al coach'
    );
    
    if (error) {
      console.error('Error checking assigned athletes:', error);
      return false;
    }
    return (count || 0) > 0;
  },

  async getAllProfiles() {
    const { data, error } = await withTimeout(
      supabase
        .from('profiles')
        .select(`
          *,
          subscriptions (*)
        `)
        .order('created_at', { ascending: false }),
      10000,
      'obtener todos los perfiles'
    );

    if (error) throw error;
    return data;
  },

  async getProfile(userId: string) {
    const { data, error } = await withTimeout(
      supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle(),
      8000,
      'obtener perfil'
    );

    if (error) throw error;
    return data;
  },

  async updateSubscription(userId: string, status: 'active' | 'expired' | 'cancelled', durationValue: number = 1, amountPaid?: number, paymentMethod?: 'cash' | 'transfer', durationUnit: 'months' | 'hours' | 'days' = 'months', customStartDate?: string) {
    let startDate: Date;
    const now = new Date();

    if (customStartDate) {
      const parts = customStartDate.split('-').map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        const isToday = parts[0] === now.getFullYear() && (parts[1] - 1) === now.getMonth() && parts[2] === now.getDate();
        if (durationUnit === 'hours') {
          if (isToday) {
            // Para el día de hoy, iniciar en la hora/minuto actual para que permanezca activa las N horas
            startDate = new Date();
          } else {
            // Para otras fechas, iniciar en el turno correspondiente (mañana 06:00 o tarde 15:30)
            const currentHour = now.getHours();
            const startHour = currentHour >= 12 ? 15 : 6;
            const startMinute = currentHour >= 12 ? 30 : 0;
            startDate = new Date(parts[0], parts[1] - 1, parts[2], startHour, startMinute, 0);
          }
        } else {
          startDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);
        }
      } else {
        startDate = new Date(customStartDate);
      }
    } else {
      startDate = new Date();
    }

    let endDate: Date;
    if (durationUnit === 'months') {
      endDate = addMonthsCalendar(startDate, durationValue);
      endDate.setHours(23, 59, 59, 999);
    } else if (durationUnit === 'days') {
      endDate = new Date(startDate.getTime() + durationValue * 24 * 60 * 60 * 1000);
      endDate.setHours(23, 59, 59, 999);
    } else {
      endDate = new Date(startDate.getTime() + durationValue * 60 * 60 * 1000);
    }

    const planType = durationUnit === 'hours' ? 'hourly' : (durationUnit === 'days' ? (durationValue === 15 ? 'biweekly' : 'daily') : (durationValue === 12 ? 'yearly' : 'monthly'));

    const { data, error } = await withTimeout(
      supabase
        .from('subscriptions')
        .upsert({
          user_id: userId,
          status,
          plan_type: planType,
          current_period_start: startDate.toISOString(),
          current_period_end: endDate.toISOString(),
          amount_paid: amountPaid || 0,
          payment_method: paymentMethod || 'cash',
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' })
        .select()
        .single(),
      10000,
      'actualizar suscripción'
    );

    if (error) {
      throw error;
    }
    return data;
  },

  async updateSubscriptionDates(subId: string, updates: { current_period_start: string, current_period_end: string, amount_paid?: number, status?: string, plan_type?: string }) {
    const { data, error } = await withTimeout(
      supabase
        .from('subscriptions')
        .update({
          current_period_start: updates.current_period_start,
          current_period_end: updates.current_period_end,
          amount_paid: updates.amount_paid,
          status: updates.status,
          ...(updates.plan_type ? { plan_type: updates.plan_type } : {}),
          updated_at: new Date().toISOString()
        })
        .eq('id', subId)
        .select()
        .single(),
      10000,
      'editar fechas de membresía'
    );

    if (error) {
      throw error;
    }
    return data;
  },

  async createPayment(userId: string, subscriptionId: string, amount: number, paymentMethod: 'cash' | 'transfer') {
    const { data, error } = await withTimeout(
      supabase
        .from('payments')
        .insert({
          user_id: userId,
          subscription_id: subscriptionId,
          amount,
          currency: 'COP',
          status: 'succeeded',
          transaction_id: paymentMethod === 'cash' ? `CASH-${Date.now()}` : `TRANSFER-${Date.now()}`
        })
        .select()
        .single(),
      10000,
      'crear pago'
    );

    if (error) throw error;
    return data;
  },

  async renewSubscription(userId: string, durationValue: number = 1, extendFromCurrent: boolean = true, amountPaid?: number, paymentMethod?: 'cash' | 'transfer', durationUnit: 'months' | 'hours' | 'days' = 'months', customStartDate?: string) {
    // Obtener suscripción actual
    const { data: currentSub, error: subError } = await withTimeout(
      supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', userId)
        .single(),
      6000,
      'obtener suscripción actual'
    );

    if (subError && subError.code !== 'PGRST116') throw subError; // PGRST116 = not found

    let startDate: Date;
    const now = new Date();

    if (customStartDate) {
      const parts = customStartDate.split('-').map(Number);
      if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
        const isToday = parts[0] === now.getFullYear() && (parts[1] - 1) === now.getMonth() && parts[2] === now.getDate();
        if (durationUnit === 'hours') {
          if (isToday) {
            // Para el día de hoy, iniciar en la hora/minuto actual
            startDate = new Date();
          } else {
            // Para otras fechas, iniciar en el turno correspondiente (mañana 06:00 o tarde 15:30)
            const currentHour = now.getHours();
            const startHour = currentHour >= 12 ? 15 : 6;
            const startMinute = currentHour >= 12 ? 30 : 0;
            startDate = new Date(parts[0], parts[1] - 1, parts[2], startHour, startMinute, 0);
          }
        } else {
          startDate = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0);
        }
      } else {
        startDate = new Date(customStartDate);
      }
    } else {
      startDate = new Date();
    }

    let endDate: Date;
    if (durationUnit === 'months') {
      endDate = addMonthsCalendar(startDate, durationValue);
      endDate.setHours(23, 59, 59, 999);
    } else if (durationUnit === 'days') {
      endDate = new Date(startDate.getTime() + durationValue * 24 * 60 * 60 * 1000);
      endDate.setHours(23, 59, 59, 999);
    } else {
      endDate = new Date(startDate.getTime() + durationValue * 60 * 60 * 1000);
    }

    // Si existe suscripción activa y se debe extender desde el vencimiento actual
    if (currentSub && extendFromCurrent && currentSub.current_period_end) {
      const currentEndDate = new Date(currentSub.current_period_end);
      if (currentEndDate > now) {
        startDate = currentEndDate;
        if (durationUnit === 'months') {
          endDate = addMonthsCalendar(startDate, durationValue);
          endDate.setHours(23, 59, 59, 999);
        } else if (durationUnit === 'days') {
          endDate = new Date(startDate.getTime() + durationValue * 24 * 60 * 60 * 1000);
          endDate.setHours(23, 59, 59, 999);
        } else {
          endDate = new Date(startDate.getTime() + durationValue * 60 * 60 * 1000);
        }
      }
    }

    const planType = durationUnit === 'hours' ? 'hourly' : (durationUnit === 'days' ? (durationValue === 15 ? 'biweekly' : 'daily') : (durationValue === 12 ? 'yearly' : 'monthly'));

    // SOLO intentar RPC si no hay customStartDate y es por meses (NO horas ni días)
    if (!customStartDate && durationUnit === 'months') {
      const { data: rpcData, error: rpcError } = await withTimeout(
        supabase.rpc('admin_update_subscription', {
          target_id: userId,
          status: 'active',
          plan_type: planType,
          months: durationValue,
          amount_paid: amountPaid ?? 0,
          payment_method: paymentMethod ?? 'cash'
        }),
        8000,
        'ejecutar RPC actualizar suscripción'
      );

      if (!rpcError && rpcData) {
        return { subscription: rpcData, startDate, endDate };
      }
    }

    // Fallback directo
    const { data, error } = await withTimeout(
      supabase
        .from('subscriptions')
        .upsert({
          user_id: userId,
          status: 'active',
          plan_type: planType,
          current_period_start: startDate.toISOString(),
          current_period_end: endDate.toISOString(),
          amount_paid: amountPaid ?? 0,
          payment_method: paymentMethod ?? 'cash',
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' })
        .select()
        .single(),
      10000,
      'guardar suscripción'
    );

    if (error) throw error;
    return { subscription: data, startDate, endDate };
  },

  async updateUserRole(userId: string, role: 'admin' | 'user' | 'recepcionista' | 'coach') {
    return this.updateProfile(userId, { role });
  },

  async getStaff() {
    const { data, error } = await withTimeout(
      supabase
        .from('profiles')
        .select('*')
        .in('role', ['admin', 'recepcionista', 'coach'])
        .order('created_at', { ascending: false }),
      10000,
      'obtener staff'
    );

    if (error) throw error;
    return data;
  },

  async createStaff(
    email: string,
    fullName: string,
    role: 'admin' | 'recepcionista' | 'coach',
    avatarUrl?: string,
    password?: string,
    specialization?: string
  ) {
    if (!password || password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres');
    }

    const normalizedEmail = email.trim().toLowerCase();
    console.log('📡 [adminService] Creando usuario Auth + perfil:', normalizedEmail);

    // 1. Verificar si el correo ya existe usando RPC (RLS friendly)
    const { data: exists, error: checkError } = await supabase.rpc('check_email_exists', { email_to_check: normalizedEmail });
    if (checkError) console.error('Error checking email:', checkError);

    if (exists) {
      throw new Error(`El correo electrónico '${normalizedEmail}' ya está registrado en el sistema.`);
    }

    // Usar cliente de auth aislado para NO cambiar ni sobreescribir la sesión del Administrador
    const isolatedAuth = createIsolatedAuthClient();
    const authClient = isolatedAuth || supabase;

    const { data, error } = await withTimeout(
      authClient.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: fullName,
            role,
          },
        },
      }),
      20000,
      'registro en Auth'
    ) as any;

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        throw new Error(
          'Este correo ya existe en Authentication. Bórralo en Supabase → Authentication → Users (o ejecuta SUPABASE_ADMIN_DELETE_USER.sql) e inténtalo de nuevo.'
        );
      }
      throw new Error(error.message);
    }

    // 2. Comprobar si el usuario ya existía según la protección de enumeración de Supabase
    const userExists = data?.user && (!data.user.identities || data.user.identities.length === 0);
    if (userExists) {
      throw new Error(
        `El correo electrónico '${normalizedEmail}' ya está registrado en el sistema de autenticación de Supabase.`
      );
    }

    const userId = data.user?.id;
    if (!userId) {
      throw new Error(
        'Cuenta en proceso de verificación. Si exiges confirmación por email, el usuario debe confirmar antes de iniciar sesión.'
      );
    }

    const profilePayload = {
      email: normalizedEmail,
      full_name: fullName,
      role,
      avatar_url: avatarUrl || null,
      specialization: specialization || null,
    };

    // Esperar a que el trigger cree la fila en profiles
    let rowFound = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const { data: row } = await supabase.from('profiles').select('id').eq('id', userId).maybeSingle();
      if (row) {
        rowFound = true;
        break;
      }
      await new Promise((r) => window.setTimeout(r, 350));
    }

    if (!rowFound) {
      console.warn('⚠️ El trigger de base de datos no creó el perfil a tiempo. Intentando inserción directa.');
      try {
        const { error: upsertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            ...profilePayload,
            updated_at: new Date().toISOString(),
          });
        
        if (upsertError) {
          throw upsertError;
        }
      } catch (upsertErr: any) {
        console.error('Error al intentar crear perfil manualmente:', upsertErr);
        throw new Error(
          `No se pudo crear el perfil para el usuario. Es posible que el correo ya exista en la base de datos o el trigger esté fallando. Error original: ${upsertErr.message}`
        );
      }
    }

    // Actualizar datos del perfil usando la sesión activa del administrador
    const profile = await this.updateProfile(userId, profilePayload);
    console.log('✅ [adminService] Staff creado:', profile);
    return profile;
  },

  async restoreAdminSession(
    adminSession: { access_token: string; refresh_token: string } | null | undefined,
    newUserSession: { access_token: string; refresh_token: string } | null | undefined
  ) {
    if (!adminSession?.access_token || !newUserSession?.access_token) return;

    try {
      await withTimeout(
        supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        }),
        4000,
        'restaurar sesión de administrador'
      );
    } catch (e) {
      console.warn('⚠️ No se pudo restaurar sesión admin automáticamente:', e);
      throw new Error(
        'Usuario creado correctamente. Recarga la página (F5) para volver a tu sesión de administrador.'
      );
    }
  },

  async deleteUser(userId: string) {
    const { error: rpcError } = await withTimeout(
      supabase.rpc('admin_delete_user', {
        target_id: userId,
      }),
      8000,
      'eliminar usuario (RPC)'
    );

    if (!rpcError) return true;

    const rpcMissing = isRpcNotFound(rpcError);

    if (!rpcMissing) {
      throw profilePermissionError(rpcError, 'rpc');
    }

    // Fallback: solo borra profiles (el email queda bloqueado en Auth)
    const { error } = await withTimeout(
      supabase.from('profiles').delete().eq('id', userId),
      8000,
      'eliminar perfil (fallback)'
    );
    if (error) throw profilePermissionError(error, 'patch');

    throw new Error(
      'Se eliminó el perfil, pero Auth sigue activo. Ejecuta SUPABASE_ADMIN_DELETE_USER.sql en Supabase SQL Editor para borrado completo.'
    );
  },

  async updateProfile(userId: string, updates: Record<string, unknown>) {
    const { updated_at: _ignored, ...safeUpdates } = updates;
    console.log('📡 [adminService] updateProfile userId:', userId, 'updates:', safeUpdates);

    // 1) Intentar PATCH directo
    try {
      const { data: updateRows, error } = await withTimeout(
        supabase
          .from('profiles')
          .update({
            ...safeUpdates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)
          .select(),
        10000,
        'actualizar perfil (directo)'
      );

      if (!error && updateRows && updateRows.length > 0 && updateRows[0]) {
        return updateRows[0];
      }
      if (error) {
        console.warn('Direct update error, attempting RPC fallback:', error);
      }
    } catch (directErr) {
      console.warn('Direct update exception, attempting RPC fallback:', directErr);
    }

    // 2) Fallback: Intentar RPC admin_update_profile (SECURITY DEFINER)
    try {
      const { data: rpcData, error: rpcErr } = await withTimeout(
        supabase.rpc('admin_update_profile', {
          target_id: userId,
          updates: safeUpdates,
        }),
        10000,
        'actualizar perfil (RPC fallback)'
      );

      if (!rpcErr && rpcData) {
        return rpcData;
      }
      if (rpcErr) {
        console.warn('RPC admin_update_profile fallback error:', rpcErr);
      }
    } catch (rpcEx) {
      console.warn('RPC admin_update_profile fallback exception:', rpcEx);
    }

    throw new Error(
      'Sin permisos para modificar el perfil. Ejecuta FIX_PERMISOS_Y_ACTUALIZACION_CLIENTES.sql en Supabase para conceder los permisos a administradores y recepcionistas.'
    );
  },


  async getClients() {
    try {
      // Auto-desactivar vencidos antes de listar
      try {
        await this.checkAndDeactivateExpiredSubscriptions();
      } catch (e) {
        console.error('Error running checkAndDeactivateExpiredSubscriptions before getClients:', e);
      }

      // Primero obtener todos los clientes
      const { data: profiles, error: profilesError } = await withTimeout(
        supabase
          .from('profiles')
          .select(`
            *
          `)
          .eq('role', 'user')
          .order('created_at', { ascending: false }),
        10000,
        'obtener clientes'
      );

      if (profilesError) throw profilesError;
      if (!profiles || profiles.length === 0) {
        console.log('No hay clientes registrados.');
        return [];
      }

      // Luego obtener las suscripciones de todos los clientes
      const userIds = profiles.map(p => p.id);
      const { data: subscriptions, error: subsError } = await withTimeout(
        supabase
          .from('subscriptions')
          .select('*')
          .in('user_id', userIds),
        10000,
        'obtener suscripciones'
      );

      if (subsError) {
        console.warn('⚠️ Error al obtener suscripciones de clientes:', subsError);
        return profiles.map(profile => ({
          ...profile,
          subscriptions: []
        }));
      }

      // Combinar los datos
      const clientsWithSubs = profiles.map(profile => ({
        ...profile,
        subscriptions: (subscriptions || []).filter(sub => sub.user_id === profile.id)
      }));

      console.log('Clientes cargados:', clientsWithSubs);
      return clientsWithSubs;
    } catch (e) {
      console.error('Error en getClients:', e);
      return [];
    }
  },

  async assignCoach(athleteId: string, coachId: string | null) {
    return this.updateProfile(athleteId, { coach_id: coachId });
  },

  async getCoaches() {
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('profiles')
          .select('*')
          .eq('role', 'coach')
          .order('full_name', { ascending: true }),
        10000,
        'obtener coaches'
      );

      if (error) throw error;
      return data || [];
    } catch (e) {
      console.error('Error en getCoaches:', e);
      return [];
    }
  },

  async createClient(
    email: string,
    fullName: string,
    avatarUrl?: string,
    password?: string,
    fitnessLevel?: string,
    goal?: string
  ) {
    if (!password || password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres');
    }

    const normalizedEmail = email.trim().toLowerCase();
    console.log('📡 [adminService] Creando cliente Auth + perfil:', normalizedEmail);

    // 1. Verificar si el correo ya existe usando RPC (RLS friendly)
    const { data: exists, error: checkError } = await supabase.rpc('check_email_exists', { email_to_check: normalizedEmail });
    if (checkError) console.error('Error checking email:', checkError);

    if (exists) {
      throw new Error(`El correo electrónico '${normalizedEmail}' ya está registrado en el sistema.`);
    }

    // Usar cliente de auth aislado para NO cambiar ni sobreescribir la sesión del Administrador/Recepcionista
    const isolatedAuth = createIsolatedAuthClient();
    const authClient = isolatedAuth || supabase;

    const { data, error } = await withTimeout(
      authClient.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: fullName,
            role: 'user',
          },
        },
      }),
      20000,
      'registro en Auth'
    ) as any;

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        throw new Error(
          'Este correo ya existe en Authentication. Bórralo en Supabase → Authentication → Users (o ejecuta SUPABASE_ADMIN_DELETE_USER.sql) e inténtalo de nuevo.'
        );
      }
      throw new Error(error.message);
    }

    // 2. Comprobar si el usuario ya existía según la protección de enumeración de Supabase
    const userExists = data?.user && (!data.user.identities || data.user.identities.length === 0);
    if (userExists) {
      throw new Error(
        `El correo electrónico '${normalizedEmail}' ya está registrado en el sistema de autenticación de Supabase.`
      );
    }

    const userId = data.user?.id;
    if (!userId) {
      throw new Error(
        'Cuenta en proceso de verificación. Si exiges confirmación por email, el usuario debe confirmar antes de iniciar sesión.'
      );
    }

    const profilePayload = {
      email: normalizedEmail,
      full_name: fullName,
      role: 'user',
      avatar_url: avatarUrl || null,
    };

    // Esperar a que el trigger cree la fila en profiles
    let rowFound = false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const { data: row } = await supabase.from('profiles').select('id').eq('id', userId).maybeSingle();
      if (row) {
        rowFound = true;
        break;
      }
      await new Promise((r) => window.setTimeout(r, 350));
    }

    if (!rowFound) {
      console.warn('⚠️ El trigger de base de datos no creó el perfil a tiempo. Intentando inserción directa.');
      try {
        const { error: upsertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            ...profilePayload,
            updated_at: new Date().toISOString(),
          });
        
        if (upsertError) {
          throw upsertError;
        }
      } catch (upsertErr: any) {
        console.error('Error al intentar crear perfil manualmente:', upsertErr);
        throw new Error(
          `No se pudo crear el perfil para el usuario. Es posible que el correo ya exista en la base de datos o el trigger esté fallando. Error original: ${upsertErr.message}`
        );
      }
    }

    // Actualizar datos del perfil usando la sesión activa del administrador
    const profile = await this.updateProfile(userId, profilePayload);
    console.log('✅ [adminService] Cliente creado:', profile);
    return profile;
  },

  async getAdminStats() {
    // 1. Profiles (only athletes with role = 'user')
    const { data: profiles, error: pError } = await withTimeout(
      supabase.from('profiles').select('id').eq('role', 'user'),
      8000,
      'obtener ids de perfiles'
    );
    
    // 2. Active member subscriptions
    const { data: activeSubs, error: sError } = await withTimeout(
      supabase
        .from('subscriptions')
        .select('id')
        .eq('status', 'active'),
      8005,
      'obtener suscripciones activas'
    );
    
    // 3. Membership payments
    const { data: payments, error: payError } = await withTimeout(
      supabase
        .from('payments')
        .select('id, user_id, subscription_id, amount, status, created_at'),
      8000,
      'obtener montos de pagos'
    );

    if (pError || sError || payError) throw pError || sError || payError;

    // Get subscriptions to safely merge manual/legacy ones that might not have a linked payment record
    let subscriptions: any[] = [];
    try {
      const { data: subsData } = await supabase
        .from('subscriptions')
        .select('id, user_id, amount_paid, created_at');
      if (subsData) {
        subscriptions = subsData;
      }
    } catch (e) {
      console.warn('⚠️ No se lograron cargar suscripciones para combinar en estadísticas:', e);
    }

    // Filter payments that succeeded
    const validPayments = (payments || []).filter((p: any) => p.status === 'succeeded' || !p.status);

    // Fuse subscriptions that don't have an associated payment record to ensure 100% database-driven precision
    if (subscriptions.length > 0) {
      subscriptions.forEach((sub) => {
        const alreadyHasPayment = validPayments.some(
          (p) => p.subscription_id === sub.id || p.user_id === sub.user_id
        );
        if (!alreadyHasPayment && Number(sub.amount_paid) > 0) {
          validPayments.push({
            id: `SUB-${sub.id}`,
            user_id: sub.user_id,
            subscription_id: sub.id,
            amount: sub.amount_paid,
            status: 'succeeded',
            created_at: sub.created_at
          });
        }
      });
    }

    const today = new Date();
    const isToday = (dateStr: string) => {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return d.getDate() === today.getDate() &&
             d.getMonth() === today.getMonth() &&
             d.getFullYear() === today.getFullYear();
    };

    const todayPayments = validPayments.filter((p: any) => isToday(p.created_at));

    // 4. Cafeteria store sales - with safe catch in case table/policies empty
    let storeRevenue = 0;
    let totalSalesCount = 0;
    try {
      const { data: sales, error: salesError } = await supabase
        .from('sales')
        .select('total_amount, created_at');
      if (!salesError && sales) {
        const todaySales = sales.filter((s: any) => isToday(s.created_at));
        storeRevenue = todaySales.reduce((acc, curr) => acc + Number(curr.total_amount), 0);
        totalSalesCount = todaySales.length;
      }
    } catch (e) {
      console.warn('⚠️ No se lograron cargar las ventas de cafetería para stats:', e);
    }

    // 5. Critical inventory products - with safe catch
    let lowStockCount = 0;
    try {
      const { data: criticalProds, error: prodError } = await supabase
        .from('products')
        .select('id')
        .lte('stock', 5);
      if (!prodError && criticalProds) {
        lowStockCount = criticalProds.length;
      }
    } catch (e) {
      console.warn('⚠️ No se logró cargar inventario crítico para stats:', e);
    }

    const membershipRevenue = todayPayments.reduce((acc, curr) => acc + Number(curr.amount), 0);
    const totalRevenue = membershipRevenue + storeRevenue;

    return {
      totalUsers: profiles?.length || 0,
      activeUsers: activeSubs?.length || 0,
      retentionRate: profiles?.length ? Math.round((activeSubs.length / profiles.length) * 100) : 0,
      membershipRevenue,
      storeRevenue,
      totalRevenue,
      totalPayments: todayPayments.length,
      totalSalesCount,
      lowStockCount
    };
  },

  async getRecentActivity() {
    const streamItems: any[] = [];
    
    // Fetch recent workouts completed by members
    try {
      const { data: workouts, error: workoutError } = await supabase
         .from('workouts')
         .select('*, profiles(full_name, avatar_url)')
         .order('completed_at', { ascending: false })
         .limit(10);
      
      if (!workoutError && workouts && workouts.length > 0) {
        workouts.forEach((w: any) => {
          streamItems.push({
            type: 'workout',
            title: 'Entrenamiento completado',
            desc: `Sesión de entrenamiento finalizada`,
            timestamp: w.completed_at || w.created_at,
            userName: w.profiles?.full_name || 'Atleta Anónimo',
            avatar: w.profiles?.avatar_url,
            badgeColor: 'text-lime-400 bg-lime-400/10 border-lime-500/25',
            amount: null
          });
        });
      }
    } catch (e) {
      console.warn('Error fetching recent workouts for feed:', e);
    }

    // Fetch recent sales in store & cafeteria
    try {
      const { data: sales, error: salesError } = await supabase
        .from('sales')
        .select(`
          *,
          profiles:user_id(full_name, avatar_url),
          sale_items(
            id,
            quantity,
            products(
              id,
              name,
              category
            )
          )
        `)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (!salesError && sales && sales.length > 0) {
        sales.forEach((s: any) => {
          const clientName = s.profiles?.full_name || 'Consumo Ocasional';
          const method = s.payment_method === 'cash' ? 'Efectivo' : s.payment_method === 'transfer' ? 'Transferencia' : 'Por cobrar (Cuenta)';
          
          // Determine dynamically categories and item list
          const itemsList = s.sale_items || [];
          const categories = itemsList
            .map((item: any) => item.products?.category as string)
            .filter((cat: string | undefined): cat is string => !!cat);
          
          let displayCategory = '☕ Barra';
          if (categories.length > 0) {
            const uniques = Array.from(new Set(categories));
            if (uniques.length === 1) {
              const cat = (uniques[0] as string).toLowerCase();
              if (cat.includes('bebida')) {
                displayCategory = '🥤 Bebidas';
              } else if (cat.includes('suplemento')) {
                displayCategory = '⚡ Suple';
              } else if (cat.includes('snack')) {
                displayCategory = '🍪 Snacks';
              } else {
                displayCategory = uniques[0] as string;
              }
            } else {
              displayCategory = '🛍️ Varios';
            }
          }

          const productNames = itemsList
            .map((item: any) => `${item.quantity}x ${item.products?.name || 'Artículo'}`)
            .join(', ');

          const descText = productNames 
            ? `${productNames} (${method})` 
            : `Cobrado por ${method}`;

          streamItems.push({
            type: 'sale',
            title: 'Venta registrada',
            desc: descText,
            category: displayCategory,
            timestamp: s.created_at,
            userName: clientName,
            avatar: s.profiles?.avatar_url,
            badgeColor: s.payment_status === 'paid' ? 'text-amber-400 bg-amber-400/10 border-amber-500/25' : 'text-rose-400 bg-rose-400/10 border-rose-500/25',
            amount: s.total_amount
          });
        });
      }
    } catch (e) {
      console.warn('Error fetching recent cafeteria sales for feed:', e);
    }

    // Sort combined feed chronologically descending
    streamItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return streamItems.slice(0, 10);
  },

  async getHistoricalStats() {
    let payments: any[] = [];
    let sales: any[] = [];

    // 1. Get payments
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('payments')
          .select('id, user_id, subscription_id, amount, created_at, status')
          .order('created_at', { ascending: true }),
        5000,
        'obtener pagos históricos'
      );
      if (!error && data) {
        payments = data.filter((p: any) => p.status === 'succeeded' || !p.status);
      } else {
        console.warn('⚠️ No se lograron cargar pagos históricos para gráficos:', error);
      }
    } catch (e) {
      console.warn('⚠️ Excepción al cargar pagos históricos:', e);
    }

    // 2. Get subscriptions to resolve any missing payments
    let subscriptions: any[] = [];
    try {
      const { data: subsData, error: subsError } = await supabase
        .from('subscriptions')
        .select('id, user_id, amount_paid, created_at');
      if (!subsError && subsData) {
        subscriptions = subsData;
      }
    } catch (e) {
      console.warn('⚠️ No se lograron cargar suscripciones para gráficos:', e);
    }

    // Merge subscriptions with payments if they aren't already represented in payments
    if (subscriptions.length > 0) {
      subscriptions.forEach((sub) => {
        const alreadyHasPayment = payments.some(
          (p) => p.subscription_id === sub.id || p.user_id === sub.user_id
        );
        if (!alreadyHasPayment && Number(sub.amount_paid) > 0) {
          payments.push({
            id: `SUB-${sub.id}`,
            user_id: sub.user_id,
            subscription_id: sub.id,
            amount: sub.amount_paid,
            created_at: sub.created_at,
            status: 'succeeded'
          });
        }
      });
    }

    // 3. Get sales safely
    try {
      const { data: salesData, error: sErr } = await supabase
        .from('sales')
        .select('total_amount, created_at, payment_status, payment_method')
        .order('created_at', { ascending: true });
      if (!sErr && salesData) {
        sales = salesData;
      }
    } catch (e) {
      console.warn('No se pudieron obtener ventas históricas para gráficos:', e);
    }

    // Generate last 6 months list dynamically
    const chartData: any[] = [];
    const now = new Date();
    
    // All baselines set to 0 to remain 100% database-driven
    const baselineMemberships = [0, 0, 0, 0, 0, 0];
    const baselineStore = [0, 0, 0, 0, 0, 0];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
      
      const baseMem = baselineMemberships[5 - i] || 0;
      const baseStore = baselineStore[5 - i] || 0;

      chartData.push({
        key: monthKey,
        name: monthLabel,
        membership: baseMem,
        store: baseStore,
        revenue: baseMem + baseStore,
        payment_methods: { cash: 0, transfer: 0 },
        realMembership: 0,
        realStore: 0
      });
    }

    // Incorporate real database payments
    payments.forEach((curr) => {
      const date = new Date(curr.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const match = chartData.find(item => item.key === monthKey);
      
      if (match) {
        match.realMembership += Number(curr.amount);
        match.membership = (baselineMemberships[chartData.indexOf(match)] || 0) + match.realMembership;
        match.revenue = match.membership + match.store;
      }
    });

    // Incorporate real database sales
    sales.forEach((curr) => {
      const date = new Date(curr.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const match = chartData.find(item => item.key === monthKey);
      
      if (match) {
        match.realStore += Number(curr.total_amount);
        match.store = (baselineStore[chartData.indexOf(match)] || 0) + match.realStore;
        match.revenue = match.membership + match.store;
        
        // Aggregate payment methods for filters
        const method = curr.payment_method || 'cash';
        if (method === 'cash') {
          match.payment_methods.cash += Number(curr.total_amount);
        } else if (method === 'transfer') {
          match.payment_methods.transfer += Number(curr.total_amount);
        }
      }
    });

    return chartData;
  },

  async checkAndDeactivateExpiredSubscriptions() {
    try {
      const { data: activeSubs, error } = await withTimeout(
        supabase
          .from('subscriptions')
          .select('id, user_id, current_period_end, status')
          .eq('status', 'active'),
        10000,
        'consultar vencimientos'
      );

      if (error) {
        console.error('Error fetching active subs for expiration check:', error);
        return;
      }

      if (!activeSubs || activeSubs.length === 0) return;

      const now = new Date();
      const expiredSubs = activeSubs.filter(sub => {
        if (!sub.current_period_end) return false;
        return new Date(sub.current_period_end) <= now;
      });

      if (expiredSubs.length > 0) {
        console.log(`[Auto-Expiration] actualizando ${expiredSubs.length} suscripciones vencidas...`);
        for (const sub of expiredSubs) {
          // Actualizar suscripción a 'expired'
          await withTimeout(
            supabase
              .from('subscriptions')
              .update({ status: 'expired', updated_at: new Date().toISOString() })
              .eq('id', sub.id),
            5000,
            'vencer suscripción individual'
          );
        }
      }
    } catch (e) {
      console.error('Error in checkAndDeactivateExpiredSubscriptions:', e);
    }
  },

  async getSubscriptions() {
    try {
      await this.checkAndDeactivateExpiredSubscriptions();
    } catch (e) {
      console.error('Error running checkAndDeactivateExpiredSubscriptions before getSubscriptions:', e);
    }

    const { data, error } = await withTimeout(
      supabase
        .from('subscriptions')
        .select(`
          *,
          profiles (email, full_name)
        `)
        .order('created_at', { ascending: false }),
      10000,
      'obtener todas las suscripciones'
    );

    if (error) throw error;
    return data;
  },

  async getPayments() {
    let payments: any[] = [];
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('payments')
          .select(`
            *,
            profiles (email, full_name)
          `)
          .order('created_at', { ascending: false }),
        10000,
        'obtener todos los pagos'
      );
      if (!error && data) {
        payments = data;
      }
    } catch (e) {
      console.warn('⚠️ Error al cargar pagos:', e);
    }

    // Get subscriptions to merge any manual ones
    try {
      const { data: subs, error: subsErr } = await supabase
        .from('subscriptions')
        .select(`
          *,
          profiles:user_id (email, full_name)
        `);
      if (!subsErr && subs) {
        subs.forEach((sub: any) => {
          const hasPayment = payments.some(p => p.subscription_id === sub.id || p.user_id === sub.user_id);
          if (!hasPayment && Number(sub.amount_paid) > 0) {
            payments.push({
              id: `SUB-${sub.id}`,
              user_id: sub.user_id,
              subscription_id: sub.id,
              amount: sub.amount_paid,
              currency: 'COP',
              status: 'succeeded',
              transaction_id: `MIG-${sub.payment_method?.toUpperCase() || 'CASH'}-${sub.id.slice(0, 4)}`,
              created_at: sub.created_at,
              profiles: sub.profiles
            });
          }
        });
      }
    } catch (e) {
      console.warn('⚠️ Error al fusionar suscripciones en listado de pagos:', e);
    }

    // Sort descending by created_at
    payments.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return payments;
  },

  // ==========================================
  // CAFETERÍA / TIENDA / VENTAS (100% SUPABASE)
  // ==========================================

  async getProducts() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name', { ascending: true });
    
    if (error) {
      console.error('Error fetching products from Supabase:', error);
      throw error;
    }
    return data || [];
  },

  async createProduct(product: { name: string; description: string; price: number; stock: number; category: string; unit_name?: string; weight_lb?: number; scoops_per_lb?: number }) {
    const { data, error } = await supabase
      .from('products')
      .insert({
        ...product,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) {
      console.error('Error creating product in Supabase:', error);
      throw error;
    }
    return data;
  },

  async updateProduct(productId: string, updates: Partial<{ name: string; description: string; price: number; stock: number; category: string; unit_name: string; weight_lb: number; scoops_per_lb: number }>) {
    const { data, error } = await supabase
      .from('products')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', productId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating product in Supabase:', error);
      throw error;
    }
    return data;
  },

  async deleteProduct(productId: string) {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);
    
    if (error) {
      console.error('Error deleting product from Supabase:', error);
      throw error;
    }
    return true;
  },

  async getSales() {
    const { data, error } = await supabase
      .from('sales')
      .select(`
        *,
        client:user_id (email, full_name, avatar_url),
        seller:seller_id (full_name),
        items:sale_items (
          *,
          product:products (name)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching sales from Supabase:', error);
      throw error;
    }
    
    // Map product name back to product_name for frontend compatibility if needed
    const mappedData = (data || []).map(sale => ({
      ...sale,
      items: (sale.items || []).map((item: any) => ({
        ...item,
        product_name: item.product?.name || 'Producto'
      }))
    }));

    return mappedData;
  },

  async createSale(sale: {
    user_id: string | null;
    seller_id?: string;
    total_amount: number;
    payment_status: 'paid' | 'pending';
    payment_method: 'cash' | 'transfer' | 'tab';
    items: Array<{ product_id: string; product_name: string; quantity: number; unit_price: number; subtotal: number }>;
  }) {
    // Register the sale header
    const { data: saleData, error: saleError } = await supabase
      .from('sales')
      .insert({
        user_id: sale.user_id,
        seller_id: sale.seller_id,
        total_amount: sale.total_amount,
        payment_status: sale.payment_status,
        payment_method: sale.payment_method,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (saleError) {
      console.error('Error creating sale header in Supabase:', saleError);
      throw saleError;
    }

    // Register sale items details
    const itemsPayload = sale.items.map(item => ({
      sale_id: saleData.id,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal
    }));

    const { error: itemsError } = await supabase
      .from('sale_items')
      .insert(itemsPayload);

    if (itemsError) {
      console.error('Error creating sale items in Supabase:', itemsError);
      throw itemsError;
    }

    // Try to decrement stock using RPC, if not found or fails, do safe direct decrement
    for (const item of sale.items) {
      try {
        const { error: rpcError } = await supabase.rpc('decrement_product_stock', {
          product_id: item.product_id,
          qty_to_dec: item.quantity
        });
        
        if (rpcError) {
          throw rpcError;
        }
      } catch (err) {
        console.warn('⚡ Fallback Stock: executing inline stock subtraction for', item.product_name);
        const { data: currentProduct } = await supabase
          .from('products')
          .select('stock')
          .eq('id', item.product_id)
          .single();
        if (currentProduct) {
          const newStock = Math.max(0, currentProduct.stock - item.quantity);
          await supabase
            .from('products')
            .update({ stock: newStock })
            .eq('id', item.product_id);
        }
      }
    }

    return { ...saleData, items: sale.items };
  },

  async payPendingSale(saleId: string, paymentMethod: 'cash' | 'transfer') {
    const { data, error } = await supabase
      .from('sales')
      .update({
        payment_status: 'paid',
        payment_method: paymentMethod,
        updated_at: new Date().toISOString()
      })
      .eq('id', saleId)
      .select()
      .single();
    
    if (error) {
      console.error('Error paying pending sale in Supabase:', error);
      throw error;
    }
    return data;
  },

  async payClientEntireTab(clientId: string, paymentMethod: 'cash' | 'transfer') {
    const { data, error } = await supabase
      .from('sales')
      .update({
        payment_status: 'paid',
        payment_method: paymentMethod,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', clientId)
      .eq('payment_status', 'pending')
      .select();
    
    if (error) {
      console.error('Error paying entire tab in Supabase:', error);
      throw error;
    }
    return data;
  },

  async getDetailedReportData() {
    let userGrowth: any[] = [];
    let planDistribution: any[] = [];
    let muscleGroupDistribution: any[] = [];
    let totalProfilesCount = 0;

    // 1. User/athlete growth count chronologically (strictly database-driven)
    try {
      const { data: profiles, error: pError } = await supabase
        .from('profiles')
        .select('created_at')
        .eq('role', 'user')
        .order('created_at', { ascending: true });

      if (!pError && profiles) {
        totalProfilesCount = profiles.length;
        const now = new Date();
        const growthData: any[] = [];
        
        // Dynamic last 6 months list
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const monthLabel = d.toLocaleDateString('es-ES', { month: 'short' });
          const year = d.getFullYear();
          const month = d.getMonth();
          
          // Cumulative athlete count up to this year/month
          const countVal = profiles.filter(p => {
            if (!p.created_at) return false;
            const pDate = new Date(p.created_at);
            return pDate.getFullYear() < year || 
                   (pDate.getFullYear() === year && pDate.getMonth() <= month);
          }).length;
          
          growthData.push({
            name: monthLabel,
            users: countVal
          });
        }
        userGrowth = growthData;
      }
    } catch (e) {
      console.warn('⚠️ Error fetching user growth reports:', e);
    }

    // 2. Plan type distribution (Monthly vs Yearly)
    try {
      const { data: subs, error: sError } = await supabase
        .from('subscriptions')
        .select('plan_type');

      if (!sError && subs) {
        const planCounts: { [key: string]: number } = {};
        subs.forEach(s => {
          const type = s.plan_type === 'yearly' ? 'Anual' : s.plan_type === 'biweekly' ? '15 Días' : s.plan_type === 'daily' ? 'Por Día' : s.plan_type === 'monthly' ? 'Mensual' : s.plan_type === 'hourly' ? 'Por Horas' : s.plan_type;
          planCounts[type] = (planCounts[type] || 0) + 1;
        });

        planDistribution = Object.keys(planCounts).map(name => ({
          name,
          value: planCounts[name]
        }));
      }
    } catch (e) {
      console.warn('⚠️ Error fetching subscription distribution reports:', e);
    }

    // 3. Muscle Group distribution - Admin's registered exercises library
    try {
      const { data: exercises, error: exError } = await supabase
        .from('exercises')
        .select('category');

      if (!exError && exercises) {
        const categoryCounts: { [key: string]: number } = {};
        let totalExercisesCount = 0;

        exercises.forEach((ex: any) => {
          const cat = ex.category;
          if (cat) {
            // Unify names like "Pecho" regardless of casing
            const capitalized = cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
            categoryCounts[capitalized] = (categoryCounts[capitalized] || 0) + 1;
            totalExercisesCount++;
          }
        });

        muscleGroupDistribution = Object.keys(categoryCounts).map(name => {
          const count = totalExercisesCount > 0 
            ? Math.round((categoryCounts[name] / totalExercisesCount) * 100)
            : 0;
          return { name, count };
        }).sort((a, b) => b.count - a.count);
      }
    } catch (e) {
      console.warn('⚠️ Error fetching muscle group distribution reports:', e);
    }

    return {
      userGrowth,
      planDistribution,
      muscleGroupDistribution
    };
  },

  async getCheckinLogs() {
    try {
      const { data, error } = await supabase
        .from('check_in_logs')
        .select(`
          *,
          profiles:user_id (
            full_name,
            avatar_url,
            phone,
            cedula,
            email
          )
        `)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) {
        // If the table doesn't exist yet, we will return an empty array gracefully to prevent breaking
        console.warn('⚠️ Table check_in_logs might not exist yet:', error.message);
        return [];
      }
      return data || [];
    } catch (e) {
      console.error('Error in getCheckinLogs:', e);
      return [];
    }
  },

  async cleanupCheckinLogs() {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const { error } = await supabase
        .from('check_in_logs')
        .delete()
        .lt('created_at', oneHourAgo);
      
      if (error) {
        // Silently log or handle 403 to prevent annoying the user if DB grants aren't applied
        if (error.code === '42501') {
          console.warn('⚠️ No hay permisos para limpiar logs (RLS/Grant). Ejecuta SUPABASE_RUN_NOW.sql');
        } else {
          console.error('Error cleaning up checkin logs:', error);
        }
      }
    } catch (e) {
      console.warn('Non-blocking error in cleanupCheckinLogs:', e);
    }
  },

  async clearAllCheckinLogs() {
    // Usamos un filtro que siempre sea verdadero para borrar todo
    const { error } = await supabase
      .from('check_in_logs')
      .delete()
      .gte('created_at', '1970-01-01'); // Borrar todo desde el inicio de los tiempos
    
    if (error) throw error;
  },

  async clearCheckinLogsByDate(dateStr: string) {
    // Calculamos el inicio y fin del día en hora local
    const localStart = new Date(`${dateStr}T00:00:00`);
    const localEnd = new Date(`${dateStr}T23:59:59.999`);
    const { error } = await supabase
      .from('check_in_logs')
      .delete()
      .gte('created_at', localStart.toISOString())
      .lte('created_at', localEnd.toISOString());
    
    if (error) throw error;
  },

  async getRecentCheckins() {
    try {
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('check_in_logs')
        .select(`
          *,
          profiles:user_id (
            full_name
          )
        `)
        .gte('created_at', tenMinutesAgo)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.warn('⚠️ Error fetching recent checkins (possibly table does not exist):', error.message);
        return [];
      }
      return data || [];
    } catch (e) {
      console.error('Error in getRecentCheckins:', e);
      return [];
    }
  },

  // CASH REGISTER SESSIONS (ARQUEOS)
  async getCashRegisterHistory() {
    try {
      const { data, error } = await supabase
        .from('cash_register_sessions')
        .select('*')
        .order('opened_at', { ascending: false });
      
      if (error) {
        console.warn('⚠️ Error fetching cash register history:', error.message);
        return [];
      }
      return data || [];
    } catch (e) {
      console.error('Error in getCashRegisterHistory:', e);
      return [];
    }
  },

  async openCashRegister(openingData: any) {
    try {
      const { data, error } = await supabase
        .from('cash_register_sessions')
        .insert({
          opened_at: openingData.openedAt,
          opened_by: openingData.openedBy,
          opening_balance: openingData.openingBalance,
          is_open: true,
          notes: openingData.notes || ''
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    } catch (e) {
      console.error('Error opening cash register:', e);
      throw e;
    }
  },

  async closeCashRegister(sessionId: string, closingData: any) {
    try {
      const { data, error } = await supabase
        .from('cash_register_sessions')
        .update({
          closed_at: closingData.closedAt,
          cash_inflows: closingData.cashInflows,
          transfer_inflows: closingData.transferInflows,
          expected_balance: closingData.expectedBalance,
          actual_balance: closingData.actualBalanceEntered,
          difference: closingData.difference,
          notes: closingData.notes,
          is_open: false
        })
        .eq('id', sessionId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    } catch (e) {
      console.error('Error closing cash register:', e);
      throw e;
    }
  },

  async calculateAndCloseSession(sessionId: string, openedAt: string, openingBalance: number, notes: string) {
    try {
      // 1. Fetch sales
      const sales = await this.getSales();
      
      const openingTime = new Date(openedAt).getTime();
      
      const sessionSales = sales.filter((s: any) => {
        const saleTime = new Date(s.created_at).getTime();
        return saleTime >= openingTime && s.payment_status === 'paid';
      });
      
      const cashInflows = sessionSales
        .filter((s: any) => s.payment_method === 'cash')
        .reduce((acc: number, s: any) => acc + Number(s.total_amount), 0);
        
      const transferInflows = sessionSales
        .filter((s: any) => s.payment_method === 'transfer')
        .reduce((acc: number, s: any) => acc + Number(s.total_amount), 0);
        
      const expectedBalance = (Number(openingBalance) || 0) + cashInflows;
      
      const closingData = {
        closedAt: new Date().toISOString(),
        cashInflows,
        transferInflows,
        expectedBalance,
        actualBalanceEntered: expectedBalance,
        difference: 0,
        notes: notes || 'Cierre rápido y automático calculado por el sistema (cero diferencias).'
      };
      
      return await this.closeCashRegister(sessionId, closingData);
    } catch (e) {
      console.error('Error in calculateAndCloseSession:', e);
      throw e;
    }
  },

  async getCurrentOpenSession(openedBy?: string) {
    try {
      let query = supabase
        .from('cash_register_sessions')
        .select('*')
        .eq('is_open', true);

      if (openedBy) {
        query = query.eq('opened_by', openedBy);
      }

      const { data, error } = await query
        .order('opened_at', { ascending: false })
        .maybeSingle();
      
      if (error) {
        console.warn('⚠️ Error fetching current open session:', error.message);
        return null;
      }
      return data;
    } catch (e) {
      console.error('Error in getCurrentOpenSession:', e);
      return null;
    }
  },

  async validateCheckin(enteredCedula: string) {
    try {
      const cleanCedula = enteredCedula.trim();
      if (!cleanCedula) {
        return { success: false, error: 'Debes ingresar un número de identificación válido.' };
      }

      // 1. Search for matching profiles (by cedula, phone, or email)
      let profile = null;
      try {
        const { data: profiles, error: profileErr } = await supabase
          .rpc('get_profile_by_cedula', { target_cedula: cleanCedula });

        if (!profileErr && profiles && profiles.length > 0) {
          profile = profiles[0];
        }
      } catch (rpcErr) {
        console.warn('RPC get_profile_by_cedula error, proceeding with direct search:', rpcErr);
      }

      // Fallback search directly in profiles table by cedula, phone, or email
      if (!profile) {
        try {
          const { data: directProfiles } = await supabase
            .from('profiles')
            .select('*')
            .or(`cedula.eq.${cleanCedula},phone.eq.${cleanCedula},email.eq.${cleanCedula}`)
            .limit(1);
          if (directProfiles && directProfiles.length > 0) {
            profile = directProfiles[0];
          }
        } catch (fallbackErr) {
          console.warn('Fallback search in profiles failed:', fallbackErr);
        }
      }

      console.log('DEBUG: Found profile:', profile);

      if (!profile) {
        // Try logging entry attempt as NOT_FOUND (gracefully bypasses if table not created yet)
        try {
          await supabase.from('check_in_logs').insert({
            athlete_name: 'Desconocido',
            cedula_entered: cleanCedula,
            status: 'not_found',
            error_message: 'No se encontró ningún atleta con esta identificación.'
          });
        } catch (dbErr) {
          console.warn('Logging check-in failed (possibly table does not exist yet):', dbErr);
        }

        return {
          success: false,
          error: 'No se encontró ningún atleta registrado con esta identificación/cédula.'
        };
      }

      // 2. Profile found. Get their subscriptions.
      const { data: subscriptions, error: subErr } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', profile.id);
      
      if (subErr) {
        console.error('DEBUG: Error fetching subscriptions:', subErr);
        throw subErr;
      }

      console.log('DEBUG: Subscriptions found for user:', profile.id, JSON.stringify(subscriptions, null, 2));

      const activeSub = (subscriptions || []).find(sub => {
        const isCurrentActive = sub.status === 'active' || sub.status === 'trialing';
        // Ensure endDate is valid
        const endDate = sub.current_period_end ? new Date(sub.current_period_end) : new Date(0);
        const now = new Date();
        const isNotExpired = endDate.getTime() > now.getTime();
        
        return isCurrentActive && isNotExpired;
      });

      if (!activeSub) {
        // Check if there is an expired/cancelled sub to list end date
        const latestSub = (subscriptions || []).sort((a, b) => 
          new Date(b.current_period_end).getTime() - new Date(a.current_period_end).getTime()
        )[0];

        const expirationDate = latestSub ? new Date(latestSub.current_period_end).toLocaleDateString('es-CO') : 'Sin suscripción';
        const errMsg = latestSub ? `Membresía vencida el ${expirationDate}.` : 'No tiene membresía asignada.';

        // Try logging entry attempt as EXPIRED
        try {
          await supabase.from('check_in_logs').insert({
            user_id: profile.id,
            athlete_name: profile.full_name,
            cedula_entered: cleanCedula,
            status: 'expired',
            error_message: errMsg
          });
        } catch (dbErr) {
          console.warn('Logging check-in failed:', dbErr);
        }

        return {
          success: false,
          athlete: profile,
          subscriptionStatus: latestSub?.status || 'inactive',
          expirationDate,
          error: errMsg
        };
      }

      // 3. Subscription is valid and active!
      const expirationDate = new Date(activeSub.current_period_end).toLocaleDateString('es-CO');

      // Try logging entry attempt as SUCCESS
      try {
        await supabase.from('check_in_logs').insert({
          user_id: profile.id,
          athlete_name: profile.full_name,
          cedula_entered: cleanCedula,
          status: 'success'
        });
      } catch (dbErr) {
        console.warn('Logging check-in failed:', dbErr);
      }

      return {
        success: true,
        athlete: profile,
        subscriptionStatus: activeSub.status,
        expirationDate
      };

    } catch (e: any) {
      console.error('Error in validateCheckin:', e);
      return { success: false, error: `Error de servidor: ${e.message || e}` };
    }
  },

  async sendPasswordResetEmail(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const redirectUrl = typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await withTimeout(
      supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: redirectUrl,
      }),
      10000,
      'enviar correo de restablecimiento'
    );
    if (error) throw error;
    return { success: true, email: normalizedEmail };
  },

  async updateUserPassword(userId: string, newPassword: string, userEmail?: string) {
    if (!newPassword || newPassword.trim().length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres');
    }

    const cleanPassword = newPassword.trim();

    // 1. Intentar actualizar directamente mediante RPC admin_update_user_password
    try {
      const { data, error } = await withTimeout(
        supabase.rpc('admin_update_user_password', {
          target_user_id: userId,
          new_password: cleanPassword
        }),
        8000,
        'actualizar contraseña vía RPC'
      );

      if (!error && (data === true || data === null)) {
        console.log('✅ [adminService] Contraseña actualizada exitosamente vía RPC');
        return {
          success: true,
          method: 'direct' as const,
          message: 'Contraseña actualizada directamente en la cuenta.'
        };
      }

      if (error) {
        console.warn('⚠️ [adminService] RPC admin_update_user_password error o no existe:', error);
      }
    } catch (rpcErr: any) {
      console.warn('⚠️ [adminService] Excepción en llamada RPC admin_update_user_password:', rpcErr);
    }

    // 2. Si la función RPC aún no está creada en Supabase y tenemos el email, enviar enlace oficial de restablecimiento
    if (userEmail && userEmail.includes('@')) {
      try {
        await this.sendPasswordResetEmail(userEmail);
        return {
          success: true,
          method: 'email' as const,
          message: `Se envió un enlace al correo ${userEmail} para restablecer la contraseña. (Para actualización directa instantánea, ejecuta el script ADMIN_UPDATE_PASSWORD.sql en Supabase).`
        };
      } catch (emailErr: any) {
        console.error('❌ Error al enviar correo de restablecimiento:', emailErr);
      }
    }

    // 3. Fallback informativo
    throw new Error(
      'Para actualizar contraseñas directamente desde la plataforma, ejecuta el script ADMIN_UPDATE_PASSWORD.sql en el SQL Editor de tu Supabase.'
    );
  }
};
