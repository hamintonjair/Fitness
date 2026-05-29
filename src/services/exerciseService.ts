import { supabase } from '../lib/supabase';
import { EXDB, mNames } from '../data/exerciseDB';

export interface Exercise {
  id: string;
  name: string;
  description: string;
  category: string;
  equipment?: string;
  difficulty?: string;
  image_url?: string;
  video_url?: string;
  created_at?: string;
}

export const exerciseService = {
  async getAll() {
    const { data: dbData, error } = await supabase
      .from('exercises')
      .select('*')
      .order('name');
    
    if (error) {
      console.warn('Error fetching from DB, using local EXDB', error);
      return EXDB.map((ex, idx) => ({
        id: `local-${idx}`,
        name: ex.n,
        category: mNames[ex.m] || ex.m,
        description: '',
        image_url: ex.i
      })) as Exercise[];
    }

    const dbExercises = dbData || [];
    const dbNamesLower = new Set(dbExercises.map(e => e.name.toLowerCase().trim()));

    const combinedExercises: Exercise[] = [...dbExercises];

    EXDB.forEach((ex, idx) => {
      const canonicalName = ex.n.toLowerCase().trim();
      if (!dbNamesLower.has(canonicalName)) {
        combinedExercises.push({
          id: `local-${idx}`,
          name: ex.n,
          category: mNames[ex.m] || ex.m,
          description: '',
          image_url: ex.i
        });
      }
    });

    return combinedExercises.sort((a, b) => a.name.localeCompare(b.name));
  },

  async create(exercise: Omit<Exercise, 'id'>) {
    const { data, error } = await supabase
      .from('exercises')
      .insert([exercise])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getOrCreateExerciseByLocalId(localId: string): Promise<string> {
    if (!localId.startsWith('local-')) return localId;
    
    const idx = parseInt(localId.replace('local-', ''), 10);
    const ex = EXDB[idx];
    if (!ex) throw new Error(`Exercise not found in local DB: ${localId}`);
    
    // Check if check exists by name
    const { data: existing, error: findError } = await supabase
      .from('exercises')
      .select('id')
      .eq('name', ex.n)
      .maybeSingle();
      
    if (existing) {
      return existing.id;
    }
    
    // Otherwise, insert it
    const categoryName = mNames[ex.m] || ex.m;
    const { data: created, error: createError } = await supabase
      .from('exercises')
      .insert({
        name: ex.n,
        category: categoryName,
        description: '',
        image_url: ex.i
      })
      .select('id')
      .single();
      
    if (createError) throw createError;
    return created.id;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('exercises')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};
