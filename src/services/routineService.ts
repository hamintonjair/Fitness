import { supabase } from '../lib/supabase';
import { exerciseService } from './exerciseService';

export interface Exercise {
  id: string;
  name: string;
  description: string;
  muscle_group: string;
  equipment: string;
  video_url: string;
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  user_id: string;
  coach_id?: string;
  is_public: boolean;
  created_at: string;
  exercises?: any[];
  level?: string;
  category?: string;
  routine_exercises?: any[];
}

export interface WorkoutLog {
  id: string;
  user_id: string;
  routine_id?: string;
  name: string;
  duration_minutes: number;
  calories_burned: number;
  notes?: string;
  completed_at: string;
}

function parseRoutineRow(row: any): Routine {
  if (!row) return row;
  let description = row.description || '';
  let category = 'Tren Superior'; // default fallback

  try {
    if (description.startsWith('{') && description.endsWith('}')) {
      const parsed = JSON.parse(description);
      description = parsed.desc || '';
      category = parsed.cat || 'Tren Superior';
    }
  } catch (e) {
    // Keep raw description if it is not JSON
  }

  return {
    ...row,
    description,
    category
  };
}

export const routineService = {
  async getExercises() {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .order('name');
    if (error) throw error;
    return data;
  },

  async addExercise(exercise: Omit<Exercise, 'id'>) {
    const { data, error } = await supabase
      .from('exercises')
      .insert([exercise])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async updateExercise(id: string, exercise: Partial<Exercise>) {
    const { data, error } = await supabase
      .from('exercises')
      .update(exercise)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async deleteExercise(id: string) {
    const { error } = await supabase
      .from('exercises')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async getRoutines() {
    const isOnline = navigator.onLine;
    const cachedKey = `flow-cached-routines`;

    if (isOnline && supabase) {
      try {
        const { data, error } = await supabase
          .from('routines')
          .select(`
            *,
            routine_exercises (
              id,
              exercise_id,
              sets,
              reps,
              rest_time,
              order_index,
              exercise:exercises (
                id,
                name,
                category,
                image_url
              )
            )
          `)
          .order('created_at', { ascending: false });
        if (error) throw error;
        
        const mapped = (data || []).map(row => parseRoutineRow(row));
        localStorage.setItem(cachedKey, JSON.stringify(mapped));
        
        // Include any pending offline-only routines that haven't been synced yet!
        const pendingRoutines = JSON.parse(localStorage.getItem('flow-pending-routines') || '[]');
        const localExercisesMap = new Map<string, any>();
        try {
          const cachedExercises = JSON.parse(localStorage.getItem('flow-cached-exercises-all') || '[]');
          cachedExercises.forEach((e: any) => localExercisesMap.set(e.id, e));
        } catch (e) {}

        const pendingMappedRoutines = pendingRoutines.map((r: any) => {
          const mappedEx = (r.pending_exercises || []).map((ex: any, orderIdx: number) => {
            const exerciseDetail = localExercisesMap.get(ex.exercise_id);
            return {
              id: `offline-exercise-${Date.now()}-${orderIdx}`,
              exercise_id: ex.exercise_id,
              sets: ex.sets,
              reps: ex.reps,
              exercise: exerciseDetail || {
                id: ex.exercise_id,
                name: 'Ejercicio',
                category: 'Otros'
              }
            };
          });

          return {
            id: r.localId,
            name: r.name,
            description: r.description || '',
            category: r.category || 'Tren Superior',
            user_id: r.user_id || 'offline-user-id',
            is_public: r.is_public || false,
            created_at: new Date().toISOString(),
            routine_exercises: mappedEx
          };
        });

        return [...pendingMappedRoutines, ...mapped];
      } catch (err) {
        console.warn('Failed to fetch routines remotely, using offline cache:', err);
      }
    }

    // Offline / Error fallback
    const localCached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
    
    // Also append the pending routines to the offline cache list so they appear while offline
    const pendingRoutines = JSON.parse(localStorage.getItem('flow-pending-routines') || '[]');
    const localExercisesMap = new Map<string, any>();
    try {
      const cachedExercises = JSON.parse(localStorage.getItem('flow-cached-exercises-all') || '[]');
      cachedExercises.forEach((e: any) => localExercisesMap.set(e.id, e));
    } catch (e) {}

    const pendingMappedRoutines = pendingRoutines.map((r: any) => {
      const mappedEx = (r.pending_exercises || []).map((ex: any, orderIdx: number) => {
        const exerciseDetail = localExercisesMap.get(ex.exercise_id);
        return {
          id: `offline-exercise-${Date.now()}-${orderIdx}`,
          exercise_id: ex.exercise_id,
          sets: ex.sets,
          reps: ex.reps,
          exercise: exerciseDetail || {
            id: ex.exercise_id,
            name: 'Ejercicio',
            category: 'Otros'
          }
        };
      });

      return {
        id: r.localId,
        name: r.name,
        description: r.description || '',
        category: r.category || 'Tren Superior',
        user_id: r.user_id || 'offline-user-id',
        is_public: r.is_public || false,
        created_at: new Date().toISOString(),
        routine_exercises: mappedEx
      };
    });

    return [...pendingMappedRoutines, ...localCached];
  },

  async getRoutinesByCoach(coachId: string) {
    const isOnline = navigator.onLine;
    const cachedKey = `flow-cached-routines`;

    if (isOnline && supabase) {
      try {
        const { data, error } = await supabase
          .from('routines')
          .select(`
            *,
            routine_exercises (
              id,
              exercise_id,
              sets,
              reps,
              rest_time,
              order_index,
              exercise:exercises (
                id,
                name,
                category,
                image_url
              )
            )
          `)
          .eq('user_id', coachId)
          .order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(row => parseRoutineRow(row));
      } catch (err) {
        console.warn('Failed to fetch routines by coach remotely, using local cache:', err);
      }
    }

    const localCached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
    return localCached.filter((r: any) => r.user_id === coachId || r.coach_id === coachId);
  },

  async getAllAdmin() {
    return this.getRoutines();
  },

  async create(routine: Omit<Routine, 'id' | 'created_at'>) {
    const isOnline = navigator.onLine;
    let user: any = null;
    
    try {
      if (isOnline && supabase) {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        user = authUser;
      }
    } catch (e) {}
    
    const resolvedUserId = routine.user_id || user?.id || JSON.parse(localStorage.getItem('flexflow-auth-storage') || '{}').state?.user?.id || 'offline-user-id';

    if (isOnline && supabase && resolvedUserId !== 'offline-user-id') {
      try {
        // Serialize category and description into description column
        const serializedDescription = JSON.stringify({
          desc: routine.description || '',
          cat: routine.category || 'Tren Superior'
        });

        const { data, error } = await supabase
          .from('routines')
          .insert([{
            name: routine.name,
            description: serializedDescription,
            user_id: resolvedUserId,
            coach_id: routine.coach_id,
            is_public: routine.is_public
          }])
          .select()
          .single();

        if (error) throw error;
        const result = parseRoutineRow(data);
        
        // Cache this new routine in local list
        const cachedKey = `flow-cached-routines`;
        const cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
        cached.unshift(result);
        localStorage.setItem(cachedKey, JSON.stringify(cached));

        window.dispatchEvent(new CustomEvent('routine-list-updated'));

        return result;
      } catch (err) {
        console.warn('Failed to create routine remotely, queueing offline...', err);
      }
    }

    // Offline / Error Fallback
    const localId = `offline-routine-${Date.now()}`;
    const localRoutine: Routine = {
      id: localId,
      name: routine.name,
      description: routine.description || '',
      category: routine.category || 'Tren Superior',
      user_id: resolvedUserId,
      coach_id: routine.coach_id,
      is_public: routine.is_public,
      created_at: new Date().toISOString(),
      routine_exercises: []
    };

    // Store in pending list to sync later
    const pendingRoutines = JSON.parse(localStorage.getItem('flow-pending-routines') || '[]');
    pendingRoutines.push({
      ...routine,
      localId
    });
    localStorage.setItem('flow-pending-routines', JSON.stringify(pendingRoutines));

    // Append to local cached routines
    const cachedKey = `flow-cached-routines`;
    const cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
    cached.unshift(localRoutine);
    localStorage.setItem(cachedKey, JSON.stringify(cached));

    window.dispatchEvent(new CustomEvent('routine-list-updated'));

    return localRoutine;
  },

  async addExercisesToRoutine(routineId: string, exercises: { exercise_id: string, sets: number, reps: number }[]) {
    const isOnline = navigator.onLine;

    // First handle local/offline routine IDs
    if (routineId.startsWith('offline-routine-')) {
      // 1. Update in pending routines list
      const pendingRoutines = JSON.parse(localStorage.getItem('flow-pending-routines') || '[]');
      const pendingIdx = pendingRoutines.findIndex((r: any) => r.localId === routineId);
      if (pendingIdx !== -1) {
        pendingRoutines[pendingIdx].pending_exercises = exercises;
        localStorage.setItem('flow-pending-routines', JSON.stringify(pendingRoutines));
      }

      // 2. Update in cached routines (so UI displays them correctly!)
      const cachedKey = `flow-cached-routines`;
      const cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
      const cachedIdx = cached.findIndex((r: any) => r.id === routineId);
      if (cachedIdx !== -1) {
        const localExercisesMap = new Map<string, any>();
        try {
          const cachedExercises = JSON.parse(localStorage.getItem('flow-cached-exercises-all') || '[]');
          cachedExercises.forEach((e: any) => localExercisesMap.set(e.id, e));
        } catch (e) {}

        const mappedExercises = exercises.map((ex, orderIdx) => {
          const exerciseDetail = localExercisesMap.get(ex.exercise_id);
          return {
            id: `offline-exercise-${Date.now()}-${orderIdx}`,
            exercise_id: ex.exercise_id,
            sets: ex.sets,
            reps: ex.reps,
            exercise: exerciseDetail || {
              id: ex.exercise_id,
              name: 'Ejercicio',
              category: 'Otros'
            }
          };
        });

        cached[cachedIdx].routine_exercises = mappedExercises;
        localStorage.setItem(cachedKey, JSON.stringify(cached));
      }
      return;
    }

    if (isOnline && supabase) {
      try {
        const resolvedExercises = await Promise.all(
          exercises.map(async (ex) => {
            const realId = await exerciseService.getOrCreateExerciseByLocalId(ex.exercise_id);
            return {
              ...ex,
              exercise_id: realId
            };
          })
        );

        const records = resolvedExercises.map(ex => ({
          routine_id: routineId,
          ...ex
        }));

        const { error } = await supabase
          .from('routine_exercises')
          .insert(records);

        if (error) throw error;
        return;
      } catch (err) {
        console.warn('Failed to insert routine exercises remotely, queueing offline...', err);
      }
    }

    // Queue exercises offline
    const pendingExercisesQueue = JSON.parse(localStorage.getItem('flow-pending-exercises') || '[]');
    pendingExercisesQueue.push({ routineId, exercises });
    localStorage.setItem('flow-pending-exercises', JSON.stringify(pendingExercisesQueue));
  },

  async deleteRoutine(id: string) {
    const isOnline = navigator.onLine;

    // Handle local/offline routine IDs
    if (id.startsWith('offline-routine-')) {
      const pendingRoutines = JSON.parse(localStorage.getItem('flow-pending-routines') || '[]');
      const filteredPending = pendingRoutines.filter((r: any) => r.localId !== id);
      localStorage.setItem('flow-pending-routines', JSON.stringify(filteredPending));

      const cachedKey = `flow-cached-routines`;
      const cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
      const filteredCached = cached.filter((r: any) => r.id !== id);
      localStorage.setItem(cachedKey, JSON.stringify(filteredCached));

      window.dispatchEvent(new CustomEvent('routine-list-updated'));
      return;
    }

    if (isOnline && supabase) {
      try {
        const { error } = await supabase
          .from('routines')
          .delete()
          .eq('id', id);
        if (error) throw error;

        // Also remove from cache
        const cachedKey = `flow-cached-routines`;
        const cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
        const filteredCached = cached.filter((r: any) => r.id !== id);
        localStorage.setItem(cachedKey, JSON.stringify(filteredCached));
        window.dispatchEvent(new CustomEvent('routine-list-updated'));
        return;
      } catch (err) {
        console.warn('Failed to delete routine remotely, queueing deletion offline...', err);
      }
    }

    // Queue deletion offline
    const pendingDeletions = JSON.parse(localStorage.getItem('flow-pending-deletions') || '[]');
    pendingDeletions.push(id);
    localStorage.setItem('flow-pending-deletions', JSON.stringify(pendingDeletions));

    // Remove from local cache
    const cachedKey = `flow-cached-routines`;
    const cached = JSON.parse(localStorage.getItem(cachedKey) || '[]');
    const filteredCached = cached.filter((r: any) => r.id !== id);
    localStorage.setItem(cachedKey, JSON.stringify(filteredCached));
    window.dispatchEvent(new CustomEvent('routine-list-updated'));
  },

  async getRoutineById(id: string) {
    const isOnline = navigator.onLine;
    const cachedRoutinesKey = `flow-cached-routines`;

    if (id.startsWith('offline-routine-')) {
      const cached = JSON.parse(localStorage.getItem(cachedRoutinesKey) || '[]');
      const found = cached.find((r: any) => r.id === id);
      if (found) return found;
    }

    if (isOnline && supabase) {
      try {
        const { data, error } = await supabase
          .from('routines')
          .select(`
            *,
            routine_exercises (
              id,
              sets,
              reps,
              exercise:exercises (
                id,
                name,
                category,
                image_url,
                description
              )
            )
          `)
          .eq('id', id)
          .single();
        if (error) throw error;
        return parseRoutineRow(data);
      } catch (err) {
        console.warn('Failed to load routine remotely, attempting local offline cache:', err);
      }
    }

    const cached = JSON.parse(localStorage.getItem(cachedRoutinesKey) || '[]');
    const found = cached.find((r: any) => r.id === id);
    if (found) return found;

    throw new Error('Rutina no encontrada en el almacenamiento local offline');
  },

  async getWorkoutHistory(params?: { 
    page?: number, 
    pageSize?: number, 
    search?: string, 
    startDate?: string, 
    endDate?: string 
  }): Promise<{ data: WorkoutLog[], count: number | null }> {
    const isOnline = navigator.onLine;
    const cachedWorkoutsKey = `flow-cached-workouts`;

    if (isOnline && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          let query = supabase
            .from('workouts')
            .select('*', { count: 'exact' })
            .eq('user_id', user.id)
            .not('completed_at', 'is', null);

          if (params?.search) {
            query = query.or(`name.ilike.%${params.search}%,notes.ilike.%${params.search}%`);
          }

          if (params?.startDate) {
            query = query.gte('completed_at', params.startDate);
          }

          if (params?.endDate) {
            query = query.lte('completed_at', params.endDate);
          }

          query = query.order('completed_at', { ascending: false });

          if (params?.page !== undefined && params?.pageSize !== undefined) {
            const from = params.page * params.pageSize;
            const to = from + params.pageSize - 1;
            query = query.range(from, to);
          }

          const { data, error, count } = await query;
          if (error) throw error;

          // Cache the history list
          localStorage.setItem(cachedWorkoutsKey, JSON.stringify(data || []));
          return { data: data as WorkoutLog[], count };
        }
      } catch (err) {
        console.warn('Failed to fetch workout history remotely, using local offline cache:', err);
      }
    }

    // Offline loading
    let localHist = JSON.parse(localStorage.getItem(cachedWorkoutsKey) || '[]');
    
    if (params?.search) {
      const s = params.search.toLowerCase();
      localHist = localHist.filter((w: any) => 
        w.name?.toLowerCase().includes(s) || w.notes?.toLowerCase().includes(s)
      );
    }
    if (params?.startDate) {
      localHist = localHist.filter((w: any) => w.completed_at >= params.startDate!);
    }
    if (params?.endDate) {
      localHist = localHist.filter((w: any) => w.completed_at <= params.endDate!);
    }

    const count = localHist.length;
    if (params?.page !== undefined && params?.pageSize !== undefined) {
      const from = params.page * params.pageSize;
      const to = from + params.pageSize;
      localHist = localHist.slice(from, to);
    }

    return { data: localHist, count };
  },

  async getStaffWorkoutHistory(params?: { 
    userIds: string[],
    page?: number, 
    pageSize?: number, 
    search?: string, 
  }): Promise<{ data: any[], count: number | null }> {
    if (!params?.userIds || params.userIds.length === 0) return { data: [], count: 0 };
    const isOnline = navigator.onLine;

    if (isOnline && supabase) {
      try {
        let query = supabase
          .from('workouts')
          .select('*, profiles(full_name, avatar_url)', { count: 'exact' })
          .in('user_id', params.userIds)
          .not('completed_at', 'is', null);

        if (params?.search) {
          query = query.or(`name.ilike.%${params.search}%,notes.ilike.%${params.search}%`);
        }

        query = query.order('completed_at', { ascending: false });

        if (params?.page !== undefined && params?.pageSize !== undefined) {
          const from = params.page * params.pageSize;
          const to = from + params.pageSize - 1;
          query = query.range(from, to);
        }

        const { data, error, count } = await query;
        if (error) throw error;
        localStorage.setItem(`flow-staff-workout-history`, JSON.stringify(data || []));
        return { data: data || [], count };
      } catch (err) {
        console.warn('Failed to fetch staff workout history remotely, using fallback cache:', err);
      }
    }

    const localCached = JSON.parse(localStorage.getItem(`flow-staff-workout-history`) || '[]');
    return { data: localCached, count: localCached.length };
  },

  async saveWorkout(workout: Omit<WorkoutLog, 'id' | 'user_id' | 'completed_at'> & { completed_at?: string | null }) {
    const isOnline = navigator.onLine;
    let userId = 'offline-user-id';

    try {
      if (isOnline && supabase) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) userId = user.id;
      }
    } catch (e) {}

    const localWorkout: WorkoutLog = {
      id: `offline-workout-${Date.now()}`,
      user_id: userId,
      routine_id: workout.routine_id,
      name: workout.name,
      duration_minutes: workout.duration_minutes,
      calories_burned: workout.calories_burned,
      notes: workout.notes,
      completed_at: workout.completed_at || new Date().toISOString()
    };

    // Cache the workout history locally right away
    const cachedWorkoutsKey = `flow-cached-workouts`;
    const cachedHist = JSON.parse(localStorage.getItem(cachedWorkoutsKey) || '[]');
    cachedHist.unshift(localWorkout);
    localStorage.setItem(cachedWorkoutsKey, JSON.stringify(cachedHist));

    if (isOnline && supabase && userId !== 'offline-user-id') {
      try {
        // Force cleanup of any previous unfinished sessions for this user
        try {
          await this.finishAllActiveSessions(userId);
        } catch (e) {
          console.warn('Silent cleanup of old sessions failed:', e);
        }

        // Save the new session
        const { data, error } = await supabase
          .from('workouts')
          .insert([{
            ...workout,
            user_id: userId,
            completed_at: workout.completed_at || null
          }])
          .select()
          .single();

        if (error) throw error;
        return data as WorkoutLog;
      } catch (err) {
        console.warn('Failed to save workout remotely, queuing offline...', err);
      }
    }

    // Save to pending list to sync later
    const pendingWorkouts = JSON.parse(localStorage.getItem('flow-pending-workouts') || '[]');
    pendingWorkouts.push({
      ...workout,
      completed_at: workout.completed_at || localWorkout.completed_at
    });
    localStorage.setItem('flow-pending-workouts', JSON.stringify(pendingWorkouts));

    return localWorkout;
  },

  async updateWorkout(id: string, updates: Partial<WorkoutLog>) {
    const isOnline = navigator.onLine;
    
    // Check if it is a local offline workout
    if (id.startsWith('offline-workout-')) {
      const cachedWorkoutsKey = `flow-cached-workouts`;
      const cachedHist = JSON.parse(localStorage.getItem(cachedWorkoutsKey) || '[]');
      const idx = cachedHist.findIndex((w: any) => w.id === id);
      if (idx !== -1) {
        cachedHist[idx] = { ...cachedHist[idx], ...updates };
        localStorage.setItem(cachedWorkoutsKey, JSON.stringify(cachedHist));
        return cachedHist[idx];
      }
      return null;
    }

    if (isOnline && supabase) {
      try {
        const { data, error } = await supabase
          .from('workouts')
          .update(updates)
          .eq('id', id)
          .select()
          .maybeSingle();
        if (error) throw error;
        return data as WorkoutLog;
      } catch (err) {
        console.warn('Failed to update workout remotely, updating local cache...', err);
      }
    }

    // Fallback updating offline cache
    const cachedWorkoutsKey = `flow-cached-workouts`;
    const cachedHist = JSON.parse(localStorage.getItem(cachedWorkoutsKey) || '[]');
    const idx = cachedHist.findIndex((w: any) => w.id === id);
    if (idx !== -1) {
      cachedHist[idx] = { ...cachedHist[idx], ...updates };
      localStorage.setItem(cachedWorkoutsKey, JSON.stringify(cachedHist));
      return cachedHist[idx];
    }
    return null;
  },

  async finishAllActiveSessions(userId: string) {
    const isOnline = navigator.onLine;

    if (isOnline && supabase) {
      try {
        const { error } = await supabase
          .from('workouts')
          .update({ 
            completed_at: new Date().toISOString(),
            notes: '[SESION_FINALIZADA_AUTOMATICAMENTE]' 
          })
          .eq('user_id', userId)
          .is('completed_at', null);
        if (error) throw error;
      } catch (err) {
        console.warn('Failed to finish sessions remotely:', err);
      }
    }
  },

  async deleteWorkout(id: string) {
    const isOnline = navigator.onLine;

    if (id.startsWith('offline-workout-')) {
      const cachedWorkoutsKey = `flow-cached-workouts`;
      const cachedHist = JSON.parse(localStorage.getItem(cachedWorkoutsKey) || '[]');
      const filtered = cachedHist.filter((w: any) => w.id !== id);
      localStorage.setItem(cachedWorkoutsKey, JSON.stringify(filtered));
      return;
    }

    if (isOnline && supabase) {
      try {
        const { error } = await supabase
          .from('workouts')
          .delete()
          .eq('id', id);
        if (error) throw error;
        return;
      } catch (err) {
        console.warn('Failed to delete workout remotely, deleting local cache...', err);
      }
    }

    const cachedWorkoutsKey = `flow-cached-workouts`;
    const cachedHist = JSON.parse(localStorage.getItem(cachedWorkoutsKey) || '[]');
    const filtered = cachedHist.filter((w: any) => w.id !== id);
    localStorage.setItem(cachedWorkoutsKey, JSON.stringify(filtered));
  },

  async getActiveWorkouts(userIds: string[]) {
    if (!userIds || userIds.length === 0) return [];
    const isOnline = navigator.onLine;

    if (isOnline && supabase) {
      try {
        const recentLimit = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();

        const { data, error } = await supabase
          .from('workouts')
          .select('*, profiles(full_name, avatar_url)')
          .in('user_id', userIds)
          .is('completed_at', null)
          .gte('created_at', recentLimit);

        if (error) throw error;
        
        // Deduplicate: Only take the latest active session per user
        const latestPerUser: Record<string, any> = {};
        (data || []).forEach(w => {
          const currentCreated = w.created_at ? new Date(w.created_at).getTime() : 0;
          const existing = latestPerUser[w.user_id];
          const existingCreated = existing?.created_at ? new Date(existing.created_at).getTime() : 0;
          
          if (!existing) {
            latestPerUser[w.user_id] = w;
          } else {
            const timeDiff = Math.abs(currentCreated - existingCreated);
            if (timeDiff < 5000) {
              const currentIsActive = w.notes?.includes('[ACTIVO]');
              const existingIsActive = existing.notes?.includes('[ACTIVO]');
              const currentLength = w.notes?.length || 0;
              const existingLength = existing.notes?.length || 0;
              
              if (currentIsActive && !existingIsActive) {
                latestPerUser[w.user_id] = w;
              } else if (!currentIsActive && existingIsActive) {
                // Keep existing
              } else if (currentLength > existingLength) {
                latestPerUser[w.user_id] = w;
              } else if (currentCreated > existingCreated) {
                latestPerUser[w.user_id] = w;
              }
            } else if (currentCreated > existingCreated) {
              latestPerUser[w.user_id] = w;
            }
          }
        });

        const activeResult = Object.values(latestPerUser).sort((a: any, b: any) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateB - dateA;
        });

        localStorage.setItem(`flow-active-workouts`, JSON.stringify(activeResult));
        return activeResult;
      } catch (err) {
        console.warn('Failed to fetch active workouts remotely, using local cache:', err);
      }
    }

    return JSON.parse(localStorage.getItem(`flow-active-workouts`) || '[]');
  },

  async getWorkoutStats() {
    const isOnline = navigator.onLine;
    const cachedStatsKey = `flow-cached-workout-stats`;

    if (isOnline && supabase) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data, error } = await supabase
            .from('workouts')
            .select('calories_burned, duration_minutes')
            .eq('user_id', user.id);

          if (error) throw error;

          const stats = data.reduce((acc, curr) => ({
            total_workouts: acc.total_workouts + 1,
            total_calories: acc.total_calories + (curr.calories_burned || 0),
            total_minutes: acc.total_minutes + (curr.duration_minutes || 0)
          }), { total_workouts: 0, total_calories: 0, total_minutes: 0 });

          localStorage.setItem(cachedStatsKey, JSON.stringify(stats));
          return stats;
        }
      } catch (err) {
        console.warn('Could not load workout stats remotely, using fallback cache:', err);
      }
    }

    const cachedStats = localStorage.getItem(cachedStatsKey);
    if (cachedStats) {
      try {
        return JSON.parse(cachedStats);
      } catch (e) {}
    }

    try {
      const workouts = JSON.parse(localStorage.getItem('flow-cached-workouts') || '[]');
      return workouts.reduce((acc: any, curr: any) => ({
        total_workouts: acc.total_workouts + 1,
        total_calories: acc.total_calories + (curr.calories_burned || 0),
        total_minutes: acc.total_minutes + (curr.duration_minutes || 0)
      }), { total_workouts: 0, total_calories: 0, total_minutes: 0 });
    } catch (e) {
      return { total_workouts: 0, total_calories: 0, total_minutes: 0 };
    }
  },

  async syncOfflineData() {
    if (!navigator.onLine || !supabase) return;

    // 1. Process pending deletions
    try {
      const pendingDeletions = JSON.parse(localStorage.getItem('flow-pending-deletions') || '[]');
      if (pendingDeletions.length > 0) {
        console.log(`Syncing ${pendingDeletions.length} routine deletions...`);
        for (const id of pendingDeletions) {
          await supabase.from('routines').delete().eq('id', id);
        }
        localStorage.setItem('flow-pending-deletions', '[]');
      }
    } catch (err) {
      console.warn('Error syncing routine deletions:', err);
    }

    // 2. Process pending workouts/logs
    try {
      const pendingWorkouts = JSON.parse(localStorage.getItem('flow-pending-workouts') || '[]');
      if (pendingWorkouts.length > 0) {
        console.log(`Syncing ${pendingWorkouts.length} workout logs...`);
        for (const workout of pendingWorkouts) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase.from('workouts').insert([{
              ...workout,
              user_id: user.id
            }]);
          }
        }
        localStorage.setItem('flow-pending-workouts', '[]');
      }
    } catch (err) {
      console.warn('Error syncing workout logs:', err);
    }

    // 3. Process pending routines
    try {
      const pendingRoutines = JSON.parse(localStorage.getItem('flow-pending-routines') || '[]');
      if (pendingRoutines.length > 0) {
        console.log(`Syncing ${pendingRoutines.length} routines created offline...`);
        const remainingRoutines = [];

        for (const pr of pendingRoutines) {
          try {
            const { data: { user } } = await supabase.auth.getUser();
            const resolvedUserId = pr.user_id && pr.user_id !== 'offline-user-id' ? pr.user_id : user?.id;
            
            if (!resolvedUserId) {
              remainingRoutines.push(pr);
              continue;
            }

            // Create routine remotely
            const serializedDescription = JSON.stringify({
              desc: pr.description || '',
              cat: pr.category || 'Tren Superior'
            });

            const { data: remoteRoutine, error: createError } = await supabase
              .from('routines')
              .insert([{
                name: pr.name,
                description: serializedDescription,
                user_id: resolvedUserId,
                coach_id: pr.coach_id,
                is_public: pr.is_public
              }])
              .select()
              .single();

            if (createError) throw createError;

            // If we have exercises, sync them
            if (pr.pending_exercises && pr.pending_exercises.length > 0) {
              const resolvedExercises = await Promise.all(
                pr.pending_exercises.map(async (ex: any) => {
                  const realId = await exerciseService.getOrCreateExerciseByLocalId(ex.exercise_id);
                  return {
                    exercise_id: realId,
                    sets: ex.sets,
                    reps: ex.reps
                  };
                })
              );

              const records = resolvedExercises.map(ex => ({
                routine_id: remoteRoutine.id,
                ...ex
              }));

              await supabase.from('routine_exercises').insert(records);
            }
          } catch (innerError) {
            console.error('Failed to sync a single offline routine, will retry next time:', innerError);
            remainingRoutines.push(pr);
          }
        }

        localStorage.setItem('flow-pending-routines', JSON.stringify(remainingRoutines));
      }
    } catch (err) {
      console.warn('Error syncing pending routines:', err);
    }

    // Trigger an update event or reload library
    window.dispatchEvent(new CustomEvent('offline-data-synced'));
  }
};
