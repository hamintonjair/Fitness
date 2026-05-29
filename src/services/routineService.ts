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
    return (data || []).map(row => parseRoutineRow(row));
  },

  async getRoutinesByCoach(coachId: string) {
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
  },

  async getAllAdmin() {
    return this.getRoutines();
  },

  async create(routine: Omit<Routine, 'id' | 'created_at'>) {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Use passed user_id if provided (for coach assigning to client), 
    // otherwise fallback to authenticated user
    const resolvedUserId = routine.user_id || user?.id;

    if (!resolvedUserId) throw new Error("No user ID provided for routine");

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
    return parseRoutineRow(data);
  },

  async addExercisesToRoutine(routineId: string, exercises: { exercise_id: string, sets: number, reps: number }[]) {
    // Resolve any local exercise IDs (e.g. 'local-0') to real Supabase database UUIDs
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
  },

  async deleteRoutine(id: string) {
    const { error } = await supabase
      .from('routines')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async getRoutineById(id: string) {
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
  },

  async getWorkoutHistory(params?: { 
    page?: number, 
    pageSize?: number, 
    search?: string, 
    startDate?: string, 
    endDate?: string 
  }): Promise<{ data: WorkoutLog[], count: number | null }> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { data: [], count: 0 };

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
    return { data: data as WorkoutLog[], count };
  },

  async getStaffWorkoutHistory(params?: { 
    userIds: string[],
    page?: number, 
    pageSize?: number, 
    search?: string, 
  }): Promise<{ data: any[], count: number | null }> {
    if (!params?.userIds || params.userIds.length === 0) return { data: [], count: 0 };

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
    return { data: data || [], count };
  },

  async saveWorkout(workout: Omit<WorkoutLog, 'id' | 'user_id' | 'completed_at'> & { completed_at?: string | null }) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // 1. Force cleanup of any previous unfinished sessions for this user
    try {
      await this.finishAllActiveSessions(user.id);
    } catch (e) {
      console.warn('Silent cleanup of old sessions failed:', e);
    }

    // 2. Save the new session
    const { data, error } = await supabase
      .from('workouts')
      .insert([{
        ...workout,
        user_id: user.id,
        completed_at: workout.completed_at || null
      }])
      .select()
      .single();

    if (error) throw error;
    return data as WorkoutLog;
  },

  async updateWorkout(id: string, updates: Partial<WorkoutLog>) {
    if (!id) return null;
    const { data, error } = await supabase
      .from('workouts')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as WorkoutLog;
  },

  async finishAllActiveSessions(userId: string) {
    const { error } = await supabase
      .from('workouts')
      .update({ 
        completed_at: new Date().toISOString(),
        notes: '[SESION_FINALIZADA_AUTOMATICAMENTE]' 
      })
      .eq('user_id', userId)
      .is('completed_at', null);
    if (error) throw error;
  },

  async deleteWorkout(id: string) {
    if (!id) return;
    const { error } = await supabase
      .from('workouts')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  async getActiveWorkouts(userIds: string[]) {
    if (!userIds || userIds.length === 0) return [];
    
    // Only get workouts from the last 12 hours to avoid very old orphans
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
          // If timestamps are extremely close (less than 5s apart), prefer [ACTIVO] and longer notes
          const currentIsActive = w.notes?.includes('[ACTIVO]');
          const existingIsActive = existing.notes?.includes('[ACTIVO]');
          const currentLength = w.notes?.length || 0;
          const existingLength = existing.notes?.length || 0;
          
          if (currentIsActive && !existingIsActive) {
            latestPerUser[w.user_id] = w;
          } else if (!currentIsActive && existingIsActive) {
            // Keep existing since it is active and current is paused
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

    return Object.values(latestPerUser).sort((a: any, b: any) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return dateB - dateA;
    });
  },

  async getWorkoutStats() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { total_workouts: 0, total_calories: 0, total_minutes: 0 };

    const { data, error } = await supabase
      .from('workouts')
      .select('calories_burned, duration_minutes')
      .eq('user_id', user.id);

    if (error) throw error;

    return data.reduce((acc, curr) => ({
      total_workouts: acc.total_workouts + 1,
      total_calories: acc.total_calories + (curr.calories_burned || 0),
      total_minutes: acc.total_minutes + (curr.duration_minutes || 0)
    }), { total_workouts: 0, total_calories: 0, total_minutes: 0 });
  }
};
