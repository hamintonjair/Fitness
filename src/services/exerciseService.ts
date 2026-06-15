import { supabase } from '../lib/supabase';
import { EXDB, mNames } from '../data/exerciseDB';
import { resolveExerciseUrl } from '../lib/exerciseImages';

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
    const isOnline = navigator.onLine;
    const cachedKey = 'flow-cached-exercises-all';

    if (isOnline && supabase) {
      try {
        const { data: dbData, error } = await supabase
          .from('exercises')
          .select('*')
          .order('name');
          
        if (error) throw error;

        // Create a lookup map of lowercase EXDB name to its entry for fast matching
        const exdbMap = new Map<string, typeof EXDB[0]>();
        EXDB.forEach(ex => {
          exdbMap.set(ex.n.toLowerCase().trim(), ex);
        });

        const excludedNames = [
          'jalón agarre cerrado',
          'jalon agarre cerrado',
          'buenos días',
          'buenos dias',
          'remo en polea baja',
          'remo invertido',
          'patada de gluteo rodilla flexionada',
          'patada de glúteo rodilla flexionada',
          'elevación de gemelos',
          'elevacion de gemelos',
          'piernas elevación de gemelos',
          'ab wheel',
          'rueda abdominal de pie',
          'rueda abdominal de rodillas',
          'cruces en polea alta',
          'flexiones (push ups)',
          'flexiones o lagartijas',
          'fondos en paralelas',
          'fondos de pecho',
          'press con mancuernas plano',
          'press de banca con mancuernas',
          'press de banca plano con mancuernas'
        ];

        const dbExercises = (dbData || []).filter(dbEx => {
          const name = dbEx.name.toLowerCase().trim();
          return !excludedNames.includes(name);
        });
        const combinedExercises: Exercise[] = [];

        // 1. Process DB exercises: include ALL
        const processedNames = new Set<string>();
        dbExercises.forEach(dbEx => {
          const canonical = dbEx.name.toLowerCase().trim();
          processedNames.add(canonical);
          
          if (exdbMap.has(canonical)) {
            const localEx = exdbMap.get(canonical)!;
            combinedExercises.push({
              ...dbEx,
              category: mNames[localEx.m] || localEx.m,
              image_url: resolveExerciseUrl(localEx.i),
              video_url: resolveExerciseUrl((localEx as any).v)
            });
          } else {
            combinedExercises.push({
              ...dbEx,
              image_url: resolveExerciseUrl(dbEx.image_url),
              video_url: resolveExerciseUrl(dbEx.video_url)
            } as Exercise);
          }
        });

        // 2. Add local exercises from EXDB
        EXDB.forEach((ex, idx) => {
          const canonical = ex.n.toLowerCase().trim();
          if (!processedNames.has(canonical) && !excludedNames.includes(canonical)) {
            combinedExercises.push({
              id: `local-${idx}`,
              name: ex.n,
              category: mNames[ex.m] || ex.m,
              description: '',
              image_url: resolveExerciseUrl(ex.i),
              video_url: resolveExerciseUrl((ex as any).v)
            });
          }
        });

        const sorted = combinedExercises.sort((a, b) => a.name.localeCompare(b.name));
        localStorage.setItem(cachedKey, JSON.stringify(sorted));
        return sorted;
      } catch (err) {
        console.warn('DB fetch failed, loading exercises from offline cache:', err);
      }
    }

    // Offline / Error Cache Fetch
    const cached = localStorage.getItem(cachedKey);
    if (cached) {
      try {
        return JSON.parse(cached) as Exercise[];
      } catch (e) {}
    }

    // Ultimate fallback
    return EXDB.map((ex, idx) => ({
      id: `local-${idx}`,
      name: ex.n,
      category: mNames[ex.m] || ex.m,
      description: '',
      image_url: resolveExerciseUrl(ex.i),
      video_url: resolveExerciseUrl((ex as any).v)
    })) as Exercise[];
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
